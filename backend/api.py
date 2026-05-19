import asyncio
import os
import io
import logging
import uuid
from datetime import datetime, timedelta
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from pypdf import PdfReader

from tavily import AsyncTavilyClient
from browser_use_sdk import AsyncBrowserUse
from groq import AsyncGroq

# Import the existing pipeline functions
from scraper import process_club
from evaluator import evaluate_club

# --- Setup Logging ---
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

# --- Session store ---
# In-memory per-session state so two users don't clobber each other's data.
# This is intentionally simple. For multi-instance production, swap for Redis
# or a Postgres-backed table.
SESSION_TTL = timedelta(hours=2)
_sessions: Dict[str, Dict[str, Any]] = {}


def _new_session_id() -> str:
    return uuid.uuid4().hex


def _get_session(session_id: str) -> Dict[str, Any]:
    session = _sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found or expired. Call /scrape first.")
    if datetime.utcnow() - session["created_at"] > SESSION_TTL:
        _sessions.pop(session_id, None)
        raise HTTPException(status_code=410, detail="Session expired. Call /scrape again.")
    return session


def _prune_expired_sessions() -> None:
    now = datetime.utcnow()
    expired = [sid for sid, s in _sessions.items() if now - s["created_at"] > SESSION_TTL]
    for sid in expired:
        _sessions.pop(sid, None)


# --- Lifespan & Global State ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    tavily_key = os.environ.get("TAVILY_API_KEY")
    browser_use_key = os.environ.get("BROWSER_USE_API_KEY")
    groq_key = os.environ.get("GROQ_API_KEY")

    if not tavily_key:
        logging.warning("TAVILY_API_KEY is not set. Scraper may fail depending on usage.")
    if not browser_use_key:
        logging.warning("BROWSER_USE_API_KEY is not set. BrowserUse may fail.")
    if not groq_key:
        logging.warning("GROQ_API_KEY is not set. Evaluator may fail.")

    logging.info("Initializing API Clients...")
    try:
        app.state.tavily_client = AsyncTavilyClient(api_key=tavily_key) if tavily_key else None
        app.state.browser_use_client = AsyncBrowserUse(api_key=browser_use_key) if browser_use_key else None
        app.state.groq_client = AsyncGroq(api_key=groq_key) if groq_key else None
    except Exception as e:
        logging.error(f"Error during client initialization: {e}")

    logging.info("Lifespan init complete.")
    yield
    logging.info("Lifespan shutdown complete.")


app = FastAPI(lifespan=lifespan)

# --- CORS ---
# Comma-separated list of allowed origins, configurable per environment.
_default_origins = "http://localhost:5173,http://localhost:8080,http://127.0.0.1:5173,http://127.0.0.1:8080"
_allowed_origins = [
    o.strip() for o in os.environ.get("CORS_ALLOWED_ORIGINS", _default_origins).split(",") if o.strip()
]
logging.info(f"CORS allowed origins: {_allowed_origins}")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Pydantic Models ---
class ScrapeRequest(BaseModel):
    clubs: List[str]
    session_id: Optional[str] = None  # Reuse an existing session to add more clubs.


class ScrapeResponse(BaseModel):
    session_id: str
    clubs: List[Dict[str, Any]]


# --- Endpoints ---

@app.get("/health")
async def get_health():
    return {"status": "ok", "active_sessions": len(_sessions)}


@app.post("/scrape", response_model=ScrapeResponse)
async def run_scrape(request: ScrapeRequest):
    if not request.clubs:
        raise HTTPException(status_code=400, detail="No clubs provided.")

    _prune_expired_sessions()

    # Either reuse an existing session or create a new one.
    if request.session_id and request.session_id in _sessions:
        session_id = request.session_id
        session = _sessions[session_id]
    else:
        session_id = _new_session_id()
        session = {"created_at": datetime.utcnow(), "clubs": []}
        _sessions[session_id] = session

    semaphore = asyncio.Semaphore(3)

    async def safe_process_club(club_name):
        try:
            return await process_club(
                app.state.tavily_client,
                app.state.browser_use_client,
                club_name,
                semaphore,
            )
        except Exception as e:
            logging.error(f"[{club_name}] Critical failure in process_club: {e}")
            return {"club_name": club_name, "error": str(e)}

    tasks = [safe_process_club(club) for club in request.clubs]
    logging.info(f"[{session_id}] Starting scrape for {len(request.clubs)} clubs...")
    results = await asyncio.gather(*tasks, return_exceptions=True)

    clean_results = []
    for ix, res in enumerate(results):
        if isinstance(res, Exception):
            clean_results.append(
                {
                    "club_name": request.clubs[ix],
                    "error": "Unhandled exception during task execution.",
                    "details": str(res),
                }
            )
        else:
            clean_results.append(res)

    # Append new clubs to whatever the session already had, deduping by club_name.
    existing_names = {c.get("club_name") for c in session["clubs"]}
    for r in clean_results:
        if r.get("club_name") not in existing_names:
            session["clubs"].append(r)

    logging.info(f"[{session_id}] Scrape completed. Session now has {len(session['clubs'])} clubs.")
    return ScrapeResponse(session_id=session_id, clubs=clean_results)


@app.post("/feedback")
async def run_feedback(
    resume: UploadFile = File(...),
    session_id: str = Form(...),
):
    session = _get_session(session_id)
    club_data = session["clubs"]

    if not club_data:
        raise HTTPException(status_code=400, detail="No clubs in this session. Run /scrape first.")

    # --- Extract resume text ---
    content = await resume.read()
    filename = resume.filename or ""

    if filename.lower().endswith(".pdf"):
        try:
            reader = PdfReader(io.BytesIO(content))
            resume_text = ""
            for page in reader.pages:
                extracted = page.extract_text()
                if extracted:
                    resume_text += extracted + "\n"
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse PDF: {e}")
    else:
        try:
            resume_text = content.decode("utf-8")
        except UnicodeDecodeError:
            resume_text = content.decode("latin-1")

    if not resume_text.strip():
        raise HTTPException(status_code=400, detail="Empty resume text after extraction.")

    # --- Run evaluation ---
    semaphore = asyncio.Semaphore(5)
    app_groq = getattr(app.state, "groq_client", None)
    if not app_groq:
        raise HTTPException(status_code=500, detail="Groq client not initialized (missing API key?)")

    async def safe_evaluate_club(club):
        try:
            return await evaluate_club(app_groq, club, resume_text, semaphore)
        except Exception as e:
            logging.error(f"[{club.get('club_name', 'Unknown')}] Critical failure in evaluate_club: {e}")
            return {"club_name": club.get("club_name", "Unknown"), "score": None, "error": str(e)}

    tasks = [safe_evaluate_club(club) for club in club_data]
    logging.info(f"[{session_id}] Evaluating {len(club_data)} clubs...")
    results = await asyncio.gather(*tasks, return_exceptions=True)

    clean_results = []
    for ix, res in enumerate(results):
        if isinstance(res, Exception):
            club_name = club_data[ix].get("club_name", "Unknown") if isinstance(club_data[ix], dict) else "Unknown"
            clean_results.append(
                {
                    "club_name": club_name,
                    "score": None,
                    "error": "Unhandled exception during evaluation.",
                    "details": str(res),
                }
            )
        else:
            clean_results.append(res)

    try:
        clean_results.sort(
            key=lambda x: -1 if x.get("score") is None else float(x.get("score", -1)),
            reverse=True,
        )
    except Exception as e:
        logging.warning(f"Could not sort feedback results: {e}")

    output_data = {
        "session_id": session_id,
        "evaluated_at": datetime.utcnow().isoformat(),
        "clubs": clean_results,
    }

    # Also stash the latest feedback in the session so a refresh can re-read it.
    session["latest_feedback"] = output_data

    logging.info(f"[{session_id}] Feedback evaluation completed.")
    return output_data


@app.get("/session/{session_id}")
async def get_session_state(session_id: str):
    """Return the cached scrape + feedback for a session. Useful for client recovery."""
    session = _get_session(session_id)
    return {
        "session_id": session_id,
        "clubs": session["clubs"],
        "latest_feedback": session.get("latest_feedback"),
    }


@app.delete("/session/{session_id}")
async def delete_session(session_id: str):
    if session_id in _sessions:
        _sessions.pop(session_id, None)
        return {"status": "deleted"}
    raise HTTPException(status_code=404, detail="Session not found.")


if __name__ == "__main__":
    import uvicorn

    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run("api:app", host=host, port=port, reload=True)

import asyncio
import os
import io
import json
import logging
from datetime import datetime
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, HTTPException, status, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from pypdf import PdfReader

from tavily import AsyncTavilyClient
from browser_use_sdk import AsyncBrowserUse
from groq import AsyncGroq

# Import the existing pipeline functions
# Assuming scraper.py and evaluator.py are in the same directory and discoverable
from scraper import process_club
from evaluator import evaluate_club

# --- Setup Logging ---
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

# --- Lifespan & Global State ---
# We store clients globally or inside app.state. We'll use app.state here.
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Retrieve environment variables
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
        # Requirements specify we should not stop the server, just log.
    
    logging.info("Lifespan init complete.")
    yield
    logging.info("Lifespan shutdown complete.")
    # Client teardown if necessary

app = FastAPI(lifespan=lifespan)

# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8080", "http://127.0.0.1:5173", "http://127.0.0.1:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Define Pydantic Models for requests ---
class ScrapeRequest(BaseModel):
    clubs: List[str]


# --- Endpoints ---

@app.get("/health")
async def get_health():
    return {"status": "ok"}

@app.post("/scrape")
async def run_scrape(request: ScrapeRequest):
    if not request.clubs:
        raise HTTPException(status_code=400, detail="No clubs provided.")
    
    semaphore = asyncio.Semaphore(3)
    
    # Process tasks wrapped in a try/except to prevent asyncio.gather from failing fully
    async def safe_process_club(club_name):
        try:
            return await process_club(
                app.state.tavily_client, 
                app.state.browser_use_client, 
                club_name, 
                semaphore
            )
        except Exception as e:
            logging.error(f"[{club_name}] Critical failure in process_club: {e}")
            return {
                "club_name": club_name,
                "error": str(e)
            }
            
    tasks = [safe_process_club(club) for club in request.clubs]
    
    logging.info(f"Starting scrape for {len(request.clubs)} clubs...")
    results = await asyncio.gather(*tasks, return_exceptions=True)
    
    # Clean up results that might be raw exceptions
    clean_results = []
    for ix, res in enumerate(results):
        if isinstance(res, Exception):
            club_name = request.clubs[ix]
            clean_results.append({
                "club_name": club_name, 
                "error": "Unhandled exception during task execution.",
                "details": str(res)
            })
        else:
            clean_results.append(res)
            
    # Save partial or full results to cache/db equivalent
    output_file = '../src/data/club_data.json' # Current folder context expected
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(clean_results, f, indent=2, ensure_ascii=False)
        
    logging.info(f"Scrape completed. Saved to {output_file}.")
    return clean_results

@app.post("/feedback")
async def run_feedback(resume: UploadFile = File(...)):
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
        
    json_path = '../src/data/club_data.json'
    if not os.path.isfile(json_path):
        raise HTTPException(status_code=400, detail="Run /scrape first")
        
    try:
        with open(json_path, 'r', encoding='utf-8') as f:
            club_data = json.load(f)
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail=f"Failed to parse '{json_path}'. It may be corrupted.")
        
    if not isinstance(club_data, list) or len(club_data) == 0:
        raise HTTPException(status_code=400, detail="No valid clubs found in club_data.json to evaluate against. Run /scrape first")
        
    semaphore = asyncio.Semaphore(5)
    
    app_groq = getattr(app.state, 'groq_client', None)
    if not app_groq:
        raise HTTPException(status_code=500, detail="Groq Client not initialized (Missing API Key?)")
        
    async def safe_evaluate_club(club):
        try:
            return await evaluate_club(app_groq, club, resume_text, semaphore)
        except Exception as e:
            logging.error(f"[{club.get('club_name', 'Unknown')}] Critical failure in evaluate_club: {e}")
            return {
                "club_name": club.get("club_name", "Unknown"),
                "score": None,
                "error": str(e)
            }
            
    tasks = [safe_evaluate_club(club) for club in club_data]
    
    logging.info(f"Starting feedback evaluation for {len(club_data)} clubs...")
    results = await asyncio.gather(*tasks, return_exceptions=True)
    
    clean_results = []
    for ix, res in enumerate(results):
        if isinstance(res, Exception):
            club_name = club_data[ix].get("club_name", "Unknown") if isinstance(club_data[ix], dict) else "Unknown"
            clean_results.append({
                "club_name": club_name, 
                "score": None,
                "error": "Unhandled exception during evaluation.",
                "details": str(res)
            })
        else:
            clean_results.append(res)
            
    # Sort descending by score, placing None scores at the bottom
    try:
        clean_results.sort(key=lambda x: -1 if x.get("score") is None else float(x.get("score", -1)), reverse=True)
    except Exception as e:
        logging.warning(f"Could not easily sort feedback results, skipping: {e}")
        
    output_data = {
        "evaluated_at": datetime.now().isoformat(),
        "clubs": clean_results
    }

    output_file = '../src/data/resume_feedback.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(output_data, f, indent=2, ensure_ascii=False)
        
    logging.info(f"Feedback evaluation completed. Saved to {output_file}.")
    return output_data

if __name__ == "__main__":
    import uvicorn
    # If run natively
    uvicorn.run("api:app", host="127.0.0.1", port=8000, reload=True)

# ClubLens

ClubLens is a research tool for college students to discover, track, and apply to clubs. Add up to 10 clubs and an AI agent automatically scrapes each club's description, key contacts, application links, and recent events. Upload your resume and get an AI-powered fit score with strengths, weaknesses, and interview talking points tailored to each club.

## Features

- **Brief** — club description, key people, and contact info scraped automatically
- **Apply** — direct application link + resume analysis with a 0–10 fit score, strengths, weaknesses, and interview prep
- **Updates** — recent events pulled from the club's web presence

## Stack

- **Frontend:** React 18 + TypeScript + Vite, Tailwind CSS, shadcn/ui (Radix), React Router, Sonner, Vitest
- **Backend:** FastAPI on Python 3.11, with three external providers:
  - [Tavily](https://tavily.com) for search and content extraction
  - [browser-use](https://browser-use.com) for agentic web navigation (event extraction)
  - [Groq](https://groq.com) running `llama-3.3-70b-versatile` for resume evaluation

## Project layout

```
.
├── backend/              FastAPI app
│   ├── api.py            HTTP endpoints + session store
│   ├── scraper.py        Tavily + browser-use pipeline
│   ├── evaluator.py      Groq-based resume scoring
│   ├── requirements.txt
│   └── .env.example
├── src/                  React frontend
│   ├── pages/Index.tsx   Main UI
│   ├── components/       BriefPanel, ApplyPanel, UpdatesPanel, ...
│   └── lib/api.ts        API base URL helper
├── .github/workflows/    CI
└── .env.example          Frontend env template
```

## Running locally

You will need Node 20+ and Python 3.11+.

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Fill in TAVILY_API_KEY, BROWSER_USE_API_KEY, GROQ_API_KEY
uvicorn api:app --reload --port 8000
```

### 2. Frontend

In a separate terminal:

```bash
npm install
cp .env.example .env       # or .env.local
npm run dev
```

Open http://localhost:8080.

### Run both together

The `dev` script in `package.json` starts both processes via `concurrently`:

```bash
npm run dev
```

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Notes |
|---|---|---|
| `TAVILY_API_KEY` | yes | search + content extraction |
| `BROWSER_USE_API_KEY` | yes | agentic browser for events |
| `GROQ_API_KEY` | yes | resume evaluation LLM |
| `HOST` | no | uvicorn bind host, default `127.0.0.1` |
| `PORT` | no | uvicorn bind port, default `8000` |
| `CORS_ALLOWED_ORIGINS` | no | comma-separated list. In production, set this to your deployed frontend URL(s). |

### Frontend (`.env`)

| Variable | Required | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | no in dev, yes in prod | URL of the backend API. Defaults to `http://localhost:8000`. |

## API

All endpoints are JSON unless noted.

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/health` | — | `{ status, active_sessions }` |
| POST | `/scrape` | `{ clubs: string[], session_id?: string }` | `{ session_id, clubs: [...] }` |
| POST | `/feedback` | multipart: `resume` (PDF file), `session_id` (string) | `{ session_id, evaluated_at, clubs: [...] }` |
| GET | `/session/{id}` | — | cached scrape + feedback |
| DELETE | `/session/{id}` | — | `{ status: "deleted" }` |

Sessions are held in memory and expire after 2 hours. Each browser tab gets its own session_id on the first scrape; subsequent scrapes pass it back to add clubs to the same session.

## Testing

```bash
npm test           # vitest, single run
npm run test:watch # watch mode
npm run lint
```

## CI

`.github/workflows/ci.yml` runs on every push and PR to `main`:

- **Frontend job:** `npm ci`, `npm run lint`, `npm test`, `npm run build`
- **Backend job:** `pip install -r requirements.txt`, `ruff check`, syntax check, import check

## Deployment

### Frontend (Vercel / Cloudflare Pages / Netlify)

1. Build command: `npm run build`
2. Output directory: `dist`
3. Set env var `VITE_API_BASE_URL` to your deployed backend URL.

### Backend (Render / Railway / Fly.io)

1. Build command: `pip install -r backend/requirements.txt`
2. Start command: `cd backend && uvicorn api:app --host 0.0.0.0 --port $PORT`
3. Set env vars `TAVILY_API_KEY`, `BROWSER_USE_API_KEY`, `GROQ_API_KEY`, and `CORS_ALLOWED_ORIGINS` (your frontend URL).

### Notes for production

- The in-memory session store does not survive restarts and does not work across multiple backend instances. For real multi-instance deployment, replace `_sessions` in `backend/api.py` with Redis or a Postgres table.
- Add rate limiting (e.g. `slowapi`) before opening this to the public — Tavily / browser-use / Groq calls cost money per request.
- Consider auth (Google OAuth restricted to `@ucsd.edu`, or magic-link) before any UCSD-wide rollout.

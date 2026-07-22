# ClubLens

ClubLens is a research tool for college students to discover, track, and apply to clubs. Add up to 10 clubs, and an AI agent automatically scrapes each club's description, key contacts, application links, and recent events. From there you can upload your resume and get an AI-powered fit score with strengths, weaknesses, and interview talking points tailored to each club.

## Features

- **Brief** — club description, key people, and contact info scraped automatically
- **Apply** — direct application link + resume analysis with a 0–10 fit score, strengths, weaknesses, and interview prep
- **Updates** — recent events pulled from the club's social media handles and other web platforms.

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- FastAPI backend with a scraping + resume-evaluation agent

## Running locally

```bash
# Frontend
npm install
npm run dev

# Backend (separate terminal)
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

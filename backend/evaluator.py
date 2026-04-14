import asyncio
import os
import json
import logging
from datetime import datetime

from pypdf import PdfReader
from groq import AsyncGroq

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

def extract_resume_text(pdf_path):
    if not os.path.isfile(pdf_path):
        logging.error(f"Resume PDF not found at {pdf_path}")
        return ""
    try:
        reader = PdfReader(pdf_path)
        text = ""
        for page in reader.pages:
            extr = page.extract_text()
            if extr:
                text += extr + "\n"
        return text
    except Exception as e:
        logging.error(f"Failed to read PDF: {e}")
        return ""

def parse_groq_json(raw_text):
    clean_text = raw_text.strip()
    
    # Strip markdown code blocks if present
    if "```" in clean_text:
        # Extract content between first ``` and next ```
        parts = clean_text.split("```")
        if len(parts) >= 3:
            # The content should be in the middle block
            clean_text = parts[1]
            if clean_text.lower().startswith("json"):
                clean_text = clean_text[4:].strip()
                
    # Find first { and last }
    start_idx = clean_text.find('{')
    end_idx = clean_text.rfind('}')
    
    if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
        clean_text = clean_text[start_idx:end_idx+1]
        try:
            return json.loads(clean_text)
        except Exception as e:
            pass
            
    return None

async def evaluate_club(client, club_info, resume_text, semaphore):
    async with semaphore:
        club_name = club_info.get("club_name", "Unknown Club")
        description = club_info.get("description", "")
        
        recent_events = club_info.get("recent_events", [])
        events_str_list = []
        for event in recent_events:
            date_str = event.get('date') or 'Unknown Date'
            events_str_list.append(f"{event.get('name', 'Event')} ({date_str}): {event.get('description', '')}")
        events_str = "\n".join(events_str_list) if events_str_list else "No recent events listed."

        system_prompt = (
            "You are an expert club application evaluator at UC San Diego.\n"
            "You give honest, specific, actionable feedback on how well a student's "
            "resume matches a club's focus and needs. Never be generic."
        )

        user_prompt = f"""CLUB: {club_name}
CLUB DESCRIPTION: {description}
RECENT EVENTS: {events_str}

RESUME:
{resume_text}

Evaluate this resume for this specific club. Return ONLY a valid JSON object,
no markdown, no backticks, no explanation:
{{
  "strengths": ["specific strength 1", "specific strength 2", "specific strength 3"],
  "weaknesses": ["specific gap 1", "specific gap 2"],
  "talking_points": ["angle to emphasize in application 1", "angle 2"],
  "score": 7.5,
  "score_reasoning": "1-2 sentence explanation of the score"
}}

Be specific to this club's actual focus. Reference real things from both
the resume and the club description. Score strictly — 8+ means genuinely strong fit.Score of 5-8 means good fit with minor changes and less than 5 means needs work"""

        try:
            res = await client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                temperature=0.2,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ]
            )
            raw_content = res.choices[0].message.content
            parsed = parse_groq_json(raw_content)
            
            if not parsed:
                logging.error(f"[{club_name}] Failed to parse JSON. Raw LLM output: {raw_content}")
                
            # Print completion and score
            score = parsed.get("score") if parsed else None
            print(f"Evaluated {club_name}: Score {score}")
            
            return {
                "club_name": club_name,
                "score": score,
                "score_reasoning": parsed.get("score_reasoning") if parsed else None,
                "strengths": parsed.get("strengths") if parsed else [],
                "weaknesses": parsed.get("weaknesses") if parsed else [],
                "talking_points": parsed.get("talking_points") if parsed else [],
                "_raw": None if parsed else raw_content
            }
        except Exception as e:
            logging.error(f"[{club_name}] Groq API failure: {e}")
            print(f"Evaluated {club_name}: FAILED")
            return {
                "club_name": club_name,
                "score": None,
                "score_reasoning": None,
                "strengths": [],
                "weaknesses": [],
                "talking_points": [],
                "_error": str(e)
            }

async def main():
    groq_api_key = os.environ.get("GROQ_API_KEY")
    if not groq_api_key:
        logging.error("GROQ_API_KEY environment variable is not set. Exiting.")
        print("Error: Please set GROQ_API_KEY before running this script.")
        return

    print("--- UCSD Club Resume Evaluator ---")
    resume_path = input("Enter path to your resume PDF: ").strip()
    # Strip potential terminal quote wrappings from dragging and dropping standard files
    resume_path = resume_path.strip('\'"')
    if not os.path.isfile(resume_path):
        print(f"Error: File '{resume_path}' does not exist.")
        return
        
    resume_text = extract_resume_text(resume_path)
    if not resume_text.strip():
        print("Error: Extracted resume text is empty.")
        return

    json_path = 'club_data.json'
    if not os.path.isfile(json_path):
        print(f"Error: '{json_path}' not found. Please run the scraper first.")
        return

    with open(json_path, 'r', encoding='utf-8') as f:
        try:
            club_data = json.load(f)
        except json.JSONDecodeError:
            print(f"Error: Failed to parse '{json_path}'.")
            return

    if not isinstance(club_data, list) or len(club_data) == 0:
        print("Error: No clubs found in the scraped data to evaluate against.")
        return

    print(f"Found {len(club_data)} clubs. Setting up Groq evaluations...")
    client = AsyncGroq(api_key=groq_api_key)
    semaphore = asyncio.Semaphore(5)

    tasks = [evaluate_club(client, club, resume_text, semaphore) for club in club_data]
    
    results = await asyncio.gather(*tasks)

    # Sort descending by score. Treat None scores as -1 to put them at the bottom.
    try:
        results.sort(key=lambda x: -1 if x.get("score") is None else float(x.get("score", -1)), reverse=True)
    except Exception as e:
         logging.debug(f"Sorting error, defaulting to static output structure: {e}")

    output_data = {
        "resume_file": os.path.basename(resume_path),
        "evaluated_at": datetime.now().isoformat(),
        "clubs": results
    }

    output_file = 'resume_feedback.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(output_data, f, indent=2, ensure_ascii=False)

    print(f"\nDone! Feedback saved to {output_file}")

if __name__ == "__main__":
    asyncio.run(main())

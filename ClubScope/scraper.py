import asyncio
import os
import re
import json
import logging
from datetime import datetime

from tavily import AsyncTavilyClient
from browser_use_sdk import AsyncBrowserUse

# Setup logging
logging.basicConfig(level=logging.DEBUG, format='%(asctime)s - %(levelname)s - %(message)s')

def clean_text(text):
    if not text:
        return ""
    text = re.sub(r'<[^>]+>', ' ', text)
    text = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
    text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)
    text = re.sub(r'\*(.+?)\*', r'\1', text)
    text = re.sub(r'#+\s*', '', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def extract_description(text):
    # Find Purpose section
    match = re.search(r'Purpose[\s\n:]+(.*?)(?=Community|Events|Principal Members|Registration|\Z)', text, re.IGNORECASE | re.DOTALL)
    if match:
        desc = clean_text(match.group(1))
        if desc:
            return desc
            
    cleaned = clean_text(text)
    if not cleaned: return ""
    sentences = re.split(r'(?<=[.!?])\s+', cleaned)
    return ' '.join(sentences[:5])

def extract_key_people(text):
    people = []
    
    # Heuristically grab names and emails from the Principal Members block
    # Name usually comes first, then an ignored role, then an email.
    matches = re.findall(r'([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+).*?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})', text)
    
    if matches:
        for name, email in matches:
             name = name.strip()
             if name.lower() not in ['principal members', 'registration', 'events']:
                 people.append({"name": name, "email": email})
        
        # Deduplicate based on email to prune extraneous matches
        unique_people = []
        seen_emails = set()
        for p in people:
            if p['email'] not in seen_emails:
                unique_people.append(p)
                seen_emails.add(p['email'])
        if unique_people:
            return unique_people

    # Fallback to standard regex matching names if no emails correlate in the block
    roles = ['President', 'Vice President', 'Treasurer', 'Secretary', 'Director', 'Chair', 'Lead', 'Founder']
    for role in roles:
        name_pattern = r'([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})'
        m1 = re.findall(rf'{role}\s*[:\-]\s*{name_pattern}', text, re.IGNORECASE)
        m2 = re.findall(rf'{name_pattern}\s*[,\|\-]\s*{role}\b', text, re.IGNORECASE)
        m3 = re.findall(rf'{name_pattern}\s*\n\s*{role}\b', text, re.IGNORECASE)
        for match in m1 + m2 + m3:
            name = match.strip()
            if name.lower() not in [r.lower() for r in roles]:
                people.append({"name": name, "email": None})
    
    # Deduplicate fallback list
    unique_names = list({p['name']: p for p in people}.values())
    return unique_names

def extract_emails(text):
    emails = re.findall(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', text)
    return emails[0] if emails else None

async def browser_use_task_a(client, club_name, website_url):
    """
    Task A: Navigate to the club's own website_url. Find events section.
    Extract 5 most recent events: name, date (YYYY-MM-DD or null), description (1-2 sentences).
    Return raw JSON only, no markdown.
    """
    if not website_url:
        return []
        
    logging.debug(f"[{club_name}] BrowserUse Task A (Events) starting on {website_url}")
    task_prompt = f"""
    Navigate to {website_url}
    Find the events section, page, or tab.
    Extract the 5 most recent events.
    For each event, provide: name, date (in YYYY-MM-DD format, or null if missing), description (1-2 sentences).
    Return ONLY a raw JSON array of objects without any markdown formatting or backticks.
    Example: [{{"name": "Meeting", "date": "2024-01-01", "description": "Desc here.", "source": "website"}}]
    """
    try:
        res = await client.run(task=task_prompt)
        output = res.output
        if not output:
             return []
        
        logging.debug(f"[{club_name}] BrowserUse Task A raw output generated.")
        if isinstance(output, str):
             clean_str = output.strip()
             if clean_str.startswith("```json"): clean_str = clean_str[7:]
             if clean_str.startswith("```"): clean_str = clean_str[3:]
             if clean_str.endswith("```"): clean_str = clean_str[:-3]
             clean_str = clean_str.strip()
             try:
                 parsed = json.loads(clean_str)
                 if isinstance(parsed, list):
                     for item in parsed: item['source'] = 'website'
                     return parsed
             except Exception as e:
                 logging.error(f"[{club_name}] Failed to parse BrowserUse Task A string. Output: {output}. Error: {e}")
                 return []
        elif isinstance(output, list):
             for item in output: item['source'] = 'website'
             return output
        elif isinstance(output, dict):
            if 'events' in output:
                events = output['events']
                if isinstance(events, list):
                    for item in events: item['source'] = 'website'
                    return events
            elif 'recent_events' in output:
                events = output['recent_events']
                if isinstance(events, list):
                    for item in events: item['source'] = 'website'
                    return events
            return [output]
    except Exception as e:
        logging.error(f"[{club_name}] BrowserUse Task A completely failed: {e}")
    return []

async def browser_use_task_b(client, club_name, linktree_url):
    """
    Task B: Search for application link for that club if found in linktree and give the questions
    Return raw JSON only, no markdown.
    """
    if not linktree_url:
        return []

    logging.debug(f"[{club_name}] BrowserUse Task B (Applications) starting on {linktree_url}")
    task_prompt = f"""
    Navigate to {linktree_url}
    Search the page for an 'application' or 'apply' button/link and click on it if found.
    If you reach an application form (e.g. Google Form or Typeform), extract all the application questions asked.
    Return ONLY a raw JSON array of strings containing the questions without any markdown formatting.
    Example: ["Question 1?", "Question 2?"]
    If no application link exists or no questions are found, return exactly [].
    """
    try:
        res = await client.run(task=task_prompt)
        output = res.output
        if not output:
            return []
        
        logging.debug(f"[{club_name}] BrowserUse Task B raw output generated.")
        if isinstance(output, str):
             clean_str = output.strip()
             if clean_str.startswith("```json"): clean_str = clean_str[7:]
             if clean_str.startswith("```"): clean_str = clean_str[3:]
             if clean_str.endswith("```"): clean_str = clean_str[:-3]
             clean_str = clean_str.strip()
             try:
                 parsed = json.loads(clean_str)
                 if isinstance(parsed, list): return parsed
                 if isinstance(parsed, dict) and "application_questions" in parsed:
                     return parsed["application_questions"]
             except Exception as e:
                 logging.error(f"[{club_name}] Failed to parse BrowserUse Task B string. Output: {output}. Error: {e}")
                 return []
        elif isinstance(output, list):
            return output
        elif isinstance(output, dict):
            if "application_questions" in output:
                 return output["application_questions"]
            elif "questions" in output:
                 return output["questions"]
    except Exception as e:
        logging.error(f"[{club_name}] BrowserUse Task B completely failed: {e}")
    return []

async def process_club(tavily_client, browser_use_client, club_name, semaphore):
    async with semaphore:
        logging.debug(f"[{club_name}] Acquired semaphore. Starting Pipeline Stage 1.")
        
        club_data = {
            "club_name": club_name,
            "scraped_at": datetime.now().isoformat(),
            "description": "",
            "key_people": [],
            "contact_email": None,
            "links": {
                "website": None,
                "instagram": None,
                "linktree": None,
                "application": None
            },
            "recent_events": [],
            "application_questions": [],
            "errors": []
        }

        # Step 1: Tavily Searches
        query_studentorg = f"\"{club_name}\" UCSD site:studentorg.ucsd.edu/Home/Details"
        query_ig = f"\"{club_name}\" UCSD instagram"
        query_website = f"\"{club_name}\" UCSD student organization website"
        query_linktree = f"\"{club_name}\" UCSD linktree"

        logging.debug(f"[{club_name}] Parallel searches for studentorg details, IG, website, and linktree.")
        
        async def fetch_studentorg():
            res = await tavily_client.search(query=query_studentorg, search_depth="basic", max_results=2)
            if res.get('results'):
                return res['results'][0]['url']
            return None
            
        async def fetch_ig():
            res = await tavily_client.search(query=query_ig, search_depth="basic", max_results=3)
            for r in res.get('results', []):
                if 'instagram.com' in r.get('url', ''):
                    return r.get('url')
            return None
            
        async def fetch_website():
            res = await tavily_client.search(query=query_website, search_depth="basic", max_results=5)
            for r in res.get('results', []):
                url = r.get('url', '')
                if not any(x in url for x in ['instagram.com', 'linktr.ee', 'facebook.com', 'linkedin.com', 'studentorg.ucsd.edu', 'reddit.com']):
                    return url
            return None
            
        async def fetch_linktree():
            res = await tavily_client.search(query=query_linktree, search_depth="basic", max_results=3)
            for r in res.get('results', []):
                if 'linktr.ee' in r.get('url', ''):
                    return r.get('url')
            return None

        studentorg_url, ig_url, website_url, linktree_url = await asyncio.gather(
             fetch_studentorg(), fetch_ig(), fetch_website(), fetch_linktree()
        )
        
        club_data['links']['instagram'] = ig_url
        club_data['links']['website'] = website_url
        club_data['links']['linktree'] = linktree_url
        
        raw_text = ""
        if studentorg_url:
            logging.debug(f"[{club_name}] Extracting content from match: {studentorg_url}")
            try:
                extract_res = await tavily_client.extract(urls=[studentorg_url])
                for result in extract_res.get('results', []):
                     raw_text += result.get('raw_content', result.get('content', '')) + "\n"
            except Exception as e:
                logging.error(f"[{club_name}] Tavily Extraction failed: {e}")
                club_data['errors'].append(f"Tavily Extract failed: {str(e)}")
        
        # Parse from raw content
        if raw_text:
             club_data['description'] = extract_description(raw_text)
             club_data['contact_email'] = extract_emails(raw_text)
             club_data['key_people'] = extract_key_people(raw_text)

             # We need to natively pull website_url and linktree_url from the description text
             # Naive extraction looking for https links
             urls_found = re.findall(r'https?://[^\s\"\']+', raw_text)
             
             for url in urls_found:
                 if 'linktr.ee' in url and not club_data['links']['linktree']:
                     club_data['links']['linktree'] = url
                 elif 'instagram.com' not in url and 'studentorg.ucsd.edu' not in url and 'facebook.com' not in url:
                     if not club_data['links']['website']:
                         club_data['links']['website'] = url

        logging.debug(f"[{club_name}] Stage 1 Output - Website: {club_data['links']['website']}, IG: {club_data['links']['instagram']}, Linktree: {club_data['links']['linktree']}")

        # Step 2: Browser Use Operations in parallel
        logging.debug(f"[{club_name}] Stage 2: Browser Use Tasks Dispatching...")
        events_task_real = browser_use_task_a(browser_use_client, club_name, club_data['links']['website'])
        app_questions_task = browser_use_task_b(browser_use_client, club_name, club_data['links']['linktree'])

        recent_events, app_questions = await asyncio.gather(events_task_real, app_questions_task)
        
        club_data['recent_events'] = recent_events
        club_data['application_questions'] = app_questions

        logging.debug(f"[{club_name}] Finalizing process.")
        return club_data

async def main():
    tavily_api_key = os.environ.get("TAVILY_API_KEY")
    browser_use_key = os.environ.get("BROWSER_USE_API_KEY")
    
    if not tavily_api_key or not browser_use_key:
        if not tavily_api_key: logging.error("TAVILY_API_KEY environment variable is not set. Exiting.")
        if not browser_use_key: logging.error("BROWSER_USE_API_KEY environment variable is not set. Exiting.")
        print("Error: Please set both TAVILY_API_KEY and BROWSER_USE_API_KEY before running this scraper.")
        return

    # Print partial keys
    def redact(key):
        return key[:6] + "..." + key[-4:] if key and len(key) > 10 else "***"
        
    logging.info(f"Loaded TAVILY_API_KEY: {redact(tavily_api_key)}")
    logging.info(f"Loaded BROWSER_USE_API_KEY: {redact(browser_use_key)}")

    logging.debug("Initializing Client SDKs.")
    try:
        tavily_client = AsyncTavilyClient(api_key=tavily_api_key)
        browser_use_client = AsyncBrowserUse()
    except Exception as e:
        logging.error(f"Failed to initialize clients: {e}")
        return

    print("--- UCSD Hybrid AI Club Scraper (Tavily + BrowserUse) ---")
    club_input = input("Enter UCSD club names (comma-separated, max 10): ")
    clubs = [c.strip() for c in club_input.split(',') if c.strip()]
    if len(clubs) > 10:
        logging.warning(f"{len(clubs)} clubs entered. Truncating to first 10 clubs.")
        clubs = clubs[:10]
        
    if not clubs:
        logging.error("No valid club names provided. Exiting.")
        return

    # Concurrency limit of 3 specifically requested
    semaphore = asyncio.Semaphore(3)

    logging.debug("Starting concurrent processing of clubs.")
    tasks = [process_club(tavily_client, browser_use_client, club, semaphore) for club in clubs]
    
    results = await asyncio.gather(*tasks)

    output_file = 'club_data.json'
    logging.debug(f"Saving results to {output_file}.")
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    
    logging.info(f"Successfully wrote data for {len(results)} clubs to {output_file}")
    print(f"\nDone! Scraped data saved to {output_file}")

if __name__ == "__main__":
    asyncio.run(main())

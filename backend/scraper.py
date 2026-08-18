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

def parse_json_array(raw: str):
    """Extract a JSON array from anywhere inside a raw string output."""
    text = raw.strip()
    # Strip markdown code fences
    if "```" in text:
        parts = text.split("```")
        if len(parts) >= 3:
            text = parts[1]
            if text.lower().startswith("json"):
                text = text[4:].strip()
    # Try every '[' position from right to left so a JSON array near the end
    # (after prose like "I found [https://...] ...") is found before stray brackets.
    bracket_positions = [i for i, c in enumerate(text) if c == '[']
    for start in reversed(bracket_positions):
        end = text.rfind(']', start)
        if end <= start:
            continue
        try:
            parsed = json.loads(text[start:end + 1])
            if isinstance(parsed, list):
                return parsed
        except Exception:
            continue
    return None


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

_TRAILING_CONNECTOR = re.compile(
    r'\b(and|or|but|with|for|to|of|in|on|at|by|as|an|a|the|that|which|who|from|through|via|including|such)\s*$',
    re.IGNORECASE,
)

def description_is_weak(text: str) -> bool:
    """Return True if the description looks truncated or too short to be useful."""
    if not text or len(text) < 120:
        return True
    return bool(_TRAILING_CONNECTOR.search(text.rstrip()))

def extract_description(text):
    # Prefer the Purpose / About section if the studentorg page has one
    match = re.search(
        r'(?:Purpose|About)[\s\n:]+(.*?)(?=Community|Events|Principal Members|Registration|\Z)',
        text, re.IGNORECASE | re.DOTALL
    )
    if match:
        desc = clean_text(match.group(1))
        if desc and not description_is_weak(desc):
            return desc

    cleaned = clean_text(text)
    if not cleaned:
        return ""
    sentences = re.split(r'(?<=[.!?])\s+', cleaned)
    return ' '.join(sentences[:12])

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
    task_prompt = f"""Go to {website_url}.
Look for any section labelled "Events", "Calendar", "News", "Announcements", "Updates", or "Blog". If you see such a nav link or tab, click it once.
Extract up to 5 of the most recent or upcoming events or announcements. For each item return:
  - name: title of the event
  - date: date in YYYY-MM-DD format, or null if not found
  - description: 1-3 sentence summary of the event
  - link: direct URL to the event page or registration form, or null if not present
If there are no dedicated events but you can find activity posts, news items, or announcements on the page, extract those instead.
If absolutely no events or news are found anywhere on the page, return an empty array [].
Output ONLY a raw JSON array with no markdown, no code fences, no extra text.
Example: [{{"name":"Hackathon","date":"2025-03-01","description":"Annual coding competition open to all students.","link":"https://example.com/event"}}]
Do not visit more than 3 pages total."""
    try:
        res = await client.run(task=task_prompt, max_steps=20, flash_mode=True)
        output = res.output
        if not output:
             return []
        
        logging.debug(f"[{club_name}] BrowserUse Task A raw output: {output!r}")
        if isinstance(output, str):
            parsed = parse_json_array(output)
            if parsed is not None:
                for item in parsed:
                    item['source'] = 'website'
                return parsed
            logging.error(f"[{club_name}] Failed to extract JSON array from Task A output: {output!r}")
            return []
        elif isinstance(output, list):
            for item in output:
                item['source'] = 'website'
            return output
        elif isinstance(output, dict):
            for key in ('events', 'recent_events'):
                if key in output and isinstance(output[key], list):
                    for item in output[key]:
                        item['source'] = 'website'
                    return output[key]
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
        
        logging.debug(f"[{club_name}] BrowserUse Task B raw output: {output!r}")
        if isinstance(output, str):
            parsed = parse_json_array(output)
            if parsed is not None:
                return parsed
            logging.error(f"[{club_name}] Failed to extract JSON array from Task B output: {output!r}")
            return []
        elif isinstance(output, list):
            return output
        elif isinstance(output, dict):
            for key in ("application_questions", "questions"):
                if key in output and isinstance(output[key], list):
                    return output[key]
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
            res = await tavily_client.search(query=query_studentorg, search_depth="basic", max_results=5)
            results = res.get('results', [])
            if not results:
                return None
            name_words = [w.lower() for w in club_name.split() if len(w) > 2]
            # Prefer a result whose title contains the most words from the club name
            def title_score(r):
                title = r.get('title', '').lower()
                return sum(1 for w in name_words if w in title)
            best = max(results, key=title_score)
            if title_score(best) > 0:
                return best['url']
            # Fall back to first studentorg result
            return results[0]['url']
            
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
                if not any(x in url for x in ['instagram.com', 'linktr.ee', 'facebook.com', 'linkedin.com',
                                               'studentorg.ucsd.edu', 'reddit.com', 'youtube.com',
                                               'twitter.com', 'x.com', 'tiktok.com', 'discord.gg',
                                               'discord.com', 'beacons.ai', 'bio.link']):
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
             
             _social_domains = ['instagram.com', 'studentorg.ucsd.edu', 'facebook.com',
                                   'linktr.ee', 'linkedin.com', 'reddit.com', 'youtube.com',
                                   'twitter.com', 'x.com', 'tiktok.com', 'discord.gg',
                                   'discord.com', 'beacons.ai', 'bio.link']
             for url in urls_found:
                 if 'linktr.ee' in url and not club_data['links']['linktree']:
                     club_data['links']['linktree'] = url
                 elif not any(d in url for d in _social_domains):
                     if not club_data['links']['website']:
                         club_data['links']['website'] = url

        # Fallback: if description is still weak, extract from the club's own website
        if description_is_weak(club_data['description']) and club_data['links']['website']:
            logging.debug(f"[{club_name}] Description weak/truncated — trying website fallback: {club_data['links']['website']}")
            try:
                site_extract = await tavily_client.extract(urls=[club_data['links']['website']])
                for r in site_extract.get('results', []):
                    site_text = r.get('raw_content', r.get('content', ''))
                    if site_text:
                        site_desc = extract_description(site_text)
                        if site_desc and len(site_desc) > len(club_data['description']):
                            club_data['description'] = site_desc
                            logging.debug(f"[{club_name}] Website fallback description used ({len(site_desc)} chars).")
                            break
            except Exception as e:
                logging.error(f"[{club_name}] Website description fallback failed: {e}")

        logging.debug(f"[{club_name}] Stage 1 Output - Website: {club_data['links']['website']}, IG: {club_data['links']['instagram']}, Linktree: {club_data['links']['linktree']}")

        # Step 2: Browser Use — events only
        logging.debug(f"[{club_name}] Stage 2: Browser Use Task A dispatching...")
        club_data['recent_events'] = await browser_use_task_a(browser_use_client, club_name, club_data['links']['website'])

        # Step 2b: Tavily fallback — if Browser Use found no events, search Tavily for recent events
        if not club_data['recent_events']:
            logging.debug(f"[{club_name}] Browser Use returned no events. Trying Tavily events fallback...")
            try:
                query_events = f'"{club_name}" UCSD event OR workshop OR meeting OR competition 2024 OR 2025'
                events_res = await tavily_client.search(query=query_events, search_depth="basic", max_results=5)
                tavily_events = []
                for r in events_res.get('results', []):
                    title = r.get('title', '').strip()
                    snippet = r.get('content', '').strip()
                    url = r.get('url', '')
                    if title and snippet:
                        # Try to pull a date from the snippet
                        date_match = re.search(r'\b(20\d{2}[-/]\d{1,2}[-/]\d{1,2}|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+20\d{2})\b', snippet, re.IGNORECASE)
                        event_date = None
                        if date_match:
                            raw_date = date_match.group(0)
                            try:
                                for fmt in ('%Y-%m-%d', '%Y/%m/%d'):
                                    try:
                                        event_date = datetime.strptime(raw_date, fmt).strftime('%Y-%m-%d')
                                        break
                                    except ValueError:
                                        pass
                            except Exception:
                                event_date = None
                        tavily_events.append({
                            "name": title,
                            "date": event_date,
                            "description": snippet[:300],
                            "source": "web",
                            "link": url or None,
                        })
                if tavily_events:
                    club_data['recent_events'] = tavily_events[:5]
                    logging.debug(f"[{club_name}] Tavily fallback found {len(tavily_events)} events.")
            except Exception as e:
                logging.error(f"[{club_name}] Tavily events fallback failed: {e}")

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

import requests
import json
import time
import random
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

def call_gemini(prompt: str) -> str:
    api_key = settings.GEMINI_API_KEY
    if not api_key:
        raise Exception("GEMINI_API_KEY not configured")
    
    model = settings.GEMINI_MODEL or "gemini-3.5-flash"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    headers = {"Content-Type": "application/json"}
    data = {
        "contents": [{"parts": [{"text": prompt}]}]
    }
    
    max_retries = 3
    base_delay = 1.0

    for attempt in range(max_retries):
        try:
            response = requests.post(url, headers=headers, json=data, timeout=20)
            response.raise_for_status()
            result = response.json()
            if "candidates" in result and len(result["candidates"]) > 0:
                parts = result["candidates"][0]["content"]["parts"]
                for part in reversed(parts):
                    if not part.get("thought", False):
                        return part["text"]
                return parts[-1]["text"]
            raise Exception("No response from Gemini.")
        except requests.exceptions.HTTPError as e:
            status_code = e.response.status_code if e.response is not None else 500
            safe_text = e.response.text[:200] if e.response is not None else "No body"
            headers_dict = dict(e.response.headers) if e.response is not None else {}
            
            logger.error(f"Gemini API HTTP Error {status_code} for model {model}: {safe_text}")
            
            # Check for quota exhaustion / rate limits (429)
            if status_code == 429:
                retry_after = headers_dict.get("Retry-After") or headers_dict.get("retry-after")
                # If retry delay is excessive (e.g. daily quota > 60s), do not spin in sleep loop
                if retry_after:
                    try:
                        delay = float(retry_after)
                        if delay > 60:
                            logger.error(f"Gemini quota exhausted. Upstream retryDelay is {delay}s (>60s). Failing fast.")
                            raise Exception("Gemini Daily Free Tier Quota Exhausted (429)")
                    except ValueError:
                        pass
                # Check body text for daily quota limit markers
                if "daily" in safe_text.lower() or "limit exceeded on free tier" in safe_text.lower() or "resource_exhausted" in safe_text.lower():
                    logger.error(f"Gemini Daily Free Tier Quota Limit Exceeded. Failing fast without retries.")
                    raise Exception("Gemini Daily Free Tier Quota Exhausted (429)")
                
                # Bounded transient retry for standard short rate limits
                if attempt < max_retries - 1:
                    delay = base_delay * (2 ** attempt) + random.uniform(0.1, 0.5)
                    logger.warning(f"Gemini rate limit 429. Retrying in {delay:.2f}s (Attempt {attempt+1}/{max_retries})")
                    time.sleep(delay)
                    continue

            # Retry transient 5xx server errors
            if status_code in (500, 502, 503, 504) and attempt < max_retries - 1:
                delay = base_delay * (2 ** attempt) + random.uniform(0.1, 0.5)
                logger.warning(f"Gemini transient error {status_code}. Retrying in {delay:.2f}s (Attempt {attempt+1}/{max_retries})")
                time.sleep(delay)
                continue
            
            # Non-retryable errors (e.g. 400 Bad Request, 401/403 Auth, 404 Model Not Found)
            raise Exception(f"Gemini API Error: {status_code}")
        except requests.exceptions.Timeout:
            logger.error(f"Gemini API Request Timeout after 20s (Attempt {attempt+1}/{max_retries})")
            if attempt < max_retries - 1:
                time.sleep(1.0)
                continue
            raise Exception("Gemini API Request Timed Out")
        except requests.exceptions.RequestException as e:
            logger.error(f"Gemini API Connection Error: {type(e).__name__}")
            raise Exception("Gemini API Connection Error")
    
    raise Exception("Gemini API Retries Exhausted")

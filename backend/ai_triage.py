import json
import os
import time
from dotenv import load_dotenv
from google import genai
from google.genai.errors import ServerError

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash"]


def analyze_complaint(raw_text: str) -> dict:
    prompt = f"""
    Analyze this civic complaint and return ONLY valid JSON with these keys:
    - "is_valid": boolean (false if spam, gibberish, personal/political feud, or ongoing court case)
    - "rejection_reason": string (empty if valid, short reason if false)
    - "is_vague": boolean (true if missing specific details, location clues, or clear issue)
    - "missing_prompt": string (what detail the citizen should add if vague)
    - "formal_summary": string (clear, objective civic complaint without legal jargon issues)
    - "department": string (e.g., Roads, Water Supply, Sanitation, Electricity, Traffic)
    - "severity": string (Low, Medium, High, or Critical)

    Complaint: "{raw_text}"
    """
    last_err = None
    for model_name in MODELS:
        for attempt in range(2):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                )
                cleaned = response.text.replace("```json", "").replace("```", "").strip()
                return json.loads(cleaned)
            except ServerError as err:
                last_err = err
                if err.code == 503:
                    time.sleep(1.5 * (attempt + 1))
                    continue
                raise
    raise last_err


if __name__ == "__main__":
    sample = "broken streetlight near bus stop for 3 days, super dark at night and unsafe"
    print(json.dumps(analyze_complaint(sample), indent=2))

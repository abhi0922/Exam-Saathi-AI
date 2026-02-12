"""
AI API wrappers (OpenAI/Groq), retries, and file/text processing.
"""
import os
import json
import re
import time
from typing import Optional, List, Dict, Any

# Optional: PyPDF2, pdfminer, pytesseract for PDF/image
try:
    import PyPDF2
    HAS_PYPDF2 = True
except ImportError:
    HAS_PYPDF2 = False

try:
    from openai import OpenAI
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

try:
    from groq import Groq
    HAS_GROQ = True
except ImportError:
    HAS_GROQ = False


def get_ai_client():
    """Use Groq if GROQ_API_KEY is set, else OpenAI."""
    if os.getenv("GROQ_API_KEY"):
        if HAS_GROQ:
            return ("groq", Groq(api_key=os.getenv("GROQ_API_KEY")))
    if os.getenv("OPENAI_API_KEY") and HAS_OPENAI:
        return ("openai", OpenAI(api_key=os.getenv("OPENAI_API_KEY")))
    return (None, None)


def is_ai_configured() -> bool:
    """Return True if an AI API key is set and the client can be used."""
    provider, client = get_ai_client()
    return client is not None


def extract_text_from_pdf(file_path: str) -> str:
    if not HAS_PYPDF2:
        return ""
    text = []
    with open(file_path, "rb") as f:
        reader = PyPDF2.PdfReader(f)
        for page in reader.pages:
            t = page.extract_text()
            if t:
                text.append(t)
    return "\n".join(text)


def extract_text_from_file(file_path: str, file_type: str) -> str:
    if file_type == "pdf" or (file_path or "").lower().endswith(".pdf"):
        return extract_text_from_pdf(file_path)
    if file_type == "text" or (file_path or "").lower().endswith(".txt"):
        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            return f.read()
    return ""


def summarize_with_ai(text: str, max_retries: int = 3) -> str:
    """Summarize long text using AI. Returns summary or original if API unavailable."""
    provider, client = get_ai_client()
    if not client or not text.strip():
        return text[:2000] if len(text) > 2000 else text

    prompt = """Summarize the following notes clearly and concisely. Keep key concepts, definitions, and facts. Output only the summary, no preamble.
---
Notes:
"""
    prompt += text[:12000]  # limit tokens

    for attempt in range(max_retries):
        try:
            if provider == "groq":
                r = client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.3,
                )
                return (r.choices[0].message.content or "").strip()
            if provider == "openai":
                r = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.3,
                )
                return (r.choices[0].message.content or "").strip()
        except Exception as e:
            if attempt == max_retries - 1:
                return f"[Summary unavailable: {str(e)}]. First 1500 chars: " + text[:1500]
            time.sleep(1 + attempt)
    return text[:1500]


GENERATE_QUESTIONS_SYSTEM = """You are an expert exam question generator. Generate questions in valid JSON only, no markdown or extra text.

For MCQ: include "content", "options" (array of 4 strings), "correct_answer" (exact option text or letter A/B/C/D), "difficulty" (easy/medium/hard), optional "explanation".
For Brief/Short: include "content", "correct_answer" (short model answer), "difficulty", optional "explanation".
For Descriptive: include "content", "correct_answer" (model answer or key points), "difficulty", optional "explanation".

Output a single JSON object with key "questions" containing an array of such objects. Each object must have: "type" ("mcq"|"brief"|"descriptive"), "content", "correct_answer", "options" (only for mcq), "difficulty", "explanation" (optional)."""


def generate_questions_with_ai(
    text: str,
    question_types: List[str],
    count_per_type: int = 2,
    max_retries: int = 3,
) -> List[Dict[str, Any]]:
    """Generate questions from text. question_types: e.g. ['mcq','brief','descriptive']."""
    provider, client = get_ai_client()
    if not client or not text.strip():
        return []

    types_str = ", ".join(question_types)
    user_prompt = f"""From the following content, generate exactly {count_per_type} questions of each type: {types_str}.
Total: {len(question_types) * count_per_type} questions.
Content:
---
{text[:8000]}
---
Respond with ONLY one JSON object: {{ "questions": [ ... ] }}. No markdown, no code block wrapper."""

    for attempt in range(max_retries):
        try:
            if provider == "groq":
                r = client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[
                        {"role": "system", "content": GENERATE_QUESTIONS_SYSTEM},
                        {"role": "user", "content": user_prompt},
                    ],
                    temperature=0.5,
                )
            else:
                r = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[
                        {"role": "system", "content": GENERATE_QUESTIONS_SYSTEM},
                        {"role": "user", "content": user_prompt},
                    ],
                    temperature=0.5,
                )
            raw = (r.choices[0].message.content or "").strip()
            # Strip markdown code block if present
            if raw.startswith("```"):
                raw = re.sub(r"^```(?:json)?\s*", "", raw)
                raw = re.sub(r"\s*```$", "", raw)
            data = json.loads(raw)
            return data.get("questions") or []
        except json.JSONDecodeError as e:
            if attempt == max_retries - 1:
                return []
            time.sleep(1 + attempt)
        except Exception as e:
            if attempt == max_retries - 1:
                return []
            time.sleep(1 + attempt)
    return []


SOLVE_QUESTION_SYSTEM = """You are a helpful tutor. Answer the given question clearly and accurately. For MCQs, state the correct option and brief explanation. For short/descriptive, give a concise but complete answer."""


def solve_question_with_ai(question_text: str, question_type: Optional[str] = None, max_retries: int = 2) -> str:
    """Return AI-generated answer for a single question."""
    provider, client = get_ai_client()
    if not client or not question_text.strip():
        return "No API configured or empty question."

    msg = f"Question type: {question_type or 'general'}\n\nQuestion:\n{question_text}"

    for attempt in range(max_retries):
        try:
            if provider == "groq":
                r = client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[
                        {"role": "system", "content": SOLVE_QUESTION_SYSTEM},
                        {"role": "user", "content": msg},
                    ],
                    temperature=0.3,
                )
            else:
                r = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[
                        {"role": "system", "content": SOLVE_QUESTION_SYSTEM},
                        {"role": "user", "content": msg},
                    ],
                    temperature=0.3,
                )
            return (r.choices[0].message.content or "").strip()
        except Exception as e:
            if attempt == max_retries - 1:
                return f"Error: {str(e)}"
            time.sleep(1)
    return "Unable to solve question."

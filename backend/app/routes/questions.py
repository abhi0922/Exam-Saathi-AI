"""
Generate questions from notes/text, solve user-entered questions.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

from app.database import get_db
from app.models import Question, Note
from app.utils import generate_questions_with_ai, solve_question_with_ai, is_ai_configured

router = APIRouter()


class GenerateQuestionsRequest(BaseModel):
    note_id: Optional[int] = None
    text: Optional[str] = None
    question_types: List[str] = ["mcq", "brief", "descriptive"]
    count_per_type: int = 2


class SolveQuestionRequest(BaseModel):
    question: str
    question_type: Optional[str] = None


@router.post("/generate-questions")
def generate_questions(
    body: GenerateQuestionsRequest,
    db: Session = Depends(get_db),
):
    """
    Generate MCQ/Brief/Descriptive questions from note_id or raw text.
    Saves questions to DB if note_id provided.
    """
    text = body.text
    if body.note_id and not text:
        note = db.query(Note).filter(Note.id == body.note_id).first()
        if not note:
            raise HTTPException(status_code=404, detail="Note not found")
        text = note.summary or note.content or ""
    if not (text and text.strip()):
        raise HTTPException(status_code=400, detail="Provide note_id or text")

    if not is_ai_configured():
        raise HTTPException(
            status_code=503,
            detail="AI API not configured. Set OPENAI_API_KEY or GROQ_API_KEY in the backend environment and restart the server.",
        )

    questions_data = generate_questions_with_ai(
        text,
        question_types=body.question_types,
        count_per_type=body.count_per_type,
    )

    if not questions_data:
        raise HTTPException(
            status_code=422,
            detail="No questions could be generated. Try longer text (e.g. a full paragraph or more) and ensure your API key is valid.",
        )

    saved = []
    for q in questions_data:
        qtype = (q.get("type") or "brief").lower()
        if qtype not in ("mcq", "brief", "descriptive"):
            qtype = "brief"
        content = q.get("content") or ""
        if not content:
            continue
        options = q.get("options") if qtype == "mcq" else None
        correct = q.get("correct_answer") or ""
        difficulty = (q.get("difficulty") or "medium").lower()
        if difficulty not in ("easy", "medium", "hard"):
            difficulty = "medium"
        explanation = q.get("explanation")

        obj = Question(
            note_id=body.note_id,
            type=qtype,
            content=content,
            options=options,
            correct_answer=correct,
            difficulty=difficulty,
            explanation=explanation,
        )
        db.add(obj)
        db.commit()
        db.refresh(obj)
        saved.append({
            "id": obj.id,
            "type": obj.type,
            "content": obj.content,
            "options": obj.options,
            "correct_answer": obj.correct_answer,
            "difficulty": obj.difficulty,
            "explanation": obj.explanation,
        })

    return {"questions": saved, "count": len(saved)}


@router.post("/solve-question")
def solve_question(body: SolveQuestionRequest):
    """Accept a user-entered question, return AI solution."""
    answer = solve_question_with_ai(
        body.question,
        question_type=body.question_type,
    )
    return {"question": body.question, "answer": answer}

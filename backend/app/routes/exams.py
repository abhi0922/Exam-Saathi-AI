"""
Create exams, submit exam, get performance.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

from app.database import get_db
from app.models import Exam, ExamQuestion, Question, Result, QuestionType, Difficulty

router = APIRouter()


class CreateExamRequest(BaseModel):
    title: str
    description: Optional[str] = None
    duration_minutes: int = 30
    user_id: Optional[int] = None
    question_ids: Optional[List[int]] = None
    topic_note_ids: Optional[List[int]] = None
    question_types: Optional[List[str]] = None
    difficulty: Optional[str] = None
    count: int = 10


class SubmitExamRequest(BaseModel):
    exam_id: int
    user_id: Optional[int] = None
    answers: dict  # question_id (int or str) -> user answer


@router.post("/create-exam")
def create_exam(
    body: CreateExamRequest,
    db: Session = Depends(get_db),
):
    """
    Create an exam. Either pass question_ids, or topic_note_ids + filters (types, difficulty, count).
    """
    query = db.query(Question)
    if body.question_ids:
        query = query.filter(Question.id.in_(body.question_ids))
        questions = query.all()
    else:
        if body.topic_note_ids:
            query = query.filter(Question.note_id.in_(body.topic_note_ids))
        if body.question_types:
            types = [QuestionType(t) for t in body.question_types if t in ("mcq", "brief", "descriptive")]
            if types:
                query = query.filter(Question.type.in_(types))
        if body.difficulty:
            try:
                diff = (body.difficulty or "").strip().lower()
                if diff in ("easy", "medium", "hard"):
                    query = query.filter(Question.difficulty == Difficulty(diff))
            except ValueError:
                pass
        questions = query.limit(body.count * 2).all()
        questions = questions[: body.count]

    if not questions:
        raise HTTPException(
            status_code=400,
            detail="No questions found. First generate questions in the Question Generation panel (paste text or select a note and click Generate Questions), then create an exam.",
        )

    exam = Exam(
        user_id=body.user_id,
        title=body.title,
        description=body.description,
        duration_minutes=body.duration_minutes,
    )
    db.add(exam)
    db.commit()
    db.refresh(exam)

    for i, q in enumerate(questions):
        eq = ExamQuestion(exam_id=exam.id, question_id=q.id, order_index=i, marks=1.0)
        db.add(eq)
    db.commit()

    return {
        "id": exam.id,
        "title": exam.title,
        "duration_minutes": exam.duration_minutes,
        "question_count": len(questions),
        "question_ids": [q.id for q in questions],
    }


@router.get("/exams")
def list_exams(user_id: Optional[int] = Query(None), db: Session = Depends(get_db)):
    """List exams (optionally by user_id)."""
    q = db.query(Exam).order_by(Exam.created_at.desc())
    if user_id is not None:
        q = q.filter(Exam.user_id == user_id)
    exams = q.limit(100).all()
    return [{"id": e.id, "title": e.title, "duration_minutes": e.duration_minutes} for e in exams]


@router.get("/exams/{exam_id}")
def get_exam(exam_id: int, db: Session = Depends(get_db)):
    """Get exam with all questions (for taking the exam)."""
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    eqs = db.query(ExamQuestion).filter(ExamQuestion.exam_id == exam_id).order_by(ExamQuestion.order_index).all()
    questions = []
    for eq in eqs:
        q = db.query(Question).filter(Question.id == eq.question_id).first()
        if q:
            # Don't send correct_answer to client for taking exam
            questions.append({
                "id": q.id,
                "type": q.type,
                "content": q.content,
                "options": q.options,
                "difficulty": q.difficulty,
                "marks": eq.marks,
            })
    return {
        "id": exam.id,
        "title": exam.title,
        "description": exam.description,
        "duration_minutes": exam.duration_minutes,
        "questions": questions,
    }


@router.post("/submit-exam")
def submit_exam(
    body: SubmitExamRequest,
    db: Session = Depends(get_db),
):
    """Score answers and store result."""
    exam = db.query(Exam).filter(Exam.id == body.exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    eqs = db.query(ExamQuestion).filter(ExamQuestion.exam_id == body.exam_id).all()
    total_marks = sum(eq.marks for eq in eqs)
    score = 0.0
    weak_areas = []

    for eq in eqs:
        q = db.query(Question).filter(Question.id == eq.question_id).first()
        if not q:
            continue
        user_ans = body.answers.get(str(q.id)) or body.answers.get(q.id)
        if user_ans is None:
            continue
        correct = (q.correct_answer or "").strip().lower()
        user = (str(user_ans).strip().lower() if user_ans else "")
        if correct and user:
            if q.type == QuestionType.MCQ:
                if user == correct or user == correct[0] or (len(correct) == 1 and user == correct):
                    score += eq.marks
                else:
                    weak_areas.append({"question_id": q.id, "topic": "mcq", "difficulty": q.difficulty})
            else:
                # Brief/Descriptive: simple keyword match or exact; in production use AI to grade
                if user == correct or correct in user:
                    score += eq.marks
                else:
                    weak_areas.append({"question_id": q.id, "topic": q.type, "difficulty": q.difficulty})

    result = Result(
        user_id=body.user_id,
        exam_id=body.exam_id,
        score=score,
        total_marks=total_marks,
        answers_json=body.answers,
        weak_areas=weak_areas,
    )
    db.add(result)
    db.commit()
    db.refresh(result)

    return {
        "result_id": result.id,
        "score": score,
        "total_marks": total_marks,
        "percentage": round(100 * score / total_marks, 1) if total_marks else 0,
        "weak_areas": weak_areas,
    }


@router.get("/get-performance")
def get_performance(
    user_id: Optional[int] = Query(None),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Return past results and weak areas for a user."""
    query = db.query(Result).order_by(Result.completed_at.desc())
    if user_id is not None:
        query = query.filter(Result.user_id == user_id)
    results = query.limit(limit).all()

    out = []
    for r in results:
        exam = db.query(Exam).filter(Exam.id == r.exam_id).first()
        out.append({
            "result_id": r.id,
            "exam_id": r.exam_id,
            "exam_title": exam.title if exam else None,
            "score": r.score,
            "total_marks": r.total_marks,
            "percentage": round(100 * r.score / r.total_marks, 1) if r.total_marks else 0,
            "completed_at": r.completed_at.isoformat() if r.completed_at else None,
            "weak_areas": r.weak_areas or [],
        })
    return {"results": out, "count": len(out)}

"""
Upload notes: PDF, text, or image. Process and return summary.
"""
import os
import uuid
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, Form, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Note
from app.utils import extract_text_from_file, summarize_with_ai

router = APIRouter()

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/upload-note")
def upload_note(
    file: UploadFile = File(...),
    title: str = Form(None),
    user_id: int = Form(None),
    db: Session = Depends(get_db),
):
    """
    Upload a note (PDF or text). Extracts text, summarizes with AI, stores in DB.
    Returns note id, summary, and extracted content snippet.
    """
    # Determine type
    fn = (file.filename or "").lower()
    if fn.endswith(".pdf"):
        file_type = "pdf"
    elif fn.endswith(".txt"):
        file_type = "text"
    elif any(fn.endswith(ext) for ext in [".jpg", ".jpeg", ".png", ".gif"]):
        file_type = "image"
    else:
        file_type = "text"

    # Save file
    ext = Path(fn).suffix or ".bin"
    safe_name = f"{uuid.uuid4().hex}{ext}"
    path = UPLOAD_DIR / safe_name
    content_bytes = file.file.read()
    with open(path, "wb") as f:
        f.write(content_bytes)

    # Extract text (PDF/text only; image would need OCR - placeholder)
    if file_type == "image":
        extracted = "[Image upload: OCR not configured. Add Tesseract for image text extraction.]"
    else:
        extracted = extract_text_from_file(str(path), file_type)
    if not extracted.strip():
        extracted = "[No text could be extracted from the file.]"

    # AI summary
    summary = summarize_with_ai(extracted)

    # Store in DB
    note = Note(
        user_id=user_id,
        title=title or file.filename or "Untitled",
        content=extracted[:50000],
        summary=summary,
        file_path=str(path),
        file_type=file_type,
    )
    db.add(note)
    db.commit()
    db.refresh(note)

    return {
        "id": note.id,
        "title": note.title,
        "summary": summary,
        "content_preview": extracted[:1500],
        "file_type": file_type,
    }


@router.get("/notes")
def list_notes(user_id: int = None, db: Session = Depends(get_db)):
    """List all notes (optionally by user_id)."""
    q = db.query(Note).order_by(Note.created_at.desc())
    if user_id is not None:
        q = q.filter(Note.user_id == user_id)
    notes = q.limit(100).all()
    return [{"id": n.id, "title": n.title, "summary": (n.summary or "")[:300], "file_type": n.file_type} for n in notes]

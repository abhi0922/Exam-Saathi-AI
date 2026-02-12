"""
AI Exam Generator - FastAPI backend.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db, get_db
from app.routes import upload, questions, exams

app = FastAPI(
    title="AI Exam Generator API",
    description="Upload notes, generate questions, create exams, track performance.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    init_db()


app.include_router(upload.router, prefix="/api", tags=["Upload"])
app.include_router(questions.router, prefix="/api", tags=["Questions"])
app.include_router(exams.router, prefix="/api", tags=["Exams"])


@app.get("/")
def root():
    return {"message": "AI Exam Generator API", "docs": "/docs"}

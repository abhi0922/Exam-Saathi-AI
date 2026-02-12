"""
SQLAlchemy models: Users, Notes, Questions, Exams, Results.
"""
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey, Enum as SQLEnum, JSON, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

from app.database import Base


class QuestionType(str, enum.Enum):
    MCQ = "mcq"
    BRIEF = "brief"
    DESCRIPTIVE = "descriptive"


class Difficulty(str, enum.Enum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    notes = relationship("Note", back_populates="user")
    exams = relationship("Exam", back_populates="user", foreign_keys="Exam.user_id")
    results = relationship("Result", back_populates="user")


class Note(Base):
    __tablename__ = "notes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String(500), nullable=False)
    content = Column(Text, nullable=True)  # extracted text
    summary = Column(Text, nullable=True)   # AI summary
    file_path = Column(String(1000), nullable=True)
    file_type = Column(String(50), nullable=True)  # pdf, text, image
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notes")
    questions = relationship("Question", back_populates="note")


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    note_id = Column(Integer, ForeignKey("notes.id"), nullable=True)
    type = Column(SQLEnum(QuestionType), nullable=False)
    content = Column(Text, nullable=False)
    options = Column(JSON, nullable=True)   # for MCQ: ["A", "B", "C", "D"]
    correct_answer = Column(Text, nullable=True)
    difficulty = Column(SQLEnum(Difficulty), nullable=True)
    hint = Column(Text, nullable=True)
    explanation = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    note = relationship("Note", back_populates="questions")
    exam_questions = relationship("ExamQuestion", back_populates="question")


class Exam(Base):
    __tablename__ = "exams"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    duration_minutes = Column(Integer, default=30)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="exams", foreign_keys=[user_id])
    exam_questions = relationship("ExamQuestion", back_populates="exam", cascade="all, delete-orphan")
    results = relationship("Result", back_populates="exam")


class ExamQuestion(Base):
    """Links exams to questions with optional order and marks."""
    __tablename__ = "exam_questions"

    id = Column(Integer, primary_key=True, index=True)
    exam_id = Column(Integer, ForeignKey("exams.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    order_index = Column(Integer, default=0)
    marks = Column(Float, default=1.0)

    exam = relationship("Exam", back_populates="exam_questions")
    question = relationship("Question", back_populates="exam_questions")


class Result(Base):
    __tablename__ = "results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    exam_id = Column(Integer, ForeignKey("exams.id"), nullable=False)
    score = Column(Float, nullable=False)
    total_marks = Column(Float, nullable=False)
    answers_json = Column(JSON, nullable=True)  # { question_id: user_answer }
    weak_areas = Column(JSON, nullable=True)   # list of topic/difficulty
    completed_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="results")
    exam = relationship("Exam", back_populates="results")

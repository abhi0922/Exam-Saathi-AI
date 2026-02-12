/**
 * API client for AI Exam Generator backend.
 * Base URL: Vite env VITE_API_URL or http://localhost:8000
 */
import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
  timeout: 120000,
});

// --- Upload ---
export async function uploadNote(file, title = null, userId = null) {
  const formData = new FormData();
  formData.append("file", file);
  if (title) formData.append("title", title);
  if (userId != null) formData.append("user_id", String(userId));
  const { data } = await api.post("/upload-note", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function listNotes(userId = null) {
  const params = userId != null ? { user_id: userId } : {};
  const { data } = await api.get("/notes", { params });
  return data;
}

// --- Questions ---
export async function generateQuestions({ noteId, text, questionTypes = ["mcq", "brief", "descriptive"], countPerType = 2 }) {
  const { data } = await api.post("/generate-questions", {
    note_id: noteId ?? undefined,
    text: text || undefined,
    question_types: questionTypes,
    count_per_type: countPerType,
  });
  return data;
}

export async function solveQuestion(question, questionType = null) {
  const { data } = await api.post("/solve-question", { question, question_type: questionType });
  return data;
}

// --- Exams ---
export async function createExam({ title, description, durationMinutes = 30, userId, questionIds, topicNoteIds, questionTypes, difficulty, count = 10 }) {
  const { data } = await api.post("/create-exam", {
    title,
    description: description ?? undefined,
    duration_minutes: durationMinutes,
    user_id: userId ?? undefined,
    question_ids: questionIds ?? undefined,
    topic_note_ids: topicNoteIds ?? undefined,
    question_types: questionTypes ?? undefined,
    difficulty: difficulty ?? undefined,
    count,
  });
  return data;
}

export async function listExams(userId = null) {
  const params = userId != null ? { user_id: userId } : {};
  const { data } = await api.get("/exams", { params });
  return data;
}

export async function getExam(examId) {
  const { data } = await api.get(`/exams/${examId}`);
  return data;
}

export async function submitExam(examId, answers, userId = null) {
  const { data } = await api.post("/submit-exam", {
    exam_id: examId,
    user_id: userId ?? undefined,
    answers,
  });
  return data;
}

export async function getPerformance(userId = null, limit = 20) {
  const params = { limit };
  if (userId != null) params.user_id = userId;
  const { data } = await api.get("/get-performance", { params });
  return data;
}

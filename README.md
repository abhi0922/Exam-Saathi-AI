# AI Exam Generator

Full-stack platform to upload notes (PDF/text), generate questions (MCQ, Brief, Descriptive), create exams, take quizzes, and track performance. Uses OpenAI or Groq for summarization and question generation.

## Tech Stack

- **Backend:** FastAPI, SQLAlchemy, SQLite (or PostgreSQL)
- **Frontend:** React (Vite), Tailwind CSS, Axios
- **AI:** OpenAI GPT or Groq API

## Project Structure

```
AI-EXAM-PREP/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app, CORS, routes
│   │   ├── database.py      # SQLite/Postgres session
│   │   ├── models.py        # Users, Notes, Questions, Exams, Results
│   │   ├── utils.py         # AI calls (summarize, generate questions, solve)
│   │   └── routes/
│   │       ├── upload.py    # POST /upload-note, GET /notes
│   │       ├── questions.py # POST /generate-questions, POST /solve-question
│   │       └── exams.py     # POST /create-exam, GET /exams, GET /exams/:id, POST /submit-exam, GET /get-performance
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── api/api.js       # Axios API client
│       ├── components/      # UploadNote, QuestionGenerator, ExamBuilder, Quiz, PerformanceTracker, SolveQuestion
│       ├── pages/           # Home, ExamPage, QuizPage, PerformancePage
│       └── App.jsx
└── README.md
```

## Run Backend

1. Create a virtualenv and install dependencies:

```bash
cd backend
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

2. **Set an AI API key (required for question generation and solve):**

   - **OpenAI:** `export OPENAI_API_KEY=sk-...`
   - **Groq:** `export GROQ_API_KEY=gsk_...`

   Without either key, "Generate Questions" and "Solve a Question" will return a clear error asking you to set one and restart the backend.

3. Start the server:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API docs: http://localhost:8000/docs

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Default dev server: http://localhost:5173. Set `VITE_API_URL=http://localhost:8000/api` if your API is elsewhere.

## Connecting Frontend and Backend

- Frontend uses `src/api/api.js` (Axios) with base URL `VITE_API_URL` or `http://localhost:8000/api`.
- File uploads use `FormData` in `uploadNote()`.
- All exam/quiz and performance data come from the FastAPI endpoints.

## Sample JSON Output (Generated Questions)

Example response from `POST /api/generate-questions` for a note about "Photosynthesis":

```json
{
  "questions": [
    {
      "id": 1,
      "type": "mcq",
      "content": "What is the primary pigment responsible for absorbing light in photosynthesis?",
      "options": ["Chlorophyll", "Carotene", "Xanthophyll", "Anthocyanin"],
      "correct_answer": "Chlorophyll",
      "difficulty": "easy",
      "explanation": "Chlorophyll is the main pigment in chloroplasts that captures light energy."
    },
    {
      "id": 2,
      "type": "brief",
      "content": "In which organelle does photosynthesis occur?",
      "correct_answer": "Chloroplast",
      "difficulty": "easy",
      "explanation": "Chloroplasts contain chlorophyll and the light-dependent and light-independent reactions."
    },
    {
      "id": 3,
      "type": "descriptive",
      "content": "Explain the role of the Calvin cycle in photosynthesis.",
      "correct_answer": "The Calvin cycle fixes CO2 into organic molecules using ATP and NADPH from the light reactions.",
      "difficulty": "medium",
      "explanation": "It occurs in the stroma and produces glucose and other sugars."
    }
  ],
  "count": 3
}
```

## Optional: PDF/Image and Export

- **Image OCR:** Install Tesseract and use `pytesseract` in `utils.py` for image uploads.
- **Export to PDF/Word:** Add a backend route that builds a document from an exam (e.g. with `python-docx` or `reportlab`) and a frontend "Export" button that downloads it.

## Environment Variables

| Variable         | Description                    |
|------------------|--------------------------------|
| `OPENAI_API_KEY` | OpenAI API key (optional)      |
| `GROQ_API_KEY`   | Groq API key (optional)        |
| `DATABASE_URL`   | Default: `sqlite:///./ai_exam_generator.db` |
| `UPLOAD_DIR`     | Default: `./uploads`          |
| `VITE_API_URL`   | Frontend: API base URL         |

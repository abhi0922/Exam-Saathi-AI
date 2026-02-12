import { Link } from "react-router-dom";
import { listExams } from "../api/api";
import { useState, useEffect } from "react";

export default function QuizPage() {
  const [exams, setExams] = useState([]);

  useEffect(() => {
    listExams().then(setExams).catch(() => setExams([]));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <Link to="/" className="text-primary-600 hover:underline text-sm mb-4 inline-block">← Back to Home</Link>
        <h1 className="text-xl font-semibold text-slate-800 mb-4">Choose an exam</h1>
        {exams.length === 0 ? (
          <p className="text-slate-600">No exams yet. Create one from the Exam Builder on the home page.</p>
        ) : (
          <ul className="space-y-2">
            {exams.map((e) => (
              <li key={e.id}>
                <Link
                  to={`/exam/${e.id}`}
                  className="block rounded-lg bg-white p-4 shadow-sm border border-slate-200 hover:border-primary-500"
                >
                  {e.title} <span className="text-slate-500 text-sm">({e.duration_minutes} min)</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

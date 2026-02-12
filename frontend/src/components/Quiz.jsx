import { useState, useEffect } from "react";
import { getExam, submitExam } from "../api/api";

export default function Quiz({ examId, onSubmitted }) {
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    getExam(examId)
      .then((data) => {
        setExam(data);
        setTimeLeft((data.duration_minutes || 30) * 60);
      })
      .catch((err) => setError(err.response?.data?.detail || err.message || "Failed to load exam"))
      .finally(() => setLoading(false));
  }, [examId]);

  useEffect(() => {
    if (timeLeft == null || timeLeft <= 0) return;
    const t = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(t);
  }, [timeLeft]);

  const questions = exam?.questions || [];
  const current = questions[currentIndex];

  const setAnswer = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [String(questionId)]: value }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const data = await submitExam(examId, answers);
      setResult(data);
      onSubmitted?.(data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Submit failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-6 text-slate-600">Loading exam…</div>;
  if (error && !exam) return <div className="p-6 text-red-600">{error}</div>;
  if (result) {
    return (
      <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 max-w-lg mx-auto">
        <h2 className="text-lg font-semibold text-slate-800">Result</h2>
        <p className="mt-2 text-2xl font-bold text-primary-600">{result.percentage}%</p>
        <p className="text-slate-600">Score: {result.score} / {result.total_marks}</p>
        {result.weak_areas?.length > 0 && (
          <p className="mt-2 text-sm text-slate-600">Weak areas: {result.weak_areas.length} questions to review.</p>
        )}
        {onSubmitted && <p className="mt-4 text-sm text-slate-500">You can close this or take another exam.</p>}
      </div>
    );
  }

  const m = Math.floor((timeLeft || 0) / 60);
  const s = (timeLeft || 0) % 60;
  const timeStr = `${m}:${s.toString().padStart(2, "0")}`;

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-slate-800">{exam?.title}</h2>
        <span className="text-sm font-mono text-slate-600">Time: {timeStr}</span>
      </div>
      <p className="text-slate-600 text-sm mb-4">
        Question {currentIndex + 1} of {questions.length}
      </p>
      {current && (
        <div className="space-y-4">
          <p className="font-medium text-slate-800">{current.content}</p>
          {current.type === "mcq" && current.options?.length && (
            <ul className="space-y-2">
              {current.options.map((opt, i) => (
                <li key={i}>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name={`q-${current.id}`}
                      checked={answers[String(current.id)] === opt}
                      onChange={() => setAnswer(current.id, opt)}
                      className="text-primary-500"
                    />
                    <span className="text-slate-700">{opt}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {(current.type === "brief" || current.type === "descriptive") && (
            <textarea
              value={answers[String(current.id)] || ""}
              onChange={(e) => setAnswer(current.id, e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
              placeholder="Your answer…"
            />
          )}
        </div>
      )}
      <div className="flex justify-between mt-6">
        <button
          type="button"
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          disabled={currentIndex === 0}
          className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700 disabled:opacity-50"
        >
          Previous
        </button>
        {currentIndex < questions.length - 1 ? (
          <button
            type="button"
            onClick={() => setCurrentIndex((i) => i + 1)}
            className="rounded-lg bg-primary-500 px-4 py-2 text-white"
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded-lg bg-green-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {submitting ? "Submitting…" : "Submit Exam"}
          </button>
        )}
      </div>
    </div>
  );
}

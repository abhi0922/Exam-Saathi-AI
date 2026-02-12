import { useState } from "react";
import { solveQuestion } from "../api/api";

export default function SolveQuestion() {
  const [question, setQuestion] = useState("");
  const [questionType, setQuestionType] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  const handleSolve = async (e) => {
    e.preventDefault();
    if (!question.trim()) {
      setError("Enter a question.");
      return;
    }
    setError("");
    setAnswer("");
    setLoading(true);
    try {
      const data = await solveQuestion(question.trim(), questionType || undefined);
      setAnswer(data.answer || "");
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Failed to solve.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Solve a Question</h2>
      <form onSubmit={handleSolve} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Type (optional)</label>
          <select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
          >
            <option value="">Any</option>
            <option value="mcq">MCQ</option>
            <option value="brief">Brief</option>
            <option value="descriptive">Descriptive</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Your question</label>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={4}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
            placeholder="Paste or type a question…"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-primary-500 px-4 py-2.5 font-medium text-white hover:bg-primary-600 disabled:opacity-50"
        >
          {loading ? "Solving…" : "Get AI Answer"}
        </button>
      </form>
      {answer && (
        <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-medium text-slate-800">Answer</p>
          <p className="mt-1 whitespace-pre-wrap">{answer}</p>
        </div>
      )}
    </div>
  );
}

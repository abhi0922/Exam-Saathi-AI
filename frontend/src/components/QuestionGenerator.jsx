import { useState, useEffect } from "react";
import { listNotes, generateQuestions } from "../api/api";

const TYPES = [
  { id: "mcq", label: "MCQ" },
  { id: "brief", label: "Brief / Short Answer" },
  { id: "descriptive", label: "Descriptive" },
];

export default function QuestionGenerator({ onGenerated }) {
  const [notes, setNotes] = useState([]);
  const [noteId, setNoteId] = useState("");
  const [text, setText] = useState("");
  const [selectedTypes, setSelectedTypes] = useState(["mcq", "brief", "descriptive"]);
  const [countPerType, setCountPerType] = useState(2);
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    listNotes().then(setNotes).catch(() => setNotes([]));
  }, []);

  const toggleType = (id) => {
    setSelectedTypes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const getErrorMessage = (err) => {
    const detail = err.response?.data?.detail;
    if (Array.isArray(detail)) return detail[0]?.msg || detail[0] || "Generation failed.";
    if (typeof detail === "string") return detail;
    return err.message || "Generation failed.";
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!noteId && !text.trim()) {
      setError("Select a note or enter text.");
      return;
    }
    setError("");
    setQuestions([]);
    setLoading(true);
    try {
      const data = await generateQuestions({
        noteId: noteId ? Number(noteId) : undefined,
        text: text.trim() || undefined,
        questionTypes: selectedTypes,
        countPerType,
      });
      const list = data.questions || [];
      setQuestions(list);
      onGenerated?.(list);
      if (list.length === 0) {
        setError("No questions were generated. Try longer text (e.g. a full paragraph) and ensure OPENAI_API_KEY or GROQ_API_KEY is set in the backend.");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Generate Questions</h2>
      <form onSubmit={handleGenerate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">From note</label>
          <select
            value={noteId}
            onChange={(e) => setNoteId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
          >
            <option value="">— Or paste text below —</option>
            {notes.map((n) => (
              <option key={n.id} value={n.id}>{n.title}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Or paste text</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
            placeholder="Paste your content here…"
          />
        </div>
        <div>
          <span className="block text-sm font-medium text-slate-600 mb-2">Question types</span>
          <div className="flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <label key={t.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedTypes.includes(t.id)}
                  onChange={() => toggleType(t.id)}
                  className="rounded border-slate-300 text-primary-500"
                />
                <span className="text-sm text-slate-700">{t.label}</span>
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Count per type</label>
          <input
            type="number"
            min={1}
            max={10}
            value={countPerType}
            onChange={(e) => setCountPerType(Number(e.target.value) || 1)}
            className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
          />
        </div>
        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded border border-red-200">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-primary-500 px-4 py-2.5 font-medium text-white hover:bg-primary-600 disabled:opacity-50"
        >
          {loading ? "Generating…" : "Generate Questions"}
        </button>
      </form>
      {questions.length > 0 && (
        <div className="mt-4 space-y-3">
          <p className="font-medium text-slate-800">Generated ({questions.length})</p>
          {questions.map((q, i) => (
            <div key={q.id || i} className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
              <span className="text-primary-600 font-medium">{q.type}</span>
              <p className="mt-1">{q.content}</p>
              {q.options && (
                <ul className="mt-1 list-disc list-inside">{q.options.map((o, j) => <li key={j}>{o}</li>)}</ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

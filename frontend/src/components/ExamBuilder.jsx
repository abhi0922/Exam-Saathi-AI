import { useState, useEffect } from "react";
import { listNotes, listExams, createExam } from "../api/api";
import { Link } from "react-router-dom";

export default function ExamBuilder() {
  const [notes, setNotes] = useState([]);
  const [exams, setExams] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [topicNoteIds, setTopicNoteIds] = useState([]);
  const [questionTypes, setQuestionTypes] = useState(["mcq", "brief", "descriptive"]);
  const [difficulty, setDifficulty] = useState("");
  const [count, setCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    listNotes().then(setNotes).catch(() => setNotes([]));
    listExams().then(setExams).catch(() => setExams([]));
  }, []);

  const toggleNote = (id) => {
    setTopicNoteIds((prev) =>
      prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Enter exam title.");
      return;
    }
    setError("");
    setCreated(null);
    setLoading(true);
    try {
      const data = await createExam({
        title: title.trim(),
        description: description.trim() || undefined,
        durationMinutes,
        topicNoteIds: topicNoteIds.length ? topicNoteIds : undefined,
        questionTypes: questionTypes.length ? questionTypes : undefined,
        difficulty: difficulty || undefined,
        count,
      });
      setCreated(data);
      setExams((prev) => [{ id: data.id, title: data.title, duration_minutes: data.duration_minutes }, ...prev]);
    } catch (err) {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail) ? detail[0]?.msg || detail[0] : typeof detail === "string" ? detail : err.message || "Create failed.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Exam Builder</h2>
      <form onSubmit={handleCreate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
            placeholder="e.g. Biology Chapter 1 Quiz"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Description (optional)</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Duration (min)</label>
            <input
              type="number"
              min={5}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value) || 30)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Number of questions</label>
            <input
              type="number"
              min={1}
              value={count}
              onChange={(e) => setCount(Number(e.target.value) || 10)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
            />
          </div>
        </div>
        <div>
          <span className="block text-sm font-medium text-slate-600 mb-1">Topics (notes)</span>
          <div className="flex flex-wrap gap-2">
            {notes.map((n) => (
              <label key={n.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={topicNoteIds.includes(n.id)}
                  onChange={() => toggleNote(n.id)}
                  className="rounded border-slate-300 text-primary-500"
                />
                <span className="text-sm text-slate-700">{n.title}</span>
              </label>
            ))}
            {notes.length === 0 && <span className="text-slate-500 text-sm">Upload notes first.</span>}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Difficulty</label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800"
          >
            <option value="">Any</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded border border-red-200">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-primary-500 px-4 py-2.5 font-medium text-white hover:bg-primary-600 disabled:opacity-50"
        >
          {loading ? "Creating…" : "Create Exam"}
        </button>
      </form>
      {created && (
        <div className="mt-4 p-3 rounded-lg bg-green-50 text-green-800 text-sm">
          Exam created. <Link to={`/exam/${created.id}`} className="underline font-medium">Take exam →</Link>
        </div>
      )}
      {exams.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-medium text-slate-700 mb-2">Your exams</p>
          <ul className="space-y-1">
            {exams.map((e) => (
              <li key={e.id}>
                <Link to={`/exam/${e.id}`} className="text-primary-600 hover:underline">{e.title}</Link>
                <span className="text-slate-500 text-sm ml-2">{e.duration_minutes} min</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

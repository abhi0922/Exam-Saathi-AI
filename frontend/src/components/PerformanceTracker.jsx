import { useState, useEffect } from "react";
import { getPerformance } from "../api/api";
import { Link } from "react-router-dom";

export default function PerformanceTracker() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getPerformance(undefined, 30)
      .then((data) => setResults(data.results || []))
      .catch((err) => setError(err.response?.data?.detail || err.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6 text-slate-600">Loading performance…</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Performance</h2>
      {results.length === 0 ? (
        <p className="text-slate-600">No results yet. Take an exam to see your scores here.</p>
      ) : (
        <ul className="space-y-3">
          {results.map((r) => (
            <li key={r.result_id} className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
              <div>
                <Link to={`/exam/${r.exam_id}`} className="font-medium text-slate-800 hover:text-primary-600">
                  {r.exam_title}
                </Link>
                <p className="text-xs text-slate-500">
                  {r.completed_at ? new Date(r.completed_at).toLocaleString() : ""}
                </p>
              </div>
              <div className="text-right">
                <span className="font-semibold text-primary-600">{r.percentage}%</span>
                <p className="text-xs text-slate-500">{r.score} / {r.total_marks}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

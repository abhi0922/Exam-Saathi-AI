import { useState } from "react";
import { uploadNote } from "../api/api";

export default function UploadNote({ onUploaded }) {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a file (PDF or text).");
      return;
    }
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const data = await uploadNote(file, title || undefined);
      setResult(data);
      onUploaded?.(data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Upload Note</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Title (optional)</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="My notes"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">File (PDF or .txt)</label>
          <input
            type="file"
            accept=".pdf,.txt"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-500 file:text-white file:font-medium"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-primary-500 px-4 py-2.5 font-medium text-white hover:bg-primary-600 disabled:opacity-50"
        >
          {loading ? "Uploading & summarizing…" : "Upload & Summarize"}
        </button>
      </form>
      {result && (
        <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-medium text-slate-800">Summary</p>
          <p className="mt-1 whitespace-pre-wrap">{result.summary}</p>
          {result.content_preview && (
            <p className="mt-2 text-slate-500 border-t border-slate-200 pt-2">
              Preview: {result.content_preview.slice(0, 200)}…
            </p>
          )}
        </div>
      )}
    </div>
  );
}

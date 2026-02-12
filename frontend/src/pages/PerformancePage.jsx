import { Link } from "react-router-dom";
import PerformanceTracker from "../components/PerformanceTracker";

export default function PerformancePage() {
  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <Link to="/" className="text-primary-600 hover:underline text-sm mb-4 inline-block">← Back to Home</Link>
        <PerformanceTracker />
      </div>
    </div>
  );
}

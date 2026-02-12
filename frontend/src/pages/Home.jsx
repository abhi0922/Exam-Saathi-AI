import { Link } from "react-router-dom";
import UploadNote from "../components/UploadNote";
import QuestionGenerator from "../components/QuestionGenerator";
import SolveQuestion from "../components/SolveQuestion";
import ExamBuilder from "../components/ExamBuilder";
import PerformanceTracker from "../components/PerformanceTracker";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-800">AI Exam Generator</h1>
          <nav className="flex gap-4">
            <Link to="/" className="text-slate-600 hover:text-primary-600">Home</Link>
            <Link to="/performance" className="text-slate-600 hover:text-primary-600">Performance</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <section className="mb-8">
          <p className="text-slate-600 max-w-2xl">
            Upload notes (PDF/text), generate MCQs and short/descriptive questions, build exams, and track your progress.
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <UploadNote />
          <QuestionGenerator />
          <SolveQuestion />
          <ExamBuilder />
        </div>

        <section className="mt-8">
          <PerformanceTracker />
        </section>
      </main>
    </div>
  );
}

import { useParams, Link } from "react-router-dom";
import Quiz from "../components/Quiz";

export default function ExamPage() {
  const { examId } = useParams();

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <Link to="/" className="text-primary-600 hover:underline text-sm mb-4 inline-block">← Back to Home</Link>
        <Quiz examId={Number(examId)} />
      </div>
    </div>
  );
}

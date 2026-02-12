import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import ExamPage from "./pages/ExamPage";
import QuizPage from "./pages/QuizPage";
import PerformancePage from "./pages/PerformancePage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/exam/:examId" element={<ExamPage />} />
      <Route path="/quiz" element={<QuizPage />} />
      <Route path="/performance" element={<PerformancePage />} />
    </Routes>
  );
}

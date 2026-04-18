import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useInterview } from "../context/InterviewContext";

const ResultPage = () => {
  const navigate = useNavigate();
  const { questions, currentIndex, feedbacks, setCurrentIndex, resetInterviewSession } =
    useInterview();

  const feedback = feedbacks[currentIndex];
  const isLast = currentIndex >= questions.length - 1;

  useEffect(() => {
    if (!questions.length) navigate("/");
    else if (!feedback) navigate("/interview");
  }, [questions.length, feedback, navigate]);

  if (!questions.length || !feedback) return null;

  const handleNext = () => {
    if (isLast) {
      navigate("/dashboard");
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    navigate("/interview");
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white px-5 py-8">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-[#050b18]/80 p-6">
        <p className="text-sm text-slate-400">
          Feedback for Question {currentIndex + 1} of {questions.length}
        </p>

        <h2 className="mt-4 text-2xl font-bold">Score: {feedback.score}/10</h2>
        <p className="mt-3 text-slate-200"><strong>Verdict:</strong> {feedback.verdict}</p>
        <p className="mt-3 text-slate-300"><strong>Strengths:</strong> {feedback.strengths}</p>
        <p className="mt-3 text-slate-300"><strong>Improve:</strong> {feedback.improve}</p>
        <p className="mt-3 text-slate-300">
          <strong>Ideal Answer Summary:</strong> {feedback.idealAnswerSummary}
        </p>

        <button
          onClick={handleNext}
          className="mt-6 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-3 font-semibold text-slate-950"
        >
          {isLast ? "Finish Interview" : "Next Question"}
        </button>
      </div>
    </div>
  );
};

export default ResultPage;
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useInterview } from "../context/InterviewContext";
import { auth, db } from "../services/firebase";

function getBand(score) {
  if (score >= 8) return "Excellent";
  if (score >= 6) return "Good";
  if (score >= 4) return "Average";
  return "Poor";
}

function getPerformanceLabel(avg) {
  if (avg >= 8) return "Excellent";
  if (avg >= 6) return "Good";
  if (avg >= 4) return "Average";
  return "Needs Improvement";
}

const DashboardPage = () => {
  const navigate = useNavigate();
  const {
    role,
    difficulty,
    questions,
    answers,
    feedbacks,
    resetInterviewSession,
  } = useInterview();

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const completed = useMemo(() => {
    return feedbacks
      .map((fb, i) => {
        if (!fb) return null;
        return {
          index: i,
          question: questions[i] || "",
          answer: answers[i] || "",
          feedback: fb,
          score: Number(fb.score) || 0,
        };
      })
      .filter(Boolean);
  }, [feedbacks, questions, answers]);

  useEffect(() => {
    if (!questions.length) {
      navigate("/");
      return;
    }
    if (completed.length < questions.length) {
      navigate("/interview");
    }
  }, [questions.length, completed.length, navigate]);

  if (!questions.length || completed.length < questions.length) return null;

  const total = completed.length;
  const totalScore = completed.reduce((sum, item) => sum + item.score, 0);
  const avg = total ? totalScore / total : 0;
  const averageScore = Number(avg.toFixed(1));

  const counts = completed.reduce(
    (acc, item) => {
      const band = getBand(item.score);
      acc[band] += 1;
      return acc;
    },
    { Excellent: 0, Good: 0, Average: 0, Poor: 0 }
  );

  const sorted = [...completed].sort((a, b) => b.score - a.score);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];

  const performance = getPerformanceLabel(averageScore);
  const focusTip =
    worst?.feedback?.improve || "answer structure and depth";

  const handleSaveSession = async () => {
    setSaveError("");
    setSaveMessage("");

    const user = auth.currentUser;
    if (!user) {
      setSaveError("Please login with Google before saving.");
      return;
    }

    const payload = {
      userId: user.uid,
      role,
      difficulty,
      totalQuestions: questions.length,
      averageScore,
      counts,
      bestQuestion: {
        index: best.index,
        question: best.question,
        score: best.score,
      },
      worstQuestion: {
        index: worst.index,
        question: worst.question,
        score: worst.score,
      },
      questions,
      answers,
      feedbacks,
      createdAt: serverTimestamp(),
    };

    try {
      setSaving(true);
      await addDoc(collection(db, "users", user.uid, "sessions"), payload);
      setSaveMessage("Session saved successfully.");
    } catch (error) {
      setSaveError(error.message || "Failed to save session.");
    } finally {
      setSaving(false);
    }
  };

  const handleStartNew = () => {
    resetInterviewSession();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white px-5 py-8">
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-800 bg-[#050b18]/80 p-6">
        <h1 className="text-2xl md:text-3xl font-bold">Interview Dashboard</h1>

        <div className="mt-5 rounded-xl border border-slate-700 bg-slate-900/40 p-4">
          <p className="text-lg md:text-xl font-semibold">
            You scored {averageScore}/10 - {performance} performance!
          </p>
          <p className="mt-2 text-slate-300">
            Focus on improving: {focusTip}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-700 p-4">
            <p className="text-slate-400 text-sm">Excellent</p>
            <p className="text-xl font-bold">{counts.Excellent}</p>
          </div>
          <div className="rounded-xl border border-slate-700 p-4">
            <p className="text-slate-400 text-sm">Good</p>
            <p className="text-xl font-bold">{counts.Good}</p>
          </div>
          <div className="rounded-xl border border-slate-700 p-4">
            <p className="text-slate-400 text-sm">Average</p>
            <p className="text-xl font-bold">{counts.Average}</p>
          </div>
          <div className="rounded-xl border border-slate-700 p-4">
            <p className="text-slate-400 text-sm">Poor</p>
            <p className="text-xl font-bold">{counts.Poor}</p>
          </div>
        </div>

        <div className="mt-6 grid md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-emerald-700/50 bg-emerald-900/10 p-4">
            <p className="text-emerald-300 font-semibold">
              Best Question (Q{best.index + 1}) - {best.score}/10
            </p>
            <p className="mt-2 text-slate-300">{best.question}</p>
          </div>

          <div className="rounded-xl border border-rose-700/50 bg-rose-900/10 p-4">
            <p className="text-rose-300 font-semibold">
              Needs Work (Q{worst.index + 1}) - {worst.score}/10
            </p>
            <p className="mt-2 text-slate-300">{worst.question}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={handleSaveSession}
            disabled={saving}
            className="rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-3 font-semibold text-slate-950 disabled:opacity-70"
          >
            {saving ? "Saving..." : "Save Session"}
          </button>

          <button
            onClick={handleStartNew}
            className="rounded-xl bg-slate-800 px-5 py-3 font-semibold text-slate-100"
          >
            Start New Interview
          </button>
        </div>

        {saveMessage && <p className="mt-3 text-emerald-400 text-sm">{saveMessage}</p>}
        {saveError && <p className="mt-3 text-red-400 text-sm">{saveError}</p>}
      </div>
    </div>
  );
};

export default DashboardPage;
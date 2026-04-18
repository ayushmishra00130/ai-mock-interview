import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useInterview } from "../context/InterviewContext";
import { useState } from "react";
import { generateInterviewQuestions } from "../services/gemini";

const roles = [
  { label: "Frontend", value: "Frontend" },
  { label: "Backend", value: "Backend" },
  { label: "Full Stack", value: "Full Stack" },
  { label: "DSA", value: "DSA" },
  { label: "HR", value: "HR" },
];

const levels = [
  { label: "Easy", value: "easy", hint: "Fundamentals & basics" },
  { label: "Medium", value: "medium", hint: "Applied concepts" },
  { label: "Hard", value: "hard", hint: "Advanced & system design" },
];

function cardClass(active) {
  const base =
    "rounded-2xl border px-6 py-5 transition-all duration-200 text-center";
  const off =
    "border-slate-800 bg-slate-900/40 text-slate-300 hover:border-cyan-700";
  const on =
    "border-cyan-400 bg-cyan-500/10 text-cyan-300 shadow-[0_0_28px_rgba(34,211,238,0.18)]";
  return base + " " + (active ? on : off);
}

const HomePage = () => {

    const [loadingQuestions , setLoadingQuestions] = useState(false);
    const [homeError , setHomeError] = useState("");

    const {
        role,
        setRole,
        difficulty,
        setDifficulty,
        resetInterviewSession,
        setQuestions,
        setCurrentIndex,

    } = useInterview();

  const navigate = useNavigate();

  const startInterview = async () => {
    setHomeError("");
    setLoadingQuestions(true);

    try{
        resetInterviewSession();
        const generated = await generateInterviewQuestions(role , difficulty);
        if(!Array.isArray(generated) || generated.length === 0){
            throw new Error("Received invalid questions format from API");
        }
        setQuestions(generated);
        setCurrentIndex(0);
        navigate("/interview");
    }catch(error){
        setHomeError(error?.message || "Failed to start interview. Please try again.");
    }finally{
        setLoadingQuestions(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.08),transparent_35%),radial-gradient(circle_at_80%_70%,rgba(99,102,241,0.12),transparent_30%)]" />
      <div className="relative z-10">
        <Navbar />

        <main className="mx-auto max-w-3xl px-5 pb-16 pt-6">
          <section className="rounded-3xl border border-slate-800 bg-[#050b18]/75 backdrop-blur-xl p-6 md:p-10">
            <div className="mx-auto mb-8 w-fit rounded-full border border-slate-700 bg-slate-900/60 px-4 py-2 text-xs text-slate-300">
              AI-Powered Mock Interviews
            </div>

            <h1 className="text-center text-4xl md:text-6xl font-bold leading-tight">
              Ace Your Next
              <span className="block bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
                Tech Interview
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-center text-slate-400 text-lg">
              Practice with AI-generated questions tailored to your role and skill
              level. Get interview-ready in minutes.
            </p>

            <div className="mt-10">
              <p className="mb-3 text-xs tracking-[0.18em] text-slate-400 uppercase">
                Select your role
              </p>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {roles.map((item) => (
                  <button
                    key={item.value}
                    className={cardClass(role === item.value)}
                    onClick={() => setRole(item.value)}
                  >
                    <p className="font-semibold">{item.label}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <p className="mb-3 text-xs tracking-[0.18em] text-slate-400 uppercase">
                Difficulty level
              </p>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {levels.map((item) => (
                  <button
                    key={item.value}
                    className={cardClass(difficulty === item.value)}
                    onClick={() => setDifficulty(item.value)}
                  >
                    <p className="font-semibold text-lg">{item.label}</p>
                    <p className="mt-1 text-sm text-slate-400">{item.hint}</p>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={startInterview}
              disabled={loadingQuestions}
              className="mt-9 w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 py-4 text-lg font-semibold text-slate-950 hover:brightness-110 transition"
            >
              {loadingQuestions ? (
                <span className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
                    Generating Questions...
                </span>
              ):(
                "Start Interview"
              )}
            </button>
            {homeError && <p className="mt-3 text-sm text-red-500 text-center">{homeError}</p>}
          </section>
        </main>
      </div>
    </div>
  );
};

export default HomePage;
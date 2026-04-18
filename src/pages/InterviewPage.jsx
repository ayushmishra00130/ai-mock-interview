import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useInterview } from "../context/InterviewContext";
import { useTimer } from "../custom-hooks/useTimer";
import { useSpeechToText } from "../custom-hooks/useSpeechToText";
import { evaluateAnswer } from "../services/gemini";

const InterviewPage = () => {
  const navigate = useNavigate();
  const {
    questions,
    currentIndex,
    answers,
    setAnswerAtIndex,
    setFeedbackAtIndex,
  } = useInterview();

  const currentQuestion = questions[currentIndex];
  const { seconds, start, stop, reset } = useTimer(90);
  const {
    transcript,
    listening,
    startListening,
    stopListening,
    setTranscript,
  } = useSpeechToText();

  const [mode, setMode] = useState("text");
  const [answerText, setAnswerText] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!questions.length) {
      navigate("/");
    }
  }, [questions.length, navigate]);

  useEffect(() => {
    if (!currentQuestion) return;

    setAnswerText(answers[currentIndex] || "");
    setTranscript("");
    reset();
    start();

    return () => {
      stop();
      stopListening();
    };
  }, [currentIndex, currentQuestion]);

  useEffect(() => {
    if (mode === "voice") {
      setAnswerText(transcript);
    }
  }, [transcript, mode]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    if (nextMode === "text") {
      stopListening();
    }
  };

  const handleSubmit = async () => {
    const finalAnswer = answerText.trim();
    if (!currentQuestion) return;

    if (!finalAnswer) {
      setError("Please type or speak your answer.");
      return;
    }

    setError("");
    setEvaluating(true);
    setAnswerAtIndex(currentIndex, finalAnswer);

    try {
      const feedback = await evaluateAnswer(currentQuestion, finalAnswer);
      setFeedbackAtIndex(currentIndex, feedback);
      stop();
      stopListening();
      navigate("/result");
    } catch (err) {
      setError(err.message || "Evaluation failed.");
    } finally {
      setEvaluating(false);
    }
  };

  if (!currentQuestion) return null;

  return (
    <div className="min-h-screen bg-[#020617] text-white px-5 py-8">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-[#050b18]/80 p-6">
        <p className="text-sm text-slate-400">
          Question {currentIndex + 1} of {questions.length}
        </p>

        <h2 className="mt-3 text-xl md:text-2xl font-semibold">{currentQuestion}</h2>

        <div className="mt-4 text-cyan-300 font-medium">Time left: {seconds}s</div>

        <div className="mt-6 flex gap-2">
          <button
            onClick={() => handleModeChange("text")}
            className={`rounded-lg px-4 py-2 ${mode === "text" ? "bg-cyan-500 text-slate-950" : "bg-slate-800 text-slate-200"}`}
          >
            Text
          </button>
          <button
            onClick={() => handleModeChange("voice")}
            className={`rounded-lg px-4 py-2 ${mode === "voice" ? "bg-cyan-500 text-slate-950" : "bg-slate-800 text-slate-200"}`}
          >
            Voice
          </button>
        </div>

        {mode === "voice" && (
          <div className="mt-4 flex gap-2">
            <button
              onClick={startListening}
              disabled={listening}
              className="rounded-lg bg-slate-800 px-4 py-2 disabled:opacity-60"
            >
              Start Mic
            </button>
            <button
              onClick={stopListening}
              disabled={!listening}
              className="rounded-lg bg-slate-800 px-4 py-2 disabled:opacity-60"
            >
              Stop Mic
            </button>
          </div>
        )}

        <textarea
          className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-900/50 p-3 text-slate-100"
          rows={7}
          placeholder="Write your answer here..."
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
        />

        <button
          onClick={handleSubmit}
          disabled={evaluating}
          className="mt-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-3 font-semibold text-slate-950 disabled:opacity-70"
        >
          {evaluating ? "AI is evaluating..." : "Submit Answer"}
        </button>

        {error && <p className="mt-3 text-red-400 text-sm">{error}</p>}
      </div>
    </div>
  );
};

export default InterviewPage;
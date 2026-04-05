import { useEffect, useState } from "react";
import { auth, provider } from "./services/firebase";
import { signInWithPopup, signOut } from "firebase/auth";
import {
  evaluateAnswer,
  generateInterviewQuestions,
} from "./services/gemini";
import { useTimer } from "./custom-hooks/useTimer";
import { useSpeechToText } from "./custom-hooks/useSpeechToText";

function App() {
  const [user, setUser] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [apiError, setApiError] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [evaluating, setEvaluating] = useState(false);

  const { seconds, running, start, stop, reset } = useTimer(90);
  const {
    transcript,
    listening,
    startListening,
    stopListening,
    setTranscript,
  } = useSpeechToText();

  useEffect(() => {
    setAnswerText(transcript);
  }, [transcript]);

  const handleGenerateQuestions = async () => {
    setLoadingQuestions(true);
    setApiError("");
    setEvaluation(null);
    setCurrentIndex(0);
    setAnswerText("");
    setTranscript("");
    reset();

    try {
      const result = await generateInterviewQuestions("React.js", "medium");
      setQuestions(result);
    } catch (error) {
      setApiError(error.message || "something went wrong");
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleEvaluateAnswer = async () => {
    const currentQuestion = questions[currentIndex];
    const finalAnswer = transcript.trim() || answerText.trim();

    if (!currentQuestion) {
      setApiError("Generate questions first.");
      return;
    }

    if (!finalAnswer) {
      setApiError("Please provide an answer before evaluation.");
      return;
    }

    setEvaluating(true);
    setApiError("");

    try {
      const result = await evaluateAnswer(currentQuestion, finalAnswer);
      setEvaluation(result);
    } catch (error) {
      setApiError(error.message || "Failed to evaluate answer");
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex >= questions.length - 1) {
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setEvaluation(null);
    setAnswerText("");
    setTranscript("");
    stop();
    reset();
  };

  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, provider);
      setUser(result.user);
    } catch (error) {
      console.error("Login Error:", error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    stopListening();
    stop();
  };

  const currentQuestion = questions[currentIndex];

  return (
    <div style={{ textAlign: "center", marginTop: "50px" }}>
      <h1>Mock Interview Trainer</h1>

      {!user ? (
        <button className="bg-blue-500 cursor-pointer" onClick={handleLogin}>
          Login with Google
        </button>
      ) : (
        <div>
          <h2>Welcome {user.displayName}</h2>
          <img src={user.photoURL} alt="user" width="100" />
          <br />
          <button className="bg-red-500 cursor-pointer" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}

      <button
        className="bg-green-500 cursor-pointer"
        onClick={handleGenerateQuestions}
        disabled={!user || loadingQuestions}
      >
        {loadingQuestions ? "Generating..." : "Generate Questions"}
      </button>
      {apiError && <p style={{ color: "red" }}>{apiError}</p>}

      {currentQuestion && (
        <div style={{ maxWidth: "800px", margin: "20px auto", textAlign: "left" }}>
          <h3>
            Question {currentIndex + 1} / {questions.length}
          </h3>
          <p>{currentQuestion}</p>

          <div style={{ marginBottom: "12px" }}>
            <strong>Timer:</strong> {seconds}s {running ? "(running)" : "(stopped)"}
          </div>

          <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            <button onClick={start} disabled={running || seconds === 0}>
              Start Timer
            </button>
            <button onClick={stop} disabled={!running}>
              Stop Timer
            </button>
            <button onClick={reset}>Reset Timer</button>
          </div>

          <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            <button onClick={startListening} disabled={listening}>
              Start Mic
            </button>
            <button onClick={stopListening} disabled={!listening}>
              Stop Mic
            </button>
          </div>

          <p>
            <strong>Speech Transcript:</strong> {transcript || "(empty)"}
          </p>

          <textarea
            rows={6}
            style={{ width: "100%", marginTop: "8px" }}
            placeholder="Type your answer here (or use speech above)..."
            value={answerText}
            onChange={(event) => setAnswerText(event.target.value)}
          />

          <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
            <button onClick={handleEvaluateAnswer} disabled={evaluating}>
              {evaluating ? "Evaluating..." : "Evaluate Answer"}
            </button>
            <button
              onClick={handleNextQuestion}
              disabled={currentIndex >= questions.length - 1}
            >
              Next Question
            </button>
          </div>

          {evaluation && (
            <div style={{ marginTop: "16px", border: "1px solid #ddd", padding: "12px" }}>
              <h4>Evaluation Result</h4>
              <p>
                <strong>Score:</strong> {evaluation.score}
              </p>
              <p>
                <strong>Verdict:</strong> {evaluation.verdict}
              </p>
              <p>
                <strong>Strengths:</strong> {evaluation.strengths}
              </p>
              <p>
                <strong>Improve:</strong> {evaluation.improve}
              </p>
              <p>
                <strong>Ideal Answer Summary:</strong> {evaluation.idealAnswerSummary}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
import { createContext, useContext, useMemo, useState } from "react";

const InterviewContext = createContext(null);

export function InterviewProvider({ children }) {
  const [role, setRole] = useState("React.js");
  const [difficulty, setDifficulty] = useState("medium");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const resetInterviewSession = () => {
    setQuestions([]);
    setAnswers([]);
    setFeedbacks([]);
    setCurrentIndex(0);
  };

  const setAnswerAtIndex = (index, answer) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = answer;
      return next;
    });
  };

  const setFeedbackAtIndex = (index, feedback) => {
    setFeedbacks((prev) => {
      const next = [...prev];
      next[index] = feedback;
      return next;
    });
  };

  const value = useMemo(
    () => ({
      role,
      setRole,
      difficulty,
      setDifficulty,
      questions,
      setQuestions,
      answers,
      setAnswers,
      feedbacks,
      setFeedbacks,
      currentIndex,
      setCurrentIndex,
      resetInterviewSession,
      setAnswerAtIndex,
      setFeedbackAtIndex,
    }),
    [role, difficulty, questions, answers, feedbacks, currentIndex]
  );

  return (
    <InterviewContext.Provider value={value}>
      {children}
    </InterviewContext.Provider>
  );
}

export function useInterview() {
  const context = useContext(InterviewContext);
  if (!context) {
    throw new Error("useInterview must be used inside InterviewProvider");
  }
  return context;
}
"use client";

import { useState } from "react";
import { useCandidateSession } from "@/components/candidate-session";
import type { Question } from "@/lib/skills-test";

const BUTTON = "rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white";

export function SkillsTest() {
  const { jobId, cvText } = useCandidateSession();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The chosen option of each answered question; kept in memory only.
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/skills-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, cvText }),
      });
      // A timeout or crash answers with something other than JSON.
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.questions) throw new Error(data.error);
      setQuestions(data.questions);
      setAnswers([]);
      setIndex(0);
    } catch (cause) {
      setError((cause as Error).message || "The test could not be created. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function content() {
    if (loading) {
      return (
        <p role="status" className="text-sm text-neutral-500">
          Writing your questions… this can take up to a minute.
        </p>
      );
    }
    if (error) {
      return (
        <>
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
          <button type="button" className={BUTTON} onClick={load}>
            Try again
          </button>
        </>
      );
    }
    if (!questions) {
      return (
        <>
          <p className="text-sm text-neutral-500">
            8 questions on what this opening requires and where your CV looks weak. Results are not stored.
          </p>
          <button type="button" className={BUTTON} onClick={load}>
            Start the Skills Test
          </button>
        </>
      );
    }
    if (index === questions.length) {
      const missed = questions.filter((q, i) => answers[i] !== q.correctIndex);
      const topics = [...new Set(missed.map((q) => q.topic))];
      return (
        <>
          <p className="text-2xl font-semibold">
            Score: {questions.length - missed.length}/{questions.length}
          </p>
          {topics.length > 0 && (
            <div className="text-sm">
              <p className="font-medium">Missed topics</p>
              <ul className="list-disc pl-5">
                {topics.map((topic) => (
                  <li key={topic}>{topic}</li>
                ))}
              </ul>
            </div>
          )}
          <button type="button" className={BUTTON} onClick={load}>
            Retake with new questions
          </button>
        </>
      );
    }

    const { question, options, correctIndex, explanation } = questions[index];
    const selected = answers[index];
    const answered = selected !== undefined;
    return (
      <>
        <p className="text-sm text-neutral-500">
          Question {index + 1}/{questions.length}
        </p>
        <p className="font-medium">{question}</p>
        <ul className="space-y-2">
          {options.map((option, i) => (
            <li key={option}>
              <button
                type="button"
                disabled={answered}
                aria-pressed={selected === i}
                onClick={() => setAnswers([...answers, i])}
                className={`w-full rounded-md border p-3 text-left text-sm ${
                  answered && i === correctIndex
                    ? "border-green-600 bg-green-50"
                    : selected === i
                      ? "border-red-600 bg-red-50"
                      : "border-neutral-300"
                }`}
              >
                {option}
                {answered && i === correctIndex && <span className="font-medium"> ✓ Correct answer</span>}
                {selected === i && i !== correctIndex && <span className="font-medium"> ✗ Your answer</span>}
              </button>
            </li>
          ))}
        </ul>
        {answered && (
          <>
            <div role="status" className="text-sm">
              <p className="font-medium">{selected === correctIndex ? "Right!" : "Wrong."}</p>
              <p>{explanation}</p>
            </div>
            <button type="button" className={BUTTON} onClick={() => setIndex(index + 1)}>
              {index + 1 === questions.length ? "See your score" : "Next question"}
            </button>
          </>
        )}
      </>
    );
  }

  return (
    <section className="space-y-4 rounded-lg border border-neutral-300 bg-white p-6">
      <h2 className="text-lg font-semibold">Skills test</h2>
      {content()}
    </section>
  );
}

"use client";

import { useState } from "react";
import { useCandidateSession } from "@/components/candidate-session";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { GroupedList } from "@/components/ui/GroupedList";
import { Orb } from "@/components/ui/Orb";
import type { Question } from "@/lib/skills-test";

// Stable, so that it runs on mount only: each new question takes the focus.
const focusOnMount = (element: HTMLElement | null) => element?.focus();

export function SkillsTest({ onBack }: { onBack?: () => void }) {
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
        <div className="mt-16 flex flex-col items-center gap-6 text-center">
          <Orb size={64} breathe />
          <p role="status" className="text-neutral-600">
            Writing your questions… this can take up to a minute.
          </p>
        </div>
      );
    }
    if (error) {
      return (
        <div className="mt-16 flex flex-col items-center gap-6 text-center">
          <p role="alert" className="text-red-700">
            {error}
          </p>
          <Button onClick={load}>Try again</Button>
        </div>
      );
    }
    if (!questions) {
      return (
        <div className="mt-16 flex flex-col items-center gap-6 text-center">
          <Orb size={64} breathe />
          <p className="max-w-[440px] leading-relaxed text-neutral-600">
            8 questions on what this opening requires and where your CV looks weak. Results are not stored.
          </p>
          <Button onClick={load}>Start the Skills Test</Button>
        </div>
      );
    }
    if (index === questions.length) {
      const missed = questions.filter((q, i) => answers[i] !== q.correctIndex);
      const topics = [...new Set(missed.map((q) => q.topic))];
      return (
        <div className="mt-16 flex animate-in flex-col items-center text-center">
          <Orb size={64} breathe />
          <p className="mt-7 text-8xl leading-none font-medium tracking-[-0.06em]">
            <span className="sr-only">Score: </span>
            {questions.length - missed.length}
            <span className="text-[32px] tracking-tight text-neutral-500">/{questions.length}</span>
          </p>
          {topics.length > 0 && (
            <div className="mt-8 w-full max-w-[440px]">
              <Eyebrow className="mb-3">Missed topics</Eyebrow>
              <GroupedList>
                {topics.map((topic) => (
                  <li key={topic} className="px-5 py-3.5 text-[15px]">
                    {topic}
                  </li>
                ))}
              </GroupedList>
            </div>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            <Button variant={onBack ? "secondary" : "primary"} onClick={load}>
              Retake with new questions
            </Button>
            {onBack && <Button onClick={onBack}>Back to results</Button>}
          </div>
        </div>
      );
    }

    const { topic, focus, question, options, correctIndex, explanation } = questions[index];
    const selected = answers[index];
    const answered = selected !== undefined;
    return (
      <div key={index} className="mt-12 animate-in">
        <p className="text-[13px] text-neutral-500">
          {topic} · {focus === "gap" ? "one of your gaps" : "must-have"}
        </p>
        <h3
          ref={focusOnMount}
          tabIndex={-1}
          className="mt-3 mb-8 text-2xl leading-tight font-medium tracking-[-0.03em] break-words focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-[30px]"
        >
          {question}
        </h3>
        <GroupedList aria-label="Answer options">
          {options.map((option, i) => {
            const right = answered && i === correctIndex;
            const wrong = selected === i && i !== correctIndex;
            return (
              <li key={option} className="group">
                <button
                  type="button"
                  disabled={answered}
                  aria-pressed={selected === i}
                  onClick={() => setAnswers([...answers, i])}
                  className={`flex min-h-[60px] w-full items-center gap-4 px-5 py-4 text-left transition-colors group-first:rounded-t-[20px] group-last:rounded-b-[20px] enabled:cursor-pointer enabled:hover:bg-neutral-50 enabled:focus-visible:relative enabled:focus-visible:z-10 ${
                    right ? "bg-green-50" : wrong ? "bg-red-50" : answered ? "text-neutral-500" : ""
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-[26px] flex-none items-center justify-center rounded-full font-mono text-xs font-medium ${
                      right ? "bg-met text-white" : wrong ? "bg-gap text-white" : "inset-ring inset-ring-black/12"
                    }`}
                  >
                    {right || wrong ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                        <path d={right ? "M5 12l5 5 9-10" : "M6 6l12 12M18 6L6 18"} />
                      </svg>
                    ) : (
                      "ABCD"[i]
                    )}
                  </span>
                  <span className="min-w-0 flex-1 break-words">{option}</span>
                  {right && <span className="sr-only">, Correct answer</span>}
                  {selected === i && <span className="sr-only">, Your answer</span>}
                </button>
              </li>
            );
          })}
        </GroupedList>
        {answered && (
          <div className="animate-in">
            <div role="status" className="mt-6">
              <p className="font-medium">{selected === correctIndex ? "Right!" : "Wrong."}</p>
              <p className="mt-1.5 leading-relaxed text-neutral-600">{explanation}</p>
            </div>
            <Button autoFocus className="mt-7 h-12! px-6!" onClick={() => setIndex(index + 1)}>
              {index + 1 === questions.length ? "See your score" : "Next question"} <span aria-hidden="true">→</span>
            </Button>
          </div>
        )}
      </div>
    );
  }

  // The question being shown, while the test is running.
  const current = !loading && !error && questions && index < questions.length ? index : null;

  return (
    <section className="mx-auto w-full max-w-[712px] py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-mono text-xs font-medium tracking-[.08em] text-neutral-500 uppercase">Skills test</h2>
        {current !== null && (
          <Eyebrow>
            Question {current + 1} of {questions!.length}
          </Eyebrow>
        )}
      </div>
      {current !== null && (
        <div aria-hidden="true" className="mt-4 grid grid-cols-8 gap-1">
          {questions!.map((q, i) => (
            <span
              key={q.question}
              className={`h-1 rounded-full transition-colors ${
                answers[i] !== undefined
                  ? answers[i] === q.correctIndex
                    ? "bg-met"
                    : "bg-gap"
                  : i === current
                    ? "bg-neutral-950"
                    : "bg-neutral-200"
              }`}
            />
          ))}
        </div>
      )}
      {content()}
    </section>
  );
}

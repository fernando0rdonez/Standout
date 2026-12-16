"use client";

import { useState } from "react";
import { useAnalysis, type Recheck } from "@/components/analysis";
import { useCandidateSession } from "@/components/candidate-session";
import type { Analysis, Answer } from "@/lib/analysis-schema";
import { ANSWER_MAX_CHARS, MAX_ANSWERS } from "@/lib/limits";

const BUTTON =
  "rounded-md border border-neutral-300 px-3 py-1 text-sm font-medium aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white disabled:opacity-50";
const SEVERITY = { high: 0, medium: 1, low: 2 };

/** The must-haves to ask about: "no" before "partial", then the most severe gap first. */
function openGaps({ mustHaves, gaps }: Analysis): Analysis["mustHaves"] {
  const severity = (id: string) =>
    Math.min(3, ...gaps.filter((g) => g.mustHaveId === id).map((g) => SEVERITY[g.severity]));
  return mustHaves
    .filter(({ met }) => met !== "yes")
    .sort(
      (a, b) =>
        Number(a.met === "partial") - Number(b.met === "partial") || severity(a.id) - severity(b.id),
    )
    .slice(0, MAX_ANSWERS);
}

export function CloseGaps() {
  const { status, data, merge, dropAdds } = useAnalysis();
  return status === "success" ? (
    <Questions data={data} merge={merge} dropAdds={dropAdds} />
  ) : null;
}

function Questions({
  data,
  merge,
  dropAdds,
}: {
  data: Analysis;
  merge: (recheck: Recheck, answers: Answer[]) => void;
  dropAdds: () => void;
}) {
  const { jobId, cvText } = useCandidateSession();
  // The first result: it fixes the questions, and is what a re-check is compared with.
  const [first] = useState(data);
  const [questions] = useState(() => openGaps(data));
  // In memory only, like the CV.
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [outcome, setOutcome] = useState<"checking" | "all-no" | "checked" | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (questions.length === 0) return null;

  const given = questions.map(({ id }) => answers[id]);
  const ready = given.every((a) => a && (a.answer === "no" || a.text?.trim()));
  const moved = data.mustHaves.flatMap((mustHave, i) =>
    mustHave.met === first.mustHaves[i].met ? [] : [{ ...mustHave, was: first.mustHaves[i].met }],
  );

  const answer = (next: Answer) => {
    setAnswers({ ...answers, [next.mustHaveId]: next });
    setOutcome(null);
    setError(null);
  };

  const recheck = async () => {
    setError(null);
    if (given.every((a) => a.answer === "no")) {
      dropAdds();
      return setOutcome("all-no");
    }
    setOutcome("checking");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jobId,
          cvText,
          answers: given,
          rewrites: data.suggestions
            .filter(({ kind }) => kind === "rewrite")
            .map(({ start, end }) => ({ start, end })),
        }),
      });
      const body = await response.json();
      if (response.ok) {
        merge(body, given);
        return setOutcome("checked");
      }
      setError(body.error);
    } catch {
      setError("The re-check failed. Please try again.");
    }
    setOutcome(null);
  };

  return (
    <section className="space-y-4 wrap-break-word rounded-lg border border-neutral-300 bg-white p-6">
      <h2 className="text-lg font-semibold">Close your gaps</h2>
      <ul className="space-y-4">
        {questions.map(({ id, text }) => {
          const current = answers[id];
          return (
            <li key={id} className="space-y-2 rounded-md border border-neutral-200 p-4 text-sm">
              <p id={`gap-${id}`}>This role requires: {text}. Have you done this?</p>
              <div role="group" aria-labelledby={`gap-${id}`} className="flex gap-2">
                {(["yes", "no"] as const).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    className={BUTTON}
                    aria-pressed={current?.answer === choice}
                    disabled={outcome === "checking"}
                    onClick={() => answer({ ...current, mustHaveId: id, answer: choice })}
                  >
                    {choice === "yes" ? "Yes" : "No"}
                  </button>
                ))}
              </div>
              {current?.answer === "yes" && (
                <label className="block space-y-1">
                  <span>What did you do? Tools, scope, result.</span>
                  <textarea
                    className="block w-full rounded-md border border-neutral-300 p-2"
                    rows={3}
                    maxLength={ANSWER_MAX_CHARS}
                    disabled={outcome === "checking"}
                    value={current.text ?? ""}
                    onChange={(event) => answer({ ...current, text: event.target.value })}
                  />
                  <span className="block text-right text-neutral-500">
                    {current.text?.length ?? 0}/{ANSWER_MAX_CHARS}
                  </span>
                </label>
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className={BUTTON}
        disabled={!ready || outcome === "checking"}
        onClick={recheck}
      >
        {outcome === "checking" ? "Re-checking…" : "Re-check my fit"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {outcome === "all-no" && (
        <p role="status" className="text-sm">
          Your score stays at {data.readinessScore}: answering No doesn&apos;t change what your CV shows.
        </p>
      )}
      {outcome === "checked" && (
        <div role="status" className="space-y-2">
          <p className="text-2xl font-semibold">
            {first.readinessScore} → {data.readinessScore}
            <span className="ml-3 text-lg">{data.verdict}</span>
          </p>
          {moved.length === 0 ? (
            <p className="text-sm">No must-have moved.</p>
          ) : (
            <ul className="text-sm">
              {moved.map(({ id, text, was, met }) => (
                <li key={id}>
                  {text}: {was} → {met}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

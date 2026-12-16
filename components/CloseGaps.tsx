"use client";

import { useState } from "react";
import { useAnalysis, type Recheck } from "@/components/analysis";
import { useCandidateSession } from "@/components/candidate-session";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Orb } from "@/components/ui/Orb";
import { Score } from "@/components/ui/Score";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StatusDot } from "@/components/ui/StatusDot";
import type { Analysis, Answer } from "@/lib/analysis-schema";
import { ANSWER_MAX_CHARS, MAX_ANSWERS } from "@/lib/limits";

const SEVERITY = { high: 0, medium: 1, low: 2 };
const SEVERITIES = ["high", "medium", "low"] as const;
const CHOICES: { value: Answer["answer"]; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

const PROMISES = [
  "We only use facts from your answers.",
  'Answering "No" never lowers your score.',
  "You approve every new bullet.",
  "Answers are discarded with your CV.",
];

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

export function CloseGaps({ onBack }: { onBack?: () => void }) {
  const { status, data, merge, dropAdds } = useAnalysis();
  return status === "success" ? (
    <Questions data={data} merge={merge} dropAdds={dropAdds} onBack={onBack} />
  ) : null;
}

function Questions({
  data,
  merge,
  dropAdds,
  onBack,
}: {
  data: Analysis;
  merge: (recheck: Recheck, answers: Answer[]) => void;
  dropAdds: () => void;
  onBack?: () => void;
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

  const points = data.readinessScore - first.readinessScore;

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
    <section className="wrap-break-word">
      <Eyebrow className="animate-in">Close your gaps</Eyebrow>
      <h1 className="mt-3.5 mb-3 max-w-[720px] animate-in text-[44px] leading-[1.08] font-medium tracking-[-0.04em] [animation-delay:80ms]">
        Your CV may not show everything you&apos;ve done.
      </h1>
      <p className="mb-12 max-w-[600px] animate-in text-[17px] leading-[1.6] text-neutral-600 [animation-delay:160ms]">
        Answer honestly for this role&apos;s top gaps. &quot;No&quot; is a fine answer. We only use what you
        tell us, and nothing is saved.
      </p>

      <div className="flex flex-wrap items-start gap-8">
        <div className="min-w-0 flex-[999_1_560px]">
          {outcome === "checking" ? (
            <Card className="px-6 py-20 text-center">
              <Orb size={88} breathe />
              <p role="status" className="mt-7 text-[17px] font-medium">
                Re-checking with your answers
              </p>
            </Card>
          ) : outcome === "checked" ? (
            <Card className="animate-in p-6 sm:p-9">
              <div role="status">
                <div className="flex flex-wrap items-center gap-7">
                  <p className="sr-only">
                    {first.readinessScore} → {data.readinessScore}
                  </p>
                  <div aria-hidden="true" className="flex items-baseline gap-4">
                    <span className="text-[40px] font-medium tracking-[-0.04em] text-not-shown">
                      {first.readinessScore}
                    </span>
                    <span className="text-neutral-500">→</span>
                    {/* The design shows the new score without Score's "/100". */}
                    <Score
                      value={data.readinessScore}
                      className="text-8xl leading-[.9] [&>span:last-child]:hidden"
                    />
                  </div>
                  <div className="flex-[1_1_260px]">
                    <p className="flex items-center gap-2 text-[17px] font-medium">
                      <Orb size={18} />
                      {points === 0
                        ? "Same score as before"
                        : `+${points} ${points === 1 ? "point" : "points"} from your own answers`}
                    </p>
                    <p className="mt-2 text-[15px] font-medium">{data.verdict}</p>
                    {moved.length === 0 ? (
                      <p className="mt-1 text-[15px] leading-[1.6] text-neutral-600">No must-have moved.</p>
                    ) : (
                      <ul className="mt-1 text-[15px] leading-[1.6] text-neutral-600">
                        {moved.map(({ id, text, was, met }) => (
                          <li key={id}>
                            {text}: {was} → {met}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-7 flex flex-wrap gap-2.5">
                {onBack && <Button onClick={onBack}>Back to results</Button>}
                <Button variant="secondary" onClick={() => setOutcome(null)}>
                  Edit my answers
                </Button>
              </div>
            </Card>
          ) : (
            <>
              <Card className="animate-in [animation-delay:240ms]">
                <ul className="divide-y divide-divider">
                  {questions.map(({ id, text, met }, index) => {
                    const current = answers[id];
                    const severity = SEVERITIES.find((level) =>
                      data.gaps.some((g) => g.mustHaveId === id && g.severity === level),
                    );
                    const question = `This role requires: ${text}. Have you done this?`;
                    return (
                      <li key={id} className="flex flex-wrap gap-5 p-5 sm:p-7">
                        <span aria-hidden="true" className="pt-[3px] font-mono text-[13px] text-neutral-500">
                          0{index + 1}
                        </span>
                        <div className="min-w-0 flex-[1_1_320px]">
                          <div className="flex flex-wrap items-start justify-between gap-5">
                            <div className="flex-[1_1_280px]">
                              <Eyebrow className="flex items-center gap-1.5 text-[11px] tracking-[.04em]">
                                <StatusDot
                                  status={met === "partial" ? "partial" : "gap"}
                                  label={met === "partial" ? "Partially met" : "Not met"}
                                />
                                {severity && `${severity} · `}must-have
                              </Eyebrow>
                              <h2 className="mt-2 text-lg leading-[1.4] font-medium tracking-[-0.01em]">
                                {question}
                              </h2>
                            </div>
                            <SegmentedControl
                              label={question}
                              options={CHOICES}
                              value={current?.answer ?? null}
                              onChange={(choice) => answer({ ...current, mustHaveId: id, answer: choice })}
                            />
                          </div>
                          {current?.answer === "yes" && (
                            <label className="mt-5 block animate-in text-[13px] text-neutral-600">
                              What did you do? Tools, scope, result.
                              <textarea
                                className="mt-2 block w-full resize-y rounded-[14px] bg-neutral-100 px-4 py-3.5 text-[15px] leading-[1.55] text-neutral-950"
                                rows={3}
                                maxLength={ANSWER_MAX_CHARS}
                                value={current.text ?? ""}
                                onChange={(event) => answer({ ...current, text: event.target.value })}
                              />
                              <span className="mt-1.5 block text-right font-mono text-[11px] text-neutral-500">
                                {current.text?.length ?? 0}/{ANSWER_MAX_CHARS}
                              </span>
                            </label>
                          )}
                          {current?.answer === "no" && (
                            <p className="mt-4 animate-in text-sm text-neutral-500">
                              This stays a gap. The skills test can show you where to start.
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Button className="h-12 px-6" disabled={!ready} onClick={recheck}>
                  Re-check my fit
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="size-4"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Button>
                <span className="text-[13px] text-neutral-500">Takes about 20 seconds</span>
              </div>
              {error && (
                <p role="alert" className="mt-4 text-sm text-gap">
                  {error}
                </p>
              )}
              {outcome === "all-no" && (
                <p role="status" className="mt-4 animate-in text-[15px] leading-[1.6] text-neutral-600">
                  Your score stays at {data.readinessScore}: answering No doesn&apos;t change what your CV
                  shows.
                </p>
              )}
            </>
          )}
        </div>

        <aside className="flex min-w-0 flex-[1_1_280px] animate-in flex-col gap-5 [animation-delay:360ms]">
          <Card className="p-6">
            <Eyebrow>Current score</Eyebrow>
            <Score value={data.readinessScore} className="mt-3 text-5xl leading-none [&>span:last-child]:text-base" />
          </Card>
          <div className="px-1">
            <Eyebrow>How this works</Eyebrow>
            <ul className="mt-3 text-sm leading-normal text-neutral-600">
              {PROMISES.map((promise) => (
                <li key={promise} className="flex gap-2.5 border-t border-divider py-2.5">
                  <span aria-hidden="true" className="text-neutral-950">
                    ✓
                  </span>
                  {promise}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}

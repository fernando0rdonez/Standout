"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useAnalysis } from "@/components/analysis";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Orb } from "@/components/ui/Orb";
import { Score } from "@/components/ui/Score";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StatusDot } from "@/components/ui/StatusDot";
import type { Analysis, Verdict } from "@/lib/analysis-schema";

export type Opening = { title: string; mustHaves: number };

const SEVERITIES = ["high", "medium", "low"] as const;
const SEVERITY_DOT = { high: "gap", medium: "partial", low: "not-shown" } as const;
const VERDICT_DOT: Record<Verdict, "met" | "partial" | "gap"> = {
  "Strong match": "met",
  "Good match with gaps": "met",
  Stretch: "partial",
  "Not a match yet": "gap",
};
const GRADES = {
  yes: { name: "met", dot: "met", bar: "bg-met" },
  partial: { name: "partial", dot: "partial", bar: "bg-partial" },
  no: { name: "not shown", dot: "not-shown", bar: "bg-not-shown" },
} as const;
const HEADING = "mb-2 break-after-avoid text-[17px] font-medium";

type Props = {
  opening?: Opening;
  onCloseGaps?: () => void;
  /** The content of the Rewrites tab. */
  children?: ReactNode;
};

export function ReadinessReport({ opening, onCloseGaps, children }: Props) {
  const { status, data, error, retry, rechecked } = useAnalysis();

  if (status === "loading") return <Loading opening={opening} />;

  if (status === "error") {
    return (
      <div role="alert" className="space-y-4 py-16 text-center">
        <p className="text-[15px] text-gap">{error}</p>
        <Button onClick={retry}>Retry</Button>
      </div>
    );
  }

  return (
    <Report data={data} rechecked={rechecked} onCloseGaps={onCloseGaps}>
      {children}
    </Report>
  );
}

function Loading({ opening }: { opening?: Opening }) {
  // The API reports no progress: the steps move on a timer, and the last one waits for the reply.
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timers = [3000, 12000].map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, []);
  const steps = [
    "Reading your CV",
    `Checking ${opening ? opening.mustHaves : "the"} must-haves`,
    "Drafting honest rewrites",
  ];

  return (
    <div className="mx-auto max-w-[392px] py-16 text-center">
      <Orb size={120} breathe />
      <div role="status">
        <h1 className="mt-10 mb-2 text-[28px] font-medium tracking-[-0.03em]">Analysing your CV</h1>
        <p className="text-[15px] text-neutral-500">
          {opening && `${opening.title} · `}this can take a minute
        </p>
      </div>
      <ul className="mt-10 text-left">
        {steps.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`flex items-center gap-3 border-t border-divider py-3.5 text-[15px] ${
              i > step ? "text-neutral-500" : ""
            }`}
          >
            <span aria-hidden="true" className="flex size-[18px] flex-none items-center justify-center">
              {i < step ? (
                "✓"
              ) : i === step ? (
                <span className="size-3.5 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-950" />
              ) : (
                <span className="size-1.5 rounded-full bg-not-shown" />
              )}
            </span>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ScoreCard({ data }: { data: Analysis }) {
  const { readinessScore, verdict, mustHaves } = data;
  const total = mustHaves.length;
  const count = (grade: keyof typeof GRADES) => mustHaves.filter((m) => m.met === grade).length;
  const explanation = count("no")
    ? `${count("no")} of the ${total} must-haves don't appear in your CV yet. Rewording won't change this score. Closing gaps will.`
    : count("partial")
      ? `${count("partial")} of the ${total} must-haves only partly show in your CV. Closing gaps will raise this score.`
      : `Your CV shows all ${total} must-haves of this opening.`;

  return (
    <Card className="animate-in break-inside-avoid p-6 sm:p-9">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Score value={readinessScore} className="text-8xl leading-[.9]" />
          <p className="mt-4 flex items-center gap-2 text-[15px] text-neutral-600">
            <StatusDot status={VERDICT_DOT[verdict]} />
            {verdict}
          </p>
        </div>
        <p className="max-w-[340px] text-[15px] leading-relaxed text-neutral-600">{explanation}</p>
      </div>
      <div
        className="mt-8 grid gap-1"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {mustHaves.map(({ id, text, met }, i) => (
          <span
            key={id}
            role="img"
            aria-label={`${text}: ${GRADES[met].name}`}
            title={text}
            className={`h-7 animate-grow rounded-md ${GRADES[met].bar}`}
            style={{ animationDelay: `${300 + i * 80}ms` }}
          />
        ))}
      </div>
      <ul className="mt-3.5 flex flex-wrap gap-5 text-[13px] text-neutral-600">
        {(["yes", "partial", "no"] as const).map((grade) => (
          <li key={grade} className="flex items-center gap-1.5">
            <StatusDot status={GRADES[grade].dot} />
            {count(grade)} {GRADES[grade].name}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Report({
  data,
  rechecked,
  onCloseGaps,
  children,
}: { data: Analysis; rechecked: boolean } & Omit<Props, "opening">) {
  const [tab, setTab] = useState<"report" | "rewrites">("report");
  // After a re-check, a must-have that is now met is no longer a gap.
  const met = new Set(rechecked ? data.mustHaves.filter((m) => m.met === "yes").map((m) => m.id) : []);
  const gaps = data.gaps.filter(({ mustHaveId }) => !mustHaveId || !met.has(mustHaveId));

  return (
    <div className="space-y-6 wrap-break-word">
      <ScoreCard data={data} />

      <Card className="flex animate-in flex-wrap items-center gap-4 px-5 py-[18px] [animation-delay:160ms]">
        <Orb size={36} />
        <div className="min-w-0 flex-[1_1_280px]">
          <p className="font-medium">
            Rewrites improve how your CV reads. To raise your score, close your gaps.
          </p>
          <p className="mt-0.5 text-sm text-neutral-500">
            A few quick questions about experience your CV doesn&apos;t show yet.
          </p>
        </div>
        <Button onClick={onCloseGaps}>Close gaps</Button>
      </Card>

      <div className="animate-in [animation-delay:240ms]">
        <SegmentedControl
          tabs
          label="Results sections"
          value={tab}
          onChange={setTab}
          options={[
            { value: "report", label: "Readiness report", controls: "report-panel" },
            { value: "rewrites", label: `Rewrites · ${data.suggestions.length}`, controls: "rewrites-panel" },
          ]}
        />

        <div
          id="report-panel"
          role="tabpanel"
          aria-label="Readiness report"
          className={tab === "report" ? "mt-5 space-y-5" : "hidden"}
        >
          <Card className="break-inside-avoid p-7">
            <h2 className={HEADING}>Do these first</h2>
            <ol>
              {data.top3Actions.map((action, index) => (
                <li key={index} className="flex gap-4 border-t border-divider py-3.5">
                  <span aria-hidden="true" className="pt-0.5 font-mono text-[13px] text-neutral-500">
                    0{index + 1}
                  </span>
                  <span className="min-w-0 leading-normal">{action}</span>
                </li>
              ))}
            </ol>
          </Card>

          <div className="flex flex-wrap gap-5">
            <Card className="min-w-0 flex-[1_1_300px] p-7">
              <h2 className={HEADING}>Gaps</h2>
              {gaps.length === 0 ? (
                <p className="text-sm text-met">No gaps found for this opening. Nice work.</p>
              ) : (
                <ul>
                  {SEVERITIES.flatMap((severity) =>
                    gaps.filter((gap) => gap.severity === severity),
                  ).map((gap, index) => (
                    <li
                      key={index}
                      className="flex break-inside-avoid items-baseline gap-3 border-t border-divider py-3 text-sm"
                    >
                      <span className="flex w-[72px] flex-none items-center gap-1.5 font-mono text-[11px] tracking-wider text-neutral-500 uppercase">
                        <StatusDot status={SEVERITY_DOT[gap.severity]} />
                        {gap.severity}
                      </span>
                      <span className="min-w-0 leading-normal">
                        {gap.text}
                        {gap.mustHaveId && (
                          <span className="ml-2 font-mono text-[11px] whitespace-nowrap text-neutral-500">
                            Must-have
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="min-w-0 flex-[1_1_300px] p-7">
              <h2 className={HEADING}>Strengths</h2>
              <ul>
                {data.strengths.map((strength, index) => (
                  <li key={index} className="break-inside-avoid border-t border-divider py-3">
                    <p className="text-sm font-medium">{strength.text}</p>
                    <p className="mt-1 text-[13px] leading-normal text-neutral-500">{`“${strength.evidence}”`}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="px-1 text-[13px] text-neutral-500">
            <h2 className="font-medium">Missing keywords</h2>
            {data.missingKeywords.length === 0 ? (
              <p className="mt-1">No missing keywords. Your CV already speaks this opening’s language.</p>
            ) : (
              <>
                <p className="mt-1">Only add these if they are true for you.</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {data.missingKeywords.map((keyword, index) => (
                    <li key={index} className="rounded-full bg-neutral-100 px-3 py-1">
                      {keyword}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>

        <div
          id="rewrites-panel"
          role="tabpanel"
          aria-label="Rewrites"
          className={tab === "rewrites" ? "mt-5" : "hidden"}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

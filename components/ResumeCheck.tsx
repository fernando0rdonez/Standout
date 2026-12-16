"use client";

import { useState } from "react";
import { useAnalysis } from "@/components/analysis";
import { useCandidateSession } from "@/components/candidate-session";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Switch";
import { applySuggestions } from "@/lib/apply-suggestions";

export function ResumeCheck() {
  const { status, data } = useAnalysis();
  const { cvText } = useCandidateSession();
  // true: accepted; false: rejected; missing: not decided yet.
  const [decisions, setDecisions] = useState<Record<string, boolean>>({});
  const [copy, setCopy] = useState<{ text: string; ok: boolean } | null>(null);

  // ReadinessReport shows the loading and error states.
  if (status !== "success") return null;

  const { suggestions } = data;
  // A removed bullet takes its decision with it, so that it does not come back accepted.
  const stale = Object.keys(decisions).filter((id) => !suggestions.some((s) => s.id === id));
  if (stale.length > 0) {
    setDecisions(Object.fromEntries(Object.entries(decisions).filter(([id]) => !stale.includes(id))));
  }
  if (suggestions.length === 0) {
    return <Card className="p-7 text-sm">Your CV already reads well for this opening.</Card>;
  }

  // ResultsGuard only renders the page when there is a CV.
  const tailored = applySuggestions(cvText!, suggestions, decisions);
  const accepted = suggestions.filter(({ id }) => decisions[id]).length;

  const copyTailored = async () => {
    try {
      await navigator.clipboard.writeText(tailored);
      setCopy({ text: tailored, ok: true });
    } catch {
      setCopy({ text: tailored, ok: false });
    }
  };

  return (
    <Card className="px-7 pt-2 pb-6">
      <ul className="divide-y divide-divider border-b border-divider">
        {suggestions.map(({ id, kind, before, after, reason, answer }) => {
          const on = Boolean(decisions[id]);
          const tone = on ? "text-neutral-950" : "text-neutral-500";
          return (
            <li key={id} className="flex items-center gap-5 py-5">
              <div className="min-w-0 flex-1 leading-normal">
                {kind === "add" ? (
                  <>
                    <h3 className="text-[13px] font-medium text-neutral-500">New, from your answer</h3>
                    <p className={`mt-1.5 text-[15px] whitespace-pre-wrap ${tone}`}>{after.trim()}</p>
                    <p className="mt-1.5 text-[13px] whitespace-pre-wrap text-neutral-500">
                      Your answer: {answer}
                    </p>
                  </>
                ) : (
                  <>
                    <del className="block text-sm whitespace-pre-wrap text-neutral-500 decoration-black/20">
                      {before}
                    </del>
                    <p className={`mt-1.5 text-[15px] whitespace-pre-wrap ${tone}`}>{after}</p>
                    <p className="mt-1.5 text-[13px] text-neutral-500">{reason}</p>
                  </>
                )}
              </div>
              <Switch
                label={kind === "add" ? "Add this bullet" : "Use this rewrite"}
                checked={on}
                onChange={(accept) => setDecisions({ ...decisions, [id]: accept })}
              />
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-neutral-500">
          Accepted {accepted} / {suggestions.length}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={copyTailored}>Copy tailored CV</Button>
          <Button variant="secondary" onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </div>
      {/* Gone once the text changes: the clipboard no longer matches it. */}
      <p role="status" className="mt-2 text-right text-sm text-neutral-500">
        {copy?.text === tailored &&
          (copy.ok ? "Copied to clipboard." : "Copy failed. Select the text and copy it.")}
      </p>
      <h3 className="mt-4 mb-2 text-[17px] font-medium">Tailored CV</h3>
      <pre id="tailored-cv" className="font-sans text-sm leading-relaxed break-words whitespace-pre-wrap">
        {tailored}
      </pre>
    </Card>
  );
}

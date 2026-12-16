"use client";

import { useState } from "react";
import { useAnalysis } from "@/components/analysis";
import { useCandidateSession } from "@/components/candidate-session";
import { applySuggestions } from "@/lib/apply-suggestions";

const BUTTON = "rounded-md border border-neutral-300 px-3 py-1 text-sm font-medium";
const PRESSED = `${BUTTON} aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white`;

export function ResumeCheck() {
  const { status, data, error, retry } = useAnalysis();
  const { cvText } = useCandidateSession();
  // true: accepted; false: rejected; missing: not decided yet.
  const [decisions, setDecisions] = useState<Record<string, boolean>>({});
  const [copy, setCopy] = useState<{ text: string; ok: boolean } | null>(null);

  const section = (content: React.ReactNode) => (
    <section className="space-y-4 rounded-lg border border-neutral-300 bg-white p-6">
      <h2 className="text-lg font-semibold">Resume check</h2>
      <p className="text-sm">
        Rewrites improve how your CV reads. To raise your score, close your gaps.
      </p>
      {content}
    </section>
  );

  if (status === "loading") {
    return section(<p className="text-sm text-neutral-500">Checking your CV…</p>);
  }
  if (status === "error") {
    return section(
      <>
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
        <button type="button" className={BUTTON} onClick={retry}>
          Try again
        </button>
      </>,
    );
  }

  const { suggestions } = data;
  // A removed bullet takes its decision with it, so that it does not come back accepted.
  const stale = Object.keys(decisions).filter((id) => !suggestions.some((s) => s.id === id));
  if (stale.length > 0) {
    setDecisions(Object.fromEntries(Object.entries(decisions).filter(([id]) => !stale.includes(id))));
  }
  if (suggestions.length === 0) {
    return section(<p className="text-sm">Your CV already reads well for this opening.</p>);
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

  return section(
    <>
      <p className="text-sm text-neutral-500">
        Accepted {accepted} / {suggestions.length}
      </p>
      <ul className="space-y-4">
        {suggestions.map(({ id, kind, before, after, reason, answer }) => (
          <li key={id} className="space-y-3 rounded-md border border-neutral-200 p-4">
            {kind === "add" ? (
              <div className="space-y-2 text-sm">
                <h3 className="font-medium text-neutral-500">New, from your answer</h3>
                <p className="whitespace-pre-wrap">{after.trim()}</p>
                <p className="whitespace-pre-wrap break-words text-neutral-500">
                  Your answer: {answer}
                </p>
              </div>
            ) : (
              <>
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <h3 className="font-medium text-neutral-500">Before</h3>
                  <p className="whitespace-pre-wrap">{before}</p>
                </div>
                <div>
                  <h3 className="font-medium text-neutral-500">After</h3>
                  <p className="whitespace-pre-wrap">{after}</p>
                </div>
              </div>
              <p className="text-sm text-neutral-500">{reason}</p>
              </>
            )}
            <div className="flex gap-2">
              {[true, false].map((accept) => (
                <button
                  key={String(accept)}
                  type="button"
                  className={PRESSED}
                  aria-pressed={decisions[id] === accept}
                  onClick={() => setDecisions({ ...decisions, [id]: accept })}
                >
                  {accept ? "Accept" : "Reject"}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <h3 className="font-semibold">Tailored CV</h3>
      <pre id="tailored-cv" className="whitespace-pre-wrap break-words font-sans text-sm">
        {tailored}
      </pre>
      <div className="flex items-center gap-2">
        <button type="button" className={BUTTON} onClick={copyTailored}>
          Copy
        </button>
        <button type="button" className={BUTTON} onClick={() => window.print()}>
          Print
        </button>
        {/* Gone once the text changes: the clipboard no longer matches it. */}
        <p role="status" className="text-sm text-neutral-500">
          {copy?.text === tailored &&
            (copy.ok ? "Copied to clipboard." : "Copy failed. Select the text and copy it.")}
        </p>
      </div>
    </>,
  );
}

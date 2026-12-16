"use client";

import { useAnalysis } from "@/components/analysis";

const SEVERITIES = ["high", "medium", "low"] as const;

export function ReadinessReport() {
  const { status, data, error, retry, rechecked } = useAnalysis();
  // After a re-check, a must-have that is now met is no longer a gap.
  const met = new Set(rechecked ? data?.mustHaves.filter((m) => m.met === "yes").map((m) => m.id) : []);
  const gaps = data?.gaps.filter(({ mustHaveId }) => !mustHaveId || !met.has(mustHaveId)) ?? [];

  return (
    <section className="space-y-6 wrap-break-word rounded-lg border border-neutral-200 bg-white p-6 print:border-0 print:p-0">
      <h2 className="text-lg font-semibold">Readiness report</h2>

      {status === "loading" && (
        <p role="status" className="animate-pulse text-sm text-neutral-500">
          Analysing your CV. This can take a minute…
        </p>
      )}

      {status === "error" && (
        <div role="alert" className="space-y-3">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white print:hidden"
          >
            Retry
          </button>
        </div>
      )}

      {status === "success" && (
        <>
          <div className="flex break-inside-avoid flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="text-6xl font-bold">
              {data.readinessScore}
              <span className="text-xl font-normal text-neutral-500">/100</span>
            </p>
            <p className="text-2xl font-semibold">{data.verdict}</p>
          </div>

          <div className="space-y-2">
            <h3 className="break-after-avoid font-semibold">Strengths</h3>
            <ul className="space-y-3">
              {data.strengths.map((strength, index) => (
                <li key={index} className="break-inside-avoid">
                  <p>{strength.text}</p>
                  <p className="text-sm text-neutral-500">From your CV: {strength.evidence}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="break-after-avoid font-semibold">Gaps</h3>
            {gaps.length === 0 ? (
              <p className="text-sm text-green-700">No gaps found for this opening. Nice work.</p>
            ) : (
              <ul className="space-y-2">
                {SEVERITIES.flatMap((severity) =>
                  gaps.filter((gap) => gap.severity === severity),
                ).map((gap, index) => (
                  <li key={index} className="break-inside-avoid">
                    <span className="mr-2 rounded border border-neutral-300 px-1.5 text-xs font-medium uppercase">
                      {gap.severity}
                    </span>
                    {gap.text}
                    {gap.mustHaveId && (
                      <span className="ml-2 whitespace-nowrap rounded bg-neutral-100 px-1.5 text-xs font-medium text-neutral-600">
                        Must-have
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="break-after-avoid font-semibold">Missing keywords</h3>
            {data.missingKeywords.length === 0 ? (
              <p className="text-sm text-green-700">
                No missing keywords. Your CV already speaks this opening’s language.
              </p>
            ) : (
              <>
                <p className="text-sm text-neutral-600">Only add these if they are true for you.</p>
                <ul className="flex flex-wrap gap-2">
                  {data.missingKeywords.map((keyword, index) => (
                    <li key={index} className="rounded-full bg-neutral-100 px-3 py-1 text-sm">
                      {keyword}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="break-inside-avoid space-y-2">
            <h3 className="font-semibold">Top 3 actions</h3>
            <ol className="list-decimal space-y-2 pl-5">
              {data.top3Actions.map((action, index) => (
                <li key={index}>{action}</li>
              ))}
            </ol>
          </div>
        </>
      )}
    </section>
  );
}

"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCandidateSession } from "@/components/candidate-session";
import type { JobSummary } from "@/lib/openings";

export function OpeningList({ openings, previewId }: { openings: JobSummary[]; previewId: string | null }) {
  const { jobId, setJobId } = useCandidateSession();

  // The previewed opening (from ?job=<id>) is the chosen one.
  useEffect(() => {
    if (previewId) setJobId(previewId);
  }, [previewId, setJobId]);

  const selected = openings.find((opening) => opening.id === (previewId ?? jobId));

  // Same-titled openings show first what the other one does not require, to tell them apart.
  const tags = (opening: JobSummary) => {
    const twin = openings.find((other) => other !== opening && other.title === opening.title);
    const shared = (skill: string) => Number(twin?.skillsRequired.includes(skill) ?? false);
    return [...opening.skillsRequired, ...opening.skillsNiceToHave]
      .sort((a, b) => shared(a) - shared(b))
      .slice(0, 5);
  };

  return (
    <>
      <ul className="max-h-80 divide-y divide-neutral-200 overflow-y-auto rounded-md border border-neutral-200">
        {openings.map((opening) => (
          <li key={opening.id}>
            <Link
              href={`/check?job=${opening.id}`}
              scroll={false}
              aria-current={opening === selected ? "true" : undefined}
              className="block p-3 hover:bg-neutral-50 aria-[current]:bg-neutral-100"
            >
              <span className="font-medium">{opening.title}</span>
              <span className="ml-2 text-sm text-neutral-500">{opening.seniority}</span>
              <span className="mt-1 flex flex-wrap gap-1">
                {tags(opening).map((skill) => (
                  <span key={skill} className="rounded bg-neutral-200 px-2 py-0.5 text-xs">
                    {skill}
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {selected && (
        <p className="text-sm">
          Selected: <strong>{selected.title}</strong> ({selected.seniority})
        </p>
      )}
    </>
  );
}

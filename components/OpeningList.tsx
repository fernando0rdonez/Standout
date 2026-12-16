"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useCandidateSession } from "@/components/candidate-session";
import { GroupedList, ListRow } from "@/components/ui/GroupedList";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { JobSummary } from "@/lib/openings";

type Level = "All" | "Senior" | "Semi Senior" | "Lead";

const LEVELS = (["All", "Senior", "Semi Senior", "Lead"] as const).map((value) => ({ value, label: value }));

const LEVEL_OF: Record<string, Level> = {
  Senior: "Senior",
  "Senior Advanced": "Senior",
  "Semi Senior": "Semi Senior",
  "Tech Lead": "Lead",
  "Principal Engineer": "Lead",
};

export function OpeningList({
  openings,
  previewId,
  preview,
}: {
  openings: JobSummary[];
  previewId: string | null;
  /** The description of the `previewId` opening. */
  preview: ReactNode;
}) {
  const { jobId, setJobId } = useCandidateSession();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Level>("All");

  // The previewed opening (from ?job=<id>) is the chosen one.
  useEffect(() => {
    if (previewId) setJobId(previewId);
  }, [previewId, setJobId]);

  const selectedId = jobId ?? previewId;

  function select(id: string) {
    setJobId(id);
    router.replace(`/check?job=${id}`, { scroll: false });
  }

  const shown = openings.filter(
    (opening) =>
      (level === "All" || LEVEL_OF[opening.seniority] === level) &&
      opening.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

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
      <div className="flex flex-wrap gap-3">
        <label className="flex min-h-11 flex-[1_1_260px] items-center gap-2 rounded-xl bg-neutral-100 px-3.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-neutral-950">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-4 flex-none text-neutral-500">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <span className="sr-only">Search openings by title</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </label>
        <SegmentedControl label="Seniority" options={LEVELS} value={level} onChange={setLevel} />
      </div>
      {shown.length === 0 ? (
        <p role="status" className="text-sm text-neutral-500">
          No openings match.
        </p>
      ) : (
        <GroupedList>
          {shown.map((opening) => (
            <ListRow
              key={opening.id}
              selected={opening.id === selectedId}
              onClick={() => select(opening.id)}
              below={
                opening.id === selectedId &&
                opening.id === previewId && (
                  <details key={opening.id} className="border-t border-divider px-5">
                    <summary className="cursor-pointer py-3 text-sm text-neutral-600">Role description</summary>
                    {preview}
                  </details>
                )
              }
            >
              <span className="block text-[15px] font-medium">{opening.title}</span>
              <span className="mt-1 block text-[13px] text-neutral-500">
                {[opening.seniority, tags(opening).join(", ")].filter(Boolean).join(" · ")}
              </span>
            </ListRow>
          ))}
        </GroupedList>
      )}
    </>
  );
}

// Shared by client and server: the score is computed in code, never taken from the model.
import type { Analysis, Verdict } from "@/lib/analysis-schema";

const POINTS = { yes: 1, partial: 0.5, no: 0 };

export function scoreMustHaves(mustHaves: Analysis["mustHaves"]): number {
  const total = mustHaves.reduce((sum, { met }) => sum + POINTS[met], 0);
  return Math.round((total / mustHaves.length) * 100);
}

export function verdictFor(score: number): Verdict {
  if (score >= 80) return "Strong match";
  if (score >= 60) return "Good match with gaps";
  if (score >= 40) return "Stretch";
  return "Not a match yet";
}

/** Each must-have keeps the better of its old and new grade, so a grade never goes down. */
export function mergeGrades(
  old: Analysis["mustHaves"],
  graded: Analysis["mustHaves"],
): Analysis["mustHaves"] {
  return old.map((mustHave) => {
    const next = graded.find(({ id }) => id === mustHave.id);
    return next && POINTS[next.met] > POINTS[mustHave.met] ? next : mustHave;
  });
}

import type { Suggestion } from "@/lib/analysis-schema";

/** The original CV with each accepted suggestion's span (empty for an add) replaced by its "after". No AI involved. */
export function applySuggestions(
  cvText: string,
  suggestions: Suggestion[],
  decisions: Readonly<Record<string, boolean>>,
): string {
  // Last span first, so the earlier offsets stay valid.
  // Reversed before the sort, so that adds at one point keep their order.
  return suggestions
    .filter(({ id }) => decisions[id])
    .reverse()
    .sort((a, b) => b.start - a.start)
    .reduce((text, { start, end, after }) => text.slice(0, start) + after + text.slice(end), cvText);
}

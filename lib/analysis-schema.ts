// Shared by client and server: the response of POST /api/analyze.
import { z } from "zod";

export const mustHaveSchema = z.object({
  id: z.string(),
  text: z.string(),
  met: z.enum(["yes", "partial", "no"]),
  evidence: z.string().optional(),
});

export const strengthSchema = z.object({ text: z.string(), evidence: z.string() });

export const gapSchema = z.object({
  text: z.string(),
  severity: z.enum(["high", "medium", "low"]),
  /** The opening's must-have the gap is about, when it is one. */
  mustHaveId: z.string().optional(),
});

export const verdictSchema = z.enum([
  "Strong match",
  "Good match with gaps",
  "Stretch",
  "Not a match yet",
]);

export const suggestionSchema = z.object({
  id: z.string(),
  /** Exactly cvText.slice(start, end). */
  before: z.string(),
  after: z.string(),
  reason: z.string(),
  start: z.number().int().nonnegative(),
  end: z.number().int().positive(),
});

export const analysisSchema = z.object({
  readinessScore: z.number().int().min(0).max(100),
  verdict: verdictSchema,
  mustHaves: z.array(mustHaveSchema).min(1),
  strengths: z.array(strengthSchema),
  gaps: z.array(gapSchema),
  missingKeywords: z.array(z.string()),
  top3Actions: z.array(z.string()).length(3),
  suggestions: z.array(suggestionSchema).max(8),
});

export type Analysis = z.infer<typeof analysisSchema>;
export type Verdict = z.infer<typeof verdictSchema>;
export type Suggestion = z.infer<typeof suggestionSchema>;

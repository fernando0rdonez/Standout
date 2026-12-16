import { analyze, recheck } from "@/lib/analysis";
import { answersSchema, rewriteSpansSchema } from "@/lib/analysis-schema";
import { aiErrorResponse } from "@/lib/claude";
import { CV_TEXT_MAX_CHARS, CV_TEXT_MIN_CHARS } from "@/lib/limits";
import { getOpening } from "@/lib/openings";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 300;

const reject = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request): Promise<Response> {
  const limited = rateLimit(request);
  if (limited) return limited;

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return reject(400, "Send the request as JSON.");
  }
  const body: unknown = await request.json().catch(() => null);
  const { jobId, cvText, answers, rewrites } = (body ?? {}) as {
    jobId?: unknown;
    cvText?: unknown;
    answers?: unknown;
    rewrites?: unknown;
  };

  if (typeof cvText !== "string") return reject(400, "The CV text is missing.");
  if (cvText.length > CV_TEXT_MAX_CHARS) {
    return reject(413, `Your CV is too long: the limit is ${CV_TEXT_MAX_CHARS} characters.`);
  }
  if (cvText.length < CV_TEXT_MIN_CHARS) {
    return reject(400, `Your CV is too short: it needs at least ${CV_TEXT_MIN_CHARS} characters.`);
  }
  const job = typeof jobId === "string" ? getOpening(jobId) : null;
  if (!job) return reject(400, "That opening is not available.");

  // With answers, only the answered must-haves are graded again. "rewrites" are the spans of the
  // CV that the first result already rewrites: no new bullet may touch them.
  const parsed = answersSchema.optional().safeParse(answers);
  const spans = rewriteSpansSchema.safeParse(rewrites ?? []);
  const ids = new Set(job.mustHaves.map(({ id }) => id));
  if (!spans.success || !parsed.success || parsed.data?.some(({ mustHaveId }) => !ids.has(mustHaveId))) {
    return reject(400, "Those answers are not valid.");
  }

  try {
    return Response.json(
      parsed.data ? await recheck(job, cvText, parsed.data, spans.data) : await analyze(job, cvText),
    );
  } catch (error) {
    return aiErrorResponse(error);
  }
}

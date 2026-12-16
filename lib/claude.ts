import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

const DEFAULT_MODEL = "claude-sonnet-5-5";

export type ClaudeErrorKind = "not_configured" | "invalid_output" | "refusal" | "api";

const MESSAGES: Record<ClaudeErrorKind, string> = {
  not_configured: "Server not configured: the AI service is unavailable.",
  invalid_output: "The AI response could not be read. Please try again.",
  refusal: "The AI declined to answer this request.",
  api: "The AI service failed. Please try again.",
};

/** Carries no prompt, CV or response content, so it is safe to log or return. */
export class ClaudeError extends Error {
  readonly status: number;

  constructor(readonly kind: ClaudeErrorKind) {
    super(MESSAGES[kind]);
    this.name = "ClaudeError";
    this.status = kind === "not_configured" ? 500 : 502;
  }
}

function fail(route: string, kind: ClaudeErrorKind): never {
  const error = new ClaudeError(kind);
  console.error("AI request failed", { route, status: error.status, kind });
  throw error;
}

export async function generateJson<T>({
  route,
  system,
  prompt,
  schema,
}: {
  /** Route path, used only in error logs. */
  route: string;
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
}): Promise<T> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) fail(route, "not_configured");

  // logLevel "off" keeps the SDK's own logging (ANTHROPIC_LOG) from printing request bodies.
  const client = new Anthropic({ apiKey, logLevel: "off" });
  const format = zodOutputFormat(schema);

  // One retry, for invalid output only: the SDK already retries transient API errors.
  for (let attempt = 0; attempt < 2; attempt++) {
    let response: Anthropic.Message;
    try {
      response = await client.messages.create({
        model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
        max_tokens: 16000,
        system,
        messages: [{ role: "user", content: prompt }],
        output_config: { format },
      });
    } catch {
      fail(route, "api");
    }
    if (response.stop_reason === "refusal") fail(route, "refusal");

    const text = response.content.map((block) => (block.type === "text" ? block.text : "")).join("");
    try {
      return format.parse(text);
    } catch {
      // Invalid output. The parse error quotes the response, so it is dropped.
    }
  }
  fail(route, "invalid_output");
}

/** Turns an error from an AI route into its JSON response. */
export function aiErrorResponse(error: unknown): Response {
  if (!(error instanceof ClaudeError)) throw error;
  return Response.json({ error: error.message }, { status: error.status });
}

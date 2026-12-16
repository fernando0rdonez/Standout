import "server-only";
import { RATE_LIMIT_REQUESTS, RATE_LIMIT_WINDOW_MS } from "@/lib/limits";

// In memory, so each server instance counts on its own.
const hits = new Map<string, number[]>();

/** Records a request from `ip`; false when it is over the limit. */
export function allowRequest(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < RATE_LIMIT_WINDOW_MS);
  const allowed = recent.length < RATE_LIMIT_REQUESTS;
  if (allowed) recent.push(now);
  hits.set(ip, recent);
  return allowed;
}

/** For AI routes: the 429 response to return, or null to carry on. */
export function rateLimit(request: Request): Response | null {
  // Vercel sets x-forwarded-for itself, so the client cannot spoof it there.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (allowRequest(ip)) return null;
  return Response.json(
    { error: "You've made a lot of requests. Please wait a few minutes and try again." },
    { status: 429 },
  );
}

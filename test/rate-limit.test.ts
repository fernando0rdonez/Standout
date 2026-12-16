import { describe, expect, it } from "vitest";
import { RATE_LIMIT_WINDOW_MS } from "@/lib/limits";
import { allowRequest, rateLimit } from "@/lib/rate-limit";

describe("rate limit", () => {
  it("refuses the 11th request within 10 minutes, per IP", () => {
    for (let i = 0; i < 10; i++) expect(allowRequest("a", i)).toBe(true);
    expect(allowRequest("a", 10)).toBe(false);
    expect(allowRequest("b", 10)).toBe(true);
    expect(allowRequest("a", RATE_LIMIT_WINDOW_MS)).toBe(true);
  });

  it("answers 429 with a message once over the limit", async () => {
    const request = new Request("http://test", { headers: { "x-forwarded-for": "1.2.3.4" } });
    for (let i = 0; i < 10; i++) expect(rateLimit(request)).toBeNull();
    const response = rateLimit(request);
    expect(response?.status).toBe(429);
    expect((await response?.json()).error).toMatch(/wait a few minutes/);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { aiErrorResponse, ClaudeError, generateJson } from "@/lib/claude";

const create = vi.hoisted(() => vi.fn());
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create };
  },
}));

const request = {
  route: "/api/test",
  system: "SECRET-SYSTEM",
  prompt: "SECRET-CV",
  schema: z.object({ score: z.number() }),
};
const reply = (text: string, stop_reason = "end_turn") => ({
  stop_reason,
  content: [{ type: "text", text }],
});

const consoleSpies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
  vi.spyOn(console, method).mockImplementation(() => {}),
);
const logged = () => JSON.stringify(consoleSpies.flatMap((spy) => spy.mock.calls));

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("ANTHROPIC_MODEL", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("generateJson", () => {
  it("returns typed JSON", async () => {
    create.mockResolvedValue(reply('{"score":80}'));
    const result: { score: number } = await generateJson(request);
    expect(result).toEqual({ score: 80 });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0]).toMatchObject({ model: "claude-sonnet-5-5", system: "SECRET-SYSTEM" });
  });

  it("retries invalid output once", async () => {
    create.mockResolvedValueOnce(reply("SECRET-REPLY")).mockResolvedValueOnce(reply('{"score":1}'));
    await expect(generateJson(request)).resolves.toEqual({ score: 1 });
    expect(create).toHaveBeenCalledTimes(2);
  });

  it.each(["SECRET-REPLY", '{"score":"SECRET-REPLY"}'])(
    "throws a typed error after two invalid replies (%s)",
    async (text) => {
      create.mockResolvedValue(reply(text));
      await expect(generateJson(request)).rejects.toMatchObject({ kind: "invalid_output", status: 502 });
      expect(create).toHaveBeenCalledTimes(2);
      expect(logged()).toContain("invalid_output");
      expect(logged()).not.toContain("SECRET");
    },
  );

  it("does not leak content from API errors or refusals", async () => {
    create.mockRejectedValueOnce(new Error("bad request: SECRET-CV"));
    await expect(generateJson(request)).rejects.toMatchObject({ kind: "api" });
    create.mockResolvedValueOnce(reply("SECRET-REPLY", "refusal"));
    await expect(generateJson(request)).rejects.toBeInstanceOf(ClaudeError);
    expect(logged()).not.toContain("SECRET");
  });

  it("makes a route answer 500 'server not configured' without a key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const POST = () => generateJson(request).then(Response.json, aiErrorResponse);
    const response = await POST();
    expect(response.status).toBe(500);
    expect((await response.json()).error).toMatch(/server not configured/i);
    expect(create).not.toHaveBeenCalled();
  });
});

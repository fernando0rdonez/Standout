import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/skills-test/route";
import { CV_TEXT_MAX_CHARS, CV_TEXT_MIN_CHARS, RATE_LIMIT_REQUESTS } from "@/lib/limits";
import { listOpenings } from "@/lib/openings";
import { lengthGivesAway } from "@/lib/skills-test";

const create = vi.hoisted(() => vi.fn());
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create };
  },
}));

const questions = Array.from({ length: 8 }, (_, i) => ({
  topic: `Topic ${i}`,
  focus: i < 4 ? "gap" : "must-have",
  question: `Question ${i}?`,
  options: ["A", "B", "C", "D"],
  correctIndex: i % 4,
  explanation: "Because.",
}));
const reply = (list: unknown[]) => ({
  stop_reason: "end_turn",
  content: [{ type: "text", text: JSON.stringify({ questions: list }) }],
});
const withFirst = (change: object) => [{ ...questions[0], ...change }, ...questions.slice(1)];

// `count` questions whose correct option has `length` characters against wrong ones of 10.
const longAnswers = (count: number, length = 16, tag = "x") =>
  questions.map((q, i) => ({
    ...q,
    correctIndex: 0,
    options: i < count ? [tag.repeat(length), "b".repeat(10), "c".repeat(10), "d".repeat(10)] : q.options,
  }));

const valid = { jobId: listOpenings()[0].id, cvText: "x".repeat(CV_TEXT_MIN_CHARS) };
let ip = 0;
const post = (body: unknown, from = `10.0.0.${++ip}`) =>
  POST(
    new Request("http://test/api/skills-test", {
      method: "POST",
      headers: { "x-forwarded-for": from },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("POST /api/skills-test", () => {
  it("returns exactly 8 questions", async () => {
    create.mockResolvedValue(reply(questions));
    const response = await post(valid);
    expect(response.status).toBe(200);
    const returned: typeof questions = (await response.json()).questions;
    expect(returned).toHaveLength(8);
    returned.forEach((q, i) => {
      expect([...q.options].sort()).toEqual(questions[i].options);
      expect(q.options[q.correctIndex]).toBe(questions[i].options[questions[i].correctIndex]);
    });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("shuffles the options, keeping correctIndex on the correct one", async () => {
    create.mockResolvedValue(reply(questions.map((q) => ({ ...q, correctIndex: 0 }))));
    const random = vi.spyOn(Math, "random");
    for (let i = 0; i < 32; i++) random.mockReturnValueOnce(1 - (i % 4) / 4);
    const returned: typeof questions = (await (await post(valid)).json()).questions;
    expect(returned[0]).toMatchObject({ options: ["D", "C", "B", "A"], correctIndex: 3 });
  });

  it.each([
    ["3 options", withFirst({ options: ["A", "B", "C"] })],
    ["repeated options", withFirst({ options: ["A", "a ", "C", "D"] })],
    ["two correct answers", withFirst({ correctIndex: [0, 1] })],
    ["correctIndex out of range", withFirst({ correctIndex: 4 })],
    ["missing explanation", withFirst({ explanation: undefined })],
    ["empty explanation", withFirst({ explanation: "  " })],
    ["duplicate questions", withFirst({ question: "question 1?" })],
    ["7 questions", questions.slice(1)],
    ["9 questions", [...questions, { ...questions[0], question: "Extra?" }]],
    ["3 gap questions", withFirst({ focus: "must-have" })],
  ])("asks once more, then errors, on %s", async (_, list) => {
    create.mockResolvedValue(reply(list));
    const response = await post(valid);
    expect(response.status).toBe(502);
    expect(await response.json()).toHaveProperty("error");
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("accepts a valid second reply", async () => {
    create.mockResolvedValueOnce(reply(questions.slice(1))).mockResolvedValueOnce(reply(questions));
    expect((await post(valid)).status).toBe(200);
  });

  it("counts a correct option as too long only above 1.5x, in more than 2 questions", () => {
    expect(lengthGivesAway(longAnswers(8, 15) as never)).toBe(false);
    expect(lengthGivesAway(longAnswers(2) as never)).toBe(false);
    expect(lengthGivesAway(longAnswers(3) as never)).toBe(true);
  });

  const firstCorrect = async (response: Response) => {
    const [q] = (await response.json()).questions;
    return q.options[q.correctIndex];
  };

  it("retries once when length gives answers away, and returns the retry's set even if it does too", async () => {
    create.mockResolvedValueOnce(reply(longAnswers(3))).mockResolvedValueOnce(reply(longAnswers(3, 16, "y")));
    const response = await post(valid);
    expect(response.status).toBe(200);
    expect(await firstCorrect(response)).toBe("y".repeat(16));
    expect(create).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["invalid", () => create.mockResolvedValueOnce(reply([]))],
    ["a refusal", () => create.mockResolvedValueOnce({ stop_reason: "refusal", content: [] })],
    ["an API failure", () => create.mockRejectedValueOnce(new Error("down"))],
  ])("keeps the first set when the length retry is %s", async (_, retry) => {
    create.mockResolvedValueOnce(reply(longAnswers(3)));
    retry();
    const response = await post(valid);
    expect(response.status).toBe(200);
    expect(await firstCorrect(response)).toBe("x".repeat(16));
    expect(create).toHaveBeenCalledTimes(2);
  });

  it.each([
    [400, "not json"],
    [400, { jobId: valid.jobId }],
    [400, { ...valid, jobId: "nope" }],
    [400, { ...valid, cvText: "short" }],
    [413, { ...valid, cvText: "x".repeat(CV_TEXT_MAX_CHARS + 1) }],
  ])("answers %i before calling Claude (%#)", async (status, body) => {
    expect((await post(body)).status).toBe(status);
    expect(create).not.toHaveBeenCalled();
  });

  it("rate limits before calling Claude", async () => {
    for (let i = 0; i < RATE_LIMIT_REQUESTS; i++) await post("not json", "10.9.9.9");
    expect((await post(valid, "10.9.9.9")).status).toBe(429);
    expect(create).not.toHaveBeenCalled();
  });
});

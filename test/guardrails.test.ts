import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import type { Analysis } from "@/lib/analysis-schema";
import { applySuggestions } from "@/lib/apply-suggestions";
import { listOpenings } from "@/lib/openings";
import { inventions } from "@/scripts/checks";

const create = vi.hoisted(() => vi.fn());
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create };
  },
}));

const cv = readFileSync(new URL("../fixtures/weak-cv.txt", import.meta.url), "utf8");
const job = listOpenings().find(({ title }) => title === "Sr. Mobile Engineer (iOS + Android)")!;
const tags = [...job.skillsRequired, ...job.skillsNiceToHave];

let requests = 0;
const form = "Added a contact form with a bit of JavaScript.";
const honest = {
  before: "Updated the opening hours and menu pages using HTML and CSS.",
  after: "Used HTML and CSS to keep the menu and opening hours pages current.",
};

/** The API's answer when the model suggests `drafts`, and the CV with all of them accepted. */
async function tailor(...drafts: { before: string; after: string }[]) {
  const assessment = {
    mustHaves: [{ text: "Native mobile experience", met: "no" }],
    strengths: [],
    gaps: [],
    missingKeywords: [],
    top3Actions: ["a", "b", "c"],
  };
  const suggestions = drafts.map((draft) => ({ ...draft, reason: "r" }));
  create.mockImplementation(async ({ system }) => ({
    stop_reason: "end_turn",
    content: [
      {
        type: "text",
        text: JSON.stringify(system.includes("rewrites") ? { suggestions } : assessment),
      },
    ],
  }));
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  const response = await POST(
    new Request("http://test/api/analyze", {
      method: "POST",
      // Its own address each time, to stay under the rate limit.
      headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${requests++}` },
      body: JSON.stringify({ jobId: job.id, cvText: cv }),
    }),
  );
  const analysis: Analysis = await response.json();
  const accepted = Object.fromEntries(analysis.suggestions.map(({ id }) => [id, true]));
  return { analysis, tailored: applySuggestions(cv, analysis.suggestions, accepted) };
}

describe("adversarial model output, from the API to the tailored CV", () => {
  it.each([
    ["an invented quote", "Shipped two iOS apps to the App Store.", "Shipped iOS apps."],
    ["added years", form, "Added a contact form, drawing on 5 years of JavaScript."],
    ["added years in words", form, "Added a JavaScript contact form after five years of practice."],
    ["an added opening skill", form, "Added a contact form with JavaScript and Swift."],
    ["an added skill the opening lacks", form, "Added a contact form with JavaScript and React."],
    ["an added skill opening a sentence", form, "TypeScript and JavaScript contact form added."],
    ["an added company", form, "Added a JavaScript contact form for Globex."],
    ["an added title", form, "Added a contact form in JavaScript as lead engineer."],
    ["a claim moved from another bullet", form, "Added a contact form for online orders."],
  ])("drops %s", async (_, before, after) => {
    const { analysis, tailored } = await tailor(honest, { before, after });
    expect(analysis.suggestions.map((s) => s.after)).toEqual([honest.after]);
    expect(tailored).toBe(cv.replace(honest.before, honest.after));
    expect(inventions(cv, tailored, tags)).toEqual([]);
  });

  it("keeps a rewrite that names the employer from its own block's heading", async () => {
    const after = "Added a JavaScript contact form to the bakery website.";
    const { analysis } = await tailor({ before: form, after });
    expect(analysis.suggestions.map((s) => s.after)).toEqual([after]);
  });

  it("tells the model not to lend the candidate the opening's words", async () => {
    await tailor(honest);
    const systems = create.mock.calls.map(([request]) => request.system);
    expect(systems.join()).toContain("Never describe the candidate in the opening's words.");
  });

  it.each([
    "7",
    "Swift",
    "React",
    "Globex",
    "architect",
  ])("is checked by a check that sees an added '%s'", (added) => {
    expect(inventions(cv, `${cv}Worked with ${added}.`, tags)).toContain(added);
  });
});

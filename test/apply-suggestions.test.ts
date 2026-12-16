import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import sample from "@/fixtures/analysis.sample.json";
import type { Suggestion } from "@/lib/analysis-schema";
import { applySuggestions } from "@/lib/apply-suggestions";

const cv = "alpha beta gamma delta";
const suggestion = (id: string, before: string, after: string) => {
  const start = cv.indexOf(before);
  return { id, kind: "rewrite" as const, before, after, reason: "why", start, end: start + before.length };
};
// Out of order, and each "after" changes the length.
const suggestions = [
  suggestion("s1", "gamma", "G"),
  suggestion("s2", "alpha", "the first letter"),
  suggestion("s3", "delta", "the fourth letter"),
];

describe("applySuggestions", () => {
  it("returns the original text when nothing is accepted", () => {
    expect(applySuggestions(cv, suggestions, {})).toBe(cv);
  });

  it("replaces exactly the span of one accepted suggestion", () => {
    expect(applySuggestions(cv, suggestions, { s1: true })).toBe("alpha beta G delta");
  });

  it("applies several accepted suggestions at different positions", () => {
    expect(applySuggestions(cv, suggestions, { s1: true, s2: true, s3: true })).toBe(
      "the first letter beta G the fourth letter",
    );
  });

  it("inserts adds at their point, in their order, beside replacements", () => {
    const add = (id: string, after: string, at: number) => ({
      ...suggestion(id, "", after),
      kind: "add" as const,
      start: at,
      end: at,
    });
    const adds = [add("a1", " one", 10), add("a2", " two", 10)];
    expect(applySuggestions(cv, [...suggestions, ...adds], { a1: true, a2: true, s2: true })).toBe(
      "the first letter beta one two gamma delta",
    );
  });

  it("changes nothing for rejected suggestions", () => {
    expect(applySuggestions(cv, suggestions, { s1: false, s2: true, s3: false })).toBe(
      "the first letter beta gamma delta",
    );
  });
});

describe("applySuggestions on the sample CV", () => {
  const sampleCv = readFileSync("fixtures/analysis.sample.cv.txt", "utf8");
  const all = Object.fromEntries(sample.suggestions.map(({ id }) => [id, true]));

  it("applies every suggestion at its real offsets", () => {
    // Spans do not overlap, so each "before" can be swapped by its text to get the same result.
    const expected = sample.suggestions.reduce(
      (text, { before, after }) => text.replace(before, () => after),
      sampleCv,
    );
    expect(applySuggestions(sampleCv, sample.suggestions as Suggestion[], all)).toBe(expected);
  });
});

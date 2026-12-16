import { describe, expect, it } from "vitest";
import data from "@/data/jobs.json";
import { getOpening, listOpenings, type Job } from "@/lib/openings";

describe("openings", () => {
  it("lists the 23 accepting openings without descriptions", () => {
    const openings = listOpenings();
    expect(openings).toHaveLength(23);
    for (const opening of openings) {
      expect(opening.acceptingApplications).toBe(true);
      expect(opening).not.toHaveProperty("description");
      expect(opening).not.toHaveProperty("mustHaves");
    }
  });

  it("returns a full opening by id, or null when unknown", () => {
    const { id } = listOpenings()[0];
    expect(getOpening(id)).toMatchObject({ id, description: expect.stringContaining("#") });
    expect(getOpening("unknown")).toBeNull();
  });

  it.each(data as Job[])("has fixed must-haves for $title", ({ description, mustHaves }) => {
    expect(mustHaves.length).toBeGreaterThan(0);
    expect(new Set(mustHaves.map(({ id }) => id)).size).toBe(mustHaves.length);

    // "5+ years", "+ 5 years" and "Five or more years", as the postings write it.
    const asked = [...description.matchAll(/(\d+)\+ years|\+ (\d+) years|(Five) or more years/g)].map(
      ([, plus, before, word]) => (word ? 5 : Number(plus ?? before)),
    );
    const marked = mustHaves.filter(({ kind }) => kind === "years").map(({ min }) => min);
    for (const years of asked) expect(marked).toContain(years);
  });
});

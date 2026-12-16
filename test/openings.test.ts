import { describe, expect, it } from "vitest";
import { getOpening, listOpenings } from "@/lib/openings";

describe("openings", () => {
  it("lists the 23 accepting openings without descriptions", () => {
    const openings = listOpenings();
    expect(openings).toHaveLength(23);
    for (const opening of openings) {
      expect(opening.acceptingApplications).toBe(true);
      expect(opening).not.toHaveProperty("description");
    }
  });

  it("returns a full opening by id, or null when unknown", () => {
    const { id } = listOpenings()[0];
    expect(getOpening(id)).toMatchObject({ id, description: expect.stringContaining("#") });
    expect(getOpening("unknown")).toBeNull();
  });
});

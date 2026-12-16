// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResumeCheck } from "@/components/ResumeCheck";
import fixture from "@/fixtures/analysis.sample.json";
import type { Analysis } from "@/lib/analysis-schema";

const cvText = readFileSync(resolve("fixtures/analysis.sample.cv.txt"), "utf8");
const analysis = vi.hoisted(() => ({ data: null as unknown }));

vi.mock("@/components/analysis", () => ({
  useAnalysis: () => ({ status: "success", data: analysis.data, error: null, retry: vi.fn() }),
}));
vi.mock("@/components/candidate-session", () => ({ useCandidateSession: () => ({ cvText }) }));

const show = (data: Analysis = fixture as Analysis) => {
  analysis.data = data;
  return render(<ResumeCheck />);
};
const tailored = () => document.getElementById("tailored-cv")!.textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const toggle = (index: number) => fireEvent.click(screen.getAllByRole("switch")[index]);

afterEach(cleanup);

describe("ResumeCheck", () => {
  it("shows every suggestion with before, after and reason", () => {
    show();
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(fixture.suggestions.length);
    fixture.suggestions.forEach(({ before, after, reason }, i) => {
      for (const text of [before, after, reason]) {
        // Exact text, line breaks and runs of spaces included.
        expect(within(items[i]).getByText((_, node) => node?.textContent === text)).toBeTruthy();
      }
    });
    screen.getByText("Accepted 0 / 4");
    expect(tailored()).toBe(cvText);
  });

  it("restores the previous text when an accepted suggestion is rejected", () => {
    show();
    toggle(0);
    const previous = tailored();
    toggle(1);
    expect(tailored()).toContain(fixture.suggestions[1].after);
    screen.getByText("Accepted 2 / 4");
    toggle(1);
    expect(tailored()).toBe(previous);
    screen.getByText("Accepted 1 / 4");
  });

  it("copies the tailored CV and confirms it, and prints", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    show();
    toggle(0);
    click("Copy tailored CV");
    expect(writeText).toHaveBeenCalledWith(tailored());
    await screen.findByText("Copied to clipboard.");
    click("Print");
    expect(print).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("shows the empty state without suggestions", () => {
    show({ ...(fixture as Analysis), suggestions: [] });
    screen.getByText("Your CV already reads well for this opening.");
  });
});

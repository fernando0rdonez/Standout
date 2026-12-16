// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AnalysisProvider } from "@/components/analysis";
import { ResultsViews } from "@/components/ResultsViews";
import fixture from "@/fixtures/analysis.sample.json";

const cvText = readFileSync(resolve("fixtures/analysis.sample.cv.txt"), "utf8");
vi.mock("@/components/candidate-session", () => ({
  useCandidateSession: () => ({ jobId: "job", cvText }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("keeps decisions across the views without a new analysis, until a replay", async () => {
  const fetch = vi.fn().mockImplementation(async () => Response.json(fixture));
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("scrollTo", vi.fn());
  render(
    <AnalysisProvider>
      <ResultsViews openings={[{ id: "job", title: "Engineer", mustHaves: 9 }]} />
    </AnalysisProvider>,
  );
  const click = (role: string, name: string | RegExp) =>
    fireEvent.click(screen.getByRole(role, { name }));

  fireEvent.click(await screen.findByRole("tab", { name: "Rewrites · 4" }));
  for (const i of [0, 1]) fireEvent.click(screen.getAllByRole("switch")[i]);
  for (const view of [/^Close your gaps/, /^Skills test/]) {
    click("button", view);
    click("button", "Back to results");
  }
  screen.getByText("Accepted 2 / 4");
  expect(fetch).toHaveBeenCalledTimes(1);

  click("button", "Replay analysis");
  screen.getByRole("heading", { name: "Analysing your CV" });
  await screen.findByRole("tab", { name: /Rewrites/ });
  expect(fetch).toHaveBeenCalledTimes(2);
  screen.getByText("Accepted 0 / 4");
});

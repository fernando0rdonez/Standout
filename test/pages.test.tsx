import type { PropsWithChildren } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CheckPage from "@/app/check/page";
import HomePage from "@/app/page";
import ResultsPage from "@/app/results/page";

const replace = vi.fn();
const session = vi.hoisted(() => ({ jobId: null as string | null, cvText: null as string | null }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/components/candidate-session", () => ({
  useCandidateSession: () => session,
  CandidateSessionProvider: ({ children }: PropsWithChildren) => children,
}));
// Static rendering skips effects; run them so the redirect can be observed.
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: (effect: () => void) => effect(),
}));

const check = async (notice?: string) =>
  renderToStaticMarkup(
    await CheckPage({ params: Promise.resolve({}), searchParams: Promise.resolve({ notice }) }),
  );

beforeEach(() => {
  Object.assign(session, { jobId: null, cvText: null });
  replace.mockClear();
});

describe("pages", () => {
  it("render their slots", async () => {
    expect(renderToStaticMarkup(<HomePage />)).toContain("Standout");
    const html = await check();
    expect(html).toContain("Choose an opening");
    expect(html).toContain("Add your CV");
    expect(html).not.toContain("Nothing was kept");

    Object.assign(session, { jobId: "job", cvText: "cv" });
    const results = renderToStaticMarkup(<ResultsPage />);
    for (const title of ["Readiness report", "Resume check", "Skills test", "Mock interview"]) {
      expect(results).toContain(title);
    }
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([
    { jobId: "job", cvText: "x".repeat(300), enabled: true },
    { jobId: "job", cvText: "x".repeat(30_000), enabled: true },
    { jobId: "job", cvText: "x".repeat(299), enabled: false },
    { jobId: "job", cvText: "x".repeat(30_001), enabled: false },
    { jobId: null, cvText: "x".repeat(300), enabled: false },
  ])("enables Analyze only with an opening and a valid CV ($jobId, $enabled)", async ({ enabled, ...values }) => {
    Object.assign(session, values);
    const html = await check();
    expect(/<button[^>]* disabled=""/.test(html)).toBe(!enabled);
    expect(html).toContain("300 to 30,000");
  });

  it.each([
    { jobId: null, cvText: null },
    { jobId: "job", cvText: null },
    { jobId: null, cvText: "cv" },
  ])("redirects /results to /check with the note (%o)", async (values) => {
    Object.assign(session, values);
    expect(renderToStaticMarkup(<ResultsPage />)).toBe("");
    expect(replace).toHaveBeenCalledWith("/check?notice=nothing-kept");
    expect(await check("nothing-kept")).toContain("Nothing was kept");
  });
});

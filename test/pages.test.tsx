import type { PropsWithChildren } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CheckPage from "@/app/check/page";
import HomePage from "@/app/page";
import ResultsPage from "@/app/results/page";
import { listOpenings } from "@/lib/openings";

const replace = vi.fn();
const session = vi.hoisted(() => ({
  jobId: null as string | null,
  cvText: null as string | null,
  setJobId: vi.fn(),
}));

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

const check = async (notice?: string, job?: string) =>
  renderToStaticMarkup(
    await CheckPage({ params: Promise.resolve({}), searchParams: Promise.resolve({ notice, job }) }),
  );

const home = async (job?: string) =>
  renderToStaticMarkup(
    await HomePage({ params: Promise.resolve({}), searchParams: Promise.resolve({ job }) }),
  );

const privacy =
  "Standout doesn&#x27;t store your CV or your results. Your CV is sent to the Claude API only to analyse it, then discarded.";

beforeEach(() => {
  Object.assign(session, { jobId: null, cvText: null });
  replace.mockClear();
  session.setJobId.mockClear();
});

describe("pages", () => {
  it("render their slots", async () => {
    const html = await check();
    expect(html).toContain("Choose the opening");
    expect(html).toContain("Your CV");
    expect(html).not.toContain("Nothing was kept");

    Object.assign(session, { jobId: "job", cvText: "cv" });
    const results = renderToStaticMarkup(<ResultsPage />);
    for (const title of ["Readiness report", "Resume check", "Skills test", "Mock Interview — coming soon"]) {
      expect(results).toContain(title);
    }
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows the hook, the 3 steps and the CTA on /", async () => {
    const html = await home();
    for (const text of [
      "Don&#x27;t let your referral get overlooked",
      "Pick a real opening",
      "Add your CV",
      "Improve and prove it",
      "Check my CV",
      "Mock interview — coming soon",
    ]) {
      expect(html).toContain(text);
    }
    expect(html).toContain('href="/check"');
    expect(await home("abc-123")).toContain('href="/check?job=abc-123"');
  });

  it("shows the privacy notice on /, /check and /results", async () => {
    expect(await home()).toContain(privacy);
    expect(await check()).toContain(privacy);
    Object.assign(session, { jobId: "job", cvText: "cv" });
    expect(renderToStaticMarkup(<ResultsPage />)).toContain(privacy);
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

  it("selects and previews the opening in ?job", async () => {
    const [first, second] = listOpenings();
    for (const { id } of [first, second]) {
      const html = await check(undefined, id);
      expect(session.setJobId).toHaveBeenLastCalledWith(id);
      expect(html).toContain('aria-pressed="true"');
      expect(html).toContain("<article");
      expect(html).not.toContain("Opening not found");
    }
    const html = await check(undefined, first.id);
    expect(html).toMatch(/<h[1-3]>/);
    expect(html).toContain("<li ");
  });

  it("shows the list with a note for an unknown ?job", async () => {
    const html = await check(undefined, "unknown");
    expect(html).toContain("Opening not found");
    expect(html).toContain(listOpenings()[0].title);
    expect(html).not.toContain("<article");
    expect(session.setJobId).not.toHaveBeenCalled();
  });

  it("shows different leading tags for same-titled openings", async () => {
    const rows = (await check()).split("<li ").filter((row) => row.includes("Python Engineer B."));
    const firstTags = rows.map((row) => row.match(/ · ([^<,]+)/)?.[1]);
    expect(firstTags).toEqual(["SQL", "Django"]);
  });
});

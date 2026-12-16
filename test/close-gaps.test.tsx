// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalysisProvider } from "@/components/analysis";
import { CloseGaps } from "@/components/CloseGaps";
import { ReadinessReport } from "@/components/ReadinessReport";
import { ResumeCheck } from "@/components/ResumeCheck";
import type { Analysis } from "@/lib/analysis-schema";

const cv = "Built internal tools.";

vi.mock("@/components/candidate-session", () => ({
  useCandidateSession: () => ({ jobId: "job", cvText: cv }),
}));

const mustHave = (id: string, met: "yes" | "partial" | "no") => ({ id, text: `Need ${id}`, met });
const gap = (mustHaveId: string, severity: "high" | "medium" | "low") => ({
  text: `Gap ${mustHaveId}`,
  severity,
  mustHaveId,
});

// 1 yes + 1 partial of 6: 25.
const first: Analysis = {
  readinessScore: 25,
  verdict: "Not a match yet",
  mustHaves: [
    mustHave("done", "yes"),
    mustHave("half", "partial"),
    mustHave("low", "no"),
    mustHave("high", "no"),
    mustHave("medium", "no"),
    mustHave("unlinked", "no"),
  ],
  strengths: [],
  gaps: [gap("half", "high"), gap("low", "low"), gap("high", "high"), gap("medium", "medium")],
  missingKeywords: [],
  top3Actions: ["a", "b", "c"],
  suggestions: [{ id: "s1", kind: "rewrite", before: cv, after: "Developed tools.", reason: "r", start: 0, end: cv.length }],
};

const recheckReply = (...mustHaves: Analysis["mustHaves"]) =>
  Response.json({ mustHaves, suggestions: [] });

const add = (answer: string, bullet: string): Analysis["suggestions"][number] => ({
  id: `add:high:${bullet}`,
  kind: "add",
  before: "",
  after: `\n- ${bullet}`,
  reason: "",
  start: cv.length,
  end: cv.length,
  mustHaveId: "high",
  answer,
});
const addReply = (...suggestions: Analysis["suggestions"]) =>
  Response.json({ mustHaves: [mustHave("high", "yes")], suggestions });

const setup = async (data = first, ...replies: Response[]) => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json(data));
  for (const reply of replies) fetch.mockResolvedValueOnce(reply);
  vi.stubGlobal("fetch", fetch);
  render(
    <AnalysisProvider>
      <ReadinessReport />
      <ResumeCheck />
      <CloseGaps />
    </AnalysisProvider>,
  );
  await screen.findByText("Strengths");
  return fetch;
};

const questions = () => screen.queryAllByText(/^This role requires:/).map((p) => p.textContent);
const choose = (name: "Yes" | "No", question: number) =>
  fireEvent.click(screen.getAllByRole("button", { name })[question]);
const submit = () => screen.getByRole<HTMLButtonElement>("button", { name: "Re-check my fit" });
const type = (value: string) => fireEvent.change(screen.getByRole("textbox"), { target: { value } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("CloseGaps", () => {
  it("asks at most 3, 'no' first, by the severity of their gap", async () => {
    await setup();
    expect(questions()).toEqual(
      ["high", "medium", "low"].map((id) => `This role requires: Need ${id}. Have you done this?`),
    );
  });

  it("asks about 'partial' after every 'no'", async () => {
    await setup({ ...first, mustHaves: [mustHave("half", "partial"), mustHave("low", "no")] });
    expect(questions().map((q) => q!.split(".")[0])).toEqual([
      "This role requires: Need low",
      "This role requires: Need half",
    ]);
  });

  it("is hidden when every must-have is met", async () => {
    await setup({ ...first, mustHaves: [mustHave("done", "yes")] });
    expect(screen.queryByText("Close your gaps")).toBeNull();
    expect(screen.getByText(/To raise your score, close your gaps\./)).toBeTruthy();
  });

  it("is ready once every question is answered and every Yes has text", async () => {
    await setup();
    choose("No", 0);
    choose("No", 1);
    expect(submit().disabled).toBe(true);
    choose("Yes", 2);
    expect(submit().disabled).toBe(true);
    expect(screen.getByRole("textbox", { name: /What did you do\?/ }).getAttribute("maxlength")).toBe("500");
    type("Built it.");
    expect(screen.getByText("9/500")).toBeTruthy();
    expect(submit().disabled).toBe(false);
  });

  it("answering No everywhere keeps the score and makes no request", async () => {
    const fetch = await setup();
    for (const question of [0, 1, 2]) choose("No", question);
    fetch.mockClear();
    fireEvent.click(submit());
    expect(
      screen.getByText("Your score stays at 25: answering No doesn't change what your CV shows."),
    ).toBeTruthy();
    expect(screen.getByText("Not a match yet")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows the score change and keeps the rewrites and decisions", async () => {
    const fetch = await setup(
      first,
      recheckReply(mustHave("high", "yes"), mustHave("medium", "partial")),
    );
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    choose("Yes", 0);
    type("Ran CI for 4 services.");
    choose("No", 1);
    choose("No", 2);
    fireEvent.click(submit());

    await screen.findByText("25 → 50", { exact: false });
    expect(screen.getByText("Need high: no → yes")).toBeTruthy();
    expect(screen.getAllByText("Stretch")).toHaveLength(1 + 1);
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
      jobId: "job",
      cvText: cv,
      answers: [
        { mustHaveId: "high", answer: "yes", text: "Ran CI for 4 services." },
        { mustHaveId: "medium", answer: "no" },
        { mustHaveId: "low", answer: "no" },
      ],
      rewrites: [{ start: 0, end: cv.length }],
    });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Accepted 1 / 1")).toBeTruthy();
    expect(document.getElementById("tailored-cv")!.textContent).toBe("Developed tools.");
  });

  it("drops the gaps a re-check has met, and no others", async () => {
    await setup(
      { ...first, gaps: [...first.gaps, gap("done", "low")] },
      recheckReply(mustHave("high", "yes"), mustHave("medium", "partial")),
    );
    expect(screen.getByText("Gap high")).toBeTruthy();
    choose("Yes", 0);
    type("Ran CI for 4 services.");
    choose("No", 1);
    choose("No", 2);
    fireEvent.click(submit());
    await screen.findByText("25 → 50", { exact: false });

    for (const id of ["high", "done"]) expect(screen.queryByText(`Gap ${id}`)).toBeNull();
    for (const id of ["half", "medium", "low"]) expect(screen.getByText(`Gap ${id}`)).toBeTruthy();
  });

  it("shows a new bullet beside the rewrites, to accept or reject", async () => {
    await setup(
      first,
      addReply(add("Ran CI.", "Ran CI.")),
      // The same answer reworded by the model: the bullet already decided stays.
      addReply(add("Ran CI.", "Ran the CI.")),
      addReply(add("Ran CD.", "Ran CD.")),
    );
    const tailored = () => document.getElementById("tailored-cv")!.textContent;
    const press = (name: string, i: number) =>
      fireEvent.click(screen.getAllByRole("button", { name })[i]);
    const recheck = async (text: string) => {
      type(text);
      fireEvent.click(submit());
      await screen.findByRole("button", { name: "Re-check my fit" });
    };

    press("Accept", 0);
    choose("Yes", 0);
    choose("No", 1);
    choose("No", 2);
    await recheck("Ran CI.");
    await screen.findByText("New, from your answer");
    expect(screen.getByText("Your answer: Ran CI.")).toBeTruthy();
    expect(screen.getByText("Accepted 1 / 2")).toBeTruthy();
    expect(tailored()).toBe("Developed tools.");

    press("Accept", 1);
    expect(tailored()).toBe("Developed tools.\n- Ran CI.");
    press("Reject", 1);
    expect(tailored()).toBe("Developed tools.");
    press("Accept", 1);

    await recheck("Ran CI.");
    await screen.findByText("25 → ", { exact: false });
    expect(tailored()).toBe("Developed tools.\n- Ran CI.");

    await recheck("Ran CD.");
    await screen.findByText("Your answer: Ran CD.");
    expect(screen.queryByText("Your answer: Ran CI.")).toBeNull();
    expect(screen.getByText("Accepted 1 / 2")).toBeTruthy();
    expect(tailored()).toBe("Developed tools.");
  });

  it("removes a bullet and its decision once its answer is no longer Yes", async () => {
    const fetch = await setup(
      first,
      addReply(add("Ran CI.", "Ran CI.")),
      recheckReply(mustHave("medium", "partial")),
      addReply(add("Ran CI.", "Ran CI.")),
      addReply(add("Ran CI.", "Ran CI.")),
    );
    const tailored = () => document.getElementById("tailored-cv")!.textContent;
    const card = () => screen.queryByText("New, from your answer");
    const recheck = async () => {
      fireEvent.click(submit());
      await screen.findByRole("button", { name: "Re-check my fit" });
    };
    const yes = async () => {
      choose("Yes", 0);
      type("Ran CI.");
      await recheck();
      await screen.findByText("New, from your answer");
    };
    const acceptAdd = () => fireEvent.click(screen.getAllByRole("button", { name: "Accept" })[1]);

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    choose("No", 1);
    choose("No", 2);
    await yes();
    acceptAdd();
    expect(tailored()).toBe("Developed tools.\n- Ran CI.");

    // Another answer is still Yes, so a request is made.
    choose("No", 0);
    choose("Yes", 1);
    type("Ran a test suite.");
    await recheck();
    await screen.findByText("25 → ", { exact: false });
    expect(card()).toBeNull();
    expect(tailored()).toBe("Developed tools.");

    choose("No", 1);
    await yes();
    expect(screen.getByText("Accepted 1 / 2")).toBeTruthy();
    acceptAdd();

    // Every answer is No: no request.
    choose("No", 0);
    fetch.mockClear();
    await recheck();
    expect(fetch).not.toHaveBeenCalled();
    expect(card()).toBeNull();
    expect(screen.getByText("Accepted 1 / 1")).toBeTruthy();
    expect(tailored()).toBe("Developed tools.");

    await yes();
    expect(screen.getByText("Accepted 1 / 2")).toBeTruthy();
    expect(tailored()).toBe("Developed tools.");
  });

  it("shows the error of a failed re-check and keeps the score", async () => {
    await setup(first, Response.json({ error: "Too many requests." }, { status: 429 }));
    choose("Yes", 0);
    type("Ran CI.");
    choose("No", 1);
    choose("No", 2);
    fireEvent.click(submit());
    expect((await screen.findByRole("alert")).textContent).toBe("Too many requests.");
    expect(screen.queryByText("→", { exact: false })).toBeNull();
    expect(submit().disabled).toBe(false);
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SkillsTest } from "@/components/SkillsTest";

vi.mock("@/components/candidate-session", () => ({
  useCandidateSession: () => ({ jobId: "job", cvText: "cv" }),
}));

const questions = (set: string) =>
  Array.from({ length: 8 }, (_, i) => ({
    topic: `Topic ${i}`,
    focus: "gap",
    question: `${set} question ${i}?`,
    options: ["Right one", "Wrong one", "Other", "Another"],
    correctIndex: 0,
    explanation: `Explanation ${i}.`,
  }));
const ok = (set: string) => Response.json({ questions: questions(set) });
const click = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const option = (name: RegExp) => screen.getByRole<HTMLButtonElement>("button", { name });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SkillsTest", () => {
  it("locks each answer, scores, and retakes with a new set", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(ok("First")).mockResolvedValueOnce(ok("Second"));
    vi.stubGlobal("fetch", fetch);
    render(<SkillsTest />);
    expect(fetch).not.toHaveBeenCalled();

    click(/start the skills test/i);
    await screen.findByText("Question 1 of 8");
    expect(screen.queryByText("Explanation 0.")).toBeNull();

    click(/wrong one/i);
    expect(screen.getByText("Wrong.")).toBeTruthy();
    expect(screen.getByText("Explanation 0.")).toBeTruthy();
    expect(option(/right one/i).textContent).toContain("Correct answer");
    expect(option(/wrong one/i).textContent).toContain("Your answer");
    expect(option(/right one/i).disabled).toBe(true);
    click(/right one/i);
    expect(option(/wrong one/i).getAttribute("aria-pressed")).toBe("true");
    expect(option(/right one/i).getAttribute("aria-pressed")).toBe("false");

    click(/next question/i);
    for (let i = 1; i < 8; i++) {
      click(/right one/i);
      expect(screen.getByText("Right!")).toBeTruthy();
      click(/next question|see your score/i);
    }
    expect(screen.getByText("Score:").parentElement?.textContent).toBe("Score: 7/8");
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Topic 0"]);

    click(/retake with new questions/i);
    await screen.findByText("Second question 0?");
    expect(screen.getByText("Question 1 of 8")).toBeTruthy();
  });

  it("shows the server's error, such as a 429, and retries", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ error: "Too many requests." }, { status: 429 }))
      .mockResolvedValueOnce(ok("First"));
    vi.stubGlobal("fetch", fetch);
    render(<SkillsTest />);

    click(/start the skills test/i);
    expect((await screen.findByRole("alert")).textContent).toBe("Too many requests.");
    click(/try again/i);
    await screen.findByText("Question 1 of 8");
  });
});

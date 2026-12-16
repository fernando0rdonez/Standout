// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MockInterviewCard } from "@/components/MockInterviewCard";

it("only switches to 'Thanks, noted', without any request", () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  render(<MockInterviewCard />);

  fireEvent.click(screen.getByRole("button", { name: "Notify me" }));

  expect(screen.getByRole("button").textContent).toBe("Thanks, noted");
  expect(fetch).not.toHaveBeenCalled();
});

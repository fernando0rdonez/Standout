import { isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReadinessReport } from "@/components/ReadinessReport";
import { Button } from "@/components/ui/Button";
import { analysisSchema } from "@/lib/analysis-schema";
import fixture from "@/fixtures/analysis.sample.json";

const sample = analysisSchema.parse(fixture);
const retry = vi.fn();
const analysis = vi.hoisted(() => ({ current: {} as object }));

vi.mock("@/components/analysis", () => ({ useAnalysis: () => analysis.current }));

const success = (data = sample) => ({ status: "success", data, error: null, retry });
// React escapes apostrophes in text; undo it so sentences compare as written.
const render = () => renderToStaticMarkup(<ReadinessReport />).replaceAll("&#x27;", "'");

function findButton(node: ReactNode): { onClick: () => void } | undefined {
  if (Array.isArray(node)) return node.map(findButton).find(Boolean);
  if (!isValidElement<{ children?: ReactNode; onClick: () => void }>(node)) return;
  return node.type === Button ? node.props : findButton(node.props.children);
}

beforeEach(() => {
  analysis.current = success();
  retry.mockClear();
});

describe("ReadinessReport", () => {
  it("shows the whole analysis", () => {
    // Reversed, so the order on screen comes from the component and not from the fixture.
    analysis.current = success({ ...sample, gaps: sample.gaps.toReversed() });
    const html = render();

    expect(html).toContain(`>${sample.readinessScore}<`);
    expect(html).toContain(sample.verdict);
    for (const { text, evidence } of sample.strengths) {
      expect(html).toContain(text);
      expect(html).toContain(`>“${evidence}”<`);
    }
    const positions = sample.gaps.map((gap) => html.indexOf(gap.text));
    expect(sample.gaps.map((gap) => gap.severity)).toEqual(["high", "medium", "low"]);
    expect(Math.min(...positions)).toBeGreaterThan(-1);
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));
    expect(html.match(/>Must-have</g)).toHaveLength(3);

    expect(html).toContain("Only add these if they are true for you");
    for (const keyword of sample.missingKeywords) expect(html).toContain(`>${keyword}</li>`);

    const actions = html.match(/<ol[^>]*>(.*?)<\/ol>/)![1];
    expect(actions.match(/<li/g)).toHaveLength(3);
    for (const action of sample.top3Actions) expect(actions).toContain(action);
  });

  it("shows a loading state", () => {
    analysis.current = { status: "loading", data: null, error: null, retry };
    const html = render();
    expect(html).toContain('role="status"');
    expect(html).toContain("Analysing your CV");
  });

  it("shows the error and retries", () => {
    analysis.current = { status: "error", data: null, error: "Too many requests.", retry };
    const html = render();
    expect(html).toContain("Too many requests.");
    expect(html).toContain("Retry");

    findButton(ReadinessReport({}))!.onClick();
    expect(retry).toHaveBeenCalledOnce();
  });

  it.each([9, 15])("shows one named segment for each of %i must-haves", (count) => {
    const mustHaves = Array.from({ length: count }, (_, i) => ({
      id: `m${i}`,
      text: `Need ${i}`,
      met: "partial" as const,
    }));
    analysis.current = success({ ...sample, mustHaves });
    const html = render();
    expect(html.match(/role="img" aria-label="Need \d+: partial"/g)).toHaveLength(count);
  });

  it("replaces empty lists with a positive note", () => {
    analysis.current = success({ ...sample, gaps: [], missingKeywords: [] });
    const html = render();
    expect(html).toContain("No gaps found");
    expect(html).toContain("No missing keywords");
    expect(html).not.toContain("Only add these");
  });
});

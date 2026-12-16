import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/extract-pdf/route";
import { MAX_PDF_BYTES } from "@/lib/limits";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));

async function upload(content: BlobPart, name = "cv.pdf") {
  const body = new FormData();
  body.set("file", new File([content], name));
  const response = await POST(new Request("http://test/api/extract-pdf", { method: "POST", body }));
  return { status: response.status, ...(await response.json()) };
}

describe("POST /api/extract-pdf", () => {
  it("returns the text of a PDF, keeping its lines", async () => {
    const result = await upload(fixture("text-cv.pdf"));
    expect(result.status).toBe(200);
    expect(result.text).toContain("Jane Doe - Backend Engineer\nSummary:");
  });

  it.each(["cv.docx", "photo.png", "renamed.pdf"])("refuses a non-PDF (%s)", async (name) => {
    expect(await upload("PK\u0003\u0004 not a pdf", name)).toEqual({ status: 400, error: "Please upload a PDF." });
  });

  it("refuses a request without a file", async () => {
    const response = await POST(new Request("http://test/api/extract-pdf", { method: "POST" }));
    expect(response.status).toBe(400);
  });

  it("refuses a PDF over 4 MB before parsing it", async () => {
    // Not parseable, so a 413 means the parser was never reached.
    const result = await upload("%PDF-" + "x".repeat(MAX_PDF_BYTES));
    expect(result.status).toBe(413);
    expect(result.error).toContain("4 MB");
  });

  it("tells the candidate to paste when the PDF has no text", async () => {
    const result = await upload(fixture("scanned.pdf"));
    expect(result.status).toBe(422);
    expect(result.error).toContain("Paste your text");
  });

  it("tells the candidate to paste when the PDF is broken", async () => {
    const result = await upload("%PDF-1.4 broken");
    expect(result.status).toBe(400);
    expect(result.error).toContain("Paste your text");
  });
});

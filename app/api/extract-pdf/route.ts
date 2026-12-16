import { extractText, getDocumentProxy } from "unpdf";
import { CV_TEXT_MIN_CHARS, MAX_PDF_BYTES } from "@/lib/limits";

export const maxDuration = 30;

const refuse = (status: number, error: string) => Response.json({ error }, { status });

// The CV stays in memory: never write the file to disk or log its content.
export async function POST(request: Request): Promise<Response> {
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || (await file.slice(0, 5).text()) !== "%PDF-") {
    return refuse(400, "Please upload a PDF.");
  }
  if (file.size > MAX_PDF_BYTES) {
    return refuse(413, "That PDF is over 4 MB. Upload a smaller one or paste your text instead.");
  }

  let text: string;
  try {
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()), { verbosity: 0 });
    text = (await extractText(pdf, { mergePages: true })).text.trim();
  } catch {
    return refuse(400, "We couldn't read that PDF. Paste your text instead.");
  }
  if (text.length < CV_TEXT_MIN_CHARS) {
    return refuse(422, "That PDF looks scanned or image-only. Paste your text instead.");
  }
  return Response.json({ text });
}

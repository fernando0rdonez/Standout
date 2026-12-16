"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type DragEvent } from "react";
import { useCandidateSession } from "@/components/candidate-session";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Orb } from "@/components/ui/Orb";
import { StatusDot } from "@/components/ui/StatusDot";
import { CV_TEXT_MAX_CHARS, CV_TEXT_MIN_CHARS, MAX_PDF_BYTES } from "@/lib/limits";
import type { JobSummary } from "@/lib/openings";

const size = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function CvIntake({ openings }: { openings: JobSummary[] }) {
  const { jobId, cvText, setCvText } = useCandidateSession();
  const router = useRouter();
  const [text, setText] = useState(cvText ?? "");
  const [error, setError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  // The PDF the text was read from.
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);

  const length = text.trim().length;
  const validLength = length >= CV_TEXT_MIN_CHARS && length <= CV_TEXT_MAX_CHARS;

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const chosen = input.files?.[0];
    input.value = ""; // so choosing the same file again still triggers a change
    upload(chosen);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    if (!extracting) upload(event.dataTransfer.files[0]);
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    setError(null);

    // Checked here too: Vercel rejects large bodies before the route can answer.
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return setError("Please upload a PDF.");
    }
    if (file.size > MAX_PDF_BYTES) {
      return setError("That PDF is over 4 MB. Upload a smaller one or paste your text instead.");
    }

    setExtracting(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/extract-pdf", { method: "POST", body });
      const result: { text?: string; error?: string } = await response.json();
      if (result.text) {
        setText(result.text);
        setFile({ name: file.name, size: file.size });
      } else setError(result.error ?? null);
    } catch {
      setError("We couldn't read that PDF. Try again or paste your text instead.");
    } finally {
      setExtracting(false);
    }
  }

  function analyze() {
    setCvText(text.trim());
    router.push("/results");
  }

  const title = openings.find((opening) => opening.id === jobId)?.title;

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <h2 className="text-[17px] font-medium">Your CV</h2>
        {file ? (
          <Card className="flex items-center gap-3.5 p-4">
            <span
              aria-hidden="true"
              className="flex h-12 w-10 flex-none items-end justify-center rounded-lg bg-neutral-100 pb-2 font-mono text-[10px] font-medium text-neutral-600"
            >
              PDF
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium break-words">
                {file.name} <span className="text-[13px] font-normal text-neutral-500">{size(file.size)}</span>
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-neutral-600">
                <StatusDot status={validLength ? "met" : "gap"} />
                Read · {length.toLocaleString("en-US")} characters
              </p>
              {!validLength && (
                <p className="mt-1 text-[13px] text-red-700">
                  Your CV needs {CV_TEXT_MIN_CHARS.toLocaleString("en-US")} to{" "}
                  {CV_TEXT_MAX_CHARS.toLocaleString("en-US")} characters.
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              className="px-3! text-[13px]!"
              onClick={() => {
                setFile(null);
                setText("");
              }}
            >
              Replace
            </Button>
          </Card>
        ) : (
          <label
            onDragOver={(event) => event.preventDefault()}
            onDrop={drop}
            className="flex cursor-pointer flex-col items-center gap-3 rounded-[20px] border-[1.5px] border-dashed border-not-shown px-5 py-10 text-center transition-colors hover:bg-neutral-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-neutral-950"
          >
            <Orb size={40} />
            <span className="text-[15px] font-medium">Drop your PDF here</span>
            <span className="text-[13px] text-neutral-500">or click to browse · up to 4 MB</span>
            <input type="file" accept=".pdf,application/pdf" onChange={choose} disabled={extracting} className="sr-only" />
          </label>
        )}
        {extracting && (
          <p role="status" className="text-sm text-neutral-500">
            Reading your PDF…
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <details>
          <summary className="cursor-pointer py-2 text-sm text-neutral-600">Paste text instead</summary>
          <label className="block text-[13px] text-neutral-600">
            CV text, check it before continuing
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={8}
              className="mt-2 block w-full rounded-xl bg-neutral-100 px-3.5 py-3 text-sm text-neutral-950"
            />
          </label>
          <p className={`mt-2 text-[13px] ${length && !validLength ? "text-red-700" : "text-neutral-500"}`}>
            {length.toLocaleString("en-US")} characters. Your CV needs{" "}
            {CV_TEXT_MIN_CHARS.toLocaleString("en-US")} to {CV_TEXT_MAX_CHARS.toLocaleString("en-US")}.
          </p>
        </details>
      </section>

      <Card className="p-5">
        <Eyebrow>Summary</Eyebrow>
        <dl className="mt-3.5 grid grid-cols-[72px_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-sm break-words">
          <dt className="text-neutral-500">Opening</dt>
          <dd className="font-medium">{title ?? "Not chosen"}</dd>
          <dt className="text-neutral-500">CV</dt>
          <dd className="font-medium">{file?.name ?? (length ? "Pasted text" : "Not added")}</dd>
        </dl>
        <Button className="mt-5 h-12! w-full" onClick={analyze} disabled={!jobId || !validLength || extracting}>
          Analyse my CV <span aria-hidden="true">→</span>
        </Button>
      </Card>
    </div>
  );
}

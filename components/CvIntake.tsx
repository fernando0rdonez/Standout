"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { useCandidateSession } from "@/components/candidate-session";
import { CV_TEXT_MAX_CHARS, CV_TEXT_MIN_CHARS, MAX_PDF_BYTES } from "@/lib/limits";

export function CvIntake() {
  const { jobId, cvText, setCvText } = useCandidateSession();
  const router = useRouter();
  const [text, setText] = useState(cvText ?? "");
  const [error, setError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);

  const length = text.trim().length;
  const validLength = length >= CV_TEXT_MIN_CHARS && length <= CV_TEXT_MAX_CHARS;

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    input.value = ""; // so choosing the same file again still triggers a change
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
      if (result.text) setText(result.text);
      else setError(result.error ?? null);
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

  return (
    <section className="space-y-4 rounded-lg border border-neutral-300 bg-white p-6">
      <h2 className="text-lg font-semibold">Add your CV</h2>

      <label className="block text-sm font-medium">
        Upload a PDF (up to 4 MB)
        <input
          type="file"
          accept=".pdf,application/pdf"
          onChange={upload}
          disabled={extracting}
          className="mt-1 block text-sm font-normal file:mr-3 file:rounded-md file:border file:border-solid file:border-neutral-300 file:bg-white file:px-3 file:py-1.5 file:font-medium"
        />
      </label>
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

      <label className="block text-sm font-medium">
        Or paste your CV text, and check it before continuing
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={12}
          className="mt-1 block w-full rounded-md border border-neutral-300 p-3 font-normal"
        />
      </label>
      <p className={`text-sm ${length && !validLength ? "text-red-700" : "text-neutral-500"}`}>
        {length.toLocaleString("en-US")} characters. Your CV needs{" "}
        {CV_TEXT_MIN_CHARS.toLocaleString("en-US")} to {CV_TEXT_MAX_CHARS.toLocaleString("en-US")}.
      </p>

      <button
        type="button"
        onClick={analyze}
        disabled={!jobId || !validLength || extracting}
        className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
      >
        Analyze my CV
      </button>
      {!jobId && <p className="text-sm text-neutral-500">Choose an opening to continue.</p>}
    </section>
  );
}

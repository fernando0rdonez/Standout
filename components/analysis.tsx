"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useCandidateSession } from "@/components/candidate-session";
import type { Analysis, Answer } from "@/lib/analysis-schema";
import { mergeGrades, scoreMustHaves, verdictFor } from "@/lib/score";

type State =
  | { status: "loading"; data: null; error: null }
  | { status: "success"; data: Analysis; error: null }
  | { status: "error"; data: null; error: string };

const LOADING: State = { status: "loading", data: null, error: null };

export type Recheck = Pick<Analysis, "mustHaves" | "suggestions">;

type Actions = {
  /** Whether the grades of a re-check were merged into the result. */
  rechecked: boolean;
  retry: () => void;
  /** Takes the grades and new bullets of a re-check into the result, then scores it again. */
  merge: (recheck: Recheck, answers: Answer[]) => void;
  /** Removes every new bullet: no answer is "yes" any more. */
  dropAdds: () => void;
};

const AnalysisContext = createContext<(State & Actions) | null>(null);

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const { jobId, cvText } = useCandidateSession();
  const [state, setState] = useState<State>(LOADING);
  const [rechecked, setRechecked] = useState(false);
  const started = useRef(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId, cvText }),
      });
      const body = await response.json();
      setState(
        response.ok
          ? { status: "success", data: body, error: null }
          : { status: "error", data: null, error: body.error },
      );
    } catch {
      // No connection, or a platform error page instead of JSON.
      setState({ status: "error", data: null, error: "The analysis failed. Please try again." });
    }
  }, [jobId, cvText]);

  useEffect(() => {
    // Once: development runs effects twice, and each call costs money.
    if (started.current) return;
    started.current = true;
    void load();
  }, [load]);

  const retry = () => {
    setState(LOADING);
    void load();
  };

  const merge = (recheck: Recheck, answers: Answer[]) => {
    setRechecked(true);
    setState((current) => {
      if (current.status !== "success") return current;
      const mustHaves = mergeGrades(current.data.mustHaves, recheck.mustHaves);
      const readinessScore = scoreMustHaves(mustHaves);
      const verdict = verdictFor(readinessScore);
      // A bullet stays, decision and all, while its answer is unchanged; else the new one replaces it.
      const kept = current.data.suggestions.filter(
        (s) =>
          s.kind === "rewrite" ||
          answers.some((a) => a.mustHaveId === s.mustHaveId && a.answer === "yes" && a.text === s.answer),
      );
      const adds = recheck.suggestions.filter(
        (add) => !kept.some((s) => s.mustHaveId === add.mustHaveId),
      );
      const suggestions = [...kept, ...adds];
      const data = { ...current.data, mustHaves, readinessScore, verdict, suggestions };
      return { ...current, data };
    });
  };

  const dropAdds = () =>
    setState((current) => {
      if (current.status !== "success") return current;
      const suggestions = current.data.suggestions.filter((s) => s.kind === "rewrite");
      return { ...current, data: { ...current.data, suggestions } };
    });

  return (
    <AnalysisContext value={{ ...state, retry, merge, dropAdds, rechecked }}>
      {children}
    </AnalysisContext>
  );
}

export function useAnalysis() {
  const analysis = useContext(AnalysisContext);
  if (!analysis) throw new Error("useAnalysis needs AnalysisProvider");
  return analysis;
}

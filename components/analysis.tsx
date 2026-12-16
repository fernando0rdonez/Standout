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
import type { Analysis } from "@/lib/analysis-schema";
import { mergeGrades, scoreMustHaves, verdictFor } from "@/lib/score";

type State =
  | { status: "loading"; data: null; error: null }
  | { status: "success"; data: Analysis; error: null }
  | { status: "error"; data: null; error: string };

const LOADING: State = { status: "loading", data: null, error: null };

type Actions = {
  /** Whether the grades of a re-check were merged into the result. */
  rechecked: boolean;
  retry: () => void;
  /** Takes the grades of a re-check into the result, then scores it again. */
  merge: (grades: Analysis["mustHaves"]) => void;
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

  const merge = (grades: Analysis["mustHaves"]) => {
    setRechecked(true);
    setState((current) => {
      if (current.status !== "success") return current;
      const mustHaves = mergeGrades(current.data.mustHaves, grades);
      const readinessScore = scoreMustHaves(mustHaves);
      const verdict = verdictFor(readinessScore);
      return { ...current, data: { ...current.data, mustHaves, readinessScore, verdict } };
    });
  };

  return <AnalysisContext value={{ ...state, retry, merge, rechecked }}>{children}</AnalysisContext>;
}

export function useAnalysis() {
  const analysis = useContext(AnalysisContext);
  if (!analysis) throw new Error("useAnalysis needs AnalysisProvider");
  return analysis;
}

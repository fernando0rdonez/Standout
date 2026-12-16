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

type State =
  | { status: "loading"; data: null; error: null }
  | { status: "success"; data: Analysis; error: null }
  | { status: "error"; data: null; error: string };

const LOADING: State = { status: "loading", data: null, error: null };

const AnalysisContext = createContext<(State & { retry: () => void }) | null>(null);

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const { jobId, cvText } = useCandidateSession();
  const [state, setState] = useState<State>(LOADING);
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

  return <AnalysisContext value={{ ...state, retry }}>{children}</AnalysisContext>;
}

export function useAnalysis() {
  const analysis = useContext(AnalysisContext);
  if (!analysis) throw new Error("useAnalysis needs AnalysisProvider");
  return analysis;
}

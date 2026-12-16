"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type CandidateSession = {
  jobId: string | null;
  cvText: string | null;
  setJobId: (jobId: string | null) => void;
  setCvText: (cvText: string | null) => void;
};

const CandidateSessionContext = createContext<CandidateSession | null>(null);

// In memory only: the CV must never reach storage, cookies or the URL.
export function CandidateSessionProvider({ children }: { children: ReactNode }) {
  const [jobId, setJobId] = useState<string | null>(null);
  const [cvText, setCvText] = useState<string | null>(null);

  return (
    <CandidateSessionContext value={{ jobId, cvText, setJobId, setCvText }}>
      {children}
    </CandidateSessionContext>
  );
}

export function useCandidateSession(): CandidateSession {
  const session = useContext(CandidateSessionContext);
  if (!session) throw new Error("useCandidateSession needs CandidateSessionProvider");
  return session;
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useCandidateSession } from "@/components/candidate-session";

export function ResultsGuard({ children }: { children: ReactNode }) {
  const { jobId, cvText } = useCandidateSession();
  const router = useRouter();
  const ready = Boolean(jobId && cvText);

  useEffect(() => {
    if (!ready) router.replace("/check?notice=nothing-kept");
  }, [ready, router]);

  return ready ? children : null;
}

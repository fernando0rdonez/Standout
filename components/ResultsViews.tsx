"use client";

import { useState, type ComponentType } from "react";
import { useAnalysis } from "@/components/analysis";
import { useCandidateSession } from "@/components/candidate-session";
import { CloseGaps } from "@/components/CloseGaps";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { ReadinessReport, type Opening } from "@/components/ReadinessReport";
import { ResumeCheck } from "@/components/ResumeCheck";
import { SkillsTest } from "@/components/SkillsTest";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { GroupedList, ListRow } from "@/components/ui/GroupedList";
import { SiteNav } from "@/components/ui/SiteNav";

type View = "results" | "gaps" | "skills";

// Both may show their own "Back to results" through onBack.
const GapsView: ComponentType<{ onBack?: () => void }> = CloseGaps;
const SkillsView: ComponentType<{ onBack?: () => void }> = SkillsTest;

export function ResultsViews({ openings }: { openings: (Opening & { id: string })[] }) {
  const { status, retry } = useAnalysis();
  const { jobId } = useCandidateSession();
  const [view, setView] = useState<View>("results");
  const opening = openings.find(({ id }) => id === jobId);

  const show = (next: View) => {
    setView(next);
    window.scrollTo(0, 0);
  };
  const back = () => show("results");
  // A class and not the hidden attribute: printing must still reach #tailored-cv.
  const shown = (name: View) => (view === name ? "" : "hidden");

  return (
    <>
      <SiteNav>
        {view === "results" ? (
          <>
            <Button variant="secondary" onClick={retry} disabled={status === "loading"}>
              Replay analysis
            </Button>
            <Button variant="secondary" href="/check">
              Change CV
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={back}>
            Back to results
          </Button>
        )}
      </SiteNav>
      <main>
        <Container className="pt-14 pb-24">
          <div className={shown("results")}>
            {status === "success" && (
              <Eyebrow className="mb-6 animate-in">
                Results{opening && ` · ${opening.title}`}
              </Eyebrow>
            )}
            <div className="flex flex-wrap items-start gap-8">
              <div className="min-w-0 flex-[999_1_560px]">
                <ReadinessReport opening={opening} onCloseGaps={() => show("gaps")}>
                  <ResumeCheck />
                </ReadinessReport>
              </div>
              {status === "success" && (
                <aside className="min-w-0 flex-[1_1_280px] animate-in [animation-delay:360ms]">
                  <Eyebrow className="mb-3">Next steps</Eyebrow>
                  <GroupedList>
                    <ListRow onClick={() => show("gaps")}>
                      <span className="flex items-center gap-2 font-medium">
                        Close your gaps
                        <span className="rounded-md px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-neutral-600 inset-ring inset-ring-black/15">
                          NEW
                        </span>
                      </span>
                      <span className="mt-1 block text-[13px] text-neutral-500">
                        Tell us what your CV leaves out.
                      </span>
                    </ListRow>
                    <ListRow onClick={() => show("skills")}>
                      <span className="block font-medium">Skills test</span>
                      <span className="mt-1 block text-[13px] text-neutral-500">
                        8 questions on this role · ~6 min
                      </span>
                    </ListRow>
                    <ListRow>
                      <span className="block font-medium text-neutral-500">Mock interview</span>
                      <span className="mt-1 block text-[13px] text-neutral-500">Coming soon</span>
                    </ListRow>
                  </GroupedList>
                </aside>
              )}
            </div>
            <div className="mt-6">
              <PrivacyNotice />
            </div>
          </div>
          <div className={shown("gaps")}>
            <GapsView onBack={back} />
          </div>
          <div className={shown("skills")}>
            <SkillsView onBack={back} />
          </div>
        </Container>
      </main>
    </>
  );
}

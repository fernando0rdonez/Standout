import { AnalysisProvider } from "@/components/analysis";
import { CloseGaps } from "@/components/CloseGaps";
import { MockInterviewCard } from "@/components/MockInterviewCard";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { ReadinessReport } from "@/components/ReadinessReport";
import { ResultsGuard } from "@/components/ResultsGuard";
import { ResumeCheck } from "@/components/ResumeCheck";
import { SkillsTest } from "@/components/SkillsTest";

export default function ResultsPage() {
  return (
    <ResultsGuard>
      <AnalysisProvider>
        <ReadinessReport />
        <ResumeCheck />
        <CloseGaps />
      </AnalysisProvider>
      <SkillsTest />
      <MockInterviewCard />
      <PrivacyNotice />
    </ResultsGuard>
  );
}

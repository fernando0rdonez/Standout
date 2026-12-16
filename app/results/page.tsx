import { AnalysisProvider } from "@/components/analysis";
import { CloseGaps } from "@/components/CloseGaps";
import { MockInterviewCard } from "@/components/MockInterviewCard";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { ReadinessReport } from "@/components/ReadinessReport";
import { ResultsGuard } from "@/components/ResultsGuard";
import { ResumeCheck } from "@/components/ResumeCheck";
import { SkillsTest } from "@/components/SkillsTest";
import { Container } from "@/components/ui/Container";
import { SiteNav } from "@/components/ui/SiteNav";

export default function ResultsPage() {
  return (
    <ResultsGuard>
      <SiteNav />
      <main>
        <Container className="space-y-6 py-8">
          <AnalysisProvider>
            <ReadinessReport />
            <ResumeCheck />
            <CloseGaps />
          </AnalysisProvider>
          <SkillsTest />
          <MockInterviewCard />
          <PrivacyNotice />
        </Container>
      </main>
    </ResultsGuard>
  );
}

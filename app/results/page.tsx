import { AnalysisProvider } from "@/components/analysis";
import { ResultsGuard } from "@/components/ResultsGuard";
import { ResultsViews } from "@/components/ResultsViews";
import { getOpening, listOpenings } from "@/lib/openings";

export default function ResultsPage() {
  const openings = listOpenings().map(({ id, title }) => ({
    id,
    title,
    mustHaves: getOpening(id)!.mustHaves.length,
  }));

  return (
    <ResultsGuard>
      <AnalysisProvider>
        <ResultsViews openings={openings} />
      </AnalysisProvider>
    </ResultsGuard>
  );
}

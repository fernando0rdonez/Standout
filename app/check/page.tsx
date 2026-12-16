import { CvIntake } from "@/components/CvIntake";
import { OpeningPicker } from "@/components/OpeningPicker";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { Container } from "@/components/ui/Container";
import { SiteNav } from "@/components/ui/SiteNav";

export default async function CheckPage({ searchParams }: PageProps<"/check">) {
  const { notice, job } = await searchParams;

  return (
    <>
      <SiteNav />
      <main>
        <Container className="space-y-6 py-8">
          {notice === "nothing-kept" && (
            <p role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
              Nothing was kept: Standout does not store your CV, so please choose an opening and add your CV again.
            </p>
          )}
          <OpeningPicker jobId={typeof job === "string" ? job : undefined} />
          <CvIntake />
          <PrivacyNotice />
        </Container>
      </main>
    </>
  );
}

import { Landing } from "@/components/Landing";
import { Container } from "@/components/ui/Container";
import { SiteNav } from "@/components/ui/SiteNav";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { job } = await searchParams;

  return (
    <>
      <SiteNav />
      <main>
        <Container className="space-y-6 py-8">
          <Landing jobId={typeof job === "string" ? job : undefined} />
        </Container>
      </main>
    </>
  );
}

import { Landing } from "@/components/Landing";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { job } = await searchParams;

  return <Landing jobId={typeof job === "string" ? job : undefined} />;
}

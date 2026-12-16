import { CvIntake } from "@/components/CvIntake";
import { OpeningPicker } from "@/components/OpeningPicker";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { Container } from "@/components/ui/Container";
import { SiteNav } from "@/components/ui/SiteNav";
import { StatusDot } from "@/components/ui/StatusDot";
import { listOpenings } from "@/lib/openings";

const STEPS = ["Opening & CV", "Results", "Close gaps"];

export default async function CheckPage({ searchParams }: PageProps<"/check">) {
  const { notice, job } = await searchParams;

  return (
    <>
      <SiteNav>
        <ol aria-label="Progress" className="flex items-center gap-5 text-[13px]">
          {STEPS.map((step, i) => (
            <li
              key={step}
              aria-current={i === 0 ? "step" : undefined}
              className={`flex items-center gap-2 ${i === 0 ? "font-medium text-neutral-950" : "text-neutral-500"}`}
            >
              <span className="font-mono">0{i + 1}</span>
              <span className="sr-only sm:not-sr-only">{step}</span>
            </li>
          ))}
        </ol>
      </SiteNav>
      <main>
        <Container className="pt-10 pb-24 sm:pt-16">
          {notice === "nothing-kept" && (
            <p role="status" className="mb-8 flex items-center gap-3 rounded-xl border border-neutral-200 p-4 text-sm">
              <StatusDot status="partial" />
              Nothing was kept: Standout does not store your CV, so please choose an opening and add your CV again.
            </p>
          )}
          <h1 className="animate-in text-[32px] leading-tight font-medium tracking-[-0.04em] sm:text-[44px]">
            Let&apos;s see where you stand.
          </h1>
          <p className="mt-3 mb-12 animate-in text-[17px] text-neutral-600 [animation-delay:80ms]">
            Choose the opening you were referred to, then add your CV.
          </p>
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 animate-in [animation-delay:160ms]">
              <OpeningPicker jobId={typeof job === "string" ? job : undefined} />
            </div>
            <aside className="min-w-0 animate-in space-y-5 [animation-delay:240ms] lg:sticky lg:top-24">
              <CvIntake openings={listOpenings()} />
              <PrivacyNotice />
            </aside>
          </div>
        </Container>
      </main>
    </>
  );
}

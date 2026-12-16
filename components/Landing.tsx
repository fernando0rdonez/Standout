import { PrivacyNotice } from "@/components/PrivacyNotice";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Orb } from "@/components/ui/Orb";
import { Score } from "@/components/ui/Score";
import { SiteNav } from "@/components/ui/SiteNav";
import { StatusDot } from "@/components/ui/StatusDot";

const steps = [
  ["Pick a real opening", "Choose from Taller's live roles. We read every must-have in the job description."],
  ["Add your CV", "Upload a PDF or paste the text. It's processed in memory and never saved."],
  ["Improve and prove it", "Get your fit score, honest rewrites, gap questions and a skills test built for this role."],
];

const promises = [
  ["Never invents", "No new skills, numbers, titles or companies in your CV."],
  ["Never stores", "No login, no database. Close the tab and it's gone."],
  ["Real openings", "Scored against Taller's live job descriptions, not generic keywords."],
];

const mustHaves = [
  ["React, TypeScript, Node.js", "met", "Met"],
  ["PostgreSQL modelling", "partial", "Partial"],
  ["Production support", "partial", "Partial"],
  ["CI/CD pipelines", "gap", "Gap"],
] as const;

const navLink =
  "inline-flex min-h-11 items-center rounded-full px-3 text-sm text-neutral-600 transition-colors hover:bg-neutral-100 max-sm:hidden";
const heading = "mt-3.5 text-[44px] leading-[1.08] font-medium tracking-[-0.04em]";

const delay = (step: number) => ({ animationDelay: `${step * 80}ms` });

export function Landing({ jobId }: { jobId?: string }) {
  const check = jobId ? `/check?job=${encodeURIComponent(jobId)}` : "/check";

  return (
    <>
      <SiteNav>
        <a href="#how" className={navLink}>
          How it works
        </a>
        <a href="#promise" className={navLink}>
          Our promise
        </a>
        <Button href={check}>Check my CV</Button>
      </SiteNav>
      <main>
        <section className="px-6 pt-28 text-center">
          <div className="mx-auto max-w-[760px]">
            <p className="inline-flex animate-in items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2 text-[13px] text-neutral-600 inset-ring inset-ring-black/8">
              <Orb size={16} />
              For candidates referred to Taller
            </p>
            <h1
              className="mt-7 animate-in text-[clamp(44px,6.4vw,76px)] leading-[1.02] font-medium tracking-[-0.045em]"
              style={delay(1)}
            >
              {"Don't let your referral get overlooked."}
            </h1>
            <p
              className="mx-auto mt-6 max-w-[540px] animate-in text-[19px] leading-[1.55] tracking-[-0.01em] text-neutral-600"
              style={delay(2)}
            >
              Compare your CV with a real Taller opening. See your fit, fix how it reads, and close your gaps — without
              inventing a single line.
            </p>
            <div className="mt-9 flex animate-in flex-wrap justify-center gap-2.5" style={delay(3)}>
              <Button href={check} className="h-12 px-6">
                Check my CV
                <Arrow />
              </Button>
              <Button href="#how" variant="secondary" className="h-12 px-6">
                See how it works
              </Button>
            </div>
            <p className="mt-5 flex animate-in items-center justify-center gap-1.5 text-[13px] text-neutral-500" style={delay(4)}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="size-3.5 flex-none"
              >
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              Your CV is analysed, then discarded. Nothing is stored.
            </p>
          </div>

          <div
            className="mx-auto mt-[72px] max-w-[960px] animate-in rounded-t-3xl bg-neutral-50 px-3 pt-3 text-left shadow-[0_0_0_1px_rgba(0,0,0,.07),0_40px_80px_-40px_rgba(0,0,0,.25)]"
            style={delay(5)}
          >
            <div className="flex items-center gap-1.5 px-1.5 pt-1 pb-3">
              {[0, 1, 2].map((dot) => (
                <span key={dot} aria-hidden="true" className="size-2.5 rounded-full bg-neutral-200" />
              ))}
              <Eyebrow className="ml-auto">Sample</Eyebrow>
            </div>
            <div className="flex flex-wrap gap-10 rounded-t-2xl bg-white p-8 shadow-[0_0_0_1px_rgba(0,0,0,.06)]">
              <div className="min-w-0 flex-[1_1_260px]">
                <Eyebrow>Resume check · Senior Full Stack Engineer</Eyebrow>
                <div className="mt-5 flex items-center gap-5">
                  <Orb size={72} breathe />
                  <div>
                    <Score value={69} className="text-[64px] leading-none" />
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-neutral-600">
                      <StatusDot status="partial" />
                      Good match with gaps
                    </p>
                  </div>
                </div>
                <p className="mt-7 text-sm text-neutral-500 line-through">
                  Did some APIs in Node.js with Express that other teams use.
                </p>
                <p className="mt-2 text-sm">Developed Node.js and Express APIs used by other teams.</p>
              </div>
              <div className="min-w-0 flex-[1_1_320px]">
                <Eyebrow className="mb-2">Must-haves</Eyebrow>
                <ul>
                  {mustHaves.map(([name, status, label]) => (
                    <li key={name} className="flex items-center gap-3 border-t border-divider py-3 text-sm">
                      <span className="flex-1">{name}</span>
                      <span className="flex w-16 items-center gap-1.5 text-[13px] text-neutral-600">
                        <StatusDot status={status} />
                        {label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="animate-in scroll-mt-[68px] border-t border-divider bg-neutral-50" style={delay(6)}>
          <Container className="py-28">
            <Eyebrow>How it works</Eyebrow>
            <h2 className={`${heading} mb-16 max-w-[560px]`}>Three steps. About two minutes.</h2>
            <ol className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-x-10 gap-y-12">
              {steps.map(([title, text], index) => (
                <li key={title} className="border-t border-neutral-950 pt-6">
                  <p className="font-mono text-[13px] text-neutral-500">0{index + 1}</p>
                  <h3 className="mt-4 mb-2 text-[22px] font-medium tracking-[-0.02em]">{title}</h3>
                  <p className="leading-[1.6] text-neutral-600">{text}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>

        <section id="promise" className="animate-in scroll-mt-[68px]" style={delay(7)}>
          <Container className="flex flex-wrap gap-16 py-28">
            <div className="min-w-0 flex-[1_1_340px]">
              <Eyebrow>Our promise</Eyebrow>
              <h2 className={heading}>Honest by design.</h2>
              <p className="mt-5 mb-4 max-w-[400px] text-[17px] leading-[1.6] text-neutral-600">
                {"Recruiters trust a CV that's true. Standout only rephrases what you wrote, and asks you before it adds anything."}
              </p>
              <div className="max-w-[400px]">
                <PrivacyNotice />
              </div>
            </div>
            <ul className="min-w-0 flex-[1_1_440px] divide-y divide-black/8 border-y border-black/8">
              {promises.map(([title, text]) => (
                <li key={title} className="flex gap-6 py-6 max-sm:flex-col max-sm:gap-2">
                  <span className="w-40 flex-none font-medium">{title}</span>
                  <span className="leading-[1.6] text-neutral-600">{text}</span>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        <section className="animate-in pb-28" style={delay(8)}>
          <Container>
            <div className="rounded-[32px] bg-neutral-950 px-8 py-20 text-center text-white">
              <Orb size={56} breathe />
              <h2 className="mt-7 text-[44px] leading-[1.15] font-medium tracking-[-0.04em]">Ready to stand out?</h2>
              <p className="mx-auto mt-3.5 mb-8 max-w-[440px] text-[17px] text-neutral-500">
                Pick the role you were referred to and see where you stand.
              </p>
              <Button
                href={check}
                variant="secondary"
                className="h-12 px-6 focus-visible:ring-white focus-visible:ring-offset-neutral-950"
              >
                Check my CV
                <Arrow />
              </Button>
            </div>
          </Container>
        </section>
      </main>
      <footer className="border-t border-divider">
        <Container className="flex flex-wrap justify-between gap-3 py-6 text-[13px] text-neutral-500">
          <span>Standout · Built for the Taller Chiron Challenge</span>
          <span>Mock interview — coming soon</span>
        </Container>
      </footer>
    </>
  );
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

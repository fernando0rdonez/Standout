import Link from "next/link";
import { PrivacyNotice } from "@/components/PrivacyNotice";

const steps = ["Pick an opening", "Add your CV", "Get your report and practice test"];

export function Landing({ jobId }: { jobId?: string }) {
  return (
    <>
      <section className="space-y-4">
        <h1 className="text-3xl font-bold sm:text-4xl">{"Don't let your referral get overlooked"}</h1>
        <p className="text-neutral-600">
          Standout compares your CV with a real Taller opening and shows you how to tailor it, without inventing
          anything.
        </p>
        <Link
          href={jobId ? `/check?job=${encodeURIComponent(jobId)}` : "/check"}
          className="block rounded-md bg-neutral-900 px-5 py-3 text-center font-semibold text-white sm:inline-block"
        >
          Check my CV
        </Link>
        <PrivacyNotice />
      </section>
      <section className="rounded-lg border border-neutral-200 bg-white p-6">
        <h2 className="text-lg font-semibold">How it works</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CandidateSessionProvider } from "@/components/candidate-session";
import "./globals.css";

export const metadata: Metadata = {
  title: "Standout",
  description: "Compare your CV against a real opening and tailor it honestly.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
        <header className="border-b border-neutral-200 bg-white">
          <div className="mx-auto max-w-3xl px-4 py-4">
            <Link href="/" className="text-lg font-semibold">
              Standout
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
          <CandidateSessionProvider>{children}</CandidateSessionProvider>
        </main>
      </body>
    </html>
  );
}

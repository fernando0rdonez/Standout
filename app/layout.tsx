import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { CandidateSessionProvider } from "@/components/candidate-session";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: "Standout",
  description: "Compare your CV against a real opening and tailor it honestly.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-white font-sans text-neutral-950 antialiased">
        <CandidateSessionProvider>{children}</CandidateSessionProvider>
      </body>
    </html>
  );
}

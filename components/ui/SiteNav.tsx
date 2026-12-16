import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { Orb } from "@/components/ui/Orb";

export function SiteNav({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-divider bg-white/80 backdrop-blur-xl backdrop-saturate-180">
      <Container>
        <nav className="flex flex-wrap items-center justify-between gap-4 py-3">
          <Link href="/" className="flex min-h-11 items-center gap-2 rounded-full">
            <Orb size={18} />
            <span className="text-[17px] font-semibold tracking-[-0.02em]">standout</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">{children}</div>
        </nav>
      </Container>
    </header>
  );
}

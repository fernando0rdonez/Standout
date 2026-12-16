import type { ComponentProps } from "react";

export function Eyebrow({ className = "", ...props }: ComponentProps<"p">) {
  return (
    <p
      {...props}
      className={`font-mono text-xs font-medium tracking-[.08em] text-neutral-500 uppercase ${className}`}
    />
  );
}

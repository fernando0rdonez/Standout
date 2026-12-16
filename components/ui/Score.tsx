"use client";

import { useLayoutEffect, useState } from "react";

export function Score({ value, className = "text-8xl" }: { value: number; className?: string }) {
  // null: not counting, so the final value shows (server, jsdom, reduced motion).
  const [count, setCount] = useState<number | null>(null);

  useLayoutEffect(() => {
    // jsdom has no matchMedia.
    if (!window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let start: number | undefined;
    let frame = requestAnimationFrame(function tick(now) {
      start ??= now;
      const progress = Math.min((now - start) / 1400, 1);
      setCount(progress < 1 ? Math.round(value * (1 - (1 - progress) ** 3)) : null);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    setCount(0);
    return () => {
      cancelAnimationFrame(frame);
      setCount(null);
    };
  }, [value]);

  return (
    <p className={`font-medium tracking-tighter tabular-nums ${className}`}>
      {count === null ? (
        value
      ) : (
        <>
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">{value}</span>
        </>
      )}
      <span className="text-2xl tracking-normal text-neutral-500"> /100</span>
    </p>
  );
}

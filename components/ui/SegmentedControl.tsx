"use client";

import type { KeyboardEvent } from "react";

type Option<T> = { value: T; label: string; controls?: string };

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  tabs = false,
}: {
  label: string;
  options: Option<T>[];
  /** null: nothing is selected yet. */
  value: T | null;
  onChange: (value: T) => void;
  /** Renders a tablist; give each option the id of the panel it `controls`. */
  tabs?: boolean;
}) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = options.findIndex((option) => option.value === value);
    const next = (index + step + options.length) % options.length;
    onChange(options[next].value);
    event.currentTarget.querySelectorAll("button")[next].focus();
  }

  return (
    <div
      role={tabs ? "tablist" : "radiogroup"}
      aria-label={label}
      onKeyDown={onKeyDown}
      className="inline-flex gap-0.5 rounded-xl bg-neutral-100 p-[3px]"
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role={tabs ? "tab" : "radio"}
            aria-selected={tabs ? selected : undefined}
            aria-checked={tabs ? undefined : selected}
            aria-controls={option.controls}
            // With nothing selected, the first option takes the Tab stop.
            tabIndex={selected || (index === 0 && !options.some((o) => o.value === value)) ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={`min-h-11 min-w-11 cursor-pointer rounded-[9px] px-4 text-sm font-medium transition-colors ${
              selected
                ? "bg-white text-neutral-950 shadow-[0_1px_2px_rgba(0,0,0,.08),0_0_0_1px_rgba(0,0,0,.04)]"
                : "text-neutral-600"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

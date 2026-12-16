"use client";

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      // The ::after pseudo-element grows the 26px track to a 44px target.
      className={`relative h-[26px] w-11 flex-none cursor-pointer rounded-full transition-colors after:absolute after:inset-x-0 after:-inset-y-[9px] ${
        checked ? "bg-neutral-950" : "bg-neutral-200"
      }`}
    >
      <span
        className={`absolute top-[3px] left-[3px] size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.2)] transition-transform ${
          checked ? "translate-x-[18px]" : ""
        }`}
      />
    </button>
  );
}

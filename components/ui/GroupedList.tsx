import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Card } from "@/components/ui/Card";

export function GroupedList({ className = "", ...props }: ComponentProps<"ul">) {
  return (
    <Card>
      <ul {...props} className={`divide-y divide-divider ${className}`} />
    </Card>
  );
}

const row = "flex min-h-[60px] w-full items-center gap-4 px-5 py-4 text-left";
// The list does not clip, so that focus rings stay visible: the end rows round themselves.
const interactive = `${row} cursor-pointer transition-colors group-first:rounded-t-[20px] group-last:rounded-b-[20px] hover:bg-neutral-50 focus-visible:relative focus-visible:z-10`;

/** `selected` makes a selectable row; `href` or `onClick` alone, a navigation row; neither, a static one. */
export function ListRow({
  children,
  selected,
  href,
  onClick,
  below,
}: {
  children: ReactNode;
  selected?: boolean;
  href?: string;
  onClick?: () => void;
  /** Shown under the row, outside its click target. */
  below?: ReactNode;
}) {
  const content = <span className="min-w-0 flex-1">{children}</span>;
  const chevron = <Icon className="size-4 flex-none text-neutral-500" path="M9 6l6 6-6 6" />;

  return (
    <li className="group">
      {selected !== undefined ? (
        <button
          type="button"
          aria-pressed={selected}
          onClick={onClick}
          className={`${interactive} ${selected ? "bg-neutral-50" : ""} ${below ? "rounded-b-none!" : ""}`}
        >
          {content}
          <span
            className={`flex size-[22px] flex-none items-center justify-center rounded-full transition-transform ${
              selected ? "bg-neutral-950 text-white" : "scale-40 text-transparent"
            }`}
          >
            <Icon className="size-3" path="M5 12l5 5 9-10" />
          </span>
        </button>
      ) : href !== undefined ? (
        <Link href={href} onClick={onClick} className={interactive}>
          {content}
          {chevron}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={interactive}>
          {content}
          {chevron}
        </button>
      ) : (
        <div className={row}>{content}</div>
      )}
      {below}
    </li>
  );
}

function Icon({ path, className }: { path: string; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={path} />
    </svg>
  );
}

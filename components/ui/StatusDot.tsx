const colors = { met: "bg-met", partial: "bg-partial", gap: "bg-gap", "not-shown": "bg-not-shown" };

/** Pass `label` only when no visible text next to the dot names the status. */
export function StatusDot({ status, label }: { status: keyof typeof colors; label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block size-1.5 flex-none rounded-full ${colors[status]}`}
    />
  );
}

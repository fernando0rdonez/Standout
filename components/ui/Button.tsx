import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  primary: "bg-neutral-950 text-white hover:bg-neutral-800",
  secondary: "bg-white text-neutral-950 inset-ring inset-ring-black/12 hover:bg-neutral-50",
  ghost: "text-neutral-950 hover:bg-neutral-100",
};

type Props = { variant?: keyof typeof variants } & (
  | ComponentProps<typeof Link>
  | (ComponentProps<"button"> & { href?: undefined })
);

export function Button({ variant = "primary", className = "", ...props }: Props) {
  const classes = `inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[15px] font-medium transition active:scale-[.97] disabled:pointer-events-none disabled:opacity-40 ${variants[variant]} ${className}`;

  return props.href === undefined ? (
    <button type="button" {...props} className={classes} />
  ) : (
    <Link {...props} className={classes} />
  );
}

import type { ComponentProps } from "react";

export function Container({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`mx-auto max-w-[1120px] px-6 ${className}`} />;
}

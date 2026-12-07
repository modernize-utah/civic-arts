import type { ReactNode } from "react";
import { cn } from "../../cn";

export function SkipLink({
  href = "#main",
  children = "Skip to main content",
  className,
}: {
  href?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={cn(
        "absolute -top-16 left-3 z-50 rounded-md bg-background px-3 py-2 font-heading text-sm font-semibold text-foreground ring-2 ring-ring focus:top-3",
        className,
      )}
    >
      {children}
    </a>
  );
}

import type { ReactNode } from "react";
import { cn } from "../../cn";
import { PageBody } from "./page-body";

export function MainContent({
  children,
  id = "main",
  label,
  wide = false,
  scroll = true,
  className,
}: {
  children: ReactNode;
  id?: string;
  label?: string;
  wide?: boolean;
  scroll?: boolean;
  className?: string;
}) {
  return (
    <main
      id={id}
      aria-label={label}
      data-shell-frame=""
      className={cn("relative min-h-0 min-w-0 flex-1", scroll ? "overflow-y-auto" : "flex flex-col overflow-hidden")}
    >
      <div
        className={cn(
          "mx-auto flex w-full flex-col",
          scroll ? "min-h-full" : "min-h-0 flex-1 overflow-hidden",
          // Match portal-core MainContent: 1140px column, ~40/48px padding (space-40 / space-48).
          className ?? cn("gap-6 px-4 py-8 sm:px-12 sm:py-10", wide ? "max-w-none" : "max-w-[1140px]"),
        )}
      >
        <PageBody>{children}</PageBody>
      </div>
    </main>
  );
}

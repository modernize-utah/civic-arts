import type { ReactNode } from "react";
import { cn } from "../../cn";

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
      className={cn("min-h-0 min-w-0 flex-1", scroll ? "overflow-y-auto" : "flex flex-col overflow-hidden")}
    >
      <div
        className={cn(
          "mx-auto flex w-full flex-col",
          scroll ? "min-h-full" : "min-h-0 flex-1 overflow-hidden",
          className ?? cn("gap-6 p-4 sm:p-6 lg:p-8", wide ? "max-w-none" : "max-w-7xl"),
        )}
      >
        {children}
      </div>
    </main>
  );
}

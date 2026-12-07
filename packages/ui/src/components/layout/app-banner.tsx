import type { ReactNode } from "react";
import { cn } from "../../cn";

export function AppBanner({
  children,
  tone = "info",
  className,
}: {
  children: ReactNode;
  tone?: "info" | "alert";
  className?: string;
}) {
  return (
    <div
      role={tone === "alert" ? "alert" : "status"}
      className={cn(
        "border-b px-4 py-2 text-sm sm:px-6",
        tone === "alert" ? "border-pink/40 bg-pink/10 font-semibold" : "border-border bg-muted text-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}

import type { ReactNode } from "react";
import { cn } from "../../cn";

export function AppFooter({ children, className }: { children: ReactNode; className?: string }) {
  return <footer className={cn("mt-auto border-t border-border pt-6 text-sm text-muted-foreground", className)}>{children}</footer>;
}

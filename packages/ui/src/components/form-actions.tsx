import type { ReactNode } from "react";
import { cn } from "../cn";

export function FormActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div data-slot="form-actions" className={cn("flex flex-wrap gap-3", className)}>
      {children}
    </div>
  );
}

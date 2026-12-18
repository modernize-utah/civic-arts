import Link from "next/link";
import { GradientBand, Wordmark } from "@mc/ui";
import type { ReactNode } from "react";

export function ReviewFrame({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <GradientBand />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4 print:hidden">
        <Link href="/review" className="inline-flex items-center gap-3 no-underline">
          <Wordmark />
          <span className="font-heading text-sm font-bold tracking-[0.12em] text-muted-foreground uppercase">CASWJ review</span>
        </Link>
        {actions}
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 pb-10">{children}</main>
    </div>
  );
}

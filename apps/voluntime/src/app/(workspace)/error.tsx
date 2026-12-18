"use client";

import { Button } from "@mc/ui";

export default function WorkspaceError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3 rounded-[12px] border border-border bg-card p-6 shadow-none">
      <h1 className="mb-0 font-heading">This page could not load</h1>
      <p className="text-sm text-muted-foreground">{error.message || "Refresh and try again."}</p>
      <Button className="self-start" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

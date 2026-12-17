"use client";

import { useEffect } from "react";
import { Button } from "@mc/ui";

// Server errors reach the browser with the message removed, so the page shows the digest as a reference
// people can pass on instead of the raw message.
export function RouteError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="mx-auto flex w-full max-w-lg flex-col gap-3 rounded-xl border bg-card p-6">
      <h1 className="mb-0 font-heading text-h2">This page could not load</h1>
      <p className="mb-0 text-sm text-muted-foreground">Try again. If it keeps happening, send us the reference below.</p>
      {error.digest ? <p className="mb-0 font-mono text-xs text-muted-foreground">Reference: {error.digest}</p> : null}
      <Button className="self-start" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

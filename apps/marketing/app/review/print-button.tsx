"use client";

import { Button } from "@mc/ui";

export function PrintButton() {
  return (
    <Button type="button" onClick={() => window.print()}>
      Print this page
    </Button>
  );
}

import { redirect } from "next/navigation";
import { refresh } from "next/cache";

// Step 18 (docs/phase-4-review.md, problem 3): a Server Action that redirects to "?msg=...#anchor" on the page it
// came from leaves that page out of date when the address differs only after the "#" (for example a second
// "Mark ready" in a row). refresh() tells the browser to fetch the page again, so it always shows the new state.
export function redirectFresh(url: string): never {
  refresh();
  redirect(url);
}

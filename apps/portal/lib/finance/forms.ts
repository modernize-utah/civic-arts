import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/data/client";

// Step 15 (B.2, C.1): whether the signed-in person (or the person being viewed as) can use the Finance forms page.
// Once per request, shared by the menu and the page; the database decides.
export const seesFinanceForms = cache(async (): Promise<boolean> => {
  const db = await createClient();
  const { data, error } = await db.rpc("sees_finance_forms");
  return !error && data === true;
});

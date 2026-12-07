"use server";

import { sessionCookieName } from "@mc/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { THEME_COOKIE } from "@/lib/theme";

export async function signOut() {
  const db = await createClient();
  // View as ends at sign-out (issue #22).
  await db.rpc("stop_view_as", { p_reason: "signed_out" });
  const store = await cookies();
  store.delete({ name: sessionCookieName(), path: "/" });
  // Signed out, the sign-in page follows the device (no account is known).
  store.delete({ name: THEME_COOKIE, path: "/" });
  redirect("/sign-in?status=signed-out");
}

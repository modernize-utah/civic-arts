"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";

// View as (issue #22). The database checks every rule again (administrators only, no administrator roles or
// people, matching organization, Chair or Vice Chair in an AO only).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function problem(message: string): string {
  if (/admin_role/.test(message)) return "view-as-admin-role";
  if (/bad_org|bad_role/.test(message)) return "view-as-bad-org";
  if (/bad_position/.test(message)) return "view-as-bad-position";
  if (/bad_person|admin_person|self/.test(message)) return "view-as-bad-person";
  return "";
}

export async function startViewAsRole(formData: FormData) {
  const role = String(formData.get("role") ?? "");
  const org = String(formData.get("org") ?? "");
  const position = String(formData.get("position") ?? "");
  if (!UUID.test(role) || !UUID.test(org) || (position && !UUID.test(position))) redirect("/view-as?msg=invalid");
  const db = await createClient();
  const { error } = await db.rpc("start_view_as_role", { p_role: role, p_org: org, p_position: position || null });
  if (error) redirect(`/view-as?role=${role}&msg=${problem(error.message) || errorCode(error)}`);
  // The menu and every page change with the identity, so redraw everything.
  revalidatePath("/", "layout");
  redirect("/");
}

export async function startViewAsPerson(formData: FormData) {
  const person = String(formData.get("person") ?? "");
  if (!UUID.test(person)) redirect("/view-as?msg=invalid");
  const db = await createClient();
  const { error } = await db.rpc("start_view_as_person", { p_person: person });
  if (error) redirect(`/view-as?msg=${problem(error.message) || errorCode(error)}`);
  // The menu and every page change with the identity, so redraw everything.
  revalidatePath("/", "layout");
  redirect("/");
}

// Back to the administrator's own access, on the page they were on (it shows "not allowed" or redirects home
// itself if they cannot use it).
export async function stopViewAs(formData: FormData) {
  const back = String(formData.get("back") ?? "/");
  const db = await createClient();
  await db.rpc("stop_view_as", { p_reason: "stopped" });
  revalidatePath("/", "layout");
  const safe = back.startsWith("/") && !back.startsWith("//") ? back : "/";
  redirect(`${safe}${safe.includes("?") ? "&" : "?"}msg=view-as-stopped`);
}

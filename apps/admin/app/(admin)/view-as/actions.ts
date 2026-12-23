"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { portalPath } from "@/lib/origins";
import { UUID } from "@mc/portal-core/validation";

// View as (issue #22). The database checks every rule again (administrators only, no administrator roles or
// people, matching organization, Chair or Vice Chair in an AO only).

function problem(message: string): string {
  if (/admin_role/.test(message)) return "view-as-admin-role";
  if (/bad_org|bad_role/.test(message)) return "view-as-bad-org";
  if (/bad_position/.test(message)) return "view-as-bad-position";
  if (/bad_person|admin_person|self/.test(message)) return "view-as-bad-person";
  return "";
}

function asError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

export async function startViewAsRole(formData: FormData) {
  const role = String(formData.get("role") ?? "");
  const org = String(formData.get("org") ?? "");
  const position = String(formData.get("position") ?? "");
  if (!UUID.test(role) || !UUID.test(org) || (position && !UUID.test(position))) redirect("/view-as?msg=invalid");
  try {
    await callProcedure(await currentActorId(), "start_view_as_role", { p_role: role, p_org: org, p_position: position || null });
  } catch (error) {
    const err = asError(error);
    redirect(`/view-as?role=${role}&msg=${problem(err?.message ?? "") || errorCode(err)}`);
  }
  // The menu and every page change with the identity, so redraw everything.
  revalidatePath("/", "layout");
  redirect(portalPath("/"));
}

export async function startViewAsPerson(formData: FormData) {
  const person = String(formData.get("person") ?? "");
  if (!UUID.test(person)) redirect("/view-as?msg=invalid");
  try {
    await callProcedure(await currentActorId(), "start_view_as_person", { p_person: person });
  } catch (error) {
    const err = asError(error);
    redirect(`/view-as?msg=${problem(err?.message ?? "") || errorCode(err)}`);
  }
  // The menu and every page change with the identity, so redraw everything.
  revalidatePath("/", "layout");
  redirect(portalPath("/"));
}

// Back to the administrator's own access, on the page they were on (it shows "not allowed" or redirects home
// itself if they cannot use it).
export async function stopViewAs(formData: FormData) {
  const back = String(formData.get("back") ?? "/");
  await callProcedure(await currentActorId(), "stop_view_as", { p_reason: "stopped" }).catch(() => null);
  revalidatePath("/", "layout");
  const safe = back.startsWith("/") && !back.startsWith("//") ? back : "/";
  redirect(`${safe}${safe.includes("?") ? "&" : "?"}msg=view-as-stopped`);
}

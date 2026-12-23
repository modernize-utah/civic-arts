"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { callProcedure, currentActorId, ProcedureError, serverStorage } from "@/lib/data/client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { THEMES, THEME_COOKIE, THEME_COOKIE_OPTIONS, parseTheme, type Theme } from "@mc/portal-core/theme";
import { PROFILE_FIELDS, PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_TYPES, photoProblem } from "@mc/portal-core/profiles-format";
import { UUID, type ActionResult } from "@mc/portal-core/validation";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

// Files the database says are no longer used are deleted from storage. A failure here leaves an unused
// private file that nobody else can open; it never blocks the change itself.
async function deleteFiles(paths: unknown) {
  const list = Array.isArray(paths) ? paths.filter((p): p is string => typeof p === "string" && p.length > 0) : [];
  if (!list.length) return;
  await serverStorage("profile-photos").remove(list);
}

export async function saveProfile(formData: FormData) {
  const id = str(formData, "person_id");
  if (!UUID.test(id)) redirect("/profiles");
  const values = Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, str(formData, f.key)]));
  try {
    await callProcedure(await currentActorId(), "set_profile", {
      p_person: id,
      p_bio: values.bio,
      p_day_job: values.day_job,
      p_why_arts: values.why_arts,
      p_fun_fact: values.fun_fact,
      p_expected: str(formData, "expected") || null,
    });
    redirect(`/profiles/${id}?msg=profile-saved`);
  } catch (error) {
    redirect(`/profiles/${id}?msg=${errorCode(asPgError(error))}`);
  }
}

export async function startProfilePhotoUpload(input: { person: string; type: string; size: number }):
  Promise<ActionResult<{ path: string; token: string }>> {
  if (!UUID.test(input.person)) return { ok: false, problem: "failed" };
  const ext = PROFILE_PHOTO_TYPES[(input.type || "").toLowerCase()];
  if (!ext) return { ok: false, problem: "photo_type" };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > PROFILE_PHOTO_MAX_BYTES) {
    return { ok: false, problem: "photo_size" };
  }
  const { data, error } = await serverStorage("profile-photos")
    .createSignedUploadUrl(`${input.person}/${randomUUID()}.${ext}`);
  if (error || !data) return { ok: false, problem: photoProblem(error?.message) };
  return { ok: true, path: data.path, token: data.token };
}

export async function recordProfilePhoto(input: { person: string; path: string }):
  Promise<ActionResult> {
  if (!UUID.test(input.person) || typeof input.path !== "string" || !input.path.startsWith(`${input.person}/`)) {
    return { ok: false, problem: "failed" };
  }
  try {
    const data = await callProcedure(await currentActorId(), "set_profile_photo", { p_person: input.person, p_path: input.path });
    await deleteFiles(data);
    revalidatePath(`/profiles/${input.person}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, problem: photoProblem(error instanceof Error ? error.message : undefined) };
  }
}

export async function saveContactDetails(formData: FormData) {
  const id = str(formData, "person_id");
  if (!UUID.test(id)) redirect("/profiles");
  try {
    await callProcedure(await currentActorId(), "set_contact_details", {
      p_person: id,
      p_phone: str(formData, "phone"),
      p_mailing_address: str(formData, "mailing_address"),
      p_other_email: str(formData, "other_email"),
      p_expected: str(formData, "expected") || null,
    });
    redirect(`/profiles/${id}?msg=contact-saved#contact`);
  } catch (error) {
    redirect(`/profiles/${id}?msg=${errorCode(asPgError(error))}#contact`);
  }
}

export async function removeProfilePhoto(formData: FormData) {
  const id = str(formData, "person_id");
  if (!UUID.test(id)) redirect("/profiles");
  try {
    const data = await callProcedure(await currentActorId(), "remove_profile_photo", { p_person: id });
    await deleteFiles(data);
    redirect(`/profiles/${id}?msg=photo-removed`);
  } catch (error) {
    redirect(`/profiles/${id}?msg=${errorCode(asPgError(error))}`);
  }
}

export async function reviewProfilePhoto(formData: FormData) {
  const id = str(formData, "person_id");
  if (!UUID.test(id)) redirect("/profiles");
  const approve = str(formData, "decision") === "approve";
  try {
    const data = await callProcedure(await currentActorId(), "review_profile_photo", {
      p_person: id,
      p_approve: approve,
      p_reason: str(formData, "reason") || null,
    });
    await deleteFiles(data);
    redirect(`/profiles?msg=${approve ? "photo-approved" : "photo-declined"}#waiting`);
  } catch (error) {
    redirect(`/profiles?msg=${errorCode(asPgError(error))}#waiting`);
  }
}

export async function removeDepartedProfiles() {
  try {
    const data = await callProcedure(await currentActorId(), "remove_departed_profiles");
    await deleteFiles(data);
    redirect(`/profiles?msg=profiles-cleared`);
  } catch (error) {
    redirect(`/profiles?msg=${errorCode(asPgError(error))}`);
  }
}

// THM-01 (Style batch 5, Part D): save the signed-in person's own theme, then rewrite the cookie so the next page
// is drawn in it. The database refuses other values, other people and View as.
export async function saveMyTheme(value: string): Promise<ActionResult<{ theme: Theme }>> {
  if (!(THEMES as readonly string[]).includes(value)) return { ok: false, problem: "Choose Match my device, Light or Dark." };
  try {
    await callProcedure(await currentActorId(), "set_my_theme", { p_theme: value });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const viewing = /view_as_read_only/.test(message);
    return { ok: false, problem: viewing ? "Not saved. You are viewing the portal as someone else." : "Not saved. Please try again." };
  }
  const theme = parseTheme(value);
  const store = await cookies();
  if (theme === "device") store.delete({ name: THEME_COOKIE, path: "/" });
  else store.set(THEME_COOKIE, theme, THEME_COOKIE_OPTIONS);
  return { ok: true, theme };
}

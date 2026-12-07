"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { THEMES, THEME_COOKIE, THEME_COOKIE_OPTIONS, parseTheme, type Theme } from "@/lib/theme";
import { PROFILE_FIELDS, PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_TYPES, photoProblem } from "@/lib/profiles-format";
import { adminPath } from "@/lib/origins";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// Files the database says are no longer used are deleted from storage. A failure here leaves an unused
// private file that nobody else can open; it never blocks the change itself.
async function deleteFiles(paths: unknown) {
  const list = Array.isArray(paths) ? paths.filter((p): p is string => typeof p === "string" && p.length > 0) : [];
  if (!list.length) return;
  const db = await createClient();
  await db.storage.from("profile-photos").remove(list);
}

export async function saveProfile(formData: FormData) {
  const id = str(formData, "person_id");
  if (!UUID.test(id)) redirect(adminPath("/profiles"));
  const db = await createClient();
  const values = Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, str(formData, f.key)]));
  const { error } = await db.rpc("set_profile", {
    p_person: id,
    p_bio: values.bio,
    p_day_job: values.day_job,
    p_why_arts: values.why_arts,
    p_fun_fact: values.fun_fact,
    p_expected: str(formData, "expected") || null,
  });
  redirect(adminPath(`/profiles/${id}?msg=${error ? errorCode(error) : "profile-saved"}`));
}

export async function startProfilePhotoUpload(input: { person: string; type: string; size: number }):
  Promise<{ ok: true; path: string; token: string } | { ok: false; problem: string }> {
  if (!UUID.test(input.person)) return { ok: false, problem: "failed" };
  const ext = PROFILE_PHOTO_TYPES[(input.type || "").toLowerCase()];
  if (!ext) return { ok: false, problem: "photo_type" };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > PROFILE_PHOTO_MAX_BYTES) {
    return { ok: false, problem: "photo_size" };
  }
  const db = await createClient();
  const { data, error } = await db.storage
    .from("profile-photos")
    .createSignedUploadUrl(`${input.person}/${randomUUID()}.${ext}`);
  if (error || !data) return { ok: false, problem: photoProblem(error?.message) };
  return { ok: true, path: data.path, token: data.token };
}

export async function recordProfilePhoto(input: { person: string; path: string }):
  Promise<{ ok: true } | { ok: false; problem: string }> {
  if (!UUID.test(input.person) || typeof input.path !== "string" || !input.path.startsWith(`${input.person}/`)) {
    return { ok: false, problem: "failed" };
  }
  const db = await createClient();
  const { data, error } = await db.rpc("set_profile_photo", { p_person: input.person, p_path: input.path });
  if (error) return { ok: false, problem: photoProblem(error.message) };
  await deleteFiles(data);
  revalidatePath(`/profiles/${input.person}`);
  return { ok: true };
}

export async function removeProfilePhoto(formData: FormData) {
  const id = str(formData, "person_id");
  if (!UUID.test(id)) redirect(adminPath("/profiles"));
  const db = await createClient();
  const { data, error } = await db.rpc("remove_profile_photo", { p_person: id });
  if (!error) await deleteFiles(data);
  redirect(adminPath(`/profiles/${id}?msg=${error ? errorCode(error) : "photo-removed"}`));
}

export async function reviewProfilePhoto(formData: FormData) {
  const id = str(formData, "person_id");
  if (!UUID.test(id)) redirect(adminPath("/profiles"));
  const approve = str(formData, "decision") === "approve";
  const db = await createClient();
  const { data, error } = await db.rpc("review_profile_photo", {
    p_person: id,
    p_approve: approve,
    p_reason: str(formData, "reason") || null,
  });
  if (!error) await deleteFiles(data);
  redirect(adminPath(`/profiles?msg=${error ? errorCode(error) : approve ? "photo-approved" : "photo-declined"}#waiting`));
}

export async function removeDepartedProfiles() {
  const db = await createClient();
  const { data, error } = await db.rpc("remove_departed_profiles");
  if (!error) await deleteFiles(data);
  redirect(adminPath(`/profiles?msg=${error ? errorCode(error) : "profiles-cleared"}`));
}

// THM-01 (Style batch 5, Part D): save the signed-in person's own theme, then rewrite the cookie so the next page
// is drawn in it. The database refuses other values, other people and View as.
export async function saveMyTheme(value: string): Promise<{ ok: true; theme: Theme } | { ok: false; problem: string }> {
  if (!(THEMES as readonly string[]).includes(value)) return { ok: false, problem: "Choose Match my device, Light or Dark." };
  const db = await createClient();
  const { error } = await db.rpc("set_my_theme", { p_theme: value });
  if (error) {
    const viewing = /view_as_read_only/.test(error.message);
    return { ok: false, problem: viewing ? "Not saved. You are viewing the portal as someone else." : "Not saved. Please try again." };
  }
  const theme = parseTheme(value);
  const store = await cookies();
  if (theme === "device") store.delete({ name: THEME_COOKIE, path: "/" });
  else store.set(THEME_COOKIE, theme, THEME_COOKIE_OPTIONS);
  return { ok: true, theme };
}

import "server-only";
import { createClient } from "@/lib/data/client";

export type ProfileOrg = { id: string; name: string; short_name: string; role: string };
export type ProfileCard = {
  person_id: string;
  display_name: string;
  is_sample: boolean;
  organizations: ProfileOrg[];
  photo_path: string | null;
  bio: string | null;
  day_job: string | null;
  why_arts: string | null;
  fun_fact: string | null;
  // Only for the person and administrators.
  pending_photo_path: string | null;
  pending_status: "waiting" | "declined" | null;
  decline_reason: string | null;
  updated_at: string | null;
};
export type WaitingPhoto = { person_id: string; display_name: string; pending_photo_path: string; updated_at: string };

// Everyone the signed-in person may see (or one person). The database decides who is listed.
export async function profileCards(person?: string): Promise<ProfileCard[]> {
  const db = await createClient();
  const { data } = await db.rpc("profile_cards", person ? { p_person: person } : {});
  return (data ?? []) as ProfileCard[];
}

export async function photosWaiting(): Promise<WaitingPhoto[]> {
  const db = await createClient();
  const { data } = await db.rpc("profile_photos_waiting");
  return (data ?? []) as WaitingPhoto[];
}

// Short-lived links for the photos this person may open (storage rules decide; others come back empty).
export async function photoUrls(paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  if (!list.length) return {};
  const db = await createClient();
  const { data } = await db.storage.from("profile-photos").createSignedUrls(list, 3600);
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.path && d.signedUrl && !d.error) out[d.path] = d.signedUrl;
  return out;
}

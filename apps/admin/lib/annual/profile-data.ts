import "server-only";
import { createClient } from "@/lib/data/client";
import type { RichDoc } from "./rich-text";
import type { ProfileSnap } from "./org-profile";

// Step 13: the Organization profile from the database, in the shape app.org_profile_json makes (the copy frozen at
// submit has the same shape). The database decides whether this person may read it.

export type ProfileRow = {
  mission: string | null; mission_doc: RichDoc | null; mission_version: number;
  privacy: string | null; privacy_doc: RichDoc | null; privacy_version: number;
  ai: string | null; ai_doc: RichDoc | null; ai_version: number;
  channels: string[]; other_channel: string | null; channels_version: number;
  updated_by: string | null; updated_at: string;
};
export type DocumentRow = {
  id: string; document_key: string; version: number; name: string; storage_path: string; content_type: string; byte_size: number;
  uploaded_by: string; uploaded_at: string; removed_at: string | null;
};

export async function loadProfileRows(org: string) {
  const db = await createClient();
  const [pRes, dRes] = await Promise.all([
    db.from("org_profiles").select("mission, mission_doc, mission_version, privacy, privacy_doc, privacy_version, ai, ai_doc, ai_version, channels, other_channel, channels_version, updated_by, updated_at").eq("organization_id", org).maybeSingle(),
    db.from("org_documents").select("id, document_key, version, name, storage_path, content_type, byte_size, uploaded_by, uploaded_at, removed_at").eq("organization_id", org).order("version", { ascending: false }),
  ]);
  const docs = (dRes.data ?? []) as DocumentRow[];
  // The newest version of each document; it is listed unless removed.
  const latest = Object.values(Object.fromEntries([...docs].reverse().map((d) => [d.document_key, d])));
  return { profile: (pRes.data ?? null) as ProfileRow | null, docs, current: latest.filter((d) => !d.removed_at).sort((a, b) => a.name.localeCompare(b.name)) };
}

export function toSnap(profile: ProfileRow | null, current: DocumentRow[]): ProfileSnap {
  return {
    mission: { text: profile?.mission ?? null, doc: profile?.mission_doc ?? null },
    privacy: { text: profile?.privacy ?? null, doc: profile?.privacy_doc ?? null },
    ai: { text: profile?.ai ?? null, doc: profile?.ai_doc ?? null },
    channels: profile?.channels ?? [],
    other_channel: profile?.other_channel ?? null,
    updated_at: profile?.updated_at ?? null,
    documents: current.map((d) => ({ id: d.id, key: d.document_key, name: d.name, version: d.version, path: d.storage_path, type: d.content_type, size: d.byte_size, uploaded_at: d.uploaded_at })),
  };
}

// The profile a report shows: the copy frozen at submit, or the live profile while it is not submitted.
export async function reportProfile(org: string, frozen: ProfileSnap | null | undefined): Promise<ProfileSnap> {
  if (frozen) return frozen;
  const { profile, current } = await loadProfileRows(org);
  return toSnap(profile, current);
}

// Signed links for documents: 5 minutes on the Board screen (criteria C.5); the Profile page passes an hour, so its
// links keep working on an open page. Only files this person may read are signed.
export async function documentLinks(paths: string[], seconds = 300): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const db = await createClient();
  const { data } = await db.storage.from("org-documents").createSignedUrls(paths, seconds);
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl as string]));
}

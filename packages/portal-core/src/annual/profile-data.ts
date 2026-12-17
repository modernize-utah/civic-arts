import "server-only";
import { serverStorage } from "@mc/portal-data";
import { getDb } from "@mc/db";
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

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export async function loadProfileRows(org: string) {
  const db = getDb();
  const [profileRow, documentRows] = await Promise.all([
    db.orm.platform.OrgProfile.where((row) => row.organizationId.eq(org)).first(),
    db.orm.platform.OrgDocument.where((row) => row.organizationId.eq(org)).all(),
  ]);
  const docs: DocumentRow[] = [...documentRows]
    .sort((left, right) => right.version - left.version)
    .map((d) => ({
      id: d.id,
      document_key: String(d.documentKey),
      version: d.version,
      name: d.name,
      storage_path: d.storagePath,
      content_type: d.contentType,
      byte_size: d.byteSize,
      uploaded_by: d.uploadedById,
      uploaded_at: asIso(d.uploadedAt)!,
      removed_at: asIso(d.removedAt),
    }));
  // The newest version of each document; it is listed unless removed.
  const latest = Object.values(Object.fromEntries([...docs].reverse().map((d) => [d.document_key, d])));
  const profile: ProfileRow | null = profileRow
    ? {
        mission: profileRow.mission,
        mission_doc: profileRow.missionDoc as RichDoc | null,
        mission_version: profileRow.missionVersion,
        privacy: profileRow.privacy,
        privacy_doc: profileRow.privacyDoc as RichDoc | null,
        privacy_version: profileRow.privacyVersion,
        ai: profileRow.ai,
        ai_doc: profileRow.aiDoc as RichDoc | null,
        ai_version: profileRow.aiVersion,
        channels: [...profileRow.channels],
        other_channel: profileRow.otherChannel,
        channels_version: profileRow.channelsVersion,
        updated_by: profileRow.updatedById,
        updated_at: asIso(profileRow.updatedAt)!,
      }
    : null;
  return { profile, docs, current: latest.filter((d) => !d.removed_at).sort((a, b) => a.name.localeCompare(b.name)) };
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
  const { data } = await serverStorage("org-documents").createSignedUrls(paths, seconds);
  return Object.fromEntries(((data ?? []) as { path: string | null; signedUrl: string }[]).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl]));
}

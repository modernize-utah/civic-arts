"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callProcedure, currentActorId, insertOrganization, requireDirectoryAdmin, serverStorage } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { answerProblem, type AnswerValue } from "@mc/portal-core/annual/format";
import { cleanDoc, docTooBig, type RichDoc } from "@mc/portal-core/annual/rich-text";
import { DOC_MAX_BYTES, DOC_NAME_LIMIT, DOC_TYPES, OTHER_LIMIT, docProblem, signatureMatches } from "@mc/portal-core/annual/org-profile";
import { UUID, type ActionResult } from "@mc/portal-core/validation";

export type AnswerResult =
  | { status: "saved"; row_version: number; updated_at: string; value: AnswerValue }
  | { status: "conflict"; theirs: { row_version: number; value: AnswerValue; by: string; at: string } | null }
  | { status: "problem"; problem: string };

// Step 13: the Organization profile. The database checks every rule again (who, lock, version, allow-lists).

const TEXT_FIELDS = ["mission", "privacy", "ai"] as const;
type TextField = (typeof TEXT_FIELDS)[number];
const okVersion = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

// The person who last changed this field (the row's updated_by is whoever changed any field last).
async function whoChanged(org: string, field: string): Promise<string> {
  const history = await getDb()
    .orm.platform.OrgProfileHistory.where((row) => and(row.organizationId.eq(org), row.field.eq(field)))
    .all();
  const last = [...history].sort((a, b) => b.version - a.version)[0];
  const people = (await callProcedure(await currentActorId(), "org_profile_people", { p_org: org }).catch(() => [])) as {
    id: string;
    display_name: string;
  }[];
  const id = last?.changedById;
  if (!id) return "someone else";
  return people.find((p) => p.id === id)?.display_name ?? "someone else";
}

// One written answer, saved by the shared AnswerField (FLD-11 save state, Retry, conflict choice).
export async function saveProfileAnswer(input: { org: string; key: string; value: AnswerValue; expected: number }): Promise<AnswerResult> {
  if (!UUID.test(input.org) || !TEXT_FIELDS.includes(input.key as TextField) || !okVersion(input.expected)) {
    return { status: "problem", problem: "failed" };
  }
  const payload: Record<string, unknown> = { text: input.value?.text ?? null };
  if (input.value?.doc != null) {
    payload.doc = cleanDoc(input.value.doc);
    if (payload.doc && docTooBig(payload.doc as RichDoc)) return { status: "problem", problem: "bad_format" };
  }
  try {
    const data = (await callProcedure(await currentActorId(), "save_org_profile", {
      p_org: input.org, p_field: input.key, p_value: payload, p_expected: input.expected,
    })) as { version: number; updated_at: string | Date; text: string | null; doc: RichDoc | null } | null;
    if (data) {
      revalidatePath("/organizations", "layout");
      return {
        status: "saved",
        row_version: data.version,
        updated_at: asIso(data.updated_at),
        value: { text: data.text, doc: data.doc },
      };
    }
    return { status: "problem", problem: "failed" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/profile_conflict/.test(message)) {
      const f = input.key as TextField;
      const cur = await getDb().orm.platform.OrgProfile.where((row) => row.organizationId.eq(input.org)).first();
      if (!cur) return { status: "conflict", theirs: null };
      const text = cur[f] as string | null;
      const doc = cur[`${f}Doc` as "missionDoc" | "privacyDoc" | "aiDoc"] as RichDoc | null;
      const version = cur[`${f}Version` as "missionVersion" | "privacyVersion" | "aiVersion"] as number;
      return {
        status: "conflict",
        theirs: {
          row_version: version,
          value: { text, doc },
          by: await whoChanged(input.org, f),
          at: asIso(cur.updatedAt),
        },
      };
    }
    if (/profile_locked/.test(message)) return { status: "problem", problem: "profile_locked" };
    return { status: "problem", problem: answerProblem(message) };
  }
}

export type ChannelsResult =
  | { status: "saved"; version: number; channels: string[]; other: string | null; updated_at: string }
  | { status: "conflict"; version: number; channels: string[]; other: string | null; by: string }
  | { status: "problem"; problem: string };

// The channel ticks and the Other box save together, on change (criteria A.5).
export async function saveChannels(input: { org: string; channels: string[]; other: string; expected: number }): Promise<ChannelsResult> {
  if (!UUID.test(input.org) || !Array.isArray(input.channels) || !okVersion(input.expected) || typeof input.other !== "string"
      || input.other.trim().length > OTHER_LIMIT) {
    return { status: "problem", problem: "failed" };
  }
  try {
    const data = (await callProcedure(await currentActorId(), "save_org_profile", {
      p_org: input.org, p_field: "channels", p_value: { channels: input.channels, other: input.other }, p_expected: input.expected,
    })) as { version: number; channels?: string[]; other?: string | null; updated_at: string | Date } | null;
    if (data) {
      revalidatePath("/organizations", "layout");
      return {
        status: "saved",
        version: data.version,
        channels: data.channels ?? [],
        other: data.other ?? null,
        updated_at: asIso(data.updated_at),
      };
    }
    return { status: "problem", problem: "failed" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/profile_conflict/.test(message)) {
      const cur = await getDb().orm.platform.OrgProfile.where((row) => row.organizationId.eq(input.org)).first();
      return {
        status: "conflict",
        version: cur?.channelsVersion ?? 0,
        channels: [...(cur?.channels ?? [])],
        other: cur?.otherChannel ?? null,
        by: await whoChanged(input.org, "channels"),
      };
    }
    if (/profile_locked/.test(message)) return { status: "problem", problem: "profile_locked" };
    return { status: "problem", problem: answerProblem(message) };
  }
}

// Documents: the file goes straight to the private bucket with a one-time link, then is recorded.
export async function startDocumentUpload(input: { org: string; type: string; size: number }):
  Promise<ActionResult<{ path: string; token: string }>> {
  if (!UUID.test(input.org)) return { ok: false, problem: "failed" };
  const ext = DOC_TYPES[(input.type || "").toLowerCase()];
  if (!ext) return { ok: false, problem: "document_type" };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > DOC_MAX_BYTES) return { ok: false, problem: "document_size" };
  const { data, error } = await serverStorage("org-documents").createSignedUploadUrl(`${input.org}/${randomUUID()}.${ext}`);
  if (error || !data) return { ok: false, problem: docProblem(error?.message) };
  return { ok: true, path: data.path, token: data.token };
}

export async function recordDocument(input: { org: string; path: string; name: string; replaces: string | null }):
  Promise<ActionResult> {
  const name = (input.name ?? "").trim();
  if (!UUID.test(input.org) || typeof input.path !== "string" || !input.path.startsWith(`${input.org}/`)
      || (input.replaces !== null && !UUID.test(input.replaces))) {
    return { ok: false, problem: "failed" };
  }
  if (!name || name.length > DOC_NAME_LIMIT) return { ok: false, problem: "document_name" };
  // A file renamed to .pdf or .docx is refused: its first bytes must match the type it claims.
  const ext = input.path.split(".").pop() ?? "";
  const type = Object.keys(DOC_TYPES).find((t) => DOC_TYPES[t] === ext) ?? "";
  // Only the first 8 bytes are fetched (a one-minute signed link and a Range request), never the whole file.
  const link = await serverStorage("org-documents").createSignedUrl(input.path, 60);
  if (link.error || !link.data) return { ok: false, problem: "document_missing_file" };
  let head: Uint8Array;
  try {
    const res = await fetch(link.data.signedUrl, { headers: { Range: "bytes=0-7" }, cache: "no-store" });
    if (!res.ok) return { ok: false, problem: "document_missing_file" };
    head = new Uint8Array(await res.arrayBuffer()).slice(0, 8);
  } catch {
    return { ok: false, problem: "failed" };
  }
  if (!signatureMatches(type, head)) return { ok: false, problem: "document_type" };
  try {
    await callProcedure(await currentActorId(), "add_org_document", {
      p_org: input.org, p_path: input.path, p_name: name, p_replaces: input.replaces,
    });
    revalidatePath("/organizations", "layout");
    return { ok: true };
  } catch (error) {
    return { ok: false, problem: docProblem(error instanceof Error ? error.message : undefined) };
  }
}

export async function createOrganizationAction(formData: FormData) {
  const actorId = await currentActorId();
  const name = String(formData.get("name") ?? "").trim();
  const shortName = String(formData.get("short_name") ?? "").trim();
  const kind = String(formData.get("kind") ?? "ao");
  try {
    const tenantId = await requireDirectoryAdmin(actorId);
    if (!actorId) throw new Error("Sign in again.");
    await insertOrganization(actorId, tenantId, { name, short_name: shortName, kind });
  } catch (error) {
    const raw = error instanceof Error ? error.message : "Could not create the organization.";
    const message =
      raw === "duplicate"
        ? "That name or short name is already used in this tenant."
        : raw === "invalid"
          ? "Enter a name, a short name, and a type."
          : raw === "not_allowed"
            ? "You cannot create an organization."
            : raw;
    redirect(`/organizations?error=${encodeURIComponent(message)}`);
  }
  revalidatePath("/organizations");
  redirect("/organizations");
}

export async function removeDocument(input: { org: string; id: string }): Promise<ActionResult> {
  if (!UUID.test(input.org) || !UUID.test(input.id)) return { ok: false, problem: "failed" };
  try {
    await callProcedure(await currentActorId(), "remove_org_document", { p_org: input.org, p_id: input.id });
    revalidatePath("/organizations", "layout");
    return { ok: true };
  } catch (error) {
    return { ok: false, problem: docProblem(error instanceof Error ? error.message : undefined) };
  }
}

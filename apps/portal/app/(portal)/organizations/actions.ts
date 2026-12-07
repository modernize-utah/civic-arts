"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/data/client";
import { answerProblem, type AnswerValue } from "@/lib/annual/format";
import { cleanDoc, docTooBig, type RichDoc } from "@/lib/annual/rich-text";
import { DOC_MAX_BYTES, DOC_NAME_LIMIT, DOC_TYPES, OTHER_LIMIT, docProblem, signatureMatches } from "@/lib/annual/org-profile";
import type { AnswerResult } from "../checkins/actions";

// Step 13: the Organization profile. The database checks every rule again (who, lock, version, allow-lists).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TEXT_FIELDS = ["mission", "privacy", "ai"] as const;
type TextField = (typeof TEXT_FIELDS)[number];
const okVersion = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

// The person who last changed this field (the row's updated_by is whoever changed any field last).
async function whoChanged(org: string, field: string): Promise<string> {
  const db = await createClient();
  const [{ data: last }, { data }] = await Promise.all([
    db.from("org_profile_history").select("changed_by").eq("organization_id", org).eq("field", field)
      .order("version", { ascending: false }).limit(1).maybeSingle(),
    db.rpc("org_profile_people", { p_org: org }),
  ]);
  const id = last?.changed_by as string | undefined;
  if (!id) return "someone else";
  return ((data ?? []) as { id: string; display_name: string }[]).find((p) => p.id === id)?.display_name ?? "someone else";
}

// One written answer, saved by the shared AnswerField (FLD-11 save state, Retry, conflict choice).
export async function saveProfileAnswer(input: { org: string; key: string; value: AnswerValue; expected: number }): Promise<AnswerResult> {
  if (!UUID.test(input.org) || !TEXT_FIELDS.includes(input.key as TextField) || !okVersion(input.expected)) {
    return { status: "problem", problem: "failed" };
  }
  const payload: Record<string, unknown> = { text: input.value?.text ?? null };
  if (input.value?.doc != null) {
    payload.doc = cleanDoc(input.value.doc);
    if (payload.doc && docTooBig(payload.doc)) return { status: "problem", problem: "bad_format" };
  }
  const db = await createClient();
  const { data, error } = await db.rpc("save_org_profile", {
    p_org: input.org, p_field: input.key, p_value: payload, p_expected: input.expected,
  });
  if (!error && data) {
    revalidatePath("/annual");
    return { status: "saved", row_version: data.version, updated_at: data.updated_at, value: { text: data.text, doc: data.doc } };
  }
  if (error && /profile_conflict/.test(error.message)) {
    const f = input.key as TextField;
    const { data: cur } = await db.from("org_profiles")
      .select(`${f}, ${f}_doc, ${f}_version, updated_at`).eq("organization_id", input.org).maybeSingle();
    const row = cur as Record<string, unknown> | null;
    return {
      status: "conflict",
      theirs: row ? {
        row_version: row[`${f}_version`] as number,
        value: { text: row[f] as string | null, doc: row[`${f}_doc`] as RichDoc | null },
        by: await whoChanged(input.org, f),
        at: row.updated_at as string,
      } : null,
    };
  }
  if (error && /profile_locked/.test(error.message)) return { status: "problem", problem: "profile_locked" };
  return { status: "problem", problem: answerProblem(error?.message) };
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
  const db = await createClient();
  const { data, error } = await db.rpc("save_org_profile", {
    p_org: input.org, p_field: "channels", p_value: { channels: input.channels, other: input.other }, p_expected: input.expected,
  });
  if (!error && data) {
    revalidatePath("/annual");
    return { status: "saved", version: data.version, channels: data.channels ?? [], other: data.other ?? null, updated_at: data.updated_at };
  }
  if (error && /profile_conflict/.test(error.message)) {
    const { data: cur } = await db.from("org_profiles").select("channels, other_channel, channels_version")
      .eq("organization_id", input.org).maybeSingle();
    return {
      status: "conflict", version: cur?.channels_version ?? 0, channels: cur?.channels ?? [], other: cur?.other_channel ?? null,
      by: await whoChanged(input.org, "channels"),
    };
  }
  if (error && /profile_locked/.test(error.message)) return { status: "problem", problem: "profile_locked" };
  return { status: "problem", problem: answerProblem(error?.message) };
}

// Documents: the file goes straight to the private bucket with a one-time link, then is recorded.
export async function startDocumentUpload(input: { org: string; type: string; size: number }):
  Promise<{ ok: true; path: string; token: string } | { ok: false; problem: string }> {
  if (!UUID.test(input.org)) return { ok: false, problem: "failed" };
  const ext = DOC_TYPES[(input.type || "").toLowerCase()];
  if (!ext) return { ok: false, problem: "document_type" };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > DOC_MAX_BYTES) return { ok: false, problem: "document_size" };
  const db = await createClient();
  const { data, error } = await db.storage.from("org-documents").createSignedUploadUrl(`${input.org}/${randomUUID()}.${ext}`);
  if (error || !data) return { ok: false, problem: docProblem(error?.message) };
  return { ok: true, path: data.path, token: data.token };
}

export async function recordDocument(input: { org: string; path: string; name: string; replaces: string | null }):
  Promise<{ ok: true } | { ok: false; problem: string }> {
  const name = (input.name ?? "").trim();
  if (!UUID.test(input.org) || typeof input.path !== "string" || !input.path.startsWith(`${input.org}/`)
      || (input.replaces !== null && !UUID.test(input.replaces))) {
    return { ok: false, problem: "failed" };
  }
  if (!name || name.length > DOC_NAME_LIMIT) return { ok: false, problem: "document_name" };
  const db = await createClient();
  // A file renamed to .pdf or .docx is refused: its first bytes must match the type it claims.
  const ext = input.path.split(".").pop() ?? "";
  const type = Object.keys(DOC_TYPES).find((t) => DOC_TYPES[t] === ext) ?? "";
  // Only the first 8 bytes are fetched (a one-minute signed link and a Range request), never the whole file.
  const link = await db.storage.from("org-documents").createSignedUrl(input.path, 60);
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
  const { error } = await db.rpc("add_org_document", {
    p_org: input.org, p_path: input.path, p_name: name, p_replaces: input.replaces,
  });
  if (error) return { ok: false, problem: docProblem(error.message) };
  revalidatePath("/organizations", "layout");
  return { ok: true };
}

export async function removeDocument(input: { org: string; id: string }): Promise<{ ok: true } | { ok: false; problem: string }> {
  if (!UUID.test(input.org) || !UUID.test(input.id)) return { ok: false, problem: "failed" };
  const db = await createClient();
  const { error } = await db.rpc("remove_org_document", { p_org: input.org, p_id: input.id });
  if (error) return { ok: false, problem: docProblem(error.message) };
  revalidatePath("/organizations", "layout");
  return { ok: true };
}

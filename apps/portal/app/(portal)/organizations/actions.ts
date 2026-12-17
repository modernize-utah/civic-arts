"use server";

import { revalidatePath } from "next/cache";
import { callProcedure, currentActorId } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { answerProblem, type AnswerValue } from "@mc/portal-core/annual/format";
import { cleanDoc, docTooBig, type RichDoc } from "@mc/portal-core/annual/rich-text";
import type { AnswerResult } from "../checkins/actions";
import { UUID } from "@mc/portal-core/validation";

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
      revalidatePath("/annual");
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

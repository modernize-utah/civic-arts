"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { saveProblem } from "@/lib/reporting/reporting-format";
import { BREAKDOWNS, enrollmentProblem, type Count } from "@/lib/reporting/enrollment-format";
import type { SaveResult } from "./actions";

// Task 2.4b actions: enrollment counts. The database checks every rule again (who, calendar year, lock,
// version, categories, sums); these only shape the request.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const code = (error: Parameters<typeof errorCode>[0]) => {
  const p = enrollmentProblem(error?.message);
  return p ? `enrollment-${p}` : errorCode(error);
};

function back(org: string, period: string, msg: string): never {
  const q = UUID.test(org) && UUID.test(period) ? `org=${org}&period=${period}&` : "";
  redirect(`/reporting?${q}msg=${msg}#enrollment`);
}

export type EnrollmentSaveInput = {
  org: string;
  period: string;
  metric: string;
  category: string;
  value: number | null;
  is_estimate: boolean;
  note: string;
  expected: number;
};

// Autosave of one count (same result shape as Task 2.3, so the entry screen is shared).
export async function saveEnrollmentCount(input: EnrollmentSaveInput): Promise<SaveResult> {
  if (
    !UUID.test(input.org) || !UUID.test(input.period) || !UUID.test(input.metric) ||
    typeof input.category !== "string" || !/^[a-z0-9_]{1,40}$/.test(input.category) ||
    !Number.isInteger(input.expected) || input.expected < 0 ||
    (input.value !== null && (typeof input.value !== "number" || !Number.isFinite(input.value))) ||
    typeof input.note !== "string" || input.note.length > 2000
  ) {
    return { status: "problem", problem: "failed" };
  }
  const db = await createClient();
  const { data, error } = await db.rpc("save_enrollment_count", {
    p_org: input.org,
    p_period: input.period,
    p_metric: input.metric,
    p_category: input.category,
    p_value: input.value,
    p_estimate: Boolean(input.is_estimate),
    p_note: input.note,
    p_expected: input.expected,
  });
  if (!error && data) {
    return {
      status: "saved",
      row_version: data.row_version,
      updated_at: data.updated_at,
      value: data.value === null ? null : Number(data.value),
      is_estimate: data.is_estimate,
      note: data.note,
    };
  }
  if (error && /report_conflict/.test(error.message)) {
    const { data: cur } = await db
      .from("enrollment_counts")
      .select("row_version, value, is_estimate, note, updated_by, updated_at")
      .eq("organization_id", input.org)
      .eq("period_id", input.period)
      .eq("metric_id", input.metric)
      .eq("category", input.category)
      .maybeSingle();
    let by = "someone else";
    if (cur) {
      const { data: people } = await db.rpc("report_people", { p_org: input.org });
      by = ((people ?? []) as { id: string; display_name: string }[]).find((p) => p.id === cur.updated_by)?.display_name ?? by;
    }
    return {
      status: "conflict",
      theirs: cur
        ? { row_version: cur.row_version, value: cur.value === null ? null : Number(cur.value), is_estimate: cur.is_estimate, note: cur.note, by, at: cur.updated_at }
        : null,
    };
  }
  return { status: "problem", problem: enrollmentProblem(error?.message) ?? saveProblem(error?.message) };
}

// Adds a ZIP code row with its count (criterion 2). A ZIP already on the list is changed in its own field.
export async function addEnrollmentZip(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const metric = str(formData, "metric");
  const zip = str(formData, "zip");
  const count = str(formData, "count");
  if (!UUID.test(org) || !UUID.test(period) || !UUID.test(metric) || !/^\d{5}$/.test(zip) || !/^\d+$/.test(count)) {
    back(org, period, "enrollment-zip-invalid");
  }
  const db = await createClient();
  const { error } = await db.rpc("save_enrollment_count", {
    p_org: org,
    p_period: period,
    p_metric: metric,
    p_category: zip,
    p_value: Number(count),
    p_estimate: false,
    p_note: "",
    p_expected: 0,
  });
  back(org, period, error ? (/report_conflict/.test(error.message) ? "conflict" : code(error)) : "enrollment-zip-added");
}

export type ReplaceInput = {
  org: string;
  period: string;
  fingerprint: string;
  counted: number;
  skipped: number;
  counts: Count[];
};
export type ReplaceResult = { status: "saved" } | { status: "problem"; message: string };

// Criteria 6 and 7: an administrator saves the counts made on their device. Only counts and the file's
// fingerprint arrive here; the file itself never does.
export async function replaceEnrollment(input: ReplaceInput): Promise<ReplaceResult> {
  const roles = new Set(BREAKDOWNS.map((b) => b.role));
  if (
    !UUID.test(input.org) || !UUID.test(input.period) || !/^[0-9a-f]{64}$/.test(input.fingerprint) ||
    !Number.isInteger(input.counted) || input.counted < 0 || !Number.isInteger(input.skipped) || input.skipped < 0 ||
    !Array.isArray(input.counts) || input.counts.length > 2000 ||
    !input.counts.every((c) => roles.has(c.role) && typeof c.category === "string" && Number.isInteger(c.value) && c.value >= 0)
  ) {
    return { status: "problem", message: "enrollment-enrollment_counts_bad" };
  }
  const db = await createClient();
  const { error } = await db.rpc("replace_enrollment_counts", {
    p_org: input.org,
    p_period: input.period,
    p_fingerprint: input.fingerprint,
    p_rows_counted: input.counted,
    p_rows_skipped: input.skipped,
    p_counts: input.counts.map(({ role, category, value }) => ({ role, category, value })),
  });
  return error ? { status: "problem", message: code(error) } : { status: "saved" };
}

// Decision 8: copies the enrolled resident counts into the Task 2.3 participant numbers, through the
// normal save with the versions this page loaded (a change since then is refused, never overwritten).
export async function copyEnrollmentToParticipants(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const pairs = [
    { metric: str(formData, "wj_metric"), value: str(formData, "wj_value"), expected: Number(str(formData, "wj_expected")) },
    { metric: str(formData, "other_metric"), value: str(formData, "other_value"), expected: Number(str(formData, "other_expected")) },
  ];
  if (!UUID.test(org) || !UUID.test(period)) back(org, period, "invalid");
  if (pairs.some((p) => !UUID.test(p.metric) || !/^\d+$/.test(p.value) || !Number.isInteger(p.expected))) {
    back(org, period, "enrollment-copy-missing");
  }
  const db = await createClient();
  for (const p of pairs) {
    const { error } = await db.rpc("save_report_value", {
      p_org: org,
      p_period: period,
      p_metric: p.metric,
      p_month: 0,
      p_value: Number(p.value),
      p_estimate: false,
      p_note: "Copied from enrollment counts",
      p_expected: p.expected,
    });
    if (error) back(org, period, /report_conflict/.test(error.message) ? "enrollment-copy-conflict" : code(error));
  }
  back(org, period, "enrollment-copied");
}

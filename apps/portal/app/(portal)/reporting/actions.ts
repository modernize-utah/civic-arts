"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { saveProblem } from "@/lib/reporting/reporting-format";

// Task 2.3 actions. The database checks every rule again (who, lock, version, unit); these only shape the request.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SaveInput = {
  org: string;
  period: string;
  metric: string;
  month: number;
  value: number | null;
  is_estimate: boolean;
  note: string;
  expected: number;
};

export type SaveResult =
  | { status: "saved"; row_version: number; updated_at: string; value: number | null; is_estimate: boolean; note: string | null }
  | {
      status: "conflict";
      theirs: { row_version: number; value: number | null; is_estimate: boolean; note: string | null; by: string; at: string } | null;
    }
  | { status: "problem"; problem: string };

// Called from the browser on autosave. Returns a result instead of redirecting, so the field shows it.
export async function saveValue(input: SaveInput): Promise<SaveResult> {
  if (
    !UUID.test(input.org) || !UUID.test(input.period) || !UUID.test(input.metric) ||
    !Number.isInteger(input.month) || input.month < 0 || input.month > 12 ||
    !Number.isInteger(input.expected) || input.expected < 0 ||
    (input.value !== null && (typeof input.value !== "number" || !Number.isFinite(input.value))) ||
    typeof input.note !== "string" || input.note.length > 2000
  ) {
    return { status: "problem", problem: "failed" };
  }
  const db = await createClient();
  const { data, error } = await db.rpc("save_report_value", {
    p_org: input.org,
    p_period: input.period,
    p_metric: input.metric,
    p_month: input.month,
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
      .from("report_values")
      .select("row_version, value, is_estimate, note, updated_by, updated_at")
      .eq("organization_id", input.org)
      .eq("period_id", input.period)
      .eq("metric_id", input.metric)
      .eq("month", input.month)
      .maybeSingle();
    let by = "someone else";
    if (cur) {
      const { data: people } = await db.rpc("report_people", { p_org: input.org });
      by = ((people ?? []) as { id: string; display_name: string }[]).find((p) => p.id === cur.updated_by)?.display_name ?? by;
    }
    return {
      status: "conflict",
      theirs: cur
        ? {
            row_version: cur.row_version,
            value: cur.value === null ? null : Number(cur.value),
            is_estimate: cur.is_estimate,
            note: cur.note,
            by,
            at: cur.updated_at,
          }
        : null,
    };
  }
  return { status: "problem", problem: saveProblem(error?.message) };
}

function back(org: string, period: string, msg: string): never {
  const q = UUID.test(org) && UUID.test(period) ? `org=${org}&period=${period}&` : "";
  redirect(`/reporting?${q}msg=${msg}#submit`);
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function submitReport(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  if (!UUID.test(org) || !UUID.test(period)) back(org, period, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("submit_report", { p_org: org, p_period: period });
  if (!error) back(org, period, "report-submitted");
  back(org, period, /already_submitted/.test(error.message) ? "report-already-submitted" : errorCode(error));
}

export async function reopenReport(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const reason = str(formData, "reason");
  if (!UUID.test(org) || !UUID.test(period)) back(org, period, "invalid");
  if (!reason) back(org, period, "report-reason-required");
  const db = await createClient();
  const { error } = await db.rpc("reopen_report", { p_org: org, p_period: period, p_reason: reason });
  if (!error) back(org, period, "report-reopened");
  back(
    org,
    period,
    /reason_required/.test(error.message) ? "report-reason-required" : /not_submitted/.test(error.message) ? "report-not-submitted" : errorCode(error),
  );
}

// Task 2.5: a goal saves like a number. The "Estimate" box becomes "At most" (less is better); the database
// checks who, lock, version, unit, and which metrics may have a goal.
export type GoalInput = { org: string; period: string; metric: string; target: number | null; at_most: boolean; note: string; expected: number };

export async function saveGoal(input: GoalInput): Promise<SaveResult> {
  if (
    !UUID.test(input.org) || !UUID.test(input.period) || !UUID.test(input.metric) ||
    !Number.isInteger(input.expected) || input.expected < 0 ||
    (input.target !== null && (typeof input.target !== "number" || !Number.isFinite(input.target))) ||
    typeof input.note !== "string" || input.note.length > 2000
  ) {
    return { status: "problem", problem: "failed" };
  }
  const db = await createClient();
  const { data, error } = await db.rpc("save_report_goal", {
    p_org: input.org,
    p_period: input.period,
    p_metric: input.metric,
    p_target: input.target,
    p_at_most: Boolean(input.at_most),
    p_note: input.note,
    p_expected: input.expected,
  });
  if (!error && data) {
    return {
      status: "saved",
      row_version: data.row_version,
      updated_at: data.updated_at,
      value: data.target === null ? null : Number(data.target),
      is_estimate: data.at_most,
      note: data.note,
    };
  }
  if (error && /report_conflict/.test(error.message)) {
    const { data: cur } = await db
      .from("report_goals")
      .select("row_version, target, at_most, note, updated_by, updated_at")
      .eq("organization_id", input.org)
      .eq("period_id", input.period)
      .eq("metric_id", input.metric)
      .maybeSingle();
    let by = "someone else";
    if (cur) {
      const { data: people } = await db.rpc("report_people", { p_org: input.org });
      by = ((people ?? []) as { id: string; display_name: string }[]).find((p) => p.id === cur.updated_by)?.display_name ?? by;
    }
    return {
      status: "conflict",
      theirs: cur
        ? { row_version: cur.row_version, value: cur.target === null ? null : Number(cur.target), is_estimate: cur.at_most, note: cur.note, by, at: cur.updated_at }
        : null,
    };
  }
  if (error && /goal_not_allowed/.test(error.message)) return { status: "problem", problem: "goal_not_allowed" };
  return { status: "problem", problem: saveProblem(error?.message) };
}

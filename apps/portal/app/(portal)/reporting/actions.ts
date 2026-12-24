"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, organizationRouteParam, periodRouteParam, ProcedureError } from "@/lib/data/client";
import { reportingPath } from "@/lib/org-routes";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { saveProblem } from "@mc/portal-core/reporting/reporting-format";
import { UUID } from "@mc/portal-core/validation";

// Task 2.3 actions. The database checks every rule again (who, lock, version, unit); these only shape the request.

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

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
  try {
    const data = (await callProcedure(await currentActorId(), "save_report_value", {
      p_org: input.org,
      p_period: input.period,
      p_metric: input.metric,
      p_month: input.month,
      p_value: input.value,
      p_estimate: Boolean(input.is_estimate),
      p_note: input.note,
      p_expected: input.expected,
    })) as {
      row_version: number;
      updated_at: string;
      value: number | null;
      is_estimate: boolean;
      note: string | null;
    } | null;
    if (data) {
      return {
        status: "saved",
        row_version: data.row_version,
        updated_at: data.updated_at,
        value: data.value === null ? null : Number(data.value),
        is_estimate: data.is_estimate,
        note: data.note,
      };
    }
    return { status: "problem", problem: "failed" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/report_conflict/.test(message)) {
      const cur = await getDb()
        .orm.portal.ReportValue.where((row) =>
          and(
            row.organizationId.eq(input.org),
            row.periodId.eq(input.period),
            row.metricId.eq(input.metric),
            row.month.eq(input.month),
          ),
        )
        .first();
      let by = "someone else";
      if (cur) {
        const people = (await callProcedure(await currentActorId(), "report_people", { p_org: input.org }).catch(() => [])) as {
          id: string;
          display_name: string;
        }[];
        by = people.find((p) => p.id === cur.updatedById)?.display_name ?? by;
      }
      return {
        status: "conflict",
        theirs: cur
          ? {
              row_version: cur.rowVersion,
              value: cur.value === null ? null : Number(cur.value),
              is_estimate: cur.isEstimate,
              note: cur.note,
              by,
              at: asIso(cur.updatedAt),
            }
          : null,
      };
    }
    return { status: "problem", problem: saveProblem(message) };
  }
}

async function back(org: string, period: string, msg: string): Promise<never> {
  const key = UUID.test(org) ? await organizationRouteParam(org) : "";
  const periodKey = UUID.test(period) ? await periodRouteParam(period) : "";
  redirect(`${reportingPath(key, periodKey, msg)}#submit`);
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function submitReport(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  if (!UUID.test(org) || !UUID.test(period)) await back(org, period, "invalid");
  try {
    await callProcedure(await currentActorId(), "submit_report", { p_org: org, p_period: period });
    await back(org, period, "report-submitted");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    await back(org, period, /already_submitted/.test(message) ? "report-already-submitted" : errorCode(asPgError(error)));
  }
}

export async function reopenReport(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const reason = str(formData, "reason");
  if (!UUID.test(org) || !UUID.test(period)) await back(org, period, "invalid");
  if (!reason) await back(org, period, "report-reason-required");
  try {
    await callProcedure(await currentActorId(), "reopen_report", { p_org: org, p_period: period, p_reason: reason });
    await back(org, period, "report-reopened");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    await back(
      org,
      period,
      /reason_required/.test(message) ? "report-reason-required" : /not_submitted/.test(message) ? "report-not-submitted" : errorCode(asPgError(error)),
    );
  }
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
  try {
    const data = (await callProcedure(await currentActorId(), "save_report_goal", {
      p_org: input.org,
      p_period: input.period,
      p_metric: input.metric,
      p_target: input.target,
      p_at_most: Boolean(input.at_most),
      p_note: input.note,
      p_expected: input.expected,
    })) as {
      row_version: number;
      updated_at: string;
      target: number | null;
      at_most: boolean;
      note: string | null;
    } | null;
    if (data) {
      return {
        status: "saved",
        row_version: data.row_version,
        updated_at: data.updated_at,
        value: data.target === null ? null : Number(data.target),
        is_estimate: data.at_most,
        note: data.note,
      };
    }
    return { status: "problem", problem: "failed" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/report_conflict/.test(message)) {
      const cur = await getDb()
        .orm.portal.ReportGoal.where((row) =>
          and(row.organizationId.eq(input.org), row.periodId.eq(input.period), row.metricId.eq(input.metric)),
        )
        .first();
      let by = "someone else";
      if (cur) {
        const people = (await callProcedure(await currentActorId(), "report_people", { p_org: input.org }).catch(() => [])) as {
          id: string;
          display_name: string;
        }[];
        by = people.find((p) => p.id === cur.updatedById)?.display_name ?? by;
      }
      return {
        status: "conflict",
        theirs: cur
          ? {
              row_version: cur.rowVersion,
              value: cur.target === null ? null : Number(cur.target),
              is_estimate: cur.atMost,
              note: cur.note,
              by,
              at: asIso(cur.updatedAt),
            }
          : null,
      };
    }
    if (/goal_not_allowed/.test(message)) return { status: "problem", problem: "goal_not_allowed" };
    return { status: "problem", problem: saveProblem(message) };
  }
}

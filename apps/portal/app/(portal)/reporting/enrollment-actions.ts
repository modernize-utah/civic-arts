"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, organizationRouteParam, periodRouteParam, ProcedureError } from "@/lib/data/client";
import { reportingPath } from "@/lib/org-routes";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { saveProblem } from "@mc/portal-core/reporting/reporting-format";
import { BREAKDOWNS, enrollmentProblem, type Count } from "@mc/portal-core/reporting/enrollment-format";
import type { SaveResult } from "./actions";
import { UUID } from "@mc/portal-core/validation";

// Task 2.4b actions: enrollment counts. The database checks every rule again (who, calendar year, lock,
// version, categories, sums); these only shape the request.

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const code = (error: Parameters<typeof errorCode>[0]) => {
  const p = enrollmentProblem(error?.message);
  return p ? `enrollment-${p}` : errorCode(error);
};

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

async function back(org: string, period: string, msg: string): Promise<never> {
  const key = UUID.test(org) ? await organizationRouteParam(org) : "";
  const periodKey = UUID.test(period) ? await periodRouteParam(period) : "";
  redirect(`${reportingPath(key, periodKey, msg)}#enrollment`);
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
  try {
    const data = (await callProcedure(await currentActorId(), "save_enrollment_count", {
      p_org: input.org,
      p_period: input.period,
      p_metric: input.metric,
      p_category: input.category,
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
        .orm.portal.EnrollmentCount.where((row) =>
          and(
            row.organizationId.eq(input.org),
            row.periodId.eq(input.period),
            row.metricId.eq(input.metric),
            row.category.eq(input.category),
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
    return { status: "problem", problem: enrollmentProblem(message) ?? saveProblem(message) };
  }
}

// Adds a ZIP code row with its count (criterion 2). A ZIP already on the list is changed in its own field.
export async function addEnrollmentZip(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const metric = str(formData, "metric");
  const zip = str(formData, "zip");
  const count = str(formData, "count");
  if (!UUID.test(org) || !UUID.test(period) || !UUID.test(metric) || !/^\d{5}$/.test(zip) || !/^\d+$/.test(count)) {
    await back(org, period, "enrollment-zip-invalid");
  }
  try {
    await callProcedure(await currentActorId(), "save_enrollment_count", {
      p_org: org,
      p_period: period,
      p_metric: metric,
      p_category: zip,
      p_value: Number(count),
      p_estimate: false,
      p_note: "",
      p_expected: 0,
    });
    await back(org, period, "enrollment-zip-added");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    await back(org, period, /report_conflict/.test(message) ? "conflict" : code(asPgError(error)));
  }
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
  try {
    await callProcedure(await currentActorId(), "replace_enrollment_counts", {
      p_org: input.org,
      p_period: input.period,
      p_fingerprint: input.fingerprint,
      p_rows_counted: input.counted,
      p_rows_skipped: input.skipped,
      p_counts: input.counts.map(({ role, category, value }) => ({ role, category, value })),
    });
    return { status: "saved" };
  } catch (error) {
    return { status: "problem", message: code(asPgError(error)) };
  }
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
  if (!UUID.test(org) || !UUID.test(period)) await back(org, period, "invalid");
  if (pairs.some((p) => !UUID.test(p.metric) || !/^\d+$/.test(p.value) || !Number.isInteger(p.expected))) {
    await back(org, period, "enrollment-copy-missing");
  }
  const actorId = await currentActorId();
  for (const p of pairs) {
    try {
      await callProcedure(actorId, "save_report_value", {
        p_org: org,
        p_period: period,
        p_metric: p.metric,
        p_month: 0,
        p_value: Number(p.value),
        p_estimate: false,
        p_note: "Copied from enrollment counts",
        p_expected: p.expected,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      await back(org, period, /report_conflict/.test(message) ? "enrollment-copy-conflict" : code(asPgError(error)));
    }
  }
  await back(org, period, "enrollment-copied");
}

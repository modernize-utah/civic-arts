// Task 2.3: report entry rules shared by the server and the browser. No database access, so tests can import it.
// The database checks every rule again; these only give quick feedback while typing.

import type { Metric, MetricVersion } from "../admin/metrics-format.ts";

// Task 2.3 decision 1: the first typed metrics, kept in this order at the top of the screen. Since Task 2.5
// (decision 16) every confirmed metric set to "People type it in" is shown, so new ones follow by name.
export const ENTRY_METRICS = [
  "Participants who live in West Jordan",
  "Participants from other communities",
  "CASWJ funding request",
  "Website site visits",
  "Website unique visitors",
] as const;

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export type PeriodLite = { id: string; kind: string; organization_id: string | null; name: string; slug: string; starts_on: string; ends_on: string };
export type OrgLite = { id: string; name: string; short_name: string; slug?: string; kind: "society" | "ao"; can_submit: boolean };

export type SavedValue = {
  id: string;
  metric_id: string;
  month: number;
  metric_version_id: string;
  value: string | number | null;
  is_estimate: boolean;
  note: string | null;
  row_version: number;
  updated_by: string;
  updated_at: string;
};

export type HistoryEntry = {
  value_id: string;
  row_version: number;
  value: string | number | null;
  is_estimate: boolean;
  note: string | null;
  changed_by: string;
  changed_at: string;
};

// Decision 5: the newest version that started on or before the period's start.
export function versionInEffect(m: Pick<Metric, "versions">, periodStart: string): MetricVersion | undefined {
  return [...m.versions]
    .sort((a, b) => b.version - a.version)
    .find((v) => !v.effective_on || v.effective_on <= periodStart);
}

// Which typed metrics belong on this organization's report for this period.
export function metricsFor(metrics: Metric[], org: Pick<OrgLite, "kind">, period: PeriodLite) {
  const rank = (m: Metric) => {
    const i = (ENTRY_METRICS as readonly string[]).indexOf(m.name);
    return i === -1 ? ENTRY_METRICS.length : i;
  };
  return metrics
    .filter((m) => m.entry === "typed" && m.status === "confirmed" && !m.retired_at)
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    .filter((m) => (m.reported_by === "caswj") === (org.kind === "society"))
    .map((m) => ({ metric: m, version: versionInEffect(m, period.starts_on) }))
    .filter((x): x is { metric: Metric; version: MetricVersion } => {
      const v = x.version;
      if (!v || v.calculated || v.unit === "status") return false;
      if (v.period_type !== "any" && v.period_type !== period.kind) return false;
      if (x.metric.frequency === "monthly" && period.kind !== "calendar_year") return false;
      return x.metric.frequency === "per_period" || x.metric.frequency === "monthly";
    });
}

export type Parsed = { ok: true; value: number | null } | { ok: false; problem: string };

// Empty means not entered (null), never zero. Commas and a leading $ are allowed for readability.
export function parseValue(unit: MetricVersion["unit"], text: string): Parsed {
  const t = text.trim().replace(/,/g, "").replace(/^\$/, "");
  if (t === "") return { ok: true, value: null };
  if (!/^\d+(\.\d+)?$/.test(t)) {
    return { ok: false, problem: /^-/.test(t) ? "Enter 0 or more." : "Enter a number, or leave it empty if it is not known." };
  }
  const n = Number(t);
  if (unit === "count" && !Number.isInteger(n)) return { ok: false, problem: "Enter a whole number." };
  if ((unit === "dollars" || unit === "hours" || unit === "percent") && !/^\d+(\.\d{1,2})?$/.test(t)) {
    return { ok: false, problem: "Use at most 2 decimal places." };
  }
  if (unit === "percent" && n > 100) return { ok: false, problem: "Enter 100 or less." };
  return { ok: true, value: n };
}

// How a stored number is shown back in its field.
export function valueText(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  return String(Number(v));
}

export function displayValue(unit: MetricVersion["unit"], v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "Not entered";
  const n = Number(v);
  if (unit === "dollars") return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  if (unit === "percent") return `${n}%`;
  return n.toLocaleString("en-US");
}

// Database refusals as plain words for the field.
export const SAVE_PROBLEMS: Record<string, string> = {
  report_locked: "Not saved. This report has been submitted, so its numbers are read-only.",
  period_archived: "Not saved. This period is archived.",
  value_whole_number: "Not saved. Enter a whole number.",
  value_negative: "Not saved. Enter 0 or more.",
  value_decimals: "Not saved. Use at most 2 decimal places.",
  value_percent: "Not saved. Enter 100 or less.",
  note_too_long: "Not saved. The note is longer than 500 characters.",
  not_allowed: "Not saved. You are not allowed to change these numbers.",
  goal_not_allowed: "Not saved. This number cannot have a goal.",
  failed: "Not saved. The connection failed or something went wrong. Your typing is kept.",
};

export function saveProblem(message: string | undefined): string {
  const key = Object.keys(SAVE_PROBLEMS).find((k) => message?.includes(k));
  if (key) return key;
  if (message && /42501|permission denied|row-level security/.test(message)) return "not_allowed";
  if (message && /metric_|month_|period_org|inactive_org/.test(message)) return "not_allowed";
  return "failed";
}

// A timestamp as its Utah calendar date (2026-11-06), for formatDay.
export const utahDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Denver" });

// Browser storage for typing the server has not confirmed (decision 7).
export const DRAFT_PREFIX = "caswj-report-draft:";
export const draftKey = (org: string, period: string) => `${DRAFT_PREFIX}${org}:${period}`;
export const fieldKey = (metricId: string, month: number) => `${metricId}:${month}`;

export type Draft = { text: string; is_estimate: boolean; note: string; expected: number };

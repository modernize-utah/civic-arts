"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, organizationRouteParam, periodRouteParam, ProcedureError } from "@/lib/data/client";
import { reportingPath } from "@/lib/org-routes";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { saveProblem } from "@mc/portal-core/reporting/reporting-format";
import { ACTIVITY_TYPES, itemProblem, REHEARSAL_KINDS, RESIDENCY_METHODS } from "@mc/portal-core/reporting/items-format";
import type { SaveResult } from "./actions";
import { UUID } from "@mc/portal-core/validation";

// Task 2.4 actions: events, rehearsals, their counts, and productions. The database checks every rule
// again (who, lock, version, count rules); these only shape the request.

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const uuidOrNull = (v: string) => (UUID.test(v) ? v : null);

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string) {
  return asIso(value).slice(0, 10);
}

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

// A refusal as a message code for the banner.
const code = (error: Parameters<typeof errorCode>[0]) => {
  const p = itemProblem(error?.message);
  return p ? `program-${p}` : errorCode(error);
};

async function toReport(org: string, period: string, msg: string, extra = "", anchor = "items"): Promise<never> {
  const key = UUID.test(org) ? await organizationRouteParam(org) : "";
  const periodKey = UUID.test(period) ? await periodRouteParam(period) : "";
  const extraParams = extra.startsWith("&") ? Object.fromEntries(new URLSearchParams(extra.slice(1))) : undefined;
  redirect(`${reportingPath(key, periodKey || undefined, msg, extraParams)}#${anchor}`);
}

function toItem(id: string, period: string, msg: string, anchor = ""): never {
  const p = UUID.test(period) ? `period=${period}&` : "";
  redirect(`/reporting/items/${id}?${p}msg=${msg}${anchor ? `#${anchor}` : ""}`);
}

// Criterion 2: an explicit Add step once the date, name, and type are filled in.
export async function addItem(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const kind = str(formData, "kind");
  const date = str(formData, "item_date");
  const name = str(formData, "name");
  const type = str(formData, "type");
  const venue = str(formData, "venue");
  const venueOther = str(formData, "venue_other");
  const setup = str(formData, "setup");
  const production = str(formData, "production");
  const types = kind === "event" ? ACTIVITY_TYPES : REHEARSAL_KINDS;
  if (!UUID.test(org) || (kind !== "event" && kind !== "rehearsal") || !DATE.test(date) || !name || name.length > 200 || !(type in types)) {
    await toReport(org, period, "program-missing", "", `add-${kind === "rehearsal" ? "rehearsal" : "event"}`);
  }
  try {
    const data = await callProcedure(await currentActorId(), "add_program_item", {
      p_org: org,
      p_kind: kind,
      p_date: date,
      p_name: name,
      p_type: type,
      p_venue: uuidOrNull(venue),
      p_venue_other: venue === "other" ? venueOther : null,
      p_production: uuidOrNull(production),
      // Task 2.4c: a setup only goes with a listed venue on an event; the database checks it belongs to that venue.
      p_setup: kind === "event" && UUID.test(venue) ? uuidOrNull(setup) : null,
    });
    if (data) toItem(data as string, period, "program-added");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/item_duplicate/.test(message)) {
      const existing = await callProcedure(await currentActorId(), "find_program_item", { p_org: org, p_date: date, p_name: name }).catch(
        () => null,
      );
      await toReport(org, period, "program-item_duplicate", existing ? `&dup=${existing}` : "", `add-${kind}`);
    }
    await toReport(org, period, code(asPgError(error)), "", `add-${kind}`);
  }
  await toReport(org, period, "failed", "", `add-${kind}`);
}

export type ItemSaveInput = {
  item: string;
  metric: string;
  value: number | null;
  is_estimate: boolean;
  note: string;
  expected: number;
};

// Autosave of one count (same result shape as Task 2.3, so the entry screen is shared).
export async function saveItemValue(input: ItemSaveInput): Promise<SaveResult> {
  if (
    !UUID.test(input.item) || !UUID.test(input.metric) ||
    !Number.isInteger(input.expected) || input.expected < 0 ||
    (input.value !== null && (typeof input.value !== "number" || !Number.isFinite(input.value))) ||
    typeof input.note !== "string" || input.note.length > 2000
  ) {
    return { status: "problem", problem: "failed" };
  }
  try {
    const data = (await callProcedure(await currentActorId(), "save_item_value", {
      p_item: input.item,
      p_metric: input.metric,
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
        .orm.portal.ItemValue.where((row) => and(row.itemId.eq(input.item), row.metricId.eq(input.metric)))
        .first();
      let by = "someone else";
      if (cur) {
        const people = (await callProcedure(await currentActorId(), "report_people", { p_org: cur.organizationId }).catch(() => [])) as {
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
    const p = itemProblem(message);
    return { status: "problem", problem: p ?? saveProblem(message) };
  }
}

export type ItemDetails = {
  item_date: string;
  name: string;
  type: string;
  venue: string; // a venue id, "other", or ""
  venue_other: string;
  setup: string; // a setup id or "" (Task 2.4c)
  production: string;
  is_free: "" | "free" | "paid";
  residency_method: string;
};

export type DetailsResult =
  | { status: "saved"; row_version: number; updated_at: string }
  | { status: "conflict"; theirs: { row_version: number; details: ItemDetails; by: string; at: string } | null }
  | { status: "problem"; problem: string };

// Autosave of an item's details, naming the version it changes.
export async function saveItemDetails(item: string, expected: number, d: ItemDetails): Promise<DetailsResult> {
  if (
    !UUID.test(item) || !Number.isInteger(expected) || !DATE.test(d.item_date) || !d.name.trim() || d.name.length > 200 ||
    (d.residency_method !== "" && !(d.residency_method in RESIDENCY_METHODS)) || d.venue_other.length > 160
  ) {
    return { status: "problem", problem: d.name.trim() ? "failed" : "name_required" };
  }
  try {
    const data = (await callProcedure(await currentActorId(), "update_program_item", {
      p_item: item,
      p_expected: expected,
      p_date: d.item_date,
      p_name: d.name,
      p_type: d.type,
      p_venue: uuidOrNull(d.venue),
      p_venue_other: d.venue === "other" ? d.venue_other : null,
      p_production: uuidOrNull(d.production),
      p_is_free: d.is_free === "" ? null : d.is_free === "free",
      p_residency_method: d.residency_method || null,
      p_setup: UUID.test(d.venue) ? uuidOrNull(d.setup) : null,
    })) as { row_version: number; updated_at: string } | null;
    if (data) return { status: "saved", row_version: data.row_version, updated_at: data.updated_at };
    return { status: "problem", problem: "failed" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/item_conflict/.test(message)) {
      const cur = await getDb().orm.portal.ProgramItem.where((row) => row.id.eq(item)).first();
      if (!cur) return { status: "conflict", theirs: null };
      const people = (await callProcedure(await currentActorId(), "report_people", { p_org: cur.organizationId }).catch(() => [])) as {
        id: string;
        display_name: string;
      }[];
      const by = people.find((p) => p.id === cur.updatedById)?.display_name ?? "someone else";
      return { status: "conflict", theirs: { row_version: cur.rowVersion, details: detailsOf(cur), by, at: asIso(cur.updatedAt) } };
    }
    return { status: "problem", problem: itemProblem(message) ?? saveProblem(message) };
  }
}

function detailsOf(i: {
  itemDate: Date | string;
  name: string;
  kind: string;
  activityType: string | null;
  rehearsalKind: string | null;
  venueId: string | null;
  venueOther: string | null;
  setupId?: string | null;
  productionId: string | null;
  isFree: boolean | null;
  residencyMethod: string | null;
}): ItemDetails {
  return {
    item_date: asDay(i.itemDate),
    name: i.name,
    type: (i.kind === "event" ? i.activityType : i.rehearsalKind) ?? "",
    venue: i.venueId ?? (i.venueOther ? "other" : ""),
    venue_other: i.venueOther ?? "",
    setup: i.setupId ?? "",
    production: i.productionId ?? "",
    is_free: i.isFree === null ? "" : i.isFree ? "free" : "paid",
    residency_method: i.residencyMethod ?? "",
  };
}

export async function setItemCancelled(formData: FormData) {
  const id = str(formData, "item");
  const period = str(formData, "period");
  const cancelled = str(formData, "cancelled") === "true";
  const expected = Number(str(formData, "expected"));
  if (!UUID.test(id) || !Number.isInteger(expected)) redirect("/reporting?msg=invalid");
  try {
    await callProcedure(await currentActorId(), "set_program_item_cancelled", { p_item: id, p_cancelled: cancelled, p_expected: expected });
    toItem(id, period, cancelled ? "program-cancelled" : "program-restored", "status");
  } catch (error) {
    toItem(id, period, code(asPgError(error)), "status");
  }
}

export async function removeItem(formData: FormData) {
  const id = str(formData, "item");
  const period = str(formData, "period");
  const reason = str(formData, "reason");
  const expected = Number(str(formData, "expected"));
  if (!UUID.test(id) || !Number.isInteger(expected)) redirect("/reporting?msg=invalid");
  if (!reason) toItem(id, period, "program-reason_required", "status");
  try {
    await callProcedure(await currentActorId(), "remove_program_item", { p_item: id, p_reason: reason, p_expected: expected });
    toItem(id, period, "program-removed", "status");
  } catch (error) {
    toItem(id, period, code(asPgError(error)), "status");
  }
}

export async function addProduction(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const name = str(formData, "name");
  if (!UUID.test(org) || !name) await toReport(org, period, "program-name_required", "", "productions");
  try {
    await callProcedure(await currentActorId(), "add_production", { p_org: org, p_name: name });
    await toReport(org, period, "production-added", "", "productions");
  } catch (error) {
    await toReport(org, period, code(asPgError(error)), "", "productions");
  }
}

export async function renameProduction(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const id = str(formData, "id");
  const name = str(formData, "name");
  if (!UUID.test(id) || !name) await toReport(org, period, "program-name_required", "", "productions");
  try {
    await callProcedure(await currentActorId(), "rename_production", { p_id: id, p_name: name });
    await toReport(org, period, "production-renamed", "", "productions");
  } catch (error) {
    await toReport(org, period, code(asPgError(error)), "", "productions");
  }
}

export async function removeProduction(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const id = str(formData, "id");
  const reason = str(formData, "reason");
  if (!UUID.test(id)) await toReport(org, period, "invalid", "", "productions");
  if (!reason) await toReport(org, period, "program-reason_required", "", "productions");
  try {
    await callProcedure(await currentActorId(), "remove_production", { p_id: id, p_reason: reason });
    await toReport(org, period, "production-removed", "", "productions");
  } catch (error) {
    await toReport(org, period, code(asPgError(error)), "", "productions");
  }
}

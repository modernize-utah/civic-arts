"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { callProcedure, currentActorId, getAccess, ProcedureError } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { errorCode } from "@mc/portal-core/admin/messages";
import {
  checkEvent,
  dupKey,
  failedPayload,
  guessVenueMap,
  importPayload,
  readSheet,
  unmappedVenues,
  type PreviewRow,
  type VenueMap,
} from "@/lib/calendar/format";
import { calendarLists, calendarSettings, listEvents, owners, syncEvent, syncRecords } from "@/lib/calendar/data";
import { syncState } from "@/lib/calendar/format";
import { UUID } from "@mc/portal-core/validation";

// Step 14 (docs/tasks/task-14-calendar-criteria.md). Every write goes through a database function that checks who may
// do it; these actions only shape the input and say what happened. Google copies are sent only during an
// administrator's request (Part D).

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const form = (f: FormData) => Object.fromEntries([...f.entries()].map(([k, v]) => [k, String(v)]));

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string) {
  return asIso(value).slice(0, 10);
}

type PgError = Parameters<typeof errorCode>[0];
function code(error: PgError): string {
  const text = `${error?.message ?? ""}`;
  for (const [pattern, msg] of [
    [/event_duplicate/, "calendar-duplicate"],
    [/event_conflict/, "conflict"],
    [/event_removed/, "calendar-removed"],
    [/end_before_start/, "calendar-end-before-start"],
    [/times_invalid/, "calendar-times"],
    [/venue_retired/, "calendar-venue"],
    [/partner_retired/, "calendar-owner"],
    [/owner_required|inactive_org/, "calendar-owner"],
    [/name_required|name_too_long/, "calendar-name"],
    [/notes_too_long/, "calendar-notes"],
    [/reason_required|reason_too_long/, "calendar-reason"],
  ] as const) {
    if (pattern.test(text)) return msg;
  }
  return errorCode(error);
}

function asPgError(error: unknown): PgError {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

async function isAdmin(): Promise<boolean> {
  const access = await getAccess();
  return Boolean(access?.is_admin);
}

function to(path: string, msg: string, anchor = ""): never {
  revalidatePath("/calendar");
  redirect(`${path}${path.includes("?") ? "&" : "?"}msg=${msg}${anchor ? `#${anchor}` : ""}`);
}

const ownerArgs = (owner: string) => {
  const [kind, id] = owner.split(":");
  return { p_org: kind === "org" ? id : null, p_partner: kind === "partner" ? id : null };
};

// After an administrator's change, the Google copies follow (Part D.2). Paused: nothing is sent.
async function follow(id: string, okMsg: string): Promise<string> {
  if (!(await isAdmin())) return okMsg;
  const r = await syncEvent(id);
  return r === "problem" ? "calendar-google-problem" : okMsg;
}

export async function addEvent(formData: FormData) {
  const c = checkEvent(form(formData));
  if (!c.ok) to("/calendar/new", c.msg);
  const v = c.value;
  const status = str(formData, "status") === "confirmed" ? "confirmed" : "tentative";
  try {
    const data = await callProcedure(await currentActorId(), "add_season_event", {
      ...ownerArgs(v.owner),
      p_name: v.name,
      p_venue: v.venue_id,
      p_venue_note: v.venue_note,
      p_start: v.start_date,
      p_end: v.end_date,
      p_start_time: v.start_time,
      p_end_time: v.end_time,
      p_notes: v.notes,
      p_status: status,
    });
    const id = data as string;
    const msg = status === "confirmed" ? await follow(id, "calendar-added") : "calendar-added";
    to(`/calendar/${id}`, msg);
  } catch (error) {
    to("/calendar/new", code(asPgError(error)));
  }
}

export async function saveEvent(formData: FormData) {
  const id = str(formData, "id");
  const expected = Number(str(formData, "row_version"));
  if (!UUID.test(id) || !Number.isInteger(expected)) to("/calendar", "invalid");
  const c = checkEvent(form(formData));
  if (!c.ok) to(`/calendar/${id}`, c.msg, "edit");
  const v = c.value;
  try {
    const data = (await callProcedure(await currentActorId(), "update_season_event", {
      p_event: id,
      p_expected: expected,
      ...ownerArgs(v.owner),
      p_name: v.name,
      p_venue: v.venue_id,
      p_venue_note: v.venue_note,
      p_start: v.start_date,
      p_end: v.end_date,
      p_start_time: v.start_time,
      p_end_time: v.end_time,
      p_notes: v.notes,
    })) as { status: string };
    const back = data.status === "tentative" && str(formData, "was_status") === "confirmed";
    to(`/calendar/${id}`, back ? "calendar-saved-tentative" : await follow(id, "calendar-saved"));
  } catch (error) {
    to(`/calendar/${id}`, code(asPgError(error)), "edit");
  }
}

export async function setStatus(formData: FormData) {
  const id = str(formData, "id");
  const status = str(formData, "status");
  const expected = Number(str(formData, "row_version"));
  if (!UUID.test(id) || !["tentative", "confirmed", "cancelled"].includes(status)) to("/calendar", "invalid");
  try {
    await callProcedure(await currentActorId(), "set_season_event_status", { p_event: id, p_status: status, p_expected: expected });
    to(`/calendar/${id}`, await follow(id, `calendar-${status}`));
  } catch (error) {
    to(`/calendar/${id}`, code(asPgError(error)));
  }
}

export async function removeEvent(formData: FormData) {
  const id = str(formData, "id");
  const expected = Number(str(formData, "row_version"));
  if (!UUID.test(id)) to("/calendar", "invalid");
  try {
    await callProcedure(await currentActorId(), "remove_season_event", { p_event: id, p_reason: str(formData, "reason"), p_expected: expected });
    const msg = await follow(id, "calendar-removed-done");
    to("/calendar", msg);
  } catch (error) {
    to(`/calendar/${id}`, code(asPgError(error)), "remove");
  }
}

// Part D.4: Try again.
export async function retrySync(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id) || !(await isAdmin())) to("/calendar", "not-allowed");
  const r = await syncEvent(id);
  to(`/calendar/${id}`, r === "paused" ? "calendar-google-paused" : r === "problem" ? "calendar-google-problem" : "calendar-google-sent", "google");
}

// Sends every event of the year whose copies are behind (after an import, or when sending is switched on).
export async function sendWaiting(formData: FormData) {
  const year = Number(str(formData, "year"));
  if (!Number.isInteger(year) || !(await isAdmin())) to("/calendar", "not-allowed");
  const settings = await calendarSettings();
  if (!settings?.google_sync_on) to(`/calendar?year=${year}`, "calendar-google-paused");
  const events = await listEvents(year);
  const sync = await syncRecords(events.map((e) => e.id));
  let problems = 0;
  for (const e of events) {
    const state = syncState(e, sync.filter((s) => s.event_id === e.id));
    if (state === "waiting" || state === "problem") {
      if ((await syncEvent(e.id)) === "problem") problems++;
    }
  }
  to(`/calendar?year=${year}`, problems ? "calendar-google-problem" : "calendar-google-sent");
}

// ---- Part C: import --------------------------------------------------------------------------------------------

export type ImportState = {
  problem?: string;
  fileName?: string;
  csv?: string;
  year?: number;
  rows?: PreviewRow[];
  sheetVenues?: string[];
  map?: VenueMap;
};

async function readForImport(csv: string, year: number) {
  const lists = await calendarLists();
  const own = owners(lists.orgs, lists.partners);
  const rows = await getDb().orm.portal.SeasonEvent.all();
  const existing = new Set(
    rows
      .filter((e) => !e.removedAt)
      .map((e) => dupKey((e.organizationId ?? e.partnerId)!, asDay(e.startDate), e.name)),
  );
  return { read: readSheet(csv, year, own, existing), venues: lists.venues.filter((v) => !v.retired_at) };
}

export async function previewImport(_prev: ImportState, formData: FormData): Promise<ImportState> {
  if (!(await isAdmin())) return { problem: "Only administrators import events." };
  const file = formData.get("file");
  const year = Number(str(formData, "year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return { problem: "Choose the year to import." };
  if (!(file instanceof File) || file.size === 0) return { problem: "Choose the CSV file saved from the Event Calendar Schedule tab." };
  if (!/\.csv$/i.test(file.name)) return { problem: "The file must be a CSV (.csv). In Google Sheets: File, Download, Comma-separated values." };
  const csv = await file.text();
  const { read, venues } = await readForImport(csv, year);
  if (!read.ok) return { problem: read.problem };
  return {
    fileName: file.name.slice(0, 200),
    csv,
    year,
    rows: read.rows,
    sheetVenues: read.sheetVenues,
    map: guessVenueMap(read.sheetVenues, venues),
  };
}

export async function commitImport(formData: FormData) {
  if (!(await isAdmin())) to("/calendar/import", "not-allowed");
  const csv = String(formData.get("csv") ?? "");
  const fileName = str(formData, "file_name");
  const year = Number(str(formData, "year"));
  const { read, venues } = await readForImport(csv, year);
  if (!read.ok) to("/calendar/import", "calendar-import-file");
  // Part C.3: the administrator's confirmed venue matches; every name must be matched.
  const map: VenueMap = {};
  read.sheetVenues.forEach((name, i) => {
    const id = str(formData, `venue_${i}`);
    const v = venues.find((x) => x.id === id);
    map[name] = v ? { venue_id: v.id, note: str(formData, `note_${i}`) || null } : undefined;
  });
  if (unmappedVenues(read.sheetVenues, map).length) to("/calendar/import", "calendar-import-venues");
  try {
    const data = (await callProcedure(await currentActorId(), "import_season_events", {
      p_file_name: fileName || "import.csv",
      p_rows: importPayload(read.rows, map),
      p_failed: failedPayload(read.rows),
    })) as { added: number; skipped: number; failed: number };
    redirect(`/calendar?year=${year}&msg=calendar-imported&added=${data.added}&skipped=${data.skipped}&failed=${data.failed}#imports`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const m = /import_row_(\d+)/.exec(message);
    to("/calendar/import", m ? `calendar-import-row` : code(asPgError(error)));
  }
}

export async function dismissImport(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) to("/calendar", "invalid");
  try {
    await callProcedure(await currentActorId(), "dismiss_season_import", { p_import: id });
    to("/calendar", "calendar-import-dismissed", "imports");
  } catch (error) {
    to("/calendar", code(asPgError(error)), "imports");
  }
}

// ---- Settings (Part B.3, B.5): administrators, under row-level security ------------------------------------------

export async function saveSettings(formData: FormData) {
  const access = await getAccess();
  const url = str(formData, "marketing_planner_url") || null;
  const cal = str(formData, "caswj_events_calendar_id") || null;
  if ((url && !/^https:\/\/\S+$/.test(url)) || (url && url.length > 500)) to("/calendar/settings", "calendar-url");
  if (cal && (/\s/.test(cal) || cal.length > 255)) to("/calendar/settings", "calendar-calendar-id");
  const expected = str(formData, "updated_at");
  const settings = await getDb().orm.portal.CalendarSetting.first();
  if (!settings || asIso(settings.updatedAt) !== expected) to("/calendar/settings", "conflict");
  let saved = false;
  try {
    saved = Boolean(
      await getDb().orm.portal.CalendarSetting.where((row) => row.id.eq(settings.id)).update({
        marketingPlannerUrl: url,
        caswjEventsCalendarId: cal,
        googleSyncOn: str(formData, "google_sync_on") === "on",
        updatedById: access?.person_id ?? null,
      }),
    );
  } catch (error) {
    to("/calendar/settings", code(asPgError(error)));
  }
  to("/calendar/settings", saved ? "saved" : "conflict");
}

export async function saveVenueCalendar(formData: FormData) {
  const id = str(formData, "id");
  const cal = str(formData, "google_calendar_id") || null;
  if (!UUID.test(id) || (cal && (/\s/.test(cal) || cal.length > 255))) to("/calendar/settings", "calendar-calendar-id", "venues");
  try {
    const saved = await getDb().orm.platform.Venue.where((row) => row.id.eq(id)).update({ googleCalendarId: cal });
    to("/calendar/settings", saved ? "saved" : "not-allowed", "venues");
  } catch (error) {
    to("/calendar/settings", code(asPgError(error)), "venues");
  }
}

export async function addPartner(formData: FormData) {
  const name = str(formData, "name").replace(/\s+/g, " ");
  const short = str(formData, "short_name");
  if (!name || name.length > 120 || !short || short.length > 20) to("/calendar/settings", "invalid", "partners");
  const access = await getAccess();
  const settings = await getDb().orm.portal.CalendarSetting.first();
  if (!settings?.tenantId) to("/calendar/settings", "not-allowed", "partners");
  try {
    await getDb().orm.portal.CalendarPartner.create({
      tenantId: settings.tenantId,
      name,
      shortName: short,
      createdById: access?.person_id ?? null,
    });
    to("/calendar/settings", "saved", "partners");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    to("/calendar/settings", /unique|duplicate/i.test(message) ? "calendar-partner-exists" : code(asPgError(error)), "partners");
  }
}

export async function setPartnerRetired(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) to("/calendar/settings", "invalid", "partners");
  const retire = str(formData, "retire") === "true";
  try {
    const saved = await getDb()
      .orm.portal.CalendarPartner.where((row) => row.id.eq(id))
      .update({ retiredAt: retire ? new Date() : null });
    to("/calendar/settings", saved ? "saved" : "not-allowed", "partners");
  } catch (error) {
    to("/calendar/settings", code(asPgError(error)), "partners");
  }
}

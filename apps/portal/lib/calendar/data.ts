import "server-only";
import { callProcedure, currentActorId } from "@/lib/data/client";
import { getDb } from "@mc/db";
import type { Owner, Status, SyncRow } from "./format";
import { portalWeek } from "./format";
import { sendCopy, targetsFor, type Target } from "./google";

// Step 14: reading the season calendar as the signed-in person. Row-level security decides what comes back:
// everyone who sees the calendar reads every event; sync records and imports come back for administrators only.

export type SeasonEvent = {
  id: string;
  organization_id: string | null;
  partner_id: string | null;
  name: string;
  venue_id: string | null;
  venue_note: string | null;
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  status: Status;
  changed_after_confirm: boolean;
  notes: string | null;
  start_week: number;
  row_version: number;
  removed_at: string | null;
  created_at: string;
  updated_at: string;
};
export type CalOrg = { id: string; name: string; short_name: string; slug: string; kind: "society" | "ao" };
export type CalPartner = { id: string; name: string; short_name: string; retired_at: string | null };
export type CalVenue = { id: string; name: string; google_calendar_id: string | null; retired_at: string | null };
export type CalSettings = {
  id: string;
  google_sync_on: boolean;
  caswj_events_calendar_id: string | null;
  marketing_planner_url: string | null;
  updated_at: string;
};
export type SyncRecord = SyncRow & {
  event_id: string;
  calendar_id: string;
  google_event_id: string | null;
  last_sent_at: string | null;
  last_problem_at: string | null;
};
export type ImportRecord = {
  id: string;
  file_name: string;
  rows_added: number;
  rows_skipped: number;
  rows_failed: number;
  problems: { row: number; reason: string }[];
  dismissed_at: string | null;
  imported_at: string;
};

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string) {
  return asIso(value).slice(0, 10);
}

function asTime(value: string | null | undefined) {
  if (!value) return null;
  return String(value).slice(0, 8);
}

function mapEvent(row: {
  id: string;
  organizationId: string | null;
  partnerId: string | null;
  name: string;
  venueId: string | null;
  venueNote: string | null;
  startDate: Date | string;
  endDate: Date | string;
  startTime: string | null;
  endTime: string | null;
  status: string;
  changedAfterConfirm: boolean;
  notes: string | null;
  rowVersion: number;
  removedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}): SeasonEvent {
  const start_date = asDay(row.startDate);
  return {
    id: row.id,
    organization_id: row.organizationId,
    partner_id: row.partnerId,
    name: row.name,
    venue_id: row.venueId,
    venue_note: row.venueNote,
    start_date,
    end_date: asDay(row.endDate),
    start_time: asTime(row.startTime),
    end_time: asTime(row.endTime),
    status: row.status as Status,
    changed_after_confirm: row.changedAfterConfirm,
    notes: row.notes,
    start_week: portalWeek(start_date),
    row_version: row.rowVersion,
    removed_at: row.removedAt ? asIso(row.removedAt) : null,
    created_at: asIso(row.createdAt),
    updated_at: asIso(row.updatedAt),
  };
}

// Who sees the calendar: the settings row is readable exactly when app.can_see_calendar() is true.
export async function calendarSettings(): Promise<CalSettings | null> {
  const row = await getDb().orm.portal.CalendarSetting.first();
  if (!row) return null;
  return {
    id: row.id,
    google_sync_on: row.googleSyncOn,
    caswj_events_calendar_id: row.caswjEventsCalendarId,
    marketing_planner_url: row.marketingPlannerUrl,
    updated_at: asIso(row.updatedAt),
  };
}

export async function calendarLists() {
  const db = getDb();
  const [orgRows, partnerRows, venueRows] = await Promise.all([
    db.orm.platform.Organization.where((row) => row.active.eq(true)).all(),
    db.orm.portal.CalendarPartner.all(),
    db.orm.platform.Venue.all(),
  ]);
  return {
    orgs: orgRows
      .map((row) => ({
        id: row.id,
        name: row.name,
        short_name: row.shortName,
        slug: String(row.slug),
        kind: row.kind as CalOrg["kind"],
      }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    partners: partnerRows
      .map((row) => ({
        id: row.id,
        name: row.name,
        short_name: row.shortName,
        retired_at: row.retiredAt ? asIso(row.retiredAt) : null,
      }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    venues: venueRows
      .map((row) => ({
        id: row.id,
        name: row.name,
        google_calendar_id: row.googleCalendarId,
        retired_at: row.retiredAt ? asIso(row.retiredAt) : null,
      }))
      .sort((left, right) => left.name.localeCompare(right.name)),
  };
}

export async function listEvents(year: number): Promise<SeasonEvent[]> {
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  const rows = await getDb().orm.portal.SeasonEvent.all();
  return rows
    .filter((row) => {
      if (row.removedAt) return false;
      const start = asDay(row.startDate);
      const end = asDay(row.endDate);
      return start <= yearEnd && end >= yearStart;
    })
    .map(mapEvent)
    .sort((left, right) => left.start_date.localeCompare(right.start_date) || left.name.localeCompare(right.name));
}

// Years that have events, for the Year filter (Part A.3).
export async function eventYears(): Promise<number[]> {
  const rows = await getDb().orm.portal.SeasonEvent.all();
  return [
    ...new Set(
      rows
        .filter((row) => !row.removedAt)
        .map((row) => Number(asDay(row.startDate).slice(0, 4)))
        .sort((left, right) => left - right),
    ),
  ];
}

export async function getEvent(id: string): Promise<SeasonEvent | null> {
  const row = await getDb().orm.portal.SeasonEvent.where((item) => item.id.eq(id)).first();
  return row ? mapEvent(row) : null;
}

export async function syncRecords(eventIds?: string[]): Promise<SyncRecord[]> {
  const rows = await getDb().orm.portal.SeasonEventSync.all();
  const filtered = eventIds ? rows.filter((row) => eventIds.includes(row.eventId)) : rows;
  return filtered.map((row) => ({
    event_id: row.eventId,
    target: row.target as SyncRecord["target"],
    calendar_id: row.calendarId,
    google_event_id: row.googleEventId,
    sent_version: row.sentVersion,
    cancelled: row.cancelled,
    last_sent_at: row.lastSentAt ? asIso(row.lastSentAt) : null,
    last_problem: row.lastProblem,
    last_problem_at: row.lastProblemAt ? asIso(row.lastProblemAt) : null,
  }));
}

export async function eventHistory(id: string) {
  const actorId = await currentActorId();
  const [historyRows, people] = await Promise.all([
    getDb()
      .orm.portal.SeasonEventHistory.where((row) => row.eventId.eq(id))
      .all(),
    callProcedure(actorId, "season_event_people", { p_event: id }).catch(() => [] as { id: string; display_name: string }[]),
  ]);
  const names = new Map(((people ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  return historyRows
    .map((r) => ({
      id: r.id,
      row_version: r.rowVersion,
      action: r.action,
      details: (r.details ?? {}) as Record<string, unknown>,
      reason: r.reason,
      changed_by: r.changedById,
      changed_at: asIso(r.changedAt),
      who: names.get(r.changedById) ?? "Someone",
    }))
    .sort((left, right) => right.row_version - left.row_version);
}

export async function openImports(): Promise<ImportRecord[]> {
  const rows = await getDb().orm.portal.SeasonEventImport.all();
  return rows
    .map((row) => ({
      id: row.id,
      file_name: row.fileName,
      rows_added: row.rowsAdded,
      rows_skipped: row.rowsSkipped,
      rows_failed: row.rowsFailed,
      problems: (row.problems ?? []) as ImportRecord["problems"],
      dismissed_at: row.dismissedAt ? asIso(row.dismissedAt) : null,
      imported_at: asIso(row.importedAt),
    }))
    .sort((left, right) => right.imported_at.localeCompare(left.imported_at))
    .slice(0, 20);
}

// The AOs a person may propose for (Part B.6): their current memberships (as my_access lists them, View as included)
// whose role holds calendar.propose. Only fills the choice list; the database checks again on every save.
export async function proposableOrgs(
  memberships: { short_name: string; role: string }[],
  orgs: CalOrg[],
): Promise<string[]> {
  const db = getDb();
  const [grants, roles] = await Promise.all([
    db.orm.platform.RolePermission.where((row) => row.permissionKey.eq("calendar.propose")).all(),
    db.orm.platform.Role.all(),
  ]);
  const roleById = new Map(roles.map((role) => [role.id, role]));
  const allowed = new Set(
    grants
      .map((grant) => roleById.get(grant.roleId))
      .filter((role): role is NonNullable<typeof role> => Boolean(role?.active))
      .map((role) => role.name),
  );
  const shorts = new Set(memberships.filter((m) => allowed.has(m.role)).map((m) => m.short_name));
  return orgs.filter((o) => o.kind === "ao" && shorts.has(o.short_name)).map((o) => o.id);
}

export function owners(orgs: CalOrg[], partners: CalPartner[]): Owner[] {
  return [
    ...orgs.map((o) => ({ id: o.id, name: o.name, kind: o.kind }) as Owner),
    ...partners.filter((p) => !p.retired_at).map((p) => ({ id: p.id, name: p.name, kind: "partner" as const })),
  ];
}

// Part D: sends (or cancels) an event's Google copies and records each result. Runs only during an administrator's
// request; the database refuses the record for anyone else. With sending Paused, nothing is sent ("Waiting").
export async function syncEvent(eventId: string): Promise<"paused" | "sent" | "problem"> {
  const actorId = await currentActorId();
  const [settings, event] = await Promise.all([calendarSettings(), getEvent(eventId)]);
  if (!settings || !event) return "problem";
  if (!settings.google_sync_on) return "paused";
  const lists = await calendarLists();
  const venue = lists.venues.find((v) => v.id === event.venue_id) ?? null;
  const ownerName =
    lists.orgs.find((o) => o.id === event.organization_id)?.name ?? lists.partners.find((p) => p.id === event.partner_id)?.name ?? "CASWJ";
  const venueText = venue ? [venue.name, event.venue_note].filter(Boolean).join(", ") : event.venue_note;
  const { targets, problem } = targetsFor(venue?.google_calendar_id ?? null, settings.caswj_events_calendar_id);
  const existing = await syncRecords([eventId]);
  let failed = false;

  const record = async (t: Target, googleId: string | null, version: number | null, cancelled: boolean, prob: string | null) => {
    await callProcedure(actorId, "record_season_sync", {
      p_event: eventId,
      p_target: t.target,
      p_calendar_id: t.calendarId,
      p_google_event_id: googleId,
      p_sent_version: version,
      p_cancelled: cancelled,
      p_problem: prob,
    });
  };

  if (problem) {
    failed = true;
    await record({ target: "caswj", calendarId: settings.caswj_events_calendar_id ?? "not set" }, null, null, false, problem);
  }

  const send = { ...event, removed: Boolean(event.removed_at) };
  // Copies on a calendar that is no longer a target (the venue changed, or lost its calendar) are cancelled first.
  for (const s of existing) {
    const now = targets.find((t) => t.target === s.target);
    if (s.google_event_id && !s.cancelled && (!now || now.calendarId !== s.calendar_id)) {
      const r = await sendCopy({ target: s.target, calendarId: s.calendar_id }, s.google_event_id, { ...send, status: "cancelled" }, ownerName, venueText);
      if (r.ok) await record({ target: s.target, calendarId: now?.calendarId ?? s.calendar_id }, null, null, true, null);
      else {
        failed = true;
        await record({ target: s.target, calendarId: s.calendar_id }, null, null, false, r.problem);
      }
    }
  }
  for (const t of targets) {
    const prev = existing.find((s) => s.target === t.target && s.calendar_id === t.calendarId && !s.cancelled);
    const r = await sendCopy(t, prev?.google_event_id ?? null, send, ownerName, venueText);
    if (r.ok) await record(t, r.googleId, event.row_version, r.cancelled, null);
    else {
      failed = true;
      await record(t, null, null, false, r.problem);
    }
  }
  // A problem recorded for a target that is no longer used (the venue changed, or lost its calendar) is cleared.
  for (const s of existing) {
    if (!targets.some((t) => t.target === s.target) && !s.google_event_id && s.last_problem && !(problem && s.target === "caswj")) {
      await record({ target: s.target, calendarId: s.calendar_id }, null, null, true, null);
    }
  }
  return failed ? "problem" : "sent";
}

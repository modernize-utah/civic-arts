import "server-only";
import { createClient } from "@/lib/data/client";
import type { Owner, Status, SyncRow } from "./format";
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
export type CalOrg = { id: string; name: string; short_name: string; kind: "society" | "ao" };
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

const EVENT_COLS =
  "id, organization_id, partner_id, name, venue_id, venue_note, start_date, end_date, start_time, end_time, status, changed_after_confirm, notes, start_week, row_version, removed_at, created_at, updated_at";

// Who sees the calendar: the settings row is readable exactly when app.can_see_calendar() is true.
export async function calendarSettings(): Promise<CalSettings | null> {
  const db = await createClient();
  const { data } = await db
    .from("calendar_settings")
    .select("id, google_sync_on, caswj_events_calendar_id, marketing_planner_url, updated_at")
    .maybeSingle();
  return (data as CalSettings | null) ?? null;
}

export async function calendarLists() {
  const db = await createClient();
  const [orgs, partners, venues] = await Promise.all([
    db.from("organizations").select("id, name, short_name, kind").eq("active", true).order("name"),
    db.from("calendar_partners").select("id, name, short_name, retired_at").order("name"),
    db.from("venues").select("id, name, google_calendar_id, retired_at").order("name"),
  ]);
  return {
    orgs: (orgs.data ?? []) as CalOrg[],
    partners: (partners.data ?? []) as CalPartner[],
    venues: (venues.data ?? []) as CalVenue[],
  };
}

export async function listEvents(year: number): Promise<SeasonEvent[]> {
  const db = await createClient();
  const { data } = await db
    .from("season_events")
    .select(EVENT_COLS)
    .is("removed_at", null)
    .lte("start_date", `${year}-12-31`)
    .gte("end_date", `${year}-01-01`)
    .order("start_date")
    .order("name");
  return (data ?? []) as SeasonEvent[];
}

// Years that have events, for the Year filter (Part A.3).
export async function eventYears(): Promise<number[]> {
  const db = await createClient();
  const { data } = await db.from("season_events").select("start_date").is("removed_at", null).order("start_date");
  return [...new Set((data ?? []).map((r: { start_date: string }) => Number(r.start_date.slice(0, 4))))] as number[];
}

export async function getEvent(id: string): Promise<SeasonEvent | null> {
  const db = await createClient();
  const { data } = await db.from("season_events").select(EVENT_COLS).eq("id", id).maybeSingle();
  return (data as SeasonEvent | null) ?? null;
}

export async function syncRecords(eventIds?: string[]): Promise<SyncRecord[]> {
  const db = await createClient();
  let q = db
    .from("season_event_sync")
    .select("event_id, target, calendar_id, google_event_id, sent_version, cancelled, last_sent_at, last_problem, last_problem_at");
  if (eventIds) q = q.in("event_id", eventIds);
  const { data } = await q;
  return (data ?? []) as SyncRecord[];
}

export async function eventHistory(id: string) {
  const db = await createClient();
  const [h, people] = await Promise.all([
    db
      .from("season_event_history")
      .select("id, row_version, action, details, reason, changed_by, changed_at")
      .eq("event_id", id)
      .order("row_version", { ascending: false }),
    db.rpc("season_event_people", { p_event: id }),
  ]);
  const names = new Map(((people.data ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  return ((h.data ?? []) as { id: string; row_version: number; action: string; details: Record<string, unknown>; reason: string | null; changed_by: string; changed_at: string }[]).map(
    (r) => ({ ...r, who: names.get(r.changed_by) ?? "Someone" }),
  );
}

export async function openImports(): Promise<ImportRecord[]> {
  const db = await createClient();
  const { data } = await db
    .from("season_event_imports")
    .select("id, file_name, rows_added, rows_skipped, rows_failed, problems, dismissed_at, imported_at")
    .order("imported_at", { ascending: false })
    .limit(20);
  return (data ?? []) as ImportRecord[];
}

// The AOs a person may propose for (Part B.6): their current memberships (as my_access lists them, View as included)
// whose role holds calendar.propose. Only fills the choice list; the database checks again on every save.
export async function proposableOrgs(
  memberships: { short_name: string; role: string }[],
  orgs: CalOrg[],
): Promise<string[]> {
  const db = await createClient();
  const { data } = await db.from("role_permissions").select("roles(name, active)").eq("permission_key", "calendar.propose");
  const roles = new Set(
    ((data ?? []) as unknown as { roles: { name: string; active: boolean } | null }[])
      .filter((r) => r.roles?.active)
      .map((r) => r.roles!.name),
  );
  const shorts = new Set(memberships.filter((m) => roles.has(m.role)).map((m) => m.short_name));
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
  const db = await createClient();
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
    await db.rpc("record_season_sync", {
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

import "server-only";
import { createSign } from "node:crypto";
import { PORTAL_URL } from "@mc/portal-core/reminders/email";
import { googleEventBody, type Status } from "./format";
import type { ActionResult } from "@mc/portal-core/validation";

// Step 14 Part D: one-way copies of Confirmed season events to Google Calendar, through one service account
// (no package: a signed token over HTTPS). The key lives only in Vercel environment settings:
//   GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_KEY (the PEM private key; "\n" may be written as \n).
// Part D.5: anywhere but production (PORTAL_ENVIRONMENT=production), every target is the one test calendar in
// GOOGLE_CALENDAR_TEST_ID; with no test calendar set, nothing is sent. The portal changes only Google events it
// created (it keeps their IDs) and never reads anything back.

const API = "https://www.googleapis.com/calendar/v3";

export type Target = { target: "venue" | "caswj"; calendarId: string };

export function isProduction(): boolean {
  return process.env.PORTAL_ENVIRONMENT === "production";
}

// Where links in the copy point: the live portal on production; the dev site on dev.
export function siteUrl(): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return isProduction() || !host ? PORTAL_URL : `https://${host}`;
}

// The calendars an event's copies go to (Part D.2): the venue's Google calendar if it has one, and CASWJ Events.
// Off production both become the test calendar, kept as two targets so the test shows one copy per target.
export function targetsFor(venueCalendar: string | null, caswjCalendar: string | null): { targets: Target[]; problem: string | null } {
  const test = process.env.GOOGLE_CALENDAR_TEST_ID?.trim() || null;
  const real: Target[] = [];
  if (venueCalendar) real.push({ target: "venue", calendarId: venueCalendar });
  if (caswjCalendar) real.push({ target: "caswj", calendarId: caswjCalendar });
  if (isProduction()) {
    return { targets: real, problem: caswjCalendar ? null : "The CASWJ Events calendar ID is not set in Calendar settings." };
  }
  if (!test) return { targets: [], problem: "No test calendar is set for this site (GOOGLE_CALENDAR_TEST_ID), so nothing is sent." };
  // CASWJ Events always gets a copy, so off production it is a target even before its real ID is set.
  const kinds = new Set<Target["target"]>(["caswj", ...real.map((t) => t.target)]);
  return { targets: [...kinds].map((target) => ({ target, calendarId: test })), problem: null };
}

export function configured(): boolean {
  return Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_SERVICE_ACCOUNT_KEY);
}

const b64url = (s: string | Buffer) => Buffer.from(s).toString("base64url");

let cached: { token: string; until: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.until > Date.now() + 60_000) return cached.token;
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_KEY!.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/calendar.events",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${head}.${claims}`);
  const jwt = `${head}.${claims}.${b64url(signer.sign(key))}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google sign-in refused the key (${res.status}).`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, until: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

async function call(method: string, path: string, body?: unknown): Promise<Response> {
  const token = await accessToken();
  return fetch(`${API}${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
}

async function reason(res: Response): Promise<string> {
  let detail = "";
  try {
    const j = (await res.json()) as { error?: { message?: string } };
    detail = j.error?.message ?? "";
  } catch {
    // no body
  }
  if (res.status === 403 || res.status === 404) {
    return `Google refused (${res.status}): the calendar is not shared with the portal's service account, or its ID is wrong. ${detail}`.trim();
  }
  return `Google said ${res.status}. ${detail}`.trim();
}

export type SendEvent = {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  status: Status;
  removed: boolean;
};

// Creates, updates, or cancels one copy. Returns the Google event ID, or a problem in plain words.
export async function sendCopy(
  t: Target,
  googleId: string | null,
  e: SendEvent,
  owner: string,
  venue: string | null,
): Promise<ActionResult<{ googleId: string | null; cancelled: boolean }>> {
  if (!configured()) return { ok: false, problem: "The Google service account is not set up on this site yet." };
  const cal = encodeURIComponent(t.calendarId);
  try {
    if (e.status !== "confirmed" || e.removed) {
      // Cancel the copy (Part D.2). A copy already gone on Google counts as cancelled.
      if (!googleId) return { ok: true, googleId: null, cancelled: true };
      const res = await call("DELETE", `/calendars/${cal}/events/${encodeURIComponent(googleId)}`);
      if (res.ok || res.status === 404 || res.status === 410) return { ok: true, googleId, cancelled: true };
      return { ok: false, problem: await reason(res) };
    }
    const body = googleEventBody(e, owner, venue, `${siteUrl()}/calendar/${e.id}`);
    if (googleId) {
      // Part D.3 and "What could go wrong": a retry updates the copy it made, never adds a second one.
      const res = await call("PUT", `/calendars/${cal}/events/${encodeURIComponent(googleId)}`, { ...body, status: "confirmed" });
      if (res.ok) return { ok: true, googleId, cancelled: false };
      if (res.status !== 404 && res.status !== 410) return { ok: false, problem: await reason(res) };
      // The copy was deleted by hand on Google: make a new one.
    }
    const res = await call("POST", `/calendars/${cal}/events`, body);
    if (!res.ok) return { ok: false, problem: await reason(res) };
    const made = (await res.json()) as { id: string };
    return { ok: true, googleId: made.id, cancelled: false };
  } catch (err) {
    return { ok: false, problem: err instanceof Error ? err.message : "Google could not be reached." };
  }
}

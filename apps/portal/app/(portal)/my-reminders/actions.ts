"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { NOTE_MAX } from "@/lib/reminders/personal";

// Email reminders Part 2 (criteria 26 to 30): each person adds, changes and removes their own reminders. The
// database checks who is signed in, that the item is visible to them, the date, the note length and the limit of 20.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KINDS = ["checkin", "annual", "onboarding", "action"];
const FREQUENCIES = ["once", "daily", "weekly"];
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (m: string, anchor = ""): never => redirect(`/my-reminders?msg=${m}${anchor}`);

function code(error: Parameters<typeof errorCode>[0]): string {
  const text = `${error?.message ?? ""}`;
  if (/not_visible/.test(text)) return "my-reminder-not-visible";
  if (/too_many/.test(text)) return "my-reminder-too-many";
  if (/note_too_long/.test(text)) return "my-reminder-note-long";
  if (/bad_value/.test(text)) return "my-reminder-bad-date";
  if (/not_found/.test(text)) return "my-reminder-not-found";
  if (/not_allowed|view_as/.test(text)) return "my-reminder-viewing";
  return errorCode(error);
}

// The shared fields of the add and change forms. Returns null when something is plainly wrong.
function fields(f: FormData) {
  const start = str(f, "start_on");
  const frequency = str(f, "frequency");
  const note = str(f, "note");
  if (!DATE.test(start) || !FREQUENCIES.includes(frequency)) return null;
  if (note.length > NOTE_MAX) return { tooLong: true as const };
  return { start, frequency, note: note || null };
}

export async function addPersonalReminder(formData: FormData) {
  // The item is sent as "kind|reference" from the picker.
  const [kind, ...rest] = str(formData, "item").split("|");
  let ref: unknown;
  try {
    ref = JSON.parse(rest.join("|"));
  } catch {
    back("my-reminder-not-visible", "#add");
  }
  if (!KINDS.includes(kind)) back("my-reminder-not-visible", "#add");
  const v = fields(formData);
  if (!v) back("my-reminder-bad-date", "#add");
  if (v && "tooLong" in v) back("my-reminder-note-long", "#add");
  const ok = v as { start: string; frequency: string; note: string | null };
  const db = await createClient();
  const { error } = await db.rpc("add_personal_reminder", {
    p_kind: kind, p_ref: ref, p_start: ok.start, p_frequency: ok.frequency, p_note: ok.note,
  });
  back(error ? code(error) : "my-reminder-added", error ? "#add" : "");
}

export async function changePersonalReminder(formData: FormData) {
  const id = str(formData, "id");
  const expected = Number(str(formData, "expected"));
  if (!UUID.test(id) || !Number.isInteger(expected)) back("invalid");
  const v = fields(formData);
  if (!v) back("my-reminder-bad-date");
  if (v && "tooLong" in v) back("my-reminder-note-long");
  const ok = v as { start: string; frequency: string; note: string | null };
  const db = await createClient();
  const { error } = await db.rpc("change_personal_reminder", {
    p_id: id, p_expected: expected, p_start: ok.start, p_frequency: ok.frequency, p_note: ok.note,
  });
  back(error ? code(error) : "my-reminder-saved");
}

export async function removePersonalReminder(formData: FormData) {
  const id = str(formData, "id");
  const expected = Number(str(formData, "expected"));
  if (!UUID.test(id) || !Number.isInteger(expected)) back("invalid");
  const db = await createClient();
  const { error } = await db.rpc("remove_personal_reminder", { p_id: id, p_expected: expected });
  back(error ? code(error) : "my-reminder-removed");
}

"use server";

import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { volunteerProblem, type Entry, type Kind } from "@/lib/volunteers/volunteer-format";

// Task 2.7: saves the entries checked on the administrator's device, all or nothing. The database checks
// every rule again (administrator, calendar year, lock, dates, categories, hours, youth labels).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export type VolunteerImportInput = {
  period: string;
  kind: Kind;
  fingerprint: string;
  fileName: string;
  entries: Entry[];
  problems: { row: number; reason: string }[];
};
export type VolunteerImportResult = { status: "saved" } | { status: "problem"; message: string };

const okText = (v: unknown, max: number) => v === null || (typeof v === "string" && v.length <= max);

export async function importVolunteerHours(input: VolunteerImportInput): Promise<VolunteerImportResult> {
  if (
    !UUID.test(input.period) || (input.kind !== "log" && input.kind !== "clockify") || !/^[0-9a-f]{64}$/.test(input.fingerprint) ||
    typeof input.fileName !== "string" || input.fileName.length === 0 || input.fileName.length > 255 ||
    !Array.isArray(input.entries) || input.entries.length === 0 || input.entries.length > 5000 ||
    !input.entries.every(
      (e) =>
        UUID.test(e.org) && DATE.test(e.date) && typeof e.category === "string" && typeof e.hours === "number" &&
        okText(e.project, 200) && okText(e.name, 200) && okText(e.email, 320) && okText(e.entered_by, 200) &&
        (e.youth === null || /^Youth [1-9][0-9]{0,5}$/.test(e.youth)) &&
        // Decision 5: never a name or email next to a youth label.
        (e.youth === null || (e.name === null && e.email === null)) && Number.isInteger(e.row),
    ) ||
    !Array.isArray(input.problems) || input.problems.length > 5000
  ) {
    return { status: "problem", message: "volunteer-volunteer_entries_bad" };
  }
  const db = await createClient();
  const { error } = await db.rpc("import_volunteer_hours", {
    p_period: input.period,
    p_kind: input.kind,
    p_fingerprint: input.fingerprint,
    p_file_name: input.fileName,
    p_entries: input.entries.map(({ org, date, project, category, hours, name, email, youth, entered_by, row }) => ({
      org, date, project, category, hours, name, email, youth, entered_by, row,
    })),
    p_problems: input.problems.map(({ row, reason }) => ({ row, reason: String(reason).slice(0, 200) })),
  });
  if (!error) return { status: "saved" };
  const p = volunteerProblem(error.message);
  return { status: "problem", message: p ? `volunteer-${p}` : errorCode(error) };
}

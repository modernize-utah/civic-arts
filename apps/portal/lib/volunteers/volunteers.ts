import { callProcedure, currentActorId } from "@/lib/data/client";
import { getDb } from "@mc/db";

// Task 2.7: reading volunteer hours. Totals come from volunteer_totals (anyone who sees the organization's
// reports); entries with names only reach people who may see names (row-level security).

export type VolunteerTotals = {
  imported: boolean;
  hours: number | null;
  entries: number;
  unique_volunteers: number;
  youth_entries: number;
  by_month: { month: string; hours: number }[];
  by_category: { name: string; hours: number }[];
  by_project: { name: string; hours: number }[];
  sources: { period_id: string; kind: "log" | "clockify"; imported_at: string; imported_by: string }[];
};

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

export async function volunteerTotals(org: string, from: string, to: string): Promise<VolunteerTotals | null> {
  try {
    const data = await callProcedure(await currentActorId(), "volunteer_totals", { p_org: org, p_from: from, p_to: to });
    if (!data) return null;
    const totals = data as VolunteerTotals;
    return {
      ...totals,
      hours: totals.hours === null ? null : Number(totals.hours),
      by_month: totals.by_month.map((month) => ({ ...month, hours: Number(month.hours) })),
      by_category: totals.by_category.map((category) => ({ ...category, hours: Number(category.hours) })),
      by_project: totals.by_project.map((project) => ({ ...project, hours: Number(project.hours) })),
    };
  } catch {
    return null;
  }
}

export type VolunteerEntry = {
  id: string;
  entry_date: string;
  project: string | null;
  hours: number;
  volunteer_name: string | null;
  volunteer_email: string | null;
  youth_label: string | null;
  task: { name: string } | null;
};

// Named entries from Time Track. Empty for people who may not see names.
export async function volunteerEntries(org: string, from: string, to: string): Promise<VolunteerEntry[]> {
  try {
    const data = await callProcedure(await currentActorId(), "volunteer_entries", { p_org: org, p_from: from, p_to: to });
    if (!data) return [];
    return (data as VolunteerEntry[]).map((entry) => ({ ...entry, hours: Number(entry.hours) }));
  } catch {
    return [];
  }
}

export async function taskCategories(): Promise<string[]> {
  const rows = await getDb().orm.portal.VolunteerTaskCategory.where((row) => row.active.eq(true)).all();
  return rows.sort((left, right) => left.sort - right.sort).map((row) => row.name);
}

export type VolunteerImport = {
  id: string;
  kind: "log" | "clockify";
  file_name: string;
  organizations: string[];
  rows_ready: number;
  rows_problem: number;
  problems: { row: number; reason: string }[];
  created_at: string;
  creator: { display_name: string } | null;
};

// Import history for a year (administrators only, by row-level security).
export async function volunteerImports(period: string): Promise<VolunteerImport[]> {
  const db = getDb();
  const rows = await db.orm.portal.VolunteerImport.where((row) => row.periodId.eq(period)).all();
  const sorted = [...rows].sort((left, right) => asIso(right.createdAt).localeCompare(asIso(left.createdAt)));
  const creatorIds = [...new Set(sorted.map((row) => row.createdById))];
  const profiles =
    creatorIds.length === 0
      ? []
      : (
          await Promise.all(creatorIds.map((id) => db.orm.platform.UserProfile.where((row) => row.userId.eq(id)).first()))
        ).filter(Boolean);
  const names = new Map(profiles.map((profile) => [profile!.userId, profile!.displayName]));

  return sorted.map((row) => ({
    id: row.id,
    kind: row.kind as "log" | "clockify",
    file_name: row.fileName,
    organizations: [...row.organizationIds],
    rows_ready: row.rowsReady,
    rows_problem: row.rowsProblem,
    problems: (row.problems ?? []) as VolunteerImport["problems"],
    created_at: asIso(row.createdAt),
    creator: names.has(row.createdById) ? { display_name: names.get(row.createdById)! } : null,
  }));
}

export async function activeOrgs(): Promise<{ id: string; name: string; short_name: string; slug: string }[]> {
  const rows = await getDb().orm.platform.Organization.where((row) => row.active.eq(true)).all();
  return rows
    .map((row) => ({ id: row.id, name: String(row.name), short_name: row.shortName, slug: String(row.slug) }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

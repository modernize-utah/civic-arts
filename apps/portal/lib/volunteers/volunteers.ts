import { createClient } from "@/lib/data/client";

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

export async function volunteerTotals(org: string, from: string, to: string): Promise<VolunteerTotals | null> {
  const db = await createClient();
  const { data, error } = await db.rpc("volunteer_totals", { p_org: org, p_from: from, p_to: to });
  if (error || !data) return null;
  const t = data as VolunteerTotals;
  return {
    ...t,
    hours: t.hours === null ? null : Number(t.hours),
    by_month: t.by_month.map((m) => ({ ...m, hours: Number(m.hours) })),
    by_category: t.by_category.map((m) => ({ ...m, hours: Number(m.hours) })),
    by_project: t.by_project.map((m) => ({ ...m, hours: Number(m.hours) })),
  };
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

// The current import's entries for one organization and year; empty for people who may not see names.
export async function volunteerEntries(org: string, period: string): Promise<VolunteerEntry[]> {
  const db = await createClient();
  const { data: cur } = await db.from("volunteer_current").select("import_id").eq("organization_id", org).eq("period_id", period).maybeSingle();
  if (!cur) return [];
  const { data } = await db
    .from("volunteer_entries")
    .select("id, entry_date, project, hours, volunteer_name, volunteer_email, youth_label, task:volunteer_task_categories(name)")
    .eq("organization_id", org)
    .eq("import_id", (cur as { import_id: string }).import_id)
    .order("entry_date")
    .limit(5000);
  return ((data ?? []) as unknown as VolunteerEntry[]).map((e) => ({ ...e, hours: Number(e.hours) }));
}

export async function taskCategories(): Promise<string[]> {
  const db = await createClient();
  const { data } = await db.from("volunteer_task_categories").select("name").eq("active", true).order("sort");
  return ((data ?? []) as { name: string }[]).map((c) => c.name);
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
  const db = await createClient();
  const { data } = await db
    .from("volunteer_imports")
    .select("id, kind, file_name, organizations, rows_ready, rows_problem, problems, created_at, creator:people!volunteer_imports_created_by_fkey(display_name)")
    .eq("period_id", period)
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as VolunteerImport[];
}

export async function activeOrgs(): Promise<{ id: string; name: string; short_name: string }[]> {
  const db = await createClient();
  const { data } = await db.from("organizations").select("id, name, short_name").eq("active", true).order("name");
  return (data ?? []) as { id: string; name: string; short_name: string }[];
}

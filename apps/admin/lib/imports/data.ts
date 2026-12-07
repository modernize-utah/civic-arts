import "server-only";
import { createClient } from "@/lib/data/client";
import type { ImportStatus, RowStatus } from "./format";
import type { FieldKey } from "./csv";

export type ImportView = {
  id: string;
  organization_id: string;
  organization: string;
  file_name: string;
  row_count: number | null;
  status: ImportStatus;
  error_summary: string | null;
  added_count: number | null;
  skipped_count: number | null;
  created_at: string;
  created_by_name: string | null;
  finished_at: string | null;
  finished_by_name: string | null;
};

export type ImportRowView = {
  row_number: number;
  status: RowStatus;
  field: FieldKey | null;
  message: string | null;
  data: Partial<Record<FieldKey, string>>;
};

const BATCH = `id, organization_id, file_name, row_count, status, error_summary, added_count, skipped_count,
  created_at, finished_at,
  org:organizations!import_batches_organization_id_fkey(short_name),
  creator:people!import_batches_created_by_fkey(display_name),
  finisher:people!import_batches_finished_by_fkey(display_name)`;

type Raw = Omit<ImportView, "organization" | "created_by_name" | "finished_by_name"> & {
  org: { short_name: string } | null;
  creator: { display_name: string } | null;
  finisher: { display_name: string } | null;
};

const view = ({ org, creator, finisher, ...b }: Raw): ImportView => ({
  ...b,
  organization: org?.short_name ?? "",
  created_by_name: creator?.display_name ?? null,
  finished_by_name: finisher?.display_name ?? null,
});

// Row-level security returns nothing to anyone but administrators.
export async function listImports(): Promise<ImportView[]> {
  const db = await createClient();
  const { data } = await db.from("import_batches").select(BATCH).order("created_at", { ascending: false });
  return ((data ?? []) as unknown as Raw[]).map(view);
}

export async function getImport(id: string): Promise<{ batch: ImportView; rows: ImportRowView[] } | null> {
  const db = await createClient();
  const { data } = await db.from("import_batches").select(BATCH).eq("id", id).maybeSingle();
  if (!data) return null;
  const { data: rows } = await db
    .from("import_rows")
    .select("row_number, status, field, message, data")
    .eq("batch_id", id)
    .order("row_number")
    .limit(2000);
  return { batch: view(data as unknown as Raw), rows: (rows ?? []) as ImportRowView[] };
}

export type ContactView = {
  id: string;
  organization_id: string;
  organization: string;
  name: string;
  email: string | null;
  phone: string | null;
  city_of_residence: string | null;
  category: string | null;
  created_at: string;
  source_file: string | null;
  source_at: string | null;
  added_by: string | null;
};

export async function listContacts(org?: string): Promise<ContactView[]> {
  const db = await createClient();
  const { data } = await db.rpc("list_contacts", { p_org: org ?? null });
  return (data ?? []) as ContactView[];
}

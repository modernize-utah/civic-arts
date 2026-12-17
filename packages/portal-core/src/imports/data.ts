import "server-only";
import { callProcedure, currentActorId } from "@mc/portal-data";
import { getDb } from "@mc/db";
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

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

async function mapBatch(row: {
  id: string;
  organizationId: string;
  fileName: string;
  rowCount: number | null;
  status: string;
  errorSummary: string | null;
  addedCount: number | null;
  skippedCount: number | null;
  createdAt: Date | string;
  finishedAt: Date | string | null;
  createdById: string | null;
  finishedById: string | null;
}): Promise<ImportView> {
  const db = getDb();
  const [org, creator, finisher] = await Promise.all([
    db.orm.platform.Organization.where((item) => item.id.eq(row.organizationId)).first(),
    row.createdById ? db.orm.platform.UserProfile.where((item) => item.userId.eq(row.createdById!)).first() : null,
    row.finishedById ? db.orm.platform.UserProfile.where((item) => item.userId.eq(row.finishedById!)).first() : null,
  ]);
  return {
    id: row.id,
    organization_id: row.organizationId,
    organization: org?.shortName ?? "",
    file_name: row.fileName,
    row_count: row.rowCount,
    status: row.status as ImportStatus,
    error_summary: row.errorSummary,
    added_count: row.addedCount,
    skipped_count: row.skippedCount,
    created_at: asIso(row.createdAt),
    created_by_name: creator?.displayName ?? null,
    finished_at: row.finishedAt ? asIso(row.finishedAt) : null,
    finished_by_name: finisher?.displayName ?? null,
  };
}

// Row-level security returns nothing to anyone but administrators.
export async function listImports(): Promise<ImportView[]> {
  const rows = await getDb().orm.platform.ImportBatch.all();
  const mapped = await Promise.all(rows.map(mapBatch));
  return mapped.sort((left, right) => right.created_at.localeCompare(left.created_at));
}

export async function getImport(id: string): Promise<{ batch: ImportView; rows: ImportRowView[] } | null> {
  const db = getDb();
  const batch = await db.orm.platform.ImportBatch.where((row) => row.id.eq(id)).first();
  if (!batch) return null;
  const rowRows = await db.orm.platform.ImportRow.where((row) => row.batchId.eq(id)).all();
  return {
    batch: await mapBatch(batch),
    rows: rowRows
      .map((row) => ({
        row_number: row.rowNumber,
        status: row.status as RowStatus,
        field: (row.field as FieldKey | null) ?? null,
        message: row.message,
        data: (row.data ?? {}) as Partial<Record<FieldKey, string>>,
      }))
      .sort((left, right) => left.row_number - right.row_number)
      .slice(0, 2000),
  };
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
  const data = await callProcedure(await currentActorId(), "list_contacts", { p_org: org ?? null });
  const rows = (data ?? []) as {
    id: string;
    organizationId: string;
    name: string;
    email: string | null;
    phone: string | null;
    cityOfResidence: string | null;
    category: string | null;
    createdAt: Date | string;
    sourceImportId: string | null;
    createdById: string | null;
  }[];
  if (!rows.length) return [];

  const db = getDb();
  const orgIds = [...new Set(rows.map((row) => row.organizationId))];
  const importIds = [...new Set(rows.map((row) => row.sourceImportId).filter((id): id is string => Boolean(id)))];
  const creatorIds = [...new Set(rows.map((row) => row.createdById).filter((id): id is string => Boolean(id)))];

  const [orgs, imports, creators] = await Promise.all([
    Promise.all(orgIds.map((id) => db.orm.platform.Organization.where((row) => row.id.eq(id)).first())),
    Promise.all(importIds.map((id) => db.orm.platform.ImportBatch.where((row) => row.id.eq(id)).first())),
    Promise.all(creatorIds.map((id) => db.orm.platform.UserProfile.where((row) => row.userId.eq(id)).first())),
  ]);
  const orgById = new Map(orgs.filter(Boolean).map((org) => [org!.id, org!.shortName]));
  const importById = new Map(
    imports.filter(Boolean).map((batch) => [batch!.id, { file: batch!.fileName, at: asIso(batch!.createdAt) }]),
  );
  const creatorById = new Map(creators.filter(Boolean).map((profile) => [profile!.userId, profile!.displayName ?? null]));

  return rows.map((row) => {
    const source = row.sourceImportId ? importById.get(row.sourceImportId) : null;
    return {
      id: row.id,
      organization_id: row.organizationId,
      organization: orgById.get(row.organizationId) ?? "",
      name: row.name,
      email: row.email,
      phone: row.phone,
      city_of_residence: row.cityOfResidence,
      category: row.category,
      created_at: asIso(row.createdAt),
      source_file: source?.file ?? null,
      source_at: source?.at ?? null,
      added_by: row.createdById ? (creatorById.get(row.createdById) ?? null) : null,
    };
  });
}

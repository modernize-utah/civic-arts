import "server-only";

import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { operationTables } from "./operation-tables";
import type { DirectoryRequest, Row } from "./directory/shared";
import { finishRows as finish, matchesFilters as matches } from "./query-rows";
import { ProcedureError } from "./procedure-context";

export type { DirectoryRequest };
export { ProcedureError };

const FISHBONE_TABLES = new Set(["fishbone_boards", "fishbone_bones", "fishbone_notes", "fishbone_color_claims", "fishbone_saved"]);

type Collection = {
  all(): Promise<Row[]>;
  where(filter: (row: Row) => unknown): Collection;
  update(data: Row): Promise<Row | null>;
  delete(): Promise<Row | null>;
  create(data: Row): Promise<Row>;
  first(): Promise<Row | null>;
};

function snake(field: string) {
  return field.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`);
}

function camel(field: string) {
  return field.replace(/_([a-z])/g, (_match, char: string) => char.toUpperCase());
}

function present(field: string, value: unknown) {
  if (!(value instanceof Date)) return value ?? null;
  if (field.endsWith("On") || field.endsWith("Date")) return value.toISOString().slice(0, 10);
  return value.toISOString();
}

function toSnake(raw: Row, fields: readonly string[]) {
  const row: Row = {};
  for (const field of fields) {
    row[snake(field)] = present(field, raw[field]);
  }
  return row;
}

function toWrite(payload: Row, fields: readonly string[]) {
  const allowed = new Set(fields);
  const data: Row = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    const direct = camel(key);
    if (allowed.has(direct)) data[direct] = value;
  }
  return data;
}

function collection(model: string): Collection {
  const found = (getDb().orm as unknown as { portal?: Record<string, Collection> }).portal?.[model];
  if (!found) throw new Error(`Missing portal model ${model}`);
  return found;
}

async function defaultTenantId() {
  const db = getDb();
  const main = await db.orm.portal.FishboneBoard.where((row) => row.slug.eq("main")).first();
  if (main) return String(main.tenantId);
  const oldest = await db.orm.platform.Tenant.where((row) => row.id.isNotNull())
    .orderBy((row) => row.createdAt.asc())
    .first();
  return oldest ? String(oldest.id) : null;
}

function boardIdFrom(request: DirectoryRequest) {
  for (const filter of request.filters) {
    if (filter.op === "eq" && (filter.field === "board_id" || filter.field === "id") && filter.value != null) {
      if (request.table === "fishbone_boards" && filter.field === "id") return String(filter.value);
      if (request.table !== "fishbone_boards" && filter.field === "board_id") return String(filter.value);
    }
  }
  const payload =
    request.payload && !Array.isArray(request.payload) ? request.payload : Array.isArray(request.payload) ? request.payload[0] : null;
  if (payload?.board_id != null) return String(payload.board_id);
  if (payload?.boardId != null) return String(payload.boardId);
  return null;
}

async function assertWritable(request: DirectoryRequest) {
  if (request.action === "select") return;
  const boardId = boardIdFrom(request);
  if (!boardId) return;
  const board = await getDb()
    .orm.portal.FishboneBoard.where((row) => row.id.eq(boardId))
    .first();
  if (board?.locked) {
    const error = new Error("not_allowed") as Error & { code?: string };
    error.code = "42501";
    throw error;
  }
}

function matchKey(raw: Row, fields: readonly string[], filters: DirectoryRequest["filters"]) {
  if (fields.includes("id") && raw.id != null) {
    return { kind: "id" as const, value: String(raw.id) };
  }
  if (fields.includes("boardId") && fields.includes("color") && raw.boardId != null && raw.color != null) {
    return { kind: "color" as const, boardId: String(raw.boardId), color: String(raw.color) };
  }
  // Prefer filter-driven identity when the row has no single id.
  const board = filters.find((f) => f.op === "eq" && f.field === "board_id");
  const color = filters.find((f) => f.op === "eq" && f.field === "color");
  if (board && color) return { kind: "color" as const, boardId: String(board.value), color: String(color.value) };
  return null;
}

/** Public fishbone table ops (no login). Only the five fishbone_* tables. */
export async function runFishboneOperation(request: DirectoryRequest) {
  try {
    if (!FISHBONE_TABLES.has(request.table)) {
      return { data: null, error: { message: "not_allowed", code: "42501" } };
    }
    const spec = operationTables[request.table as keyof typeof operationTables];
    if (!spec) return { data: request.one ? null : [], error: null };

    await assertWritable(request);
    const model = collection(spec.model);
    const loaded = (await model.all()).map((row) => ({ raw: row, snake: toSnake(row, spec.fields) }));

    if (request.action === "select") {
      return finish(
        loaded.map((row) => row.snake),
        request,
      );
    }

    if (request.action === "insert") {
      const payloads = Array.isArray(request.payload) ? request.payload : request.payload ? [request.payload] : [];
      const created: Row[] = [];
      const tenantId = await defaultTenantId();
      for (const payload of payloads) {
        const data = toWrite(payload, spec.fields);
        if (spec.tenant && data.tenantId == null) {
          if (!tenantId) return { data: null, error: { message: "no_tenant", code: "P0001" } };
          data.tenantId = tenantId;
        }
        created.push(toSnake(await model.create(data), spec.fields));
      }
      return { data: Array.isArray(request.payload) ? created : (created[0] ?? null), error: null };
    }

    const matched = loaded.filter((row) => matches(row.snake, request.filters));
    if (request.action === "delete") {
      for (const row of matched) {
        const key = matchKey(row.raw, spec.fields, request.filters);
        if (!key) continue;
        if (key.kind === "id") {
          await model.where((item) => (item.id as { eq: (value: string) => unknown }).eq(key.value)).delete();
        } else {
          const boardId = key.boardId;
          const color = key.color;
          await getDb()
            .orm.portal.FishboneColorClaim.where((item) => and(item.boardId.eq(boardId), item.color.eq(color)))
            .delete();
        }
      }
      return { data: null, error: null };
    }

    const payload = request.payload && !Array.isArray(request.payload) ? toWrite(request.payload, spec.fields) : {};
    for (const row of matched) {
      const key = matchKey(row.raw, spec.fields, request.filters);
      if (!key) continue;
      if (key.kind === "id") {
        await model.where((item) => (item.id as { eq: (value: string) => unknown }).eq(key.value)).update(payload);
      } else {
        const boardId = key.boardId;
        const color = key.color;
        await getDb()
          .orm.portal.FishboneColorClaim.where((item) => and(item.boardId.eq(boardId), item.color.eq(color)))
          .update(payload);
      }
    }
    return { data: matched.map((row) => ({ ...row.snake, ...toSnake(payload, spec.fields) })), error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Query failed";
    const code =
      error && typeof error === "object" && "code" in error && typeof (error as { code?: unknown }).code === "string"
        ? (error as { code: string }).code
        : /unique|duplicate/i.test(message)
          ? "23505"
          : undefined;
    return { data: null, error: { message, code } };
  }
}

/** Start a new public board. Same daily limit as the signed-in catalog procedure. */
export async function fishboneNewBoardPublic() {
  const db = getDb();
  const tenantId = await defaultTenantId();
  if (!tenantId) throw new ProcedureError("no_tenant");
  const boards = await db.orm.portal.FishboneBoard.where((row) => row.tenantId.eq(tenantId)).all();
  const recent = boards.filter((row) => Date.now() - new Date(String(row.createdAt)).getTime() < 86400000);
  if (recent.length >= 20) throw new ProcedureError("fishbone_daily_limit");
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let slug = "";
  do {
    slug = Array.from({ length: 8 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]!).join("");
  } while (boards.some((row) => row.slug === slug));
  await db.orm.portal.FishboneBoard.create({ tenantId, slug, seeded: true });
  return slug;
}

/** Ensure the main board exists so /fishbone-tool can open without a prior migration seed. */
export async function ensureFishboneMainBoard() {
  const db = getDb();
  const existing = await db.orm.portal.FishboneBoard.where((row) => row.slug.eq("main")).first();
  if (existing) return existing;
  const tenantId = await defaultTenantId();
  if (!tenantId) return null;
  return db.orm.portal.FishboneBoard.create({ tenantId, slug: "main", seeded: true, title: "Strategy Session" });
}

export function isFishboneTable(table: string) {
  return FISHBONE_TABLES.has(table);
}

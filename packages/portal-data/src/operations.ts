import { getDb, ormByName } from "@mc/db";
import { operationTables, type OperationTable } from "./operation-tables";
import type { DirectoryRequest } from "./directory";
import { finishRows as finish, matchesFilters as matches } from "./query-rows";
import { resolveTenantId } from "./tenant";

type Row = Record<string, unknown>;

type Collection = {
  all(): Promise<Row[]>;
  where(filter: (row: Row) => unknown): Collection;
  update(data: Row): Promise<Row | null>;
  delete(): Promise<Row | null>;
  create(data: Row): Promise<Row>;
};

const tables = operationTables as Record<string, OperationTable>;

export function isOperationTable(table: string) {
  return table === "person_preferences" || table in tables;
}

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
    const value = present(field, raw[field]);
    row[snake(field)] = value;
    if (field === "userId") row.person_id = value;
    if (field.endsWith("ById")) row[snake(field).slice(0, -3)] = value;
    if (field === "actorUserId") row.actor_person_id = value;
  }
  return row;
}

function toWrite(payload: Row, fields: readonly string[]) {
  const allowed = new Set(fields);
  const data: Row = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    if (key === "person_id" && allowed.has("userId") && !allowed.has("personId")) {
      data.userId = value;
      continue;
    }
    if (key === "actor_person_id" && allowed.has("actorUserId")) {
      data.actorUserId = value;
      continue;
    }
    const direct = camel(key);
    if (allowed.has(direct)) {
      data[direct] = value;
      continue;
    }
    if (key.endsWith("_by") && allowed.has(`${direct}Id`)) data[`${direct}Id`] = value;
  }
  return data;
}

function collection(spec: OperationTable) {
  const found = ormByName<Record<string, Record<string, Collection>>>()[spec.namespace]?.[spec.model];
  if (!found) throw new Error(`The ${spec.namespace} namespace has no ${spec.model} model.`);
  return found;
}

async function load(spec: OperationTable, tenantId: string | null) {
  const model = collection(spec);
  const raw =
    spec.tenant && tenantId
      ? await model.where((row) => (row.tenantId as { eq: (value: string) => unknown }).eq(tenantId)).all()
      : await model.all();
  return raw.map((row) => ({ raw: row, snake: toSnake(row, spec.fields) }));
}

function identity(raw: Row, fields: readonly string[]) {
  if (fields.includes("id") && raw.id != null) return { field: "id", value: raw.id };
  if (fields.includes("organizationId") && raw.organizationId != null) return { field: "organizationId", value: raw.organizationId };
  if (fields.includes("key") && raw.key != null) return { field: "key", value: raw.key };
  return null;
}

function tenantFor(actorId: string | null) {
  return resolveTenantId(actorId);
}

async function preferences(request: DirectoryRequest) {
  const db = getDb();
  if (request.action === "select") {
    const profiles = await db.orm.platform.UserProfile.all();
    return finish(
      profiles.map((profile) => ({
        person_id: profile.userId,
        theme: profile.preferenceTheme,
        updated_at: present("updatedAt", profile.updatedAt),
      })),
      request,
    );
  }
  if (request.action !== "update" || !request.payload || Array.isArray(request.payload)) return { data: [], error: null };
  const profiles = await db.orm.platform.UserProfile.all();
  const rows = profiles.map((profile) => ({ raw: profile, snake: { person_id: profile.userId, theme: profile.preferenceTheme } }));
  const matched = rows.filter((row) => matches(row.snake, request.filters));
  for (const row of matched) {
    await db.orm.platform.UserProfile.where((item) => item.userId.eq(String(row.raw.userId))).update({
      preferenceTheme: String(request.payload.theme ?? row.raw.preferenceTheme),
    });
  }
  return { data: matched.map((row) => row.snake), error: null };
}

export async function runOperation(actorId: string | null, request: DirectoryRequest) {
  try {
    if (request.table === "person_preferences") return preferences(request);
    const spec = tables[request.table];
    if (!spec) return { data: request.one ? null : [], error: null };
    const tenantId = await tenantFor(actorId);
    if (spec.tenant && !tenantId)
      return {
        data: request.one ? null : request.action === "update" ? [] : [],
        error: request.action === "select" ? null : { message: "not_allowed", code: "42501" },
      };
    if (request.action === "select")
      return finish(
        (await load(spec, tenantId)).map((row) => row.snake),
        request,
      );
    if (!actorId) return { data: null, error: { message: "not_allowed", code: "42501" } };
    const model = collection(spec);
    if (request.action === "insert") {
      const payloads = Array.isArray(request.payload) ? request.payload : request.payload ? [request.payload] : [];
      const created: Row[] = [];
      for (const payload of payloads) {
        const data = toWrite(payload, spec.fields);
        if (spec.tenant && tenantId && data.tenantId == null) data.tenantId = tenantId;
        created.push(toSnake(await model.create(data), spec.fields));
      }
      return { data: Array.isArray(request.payload) ? created : (created[0] ?? null), error: null };
    }
    const loaded = await load(spec, tenantId);
    const matched = loaded.filter((row) => matches(row.snake, request.filters));
    if (request.action === "delete") {
      for (const row of matched) {
        const key = identity(row.raw, spec.fields);
        if (!key) continue;
        await model.where((item) => (item[key.field] as { eq: (value: unknown) => unknown }).eq(key.value)).delete();
      }
      return { data: null, error: null };
    }
    const payload = request.payload && !Array.isArray(request.payload) ? toWrite(request.payload, spec.fields) : {};
    for (const row of matched) {
      const key = identity(row.raw, spec.fields);
      if (!key) continue;
      await model.where((item) => (item[key.field] as { eq: (value: unknown) => unknown }).eq(key.value)).update(payload);
    }
    return { data: matched.map((row) => ({ ...row.snake, ...toSnake(payload, spec.fields) })), error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Query failed";
    const code = /unique|duplicate/i.test(message) ? "23505" : undefined;
    return { data: null, error: { message, code } };
  }
}

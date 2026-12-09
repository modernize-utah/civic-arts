import { randomUUID } from "node:crypto";
import { createAdapterFactory } from "@better-auth/core/db/adapter";
import type { AdapterFactoryCustomizeAdapterCreator, DBTransactionAdapter, JoinConfig, Where } from "@better-auth/core/db/adapter";
import { getDb } from "@mc/db";
import { and, not, or } from "@prisma/orm-postgres/orm-client";

type Condition = Parameters<typeof and>[0];

/**
 * Better Auth's Prisma adapter calls Prisma Client delegates (`prisma.user`).
 * The shared database is Prisma 8, where those rows live at `db.orm.auth`.
 */
type Row = Record<string, unknown>;

type AuthCollection = {
  where(filter: (row: Row) => unknown): AuthCollection;
  select(...fields: string[]): AuthCollection;
  include(relation: string, narrow?: (related: { limit: (count: number) => unknown }) => unknown): AuthCollection;
  orderBy(order: (row: Row) => unknown): AuthCollection;
  limit(count: number): AuthCollection;
  offset(count: number): AuthCollection;
  first(): Promise<Row | null>;
  all(): Promise<Row[]>;
  create(data: Row): Promise<Row>;
  update(data: Row): Promise<Row | null>;
  updateAndCount(data: Row): Promise<number>;
  delete(): Promise<Row | null>;
  deleteAndCount(): Promise<number>;
  aggregate(build: (aggregate: { count: () => unknown }) => Record<string, unknown>): Promise<Record<string, unknown>>;
};

type AuthDatabase = {
  orm: { auth: Record<string, AuthCollection> };
  transaction<T>(run: (tx: AuthDatabase) => Promise<T>): Promise<T>;
};

const modelNames: Record<string, string> = {
  user: "User",
  session: "Session",
  account: "Account",
  verification: "Verification",
  ratelimit: "RateLimit",
};

function database(): AuthDatabase {
  return getDb() as unknown as AuthDatabase;
}

function collection(client: AuthDatabase, model: string) {
  const name = modelNames[model] ?? modelNames[model.toLowerCase()] ?? model;
  const found = client.orm.auth[name];
  if (!found) throw new Error(`The auth namespace has no model ${model}.`);
  return found;
}

function likePattern(value: string, edge: "contains" | "starts_with" | "ends_with") {
  const escaped = value.replace(/[\\%_]/g, (char) => `\\${char}`);
  if (edge === "starts_with") return `${escaped}%`;
  if (edge === "ends_with") return `%${escaped}`;
  return `%${escaped}%`;
}

function condition(value: unknown) {
  return value as Condition;
}

function predicate(row: Row, clause: Where, fieldName: string): Condition {
  const field = row[fieldName] as {
    eq: (value: unknown) => unknown;
    neq: (value: unknown) => unknown;
    in: (value: unknown[]) => unknown;
    isNull: () => unknown;
    isNotNull: () => unknown;
    like: (value: string) => unknown;
    ilike: (value: string) => unknown;
    gt: (value: unknown) => unknown;
    gte: (value: unknown) => unknown;
    lt: (value: unknown) => unknown;
    lte: (value: unknown) => unknown;
  };
  const value = clause.value;
  const operator = clause.operator ?? "eq";
  const insensitive = clause.mode === "insensitive";
  if (operator === "eq" && value === null) return condition(field.isNull());
  if (operator === "ne" && value === null) return condition(field.isNotNull());
  if (operator === "in" || operator === "not_in") {
    const values = Array.isArray(value) ? value.filter((item) => item != null) : [];
    if (values.length === 0) {
      return operator === "in" ? and(condition(field.isNull()), condition(field.isNotNull())) : or(condition(field.isNull()), condition(field.isNotNull()));
    }
    const membership = condition(field.in(values));
    return operator === "not_in" ? not(membership) : membership;
  }
  if (operator === "contains" || operator === "starts_with" || operator === "ends_with") {
    const pattern = likePattern(String(value), operator);
    return condition(insensitive ? field.ilike(pattern) : field.like(pattern));
  }
  if (operator === "ne") return condition(field.neq(value));
  if (operator === "gt") return condition(field.gt(value));
  if (operator === "gte") return condition(field.gte(value));
  if (operator === "lt") return condition(field.lt(value));
  if (operator === "lte") return condition(field.lte(value));
  return condition(field.eq(value));
}

function applyWhere(
  query: AuthCollection,
  where: Where[] | undefined,
  names: (clause: Where) => string,
) {
  if (!where?.length) return query;
  const ands = where.filter((clause) => clause.connector !== "OR");
  const ors = where.filter((clause) => clause.connector === "OR");
  let next = query;
  if (ands.length === 1) {
    const clause = ands[0];
    if (clause) next = next.where((row) => predicate(row, clause, names(clause)));
  } else if (ands.length > 1) {
    next = next.where((row) => and(...ands.map((clause) => predicate(row, clause, names(clause)))));
  }
  if (ors.length === 1) {
    const clause = ors[0];
    if (clause) next = next.where((row) => predicate(row, clause, names(clause)));
  } else if (ors.length > 1) {
    next = next.where((row) => or(...ors.map((clause) => predicate(row, clause, names(clause)))));
  }
  return next;
}

function valuesOf(input: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const arrayFieldsByModel: Record<string, string[]> = {
  oauthaccesstoken: ["resources", "requestedUserInfoClaims", "scopes"],
  oauthrefreshtoken: ["resources", "requestedUserInfoClaims", "scopes"],
  oauthconsent: ["resources", "requestedUserInfoClaims", "scopes"],
  oauthclient: ["contacts", "redirectUris", "grantTypes", "responseTypes", "postLogoutRedirectUris", "scopes", "clientCredentialsScopes"],
};

function withDatabaseIds(model: string, data: Record<string, unknown>) {
  const next = { ...data };
  if (model.toLowerCase() !== "ratelimit") {
    const id = next.id;
    if (typeof id === "string" && !uuidPattern.test(id)) next.id = randomUUID();
  }
  for (const field of arrayFieldsByModel[model.toLowerCase()] ?? []) {
    if (next[field] == null) next[field] = [];
  }
  return next;
}

function withJoin(query: AuthCollection, join: JoinConfig | undefined) {
  if (!join) return query;
  let next = query;
  for (const [name, attr] of Object.entries(join)) {
    const relation = attr.modelKey ?? name;
    next =
      attr.relation === "one-to-one"
        ? next.include(relation)
        : next.include(relation, (related) => related.limit(attr.limit ?? 100));
  }
  return next;
}

function createAuthAdapter(client: () => AuthDatabase, inTransaction = false) {
  return ({
    getFieldName,
  }: {
    getFieldName: (input: { model: string; field: string }) => string;
  }) => {
    const fieldName = (model: string, field: string) => getFieldName({ model, field });
    const filtered = (model: string, modelKey: string, where: Where[] | undefined) =>
      applyWhere(collection(client(), model), where, (clause) => fieldName(modelKey, clause.field));

    const requireFilter = (model: string, modelKey: string, where: Where[] | undefined) => {
      if (!where?.length) throw new Error(`A ${model} write needs a filter.`);
      return filtered(model, modelKey, where);
    };

    return {
      async create({
        model,
        data,
        select,
      }: {
        model: string;
        data: Record<string, unknown>;
        select?: string[];
      }) {
        const query = select?.length ? collection(client(), model).select(...select) : collection(client(), model);
        return query.create(withDatabaseIds(model, valuesOf(data)));
      },
      async findOne({
        model,
        modelKey = model,
        where,
        select,
        join,
      }: {
        model: string;
        modelKey?: string;
        where: Where[];
        select?: string[];
        join?: JoinConfig;
      }) {
        let query = filtered(model, modelKey, where);
        if (select?.length && !join) query = query.select(...select.map((field) => fieldName(modelKey, field)));
        return withJoin(query, join).first();
      },
      async findMany({
        model,
        modelKey = model,
        where,
        limit,
        select,
        offset,
        sortBy,
        join,
      }: {
        model: string;
        modelKey?: string;
        where?: Where[];
        limit?: number;
        select?: string[];
        offset?: number;
        sortBy?: { field: string; direction: "asc" | "desc" };
        join?: JoinConfig;
      }) {
        let query = filtered(model, modelKey, where);
        if (select?.length && !join) query = query.select(...select.map((field) => fieldName(modelKey, field)));
        query = withJoin(query, join);
        if (sortBy?.field) {
          const field = fieldName(modelKey, sortBy.field);
          query = query.orderBy((row) => {
            const column = row[field] as { asc: () => unknown; desc: () => unknown };
            return sortBy.direction === "desc" ? column.desc() : column.asc();
          });
        }
        const rows = await query.limit(limit || 100).offset(offset || 0).all();
        return rows;
      },
      async count({ model, modelKey = model, where }: { model: string; modelKey?: string; where?: Where[] }) {
        const totals = await filtered(model, modelKey, where).aggregate((aggregate) => ({ total: aggregate.count() }));
        return Number(totals.total ?? 0);
      },
      async update({
        model,
        modelKey = model,
        where,
        update,
      }: {
        model: string;
        modelKey?: string;
        where: Where[];
        update: Record<string, unknown>;
      }) {
        return requireFilter(model, modelKey, where).update(valuesOf(update));
      },
      async updateMany({
        model,
        modelKey = model,
        where,
        update,
      }: {
        model: string;
        modelKey?: string;
        where: Where[];
        update: Record<string, unknown>;
      }) {
        return requireFilter(model, modelKey, where).updateAndCount(valuesOf(update));
      },
      async delete({ model, modelKey = model, where }: { model: string; modelKey?: string; where: Where[] }) {
        await requireFilter(model, modelKey, where).delete();
      },
      async deleteMany({ model, modelKey = model, where }: { model: string; modelKey?: string; where: Where[] }) {
        return requireFilter(model, modelKey, where).deleteAndCount();
      },
      async consumeOne({ model, modelKey = model, where }: { model: string; modelKey?: string; where: Where[] }) {
        const claim = async (tx: AuthDatabase) => {
          const row = await applyWhere(collection(tx, model), where, (clause) => fieldName(modelKey, clause.field)).first();
          if (!row) return null;
          await collection(tx, model)
            .where((candidate) => {
              const id = candidate.id as { eq: (value: unknown) => unknown };
              return id.eq(row.id);
            })
            .delete();
          return row;
        };
        return inTransaction ? claim(client()) : client().transaction(claim);
      },
      async incrementOne({
        model,
        modelKey = model,
        where,
        increment,
        set,
      }: {
        model: string;
        modelKey?: string;
        where: Where[];
        increment: Record<string, number>;
        set?: Record<string, unknown>;
      }) {
        const change = async (tx: AuthDatabase) => {
          const row = await applyWhere(collection(tx, model), where, (clause) => fieldName(modelKey, clause.field)).first();
          if (!row) return null;
          const data = valuesOf(set ?? {});
          for (const [field, delta] of Object.entries(increment)) {
            data[field] = Number(row[field] ?? 0) + delta;
          }
          return collection(tx, model)
            .where((candidate) => {
              const id = candidate.id as { eq: (value: unknown) => unknown };
              return id.eq(row.id);
            })
            .update(data);
        };
        return inTransaction ? change(client()) : client().transaction(change);
      },
    };
  };
}

export function authNamespaceAdapter() {
  let options: Parameters<ReturnType<typeof createAdapterFactory>>[0] | undefined;
  const open = (client: () => AuthDatabase, inTransaction = false) =>
    createAuthAdapter(client, inTransaction) as AdapterFactoryCustomizeAdapterCreator;
  const config = {
    adapterId: "mc-auth",
    adapterName: "Master Community Auth",
    supportsUUIDs: true,
    supportsJSON: true,
    supportsArrays: true,
    supportsDates: true,
    transaction: <R>(callback: (trx: DBTransactionAdapter) => Promise<R>) =>
      database().transaction((tx) =>
        callback(
          createAdapterFactory({
            config: { ...config, transaction: false },
            adapter: open(() => tx, true),
          })(options!) as DBTransactionAdapter,
        ),
      ),
  };
  const factory = createAdapterFactory({
    config,
    adapter: open(database),
  });
  return (next: NonNullable<typeof options>) => {
    options = next;
    return factory(next);
  };
}

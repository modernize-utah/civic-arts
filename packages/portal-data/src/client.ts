import { put } from "@vercel/blob";
import { readSession } from "@mc/auth";
import { cookies } from "next/headers";
import { cache } from "react";
import { prisma } from "./prisma";


type Row = Record<string, unknown>;

class Query {
  private filters: { field: string; op: string; value: unknown }[] = [];
  private ordering: { field: string; direction: "asc" | "desc" }[] = [];
  private take?: number;
  private action: "select" | "insert" | "update" | "delete" = "select";
  private payload: Row | Row[] | null = null;
  private one = false;

  constructor(private table: string) {}

  select() {
    this.action = "select";
    return this;
  }
  insert(payload: Row | Row[]) {
    this.action = "insert";
    this.payload = payload;
    return this;
  }
  update(payload: Row) {
    this.action = "update";
    this.payload = payload;
    return this;
  }
  upsert(payload: Row) {
    return this.insert(payload);
  }
  delete() {
    this.action = "delete";
    return this;
  }
  eq(field: string, value: unknown) {
    this.filters.push({ field, op: "eq", value });
    return this;
  }
  neq(field: string, value: unknown) {
    this.filters.push({ field, op: "neq", value });
    return this;
  }
  in(field: string, value: unknown) {
    this.filters.push({ field, op: "in", value });
    return this;
  }
  is(field: string, value: unknown) {
    this.filters.push({ field, op: "is", value });
    return this;
  }
  gte(field: string, value: unknown) {
    this.filters.push({ field, op: "gte", value });
    return this;
  }
  lte(field: string, value: unknown) {
    this.filters.push({ field, op: "lte", value });
    return this;
  }
  gt(field: string, value: unknown) {
    this.filters.push({ field, op: "gt", value });
    return this;
  }
  lt(field: string, value: unknown) {
    this.filters.push({ field, op: "lt", value });
    return this;
  }
  like(field: string, value: unknown) {
    this.filters.push({ field, op: "contains", value });
    return this;
  }
  ilike(field: string, value: unknown) {
    this.filters.push({ field, op: "contains", value });
    return this;
  }
  or() {
    return this;
  }
  order(field: string, options?: { ascending?: boolean }) {
    this.ordering.push({ field, direction: options?.ascending === false ? "desc" : "asc" });
    return this;
  }
  limit(count: number) {
    this.take = count;
    return this;
  }
  range() {
    return this;
  }
  maybeSingle() {
    this.one = true;
    this.take = 1;
    return this;
  }
  single() {
    return this.maybeSingle();
  }
  then(resolve: (value: { data: any; error: { message: string } | null }) => any, reject?: (reason: unknown) => any) {
    return this.run().then(resolve, reject);
  }

  private where() {
    const where: Record<string, unknown> = {};
    for (const filter of this.filters) {
      if (filter.op === "eq" || filter.op === "is") where[filter.field] = filter.value;
      else if (filter.op === "in") where[filter.field] = { in: filter.value };
      else if (filter.op === "neq") where[filter.field] = { not: filter.value };
      else if (filter.op === "contains") where[filter.field] = { contains: String(filter.value).replace(/%/g, "") };
      else where[filter.field] = { [filter.op]: filter.value };
    }
    return where;
  }

  private model() {
    return (prisma as unknown as Record<string, {
      findMany: (args: unknown) => Promise<Row[]>;
      create: (args: unknown) => Promise<Row>;
      updateMany: (args: unknown) => Promise<unknown>;
      deleteMany: (args: unknown) => Promise<unknown>;
    }>)[this.table];
  }

  private async run(): Promise<{ data: unknown; error: { message: string } | null }> {
    const model = this.model();
    if (!model) return { data: this.one ? null : [], error: null };
    try {
      if (this.action === "select") {
        const rows = await model.findMany({
          where: this.where(),
          orderBy: this.ordering.map((item) => ({ [item.field]: item.direction })),
          take: this.take,
        });
        return { data: this.one ? (rows[0] ?? null) : rows, error: null };
      }
      if (this.action === "insert") {
        const data = await model.create({ data: this.payload });
        return { data, error: null };
      }
      if (this.action === "update") {
        await model.updateMany({ where: this.where(), data: this.payload });
        return { data: this.payload, error: null };
      }
      await model.deleteMany({ where: this.where() });
      return { data: null, error: null };
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : "Query failed" } };
    }
  }
}

async function currentSession() {
  const jar = await cookies();
  return readSession({
    issuer: process.env.AUTH_ISSUER ?? "http://localhost:3002",
    clientId: process.env.AUTH_CLIENT_ID ?? "portal",
    cookieHeader: jar.getAll().map((cookie) => `${cookie.name}=${cookie.value}`).join("; "),
  });
}

export const getAccess = cache(async (): Promise<any> => {
  const session = await currentSession();
  if (!session) return null;
  const person = await prisma.people.findFirst({
    where: { OR: [{ auth_user_id: session.sub }, { email: session.email }] },
  });
  if (!person) return null;
  if (!person.auth_user_id) {
    await prisma.people.update({ where: { id: person.id }, data: { auth_user_id: session.sub } });
  }
  const membershipRows = await prisma.memberships.findMany({ where: { person_id: person.id } });
  const orgIds = membershipRows.map((row) => row.organization_id);
  const roleIds = membershipRows.map((row) => row.role_id);
  const [orgs, roles] = await Promise.all([
    prisma.organizations.findMany({ where: { id: { in: orgIds } } }),
    prisma.roles.findMany({ where: { id: { in: roleIds } } }),
  ]);
  const memberships = membershipRows.map((row) => {
    const org = orgs.find((item) => item.id === row.organization_id);
    const role = roles.find((item) => item.id === row.role_id);
    return { organization: org?.name ?? "", short_name: org?.short_name ?? "", role: role?.name ?? "" };
  });
  const isAdmin = memberships.some((item) => item.role === "Administrator");
  return {
    person_id: person.id,
    display_name: person.display_name,
    email: person.email,
    is_admin: isAdmin,
    reads_all_orgs: isAdmin,
    sees_reports: true,
    sees_finance: isAdmin,
    sees_combined: isAdmin,
    sees_onboarding: isAdmin,
    sees_checkins: true,
    sees_annual: true,
    sees_staff_review: isAdmin,
    sees_board: isAdmin,
    viewing: null,
    memberships,
  };
});

const rpcHandlers: Record<string, (args: Row) => Promise<unknown>> = {
  async my_access() {
    return getAccess();
  },
};

function storage(bucket: string) {
  return {
    async createSignedUrl(path: string) {
      return { data: { signedUrl: path }, error: null };
    },
    async createSignedUrls(paths: string[]) {
      return { data: paths.map((path) => ({ path, signedUrl: path })), error: null };
    },
    async createSignedUploadUrl(path: string) {
      return { data: { path, token: "blob", signedUrl: path }, error: null };
    },
    async upload(path: string, body: Blob | Buffer, options?: { contentType?: string }) {
      if (!process.env.BLOB_READ_WRITE_TOKEN) return { data: { pathname: path }, error: null };
      const blob = await put(`${bucket}/${path}`, body, { access: "public", contentType: options?.contentType });
      return { data: blob, error: null };
    },
    async uploadToSignedUrl(path: string, _token: string, body: Blob | Buffer, options?: { contentType?: string }) {
      return this.upload(path, body, options);
    },
    async remove(paths: string[]) {
      return { data: paths, error: null };
    },
    async download() {
      return { data: null, error: { message: "Download the blob from its URL." } };
    },
  };
}

function channel() {
  const stub = {
    on() {
      return stub;
    },
    subscribe() {
      return stub;
    },
    unsubscribe() {
      return stub;
    },
    track() {
      return Promise.resolve();
    },
  };
  return stub;
}

const client = {
  from(table: string) {
    return new Query(table);
  },
  async rpc(name: string, args: Row = {}) {
    const handler = rpcHandlers[name];
    if (!handler) return { data: [], error: null };
    try {
      return { data: await handler(args), error: null };
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : "Request failed" } };
    }
  },
  storage: { from: storage },
  channel,
};

export function createClient(..._args: unknown[]): any {
  return client;
}

export async function ensurePerson(input: { subject: string; email: string; name: string }) {
  const existing = await prisma.people.findFirst({
    where: { OR: [{ auth_user_id: input.subject }, { email: input.email }] },
  });
  if (existing) {
    if (existing.auth_user_id !== input.subject) {
      return prisma.people.update({ where: { id: existing.id }, data: { auth_user_id: input.subject } });
    }
    return existing;
  }
  return prisma.people.create({
    data: { auth_user_id: input.subject, email: input.email, display_name: input.name || input.email },
  });
}

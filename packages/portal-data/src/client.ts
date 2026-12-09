import { put } from "@vercel/blob";
import { readSession } from "@mc/auth";
import { cookies } from "next/headers";
import { cache } from "react";
import { DirectoryError, callDirectoryRpc, ensureDirectoryPerson, isDirectoryTable, loadAccess, runDirectory } from "./directory";
import { isOperationTable, runOperation } from "./operations";
import { callProcedure } from "./procedures";
import { ProcedureError } from "./procedure-context";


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

  private async run(): Promise<{ data: unknown; error: { message: string; code?: string } | null }> {
    const request = {
      table: this.table,
      action: this.action,
      filters: this.filters,
      ordering: this.ordering,
      take: this.take,
      one: this.one,
      payload: this.payload,
    };
    const actor = await actorId();
    if (isDirectoryTable(this.table)) return runDirectory(actor, request);
    if (isOperationTable(this.table)) return runOperation(actor, request);
    return { data: this.one ? null : [], error: null };
  }
}

async function actorId() {
  const session = await currentSession();
  return session?.sub ?? null;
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
  return loadAccess(session.sub);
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
    try {
      const actor = await actorId();
      const directory = await callDirectoryRpc(actor, name, args);
      if (directory !== undefined) return { data: directory, error: null };
      const procedure = await callProcedure(actor, name, args);
      if (procedure !== undefined) return { data: procedure, error: null };
      if (name !== "my_access") return { data: null, error: { message: "unknown_procedure", code: "P0001" } };
    } catch (error) {
      if (error instanceof DirectoryError || error instanceof ProcedureError || name !== "my_access") {
        return {
          data: null,
          error: {
            message: error instanceof Error ? error.message : "Request failed",
            code: error instanceof DirectoryError || error instanceof ProcedureError ? error.code : undefined,
          },
        };
      }
    }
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
  return ensureDirectoryPerson(input);
}

import { getDb, ormByName } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import pg from "pg";

type Row = Record<string, unknown>;
type Orm = Record<string, Record<string, Collection>>;
type Collection = {
  all(): Promise<Row[]>;
  where(filter: (row: FilterRow) => unknown): Collection;
  update(data: Row): Promise<Row | null>;
  delete(): Promise<Row | null>;
  create(data: Row): Promise<Row>;
  first(): Promise<Row | null>;
};
type FilterRow = Record<string, { eq(value: unknown): any; isNull(): any }>;
type Where = Record<string, unknown> | undefined;
type Args = {
  where?: Where;
  data?: Row | Row[];
  include?: Record<string, unknown>;
  select?: Record<string, unknown>;
  orderBy?: Record<string, "asc" | "desc"> | Record<string, "asc" | "desc">[];
  take?: number;
  skip?: number;
  by?: string[];
  _count?: { _all?: boolean } | boolean;
  _sum?: Record<string, boolean>;
  skipDuplicates?: boolean;
  create?: Row;
  update?: Row;
};

const models: Record<string, [string, string]> = {
  user: ["auth", "User"],
  refreshToken: ["auth", "RefreshToken"],
  passwordResetCode: ["auth", "PasswordResetCode"],
  rateLimit: ["auth", "RateLimit"],
  permission: ["platform", "Permission"],
  userProfile: ["platform", "UserProfile"],
  tenant: ["platform", "Tenant"],
  tenantMembership: ["platform", "TenantMembership"],
  role: ["platform", "Role"],
  rolePermission: ["platform", "RolePermission"],
  organization: ["platform", "Organization"],
  organizationMembership: ["platform", "OrganizationMembership"],
  invitation: ["platform", "Invitation"],
  theme: ["platform", "Theme"],
  tag: ["timetrack", "Tag"],
  taskCategory: ["timetrack", "TaskCategory"],
  project: ["timetrack", "Project"],
  projectEditor: ["timetrack", "ProjectEditor"],
  userTimeEntry: ["timetrack", "UserTimeEntry"],
  userTimeEntryTag: ["timetrack", "UserTimeEntryTag"],
  collectiveTimeEntry: ["timetrack", "CollectiveTimeEntry"],
  collectiveTimeEntryTag: ["timetrack", "CollectiveTimeEntryTag"],
  hourlyRate: ["timetrack", "HourlyRate"],
  feedback: ["timetrack", "Feedback"],
  feedbackAction: ["timetrack", "FeedbackAction"],
  tenantApiKey: ["timetrack", "TenantApiKey"],
  platformApiKey: ["timetrack", "PlatformApiKey"],
  memberConnection: ["timetrack", "MemberConnection"],
  report: ["timetrack", "Report"],
  emailTemplate: ["timetrack", "EmailTemplate"],
  reportTemplate: ["timetrack", "ReportTemplate"],
  guest: ["timetrack", "Guest"],
  accessRequest: ["timetrack", "AccessRequest"],
  volunteerNeed: ["timetrack", "VolunteerNeed"],
  volunteerSignup: ["timetrack", "VolunteerSignup"],
};

type Relation = { model: string; many: boolean; fk: string; side: "parent" | "child" };

function rel(model: string, many: boolean, fk: string, side: Relation["side"]): Relation {
  return { model, many, fk, side };
}

const relations: Record<string, Record<string, Relation>> = {
  user: {
    profile: rel("userProfile", false, "userId", "child"),
    tenantMemberships: rel("tenantMembership", true, "userId", "child"),
  },
  tenant: {
    theme: rel("theme", false, "themeId", "parent"),
    hourlyRates: rel("hourlyRate", true, "tenantId", "child"),
    memberships: rel("tenantMembership", true, "tenantId", "child"),
    organizations: rel("organization", true, "tenantId", "child"),
  },
  tenantMembership: {
    role: rel("role", false, "roleId", "parent"),
    user: rel("user", false, "userId", "parent"),
    tenant: rel("tenant", false, "tenantId", "parent"),
    primaryOrganization: rel("organization", false, "primaryOrganizationId", "parent"),
  },
  organizationMembership: {
    organization: rel("organization", false, "organizationId", "parent"),
    user: rel("user", false, "userId", "parent"),
    role: rel("role", false, "roleId", "parent"),
  },
  invitation: {
    role: rel("role", false, "roleId", "parent"),
    tenant: rel("tenant", false, "tenantId", "parent"),
    organization: rel("organization", false, "organizationId", "parent"),
  },
  role: {
    permissions: rel("rolePermission", true, "roleId", "child"),
  },
  refreshToken: {
    user: rel("user", false, "userId", "parent"),
  },
  project: {
    editors: rel("projectEditor", true, "projectId", "child"),
    organization: rel("organization", false, "organizationId", "parent"),
    owner: rel("user", false, "ownerUserId", "parent"),
  },
  userTimeEntry: {
    tags: rel("userTimeEntryTag", true, "userTimeEntryId", "child"),
    user: rel("user", false, "userId", "parent"),
    enteredBy: rel("user", false, "enteredByUserId", "parent"),
    organization: rel("organization", false, "organizationId", "parent"),
    tenant: rel("tenant", false, "tenantId", "parent"),
    project: rel("project", false, "projectId", "parent"),
    taskCategory: rel("taskCategory", false, "taskCategoryId", "parent"),
    rate: rel("hourlyRate", false, "hourlyRateId", "parent"),
  },
  userTimeEntryTag: {
    tag: rel("tag", false, "tagId", "parent"),
  },
  collectiveTimeEntry: {
    tags: rel("collectiveTimeEntryTag", true, "collectiveTimeEntryId", "child"),
    organization: rel("organization", false, "organizationId", "parent"),
    tenant: rel("tenant", false, "tenantId", "parent"),
    project: rel("project", false, "projectId", "parent"),
    taskCategory: rel("taskCategory", false, "taskCategoryId", "parent"),
    rate: rel("hourlyRate", false, "hourlyRateId", "parent"),
    recordedBy: rel("user", false, "recordedByUserId", "parent"),
  },
  collectiveTimeEntryTag: {
    tag: rel("tag", false, "tagId", "parent"),
  },
  feedback: {
    actions: rel("feedbackAction", true, "feedbackId", "child"),
    user: rel("user", false, "userId", "parent"),
    tenant: rel("tenant", false, "tenantId", "parent"),
  },
  feedbackAction: {
    takenBy: rel("user", false, "takenByUserId", "parent"),
  },
  memberConnection: {
    userA: rel("user", false, "userAId", "parent"),
    userB: rel("user", false, "userBId", "parent"),
  },
  accessRequest: {
    user: rel("user", false, "userId", "parent"),
    guest: rel("guest", false, "guestId", "parent"),
    requestedRole: rel("role", false, "requestedRoleId", "parent"),
    tenant: rel("tenant", false, "tenantId", "parent"),
  },
  volunteerNeed: {
    Tenant: rel("tenant", false, "tenantId", "parent"),
    User: rel("user", false, "createdByUserId", "parent"),
    Project: rel("project", false, "projectId", "parent"),
    TaskCategory: rel("taskCategory", false, "taskCategoryId", "parent"),
    organization: rel("organization", false, "organizationId", "parent"),
  },
  volunteerSignup: {
    User: rel("user", false, "userId", "parent"),
    Guest: rel("guest", false, "guestId", "parent"),
    VolunteerNeed: rel("volunteerNeed", false, "volunteerNeedId", "parent"),
    user: rel("user", false, "userId", "parent"),
  },
};

const dropped: Record<string, string[]> = {
  user: ["passwordHash", "externalId"],
  tenant: ["externalId", "portalClientId", "portalClientSecretEnc", "portalApiTokenEnc", "portalWebhookSecretEnc", "portalLastPulledAt"],
};

const rename: Record<string, Record<string, string>> = {
  rolePermission: { permission: "permissionKey" },
  emailTemplate: { for: "purpose" },
};

const decimals = new Set(["perHourRate", "hourlyRate", "inKindValue", "professionalBillingRate"]);

const compounds: Record<string, string[]> = {
  userId_tenantId: ["userId", "tenantId"],
  userId_organizationId: ["userId", "organizationId"],
  tenantId_for: ["tenantId", "for"],
};

const operators = new Set(["in", "not", "notIn", "gt", "gte", "lt", "lte", "contains", "startsWith", "endsWith", "equals", "mode"]);

function collection(orm: Orm, model: string) {
  const target = models[model];
  if (!target) throw new Error(`Time Track has no shared model for ${model}.`);
  const found = orm[target[0]]?.[target[1]];
  if (!found) throw new Error(`Shared database has no ${target[0]}.${target[1]}.`);
  return found;
}

function same(left: unknown, right: unknown, insensitive = false) {
  if (left instanceof Date || right instanceof Date) {
    const l = timeOf(left);
    const r = timeOf(right);
    if (l != null && r != null) return l === r;
  }
  if (insensitive) return String(left ?? "").toLowerCase() === String(right ?? "").toLowerCase();
  if (typeof left === "boolean" || typeof right === "boolean") return Boolean(left) === Boolean(right);
  if (left == null || right == null) return left == null && right == null;
  return String(left) === String(right);
}

function timeOf(value: unknown) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const parsed = Date.parse(value.length === 10 ? `${value}T00:00:00.000Z` : value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

function coerceRead(value: unknown) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}(T|$)/.test(value)) {
    const parsed = new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return value;
}

function present(model: string, row: Row): Row {
  const out: Row = {};
  for (const [key, value] of Object.entries(row)) out[key] = coerceRead(value);
  if (model === "user") {
    out.externalId = out.id;
    out.passwordHash = null;
    if (out.username == null) out.username = "";
  }
  if (model === "rolePermission") out.permission = out.permissionKey;
  if (model === "emailTemplate") out.for = out.purpose;
  return out;
}

function rank(value: unknown) {
  const time = timeOf(value);
  if (time != null && (value instanceof Date || (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)))) return time;
  if (typeof value === "number") return value;
  if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return String(value ?? "");
}

function isOperator(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !(value instanceof Date) && !Array.isArray(value) && Object.keys(value as object).some((key) => operators.has(key));
}

function valueMatches(actual: unknown, expected: unknown): boolean {
  if (!isOperator(expected)) return same(actual, expected);
  const insensitive = expected.mode === "insensitive";
  if ("equals" in expected && !same(actual, expected.equals, insensitive)) return false;
  if ("in" in expected) {
    const list = Array.isArray(expected.in) ? expected.in : [];
    if (!list.some((item) => same(actual, item, insensitive))) return false;
  }
  if ("notIn" in expected && Array.isArray(expected.notIn) && expected.notIn.some((item) => same(actual, item, insensitive))) return false;
  if ("not" in expected) {
    const inner = expected.not !== null && typeof expected.not === "object" && !(expected.not instanceof Date)
      ? valueMatches(actual, expected.not)
      : same(actual, expected.not, insensitive);
    if (inner) return false;
  }
  if ("contains" in expected) {
    const text = insensitive ? String(actual ?? "").toLowerCase() : String(actual ?? "");
    const needle = insensitive ? String(expected.contains ?? "").toLowerCase() : String(expected.contains ?? "");
    if (!text.includes(needle)) return false;
  }
  if ("startsWith" in expected) {
    const text = insensitive ? String(actual ?? "").toLowerCase() : String(actual ?? "");
    const prefix = insensitive ? String(expected.startsWith ?? "").toLowerCase() : String(expected.startsWith ?? "");
    if (!text.startsWith(prefix)) return false;
  }
  const left = rank(actual);
  if ("gt" in expected && expected.gt != null && !(left > rank(expected.gt))) return false;
  if ("gte" in expected && expected.gte != null && !(left >= rank(expected.gte))) return false;
  if ("lt" in expected && expected.lt != null && !(left < rank(expected.lt))) return false;
  if ("lte" in expected && expected.lte != null && !(left <= rank(expected.lte))) return false;
  return true;
}

function expand(where: Where): Where {
  if (!where) return where;
  const out: Row = { ...where };
  for (const [key, fields] of Object.entries(compounds)) {
    const value = out[key];
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    for (const field of fields) out[field] = (value as Row)[field];
    delete out[key];
  }
  return out;
}

class Reader {
  private cache = new Map<string, Promise<Row[]>>();

  constructor(private orm: Orm) {}

  load(model: string) {
    let pending = this.cache.get(model);
    if (!pending) {
      pending = collection(this.orm, model).all().then((rows) => rows.map((row) => present(model, row)));
      this.cache.set(model, pending);
    }
    return pending;
  }

  async related(relation: Relation, row: Row) {
    const rows = await this.load(relation.model);
    if (relation.side === "child") return rows.filter((item) => same(item[relation.fk], row.id));
    return rows.filter((item) => same(item.id, row[relation.fk]));
  }

  async matches(model: string, row: Row, where: Where): Promise<boolean> {
    const flat = expand(where);
    if (!flat) return true;
    if (flat.AND) {
      const parts = Array.isArray(flat.AND) ? flat.AND : [flat.AND];
      for (const part of parts) if (!(await this.matches(model, row, part as Where))) return false;
    }
    if (flat.OR) {
      const parts = Array.isArray(flat.OR) ? flat.OR : [flat.OR];
      let any = false;
      for (const part of parts) if (await this.matches(model, row, part as Where)) any = true;
      if (!any) return false;
    }
    if (flat.NOT) {
      const parts = Array.isArray(flat.NOT) ? flat.NOT : [flat.NOT];
      for (const part of parts) if (await this.matches(model, row, part as Where)) return false;
    }
    for (const [key, expected] of Object.entries(flat)) {
      if (key === "AND" || key === "OR" || key === "NOT" || expected === undefined) continue;
      const relation = relations[model]?.[key];
      if (relation) {
        if (!(await this.relationMatches(relation, row, expected))) return false;
        continue;
      }
      if (!valueMatches(row[key], expected)) return false;
    }
    return true;
  }

  async relationMatches(relation: Relation, row: Row, expected: unknown) {
    const related = await this.related(relation, row);
    if (expected && typeof expected === "object" && "some" in expected) {
      for (const item of related) if (await this.matches(relation.model, item, (expected as Row).some as Where)) return true;
      return false;
    }
    if (expected && typeof expected === "object" && "none" in expected) {
      for (const item of related) if (await this.matches(relation.model, item, (expected as Row).none as Where)) return false;
      return true;
    }
    const one = relation.many ? null : related[0];
    if (!one) return false;
    return this.matches(relation.model, one, expected as Where);
  }

  async filter(model: string, where: Where) {
    const rows = await this.load(model);
    const matched: Row[] = [];
    for (const row of rows) if (await this.matches(model, row, where)) matched.push(row);
    return matched;
  }
}

function relationSpecs(args: Args) {
  const specs: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(args.include ?? {})) specs[key] = value;
  for (const [key, value] of Object.entries(args.select ?? {})) {
    if (value && typeof value === "object") specs[key] = value;
  }
  return specs;
}

function project(row: Row, select: Record<string, unknown> | undefined): Row {
  if (!select) return row;
  const out: Row = {};
  for (const [key, value] of Object.entries(select)) {
    if (!value) continue;
    if (value === true) {
      out[key] = row[key];
      continue;
    }
    if (typeof value === "object" && value && "select" in value) {
      const child = row[key];
      const nested = (value as { select?: Record<string, unknown> }).select;
      out[key] = Array.isArray(child)
        ? child.map((item) => project(item as Row, nested))
        : child
          ? project(child as Row, nested)
          : null;
    }
  }
  return out;
}

function compare(left: unknown, right: unknown) {
  if (left == null && right == null) return 0;
  if (left == null) return 1;
  if (right == null) return -1;
  if (typeof left === "boolean" || typeof right === "boolean") return Number(left) - Number(right);
  if (typeof left === "number" && typeof right === "number") return left - right;
  const l = timeOf(left);
  const r = timeOf(right);
  if (l != null && r != null) return l - r;
  return String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: "base" });
}

function sortRows(rows: Row[], orderBy: Args["orderBy"]) {
  if (!orderBy) return rows;
  const orders = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...rows].sort((left, right) => {
    for (const order of orders) {
      const field = Object.keys(order)[0];
      if (!field) continue;
      const direction = order[field] === "desc" ? -1 : 1;
      const compared = compare(left[field], right[field]);
      if (compared !== 0) return compared * direction;
    }
    return 0;
  });
}

async function decorate(reader: Reader, model: string, rows: Row[], args: Args) {
  const specs = relationSpecs(args);
  const decorated: Row[] = [];
  for (const row of rows) {
    const next: Row = { ...row };
    for (const [key, spec] of Object.entries(specs)) {
      const relation = relations[model]?.[key];
      if (!relation) continue;
      const relArgs = (spec === true ? {} : spec) as Args;
      let related = await reader.related(relation, row);
      if (relArgs.where) {
        const narrowed: Row[] = [];
        for (const item of related) if (await reader.matches(relation.model, item, relArgs.where)) narrowed.push(item);
        related = narrowed;
      }
      related = sortRows(related, relArgs.orderBy);
      if (relArgs.skip) related = related.slice(relArgs.skip);
      if (relArgs.take != null) related = related.slice(0, relArgs.take);
      related = await decorate(reader, relation.model, related, relArgs);
      next[key] = relation.many ? related : (related[0] ?? null);
    }
    decorated.push(project(next, args.select));
  }
  return decorated;
}

function missing(action: string): never {
  const error = new Error(`No record found to ${action}.`) as Error & { code: string };
  error.code = "P2025";
  throw error;
}

function writeValue(field: string, value: unknown) {
  if (decimals.has(field) && typeof value === "number") return value.toFixed(2);
  return value;
}

function splitWrite(model: string, data: Row) {
  const scalar: Row = {};
  const nested: { relation: Relation; value: Row }[] = [];
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    if (dropped[model]?.includes(key)) continue;
    const field = rename[model]?.[key] ?? key;
    const relation = relations[model]?.[key];
    if (relation && value && typeof value === "object" && !(value instanceof Date) && !Array.isArray(value)) {
      const spec = value as Row;
      if (spec.connect && relation.side === "parent") scalar[relation.fk] = (spec.connect as Row).id;
      if (spec.create || spec.deleteMany) nested.push({ relation, value: spec });
      continue;
    }
    if (model === "rolePermission" && field === "id") continue;
    scalar[field] = writeValue(field, value);
  }
  return { scalar, nested };
}

function applyDefaults(model: string, scalar: Row) {
  if (model === "organization") {
    if (!scalar.shortName && scalar.name) scalar.shortName = String(scalar.name).slice(0, 80);
    if (!scalar.slug && scalar.name) {
      scalar.slug = String(scalar.name)
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80) || "organization";
    }
    if (!scalar.kind) scalar.kind = "group";
  }
  if (model === "user" && !scalar.name) scalar.name = String(scalar.email ?? "User");
  if (model === "organizationMembership" && !scalar.startsOn) scalar.startsOn = new Date().toISOString().slice(0, 10);
  return scalar;
}

function locator(model: string, row: Row) {
  if (model === "rolePermission") return (filter: FilterRow) => and(filter.roleId.eq(row.roleId), filter.permissionKey.eq(row.permissionKey));
  if (model === "projectEditor") return (filter: FilterRow) => and(filter.projectId.eq(row.projectId), filter.userId.eq(row.userId));
  if (model === "userTimeEntryTag") return (filter: FilterRow) => and(filter.userTimeEntryId.eq(row.userTimeEntryId), filter.tagId.eq(row.tagId));
  if (model === "collectiveTimeEntryTag") return (filter: FilterRow) => and(filter.collectiveTimeEntryId.eq(row.collectiveTimeEntryId), filter.tagId.eq(row.tagId));
  if (model === "rateLimit" || model === "permission") return (filter: FilterRow) => filter.key.eq(row.key);
  return (filter: FilterRow) => filter.id.eq(row.id);
}

function uniqueError(error: unknown) {
  const text = error instanceof Error ? error.message : String(error);
  return /unique|duplicate|23505/i.test(text);
}

let pool: pg.Pool | undefined;

function sqlPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  pool ??= new pg.Pool({ connectionString });
  return pool;
}

function statement(strings: TemplateStringsArray, values: unknown[]) {
  let text = "";
  const params: unknown[] = [];
  strings.forEach((part, index) => {
    text += part;
    if (index < values.length) {
      params.push(values[index]);
      text += `$${params.length}`;
    }
  });
  return { text, params };
}

function createClient(orm: Orm) {
  function delegate(model: string) {
    return {
      async findMany(args: Args = {}) {
        const reader = new Reader(orm);
        const rows = sortRows(await reader.filter(model, args.where), args.orderBy);
        const window = rows.slice(args.skip ?? 0, args.take != null ? (args.skip ?? 0) + args.take : undefined);
        return decorate(reader, model, window, args);
      },
      async findFirst(args: Args = {}) {
        const rows = await this.findMany({ ...args, take: 1 });
        return rows[0] ?? null;
      },
      async findUnique(args: Args) {
        return this.findFirst(args);
      },
      async findUniqueOrThrow(args: Args) {
        const row = await this.findUnique(args);
        if (!row) missing("read");
        return row;
      },
      async count(args: Args = {}) {
        return (await new Reader(orm).filter(model, args.where)).length;
      },
      async groupBy(args: Args) {
        const rows = await new Reader(orm).filter(model, args.where);
        const by = args.by ?? [];
        const groups = new Map<string, Row[]>();
        for (const row of rows) {
          const key = JSON.stringify(by.map((field) => row[field] instanceof Date ? (row[field] as Date).toISOString() : row[field]));
          groups.set(key, [...(groups.get(key) ?? []), row]);
        }
        return [...groups.values()].map((items) => {
          const sample = items[0] ?? {};
          const summed: Row = {};
          for (const [field, enabled] of Object.entries(args._sum ?? {})) {
            if (!enabled) continue;
            const numbers = items.map((item) => item[field]).filter((value) => value != null).map(Number);
            summed[field] = numbers.length ? numbers.reduce((total, value) => total + value, 0) : null;
          }
          return {
            ...Object.fromEntries(by.map((field) => [field, sample[field]])),
            ...(args._count ? { _count: { _all: items.length } } : {}),
            ...(args._sum ? { _sum: summed } : {}),
          };
        });
      },
      async create(args: Args) {
        const { scalar, nested } = splitWrite(model, (args.data ?? {}) as Row);
        applyDefaults(model, scalar);
        if (model === "organizationMembership" && !scalar.tenantId && scalar.organizationId) {
          const organization = (await new Reader(orm).load("organization")).find((row) => same(row.id, scalar.organizationId));
          if (organization) scalar.tenantId = organization.tenantId;
        }
        if (model === "rolePermission" && scalar.permissionKey) {
          const existing = (await new Reader(orm).load("permission")).find((row) => same(row.key, scalar.permissionKey));
          if (!existing) {
            await collection(orm, "permission").create({ key: scalar.permissionKey, description: String(scalar.permissionKey) });
          }
        }
        const created = present(model, await collection(orm, model).create(scalar));
        await applyNested(orm, created, nested);
        const reader = new Reader(orm);
        return (await decorate(reader, model, [created], args))[0];
      },
      async createMany(args: Args) {
        const rows = Array.isArray(args.data) ? args.data : [];
        let count = 0;
        for (const data of rows) {
          try {
            await this.create({ data });
            count += 1;
          } catch (error) {
            if (args.skipDuplicates && uniqueError(error)) continue;
            throw error;
          }
        }
        return { count };
      },
      async update(args: Args) {
        const current = await new Reader(orm).filter(model, args.where);
        const row = current[0];
        if (!row) missing("update");
        const { scalar, nested } = splitWrite(model, (args.data ?? {}) as Row);
        if (Object.keys(scalar).length > 0) {
          await collection(orm, model).where(locator(model, row)).update(scalar);
        }
        await applyNested(orm, row, nested);
        const reader = new Reader(orm);
        const next = (await reader.filter(model, { id: row.id }))[0] ?? { ...row, ...scalar };
        return (await decorate(reader, model, [next], args))[0];
      },
      async updateMany(args: Args) {
        const current = await new Reader(orm).filter(model, args.where);
        const { scalar } = splitWrite(model, (args.data ?? {}) as Row);
        for (const row of current) {
          if (Object.keys(scalar).length > 0) await collection(orm, model).where(locator(model, row)).update(scalar);
        }
        return { count: current.length };
      },
      async upsert(args: Args) {
        const current = await this.findUnique({ where: args.where });
        if (current) return this.update({ where: args.where, data: args.update });
        return this.create({ data: args.create });
      },
      async delete(args: Args) {
        const current = await new Reader(orm).filter(model, args.where);
        const row = current[0];
        if (!row) missing("delete");
        await collection(orm, model).where(locator(model, row)).delete();
        return row;
      },
      async deleteMany(args: Args = {}) {
        const current = await new Reader(orm).filter(model, args.where);
        for (const row of current) await collection(orm, model).where(locator(model, row)).delete();
        return { count: current.length };
      },
    };
  }

  return new Proxy({} as Record<string, ReturnType<typeof delegate>>, {
    get(_target, property) {
      if (property === "$transaction") {
        return async (input: unknown) => {
          if (typeof input === "function") {
            const database = getDb() as unknown as { transaction(run: (tx: { orm: Orm }) => Promise<unknown>): Promise<unknown> };
            return database.transaction(async (tx) => (input as (client: unknown) => Promise<unknown>)(createClient(tx.orm)));
          }
          return Promise.all(input as Promise<unknown>[]);
        };
      }
      if (property === "$queryRaw") {
        return async (strings: TemplateStringsArray, ...values: unknown[]) => {
          const query = statement(strings, values);
          const result = await sqlPool().query(query.text, query.params);
          return result.rows;
        };
      }
      if (property === "$executeRaw") {
        return async (strings: TemplateStringsArray, ...values: unknown[]) => {
          const query = statement(strings, values);
          const result = await sqlPool().query(query.text, query.params);
          return result.rowCount ?? 0;
        };
      }
      if (property === "$disconnect") return async () => pool?.end();
      if (typeof property !== "string" || !models[property]) return undefined;
      return delegate(property);
    },
  });
}

async function applyNested(orm: Orm, parent: Row, nested: { relation: Relation; value: Row }[]) {
  for (const item of nested) {
    const reader = new Reader(orm);
    if (item.value.deleteMany) {
      const children = await reader.related(item.relation, parent);
      for (const child of children) {
        if (await reader.matches(item.relation.model, child, item.value.deleteMany as Where)) {
          await collection(orm, item.relation.model).where(locator(item.relation.model, child)).delete();
        }
      }
    }
    const creates = item.value.create ? (Array.isArray(item.value.create) ? item.value.create : [item.value.create]) : [];
    for (const data of creates) {
      await createClient(orm)[item.relation.model].create({
        data: { ...(data as Row), [item.relation.fk]: parent.id },
      });
    }
  }
}

let client: ReturnType<typeof createClient> | undefined;

export function sharedClient() {
  client ??= createClient(ormByName<Orm>());
  return client;
}

type Row = Record<string, unknown>;

export type RowFilter =
  | { field: string; op: "eq" | "neq" | "in" | "is" | "gt" | "gte" | "lt" | "lte" | "contains"; value: unknown }
  | { field: ""; op: "or"; value: RowFilter[] };

export type RowOrdering = { field: string; direction: "asc" | "desc" };

export type RowRequest = {
  filters: RowFilter[];
  ordering: RowOrdering[];
  take?: number;
  skip?: number;
  one: boolean;
};

export class UnsupportedQueryError extends Error {}

const datePattern = /^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/;

function asTime(value: unknown) {
  if (value instanceof Date) return value.getTime();
  if (typeof value !== "string" || !datePattern.test(value)) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

export function sameValue(left: unknown, right: unknown) {
  if (left == null || right == null) return left == null && right == null;
  if (typeof left === "boolean" || typeof right === "boolean") return Boolean(left) === Boolean(right);
  const leftTime = asTime(left);
  const rightTime = asTime(right);
  if (leftTime !== null && rightTime !== null) return leftTime === rightTime;
  return String(left) === String(right);
}

function compare(left: unknown, right: unknown) {
  const leftTime = asTime(left);
  const rightTime = asTime(right);
  if (leftTime !== null && rightTime !== null) return leftTime - rightTime;
  const a = String(left ?? "");
  const b = String(right ?? "");
  return a < b ? -1 : a > b ? 1 : 0;
}

function matchesOne(row: Row, filter: RowFilter): boolean {
  if (filter.op === "or") return filter.value.some((inner) => matchesOne(row, inner));
  const value = row[filter.field];
  switch (filter.op) {
    case "in":
      return Array.isArray(filter.value) && filter.value.some((item) => sameValue(value, item));
    case "neq":
      return !sameValue(value, filter.value);
    case "contains":
      return String(value ?? "")
        .toLowerCase()
        .includes(
          String(filter.value ?? "")
            .replace(/%/g, "")
            .toLowerCase(),
        );
    case "gt":
      return compare(value, filter.value) > 0;
    case "gte":
      return compare(value, filter.value) >= 0;
    case "lt":
      return compare(value, filter.value) < 0;
    case "lte":
      return compare(value, filter.value) <= 0;
    case "is":
    case "eq":
      return sameValue(value, filter.value);
  }
}

export function matchesFilters(row: Row, filters: RowFilter[]) {
  return filters.every((filter) => matchesOne(row, filter));
}

export function orderRows<T extends Row>(rows: T[], ordering: RowOrdering[]) {
  if (!ordering.length) return rows;
  return [...rows].sort((left, right) => {
    for (const item of ordering) {
      const a = left[item.field];
      const b = right[item.field];
      if (a == null && b == null) continue;
      if (a == null) return 1;
      if (b == null) return -1;
      const compared = String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
      if (compared !== 0) return item.direction === "desc" ? -compared : compared;
    }
    return 0;
  });
}

export function finishRows(rows: Row[], request: RowRequest) {
  const ordered = orderRows(
    rows.filter((row) => matchesFilters(row, request.filters)),
    request.ordering,
  );
  const start = request.skip ?? 0;
  const limited = request.take !== undefined ? ordered.slice(start, start + request.take) : ordered.slice(start);
  return { data: request.one ? (limited[0] ?? null) : limited, error: null };
}

const orOps = new Set(["eq", "neq", "is", "gt", "gte", "lt", "lte"]);

// Parses the PostgREST "or" syntax this client accepts: comma-separated `field.op.value` terms, where value
// `null` means SQL null. Anything else throws, so an unsupported filter never silently widens a query.
export function parseOrFilter(expression: string): RowFilter {
  const terms = expression
    .split(",")
    .map((term) => term.trim())
    .filter(Boolean);
  if (!terms.length) throw new UnsupportedQueryError("or() needs at least one condition");
  const value = terms.map((term): RowFilter => {
    const match = /^([a-z_][a-z0-9_]*)\.([a-z]+)\.(.*)$/i.exec(term);
    if (!match || !orOps.has(match[2])) throw new UnsupportedQueryError(`Unsupported or() condition: ${term}`);
    const raw = match[3];
    return { field: match[1], op: match[2] as "eq", value: raw === "null" ? null : raw };
  });
  return { field: "", op: "or", value };
}

// Task 2.2: metric catalog labels. No database access, so tests can import it.

export const AREAS = {
  programs: "Programs",
  attendance: "Attendance",
  participation: "Participation",
  volunteers: "Volunteers",
  finance: "Finance",
  locations: "Locations",
  venues: "Venues",
  compliance: "Compliance",
  website: "Website",
} as const;
export const UNITS = { count: "Count", percent: "Percent", dollars: "Dollars", hours: "Hours", status: "Status" } as const;
export const FREQUENCIES = {
  per_event: "Per event",
  per_rehearsal: "Per rehearsal",
  monthly: "Monthly",
  per_period: "Per period",
  enrollment: "From the enrollment form",
} as const;
export const PERIOD_TYPES = {
  calendar_year: "Calendar year",
  fiscal_year: "Fiscal year",
  season: "Season",
  any: "Any period",
} as const;
// Task 2.5 decision 16: how the number gets into the portal. Only "People type it in" metrics get a box on
// the Reporting page; the others need an import, events or enrollment, or a small code change.
export const ENTRIES = {
  typed: "People type it in",
  import: "From an import",
  events: "Worked out from events or enrollment",
  calculated: "Calculated from other numbers",
} as const;
export const REPORTED_BY = { each_ao: "Each AO", caswj: "CASWJ only" } as const;
export const STATUSES = { confirmed: "Confirmed", open: "Open" } as const;

export type Area = keyof typeof AREAS;

export type MetricVersion = {
  id: string;
  version: number;
  definition: string;
  unit: keyof typeof UNITS;
  calculated: boolean;
  formula: string | null;
  period_type: keyof typeof PERIOD_TYPES;
  effective_on: string | null;
  reason: string | null;
  created_at: string;
};

export type Metric = {
  id: string;
  name: string;
  area: Area;
  reported_by: keyof typeof REPORTED_BY;
  source: string | null;
  frequency: keyof typeof FREQUENCIES;
  status: keyof typeof STATUSES;
  entry: keyof typeof ENTRIES;
  current_version: number;
  retired_at: string | null;
  updated_at: string;
  versions: MetricVersion[];
};

export const currentVersion = (m: Pick<Metric, "current_version" | "versions">) =>
  m.versions.find((v) => v.version === m.current_version);

export const isKey = <T extends object>(list: T, v: string): v is Extract<keyof T, string> =>
  Object.prototype.hasOwnProperty.call(list, v);

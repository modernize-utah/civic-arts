// Task 2.1: reporting period types, labels, and year dates. No database access, so tests can import it.

export type PeriodKind = "calendar_year" | "fiscal_year" | "season" | "grant" | "custom";

export type Period = {
  id: string;
  kind: PeriodKind;
  organization_id: string | null;
  name: string;
  slug: string;
  starts_on: string;
  ends_on: string;
  archived_at: string | null;
  updated_at: string;
};

export const KIND_LABEL: Record<PeriodKind, string> = {
  calendar_year: "Calendar years",
  fiscal_year: "Fiscal years",
  season: "Seasons",
  grant: "Grant periods",
  custom: "Custom periods",
};

export const KIND_ORDER: PeriodKind[] = ["calendar_year", "fiscal_year", "season", "grant", "custom"];

// Dates and names for a year chosen on the form. Calendar: Jan 1 to Dec 31. Fiscal: Jul 1 to Jun 30.
export function yearPeriod(kind: "calendar_year" | "fiscal_year", year: number) {
  return kind === "calendar_year"
    ? { name: String(year), starts_on: `${year}-01-01`, ends_on: `${year}-12-31` }
    : { name: `FY ${year}-${year + 1}`, starts_on: `${year}-07-01`, ends_on: `${year + 1}-06-30` };
}

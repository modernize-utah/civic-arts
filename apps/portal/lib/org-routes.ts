import { orgRouteKey } from "@mc/portal-core/org-slug";
import { periodRouteKey } from "@mc/portal-core/period-slug";

type OrgRef = { id: string; slug?: string | null };
type PeriodRef = { id: string; slug?: string | null };

const q = (msg?: string, extra?: Record<string, string | undefined>) => {
  const params = new URLSearchParams();
  if (msg) params.set("msg", msg);
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      if (value) params.set(key, value);
    }
  }
  const text = params.toString();
  return text ? `?${text}` : "";
};

export function reportingPath(org?: OrgRef | string | null, period?: PeriodRef | string | null, msg?: string, extra?: Record<string, string | undefined>) {
  const orgKey = typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  const periodKey = typeof period === "string" ? period : period ? periodRouteKey(period) : "";
  if (orgKey && periodKey) return `/reporting/${orgKey}/${periodKey}${q(msg, extra)}`;
  if (orgKey) return `/reporting/${orgKey}${q(msg, extra)}`;
  return `/reporting${q(msg, extra)}`;
}

export function budgetsPath(org?: OrgRef | string | null, period?: PeriodRef | string | null, msg?: string) {
  const orgKey = typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  const periodKey = typeof period === "string" ? period : period ? periodRouteKey(period) : "";
  if (orgKey && periodKey) return `/budgets/${orgKey}/${periodKey}${q(msg)}`;
  if (orgKey) return `/budgets/${orgKey}${q(msg)}`;
  return `/budgets${q(msg)}`;
}

export function volunteersPath(org?: OrgRef | string | null, period?: PeriodRef | string | null, msg?: string) {
  const orgKey = typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  const periodKey = typeof period === "string" ? period : period ? periodRouteKey(period) : "";
  if (orgKey && periodKey) return `/volunteers/${orgKey}/${periodKey}${q(msg)}`;
  if (orgKey) return `/volunteers/${orgKey}${q(msg)}`;
  return `/volunteers${q(msg)}`;
}

export function summaryPath(org?: OrgRef | string | null, period?: PeriodRef | string | null) {
  const orgKey = org === "all" || org === null ? "all" : typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  const periodKey = typeof period === "string" ? period : period ? periodRouteKey(period) : "";
  if (orgKey && periodKey) return `/summary/${orgKey}/${periodKey}`;
  if (orgKey) return `/summary/${orgKey}`;
  return "/summary";
}

export function checkinsPath(org?: OrgRef | string | null, month?: string | null, msg?: string) {
  const orgKey = typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  if (orgKey && month) return `/checkins/${orgKey}/${month}${q(msg)}`;
  if (orgKey) return `/checkins/${orgKey}${q(msg)}`;
  return `/checkins${q(msg)}`;
}

export function annualPath(org?: OrgRef | string | null, year?: number | string | null, msg?: string, hash?: string) {
  const orgKey = typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  const yearKey = year ? String(year) : "";
  const suffix = `${q(msg)}${hash ? `#${hash.replace(/^#/, "")}` : ""}`;
  if (orgKey && yearKey) return `/annual/${orgKey}/${yearKey}${suffix}`;
  if (orgKey) return `/annual/${orgKey}${suffix}`;
  return `/annual${suffix}`;
}

export function annualFinalPath(org?: OrgRef | string | null, year?: number | string | null, version?: number | string | null) {
  const orgKey = typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  const yearKey = year ? String(year) : "";
  const extra = version ? { v: String(version) } : undefined;
  if (orgKey && yearKey) return `/annual/${orgKey}/${yearKey}/final${q(undefined, extra)}`;
  return `/annual/final${q(undefined, extra)}`;
}

export function annualYearsPath(year?: number | string | null, msg?: string) {
  return year ? `/annual/years/${year}${q(msg)}` : `/annual/years${q(msg)}`;
}

export function reviewPath(year?: number | string | null, msg?: string) {
  return year ? `/review/${year}${q(msg)}` : `/review${q(msg)}`;
}

export function boardPath(year?: number | string | null, org?: OrgRef | string | null, msg?: string) {
  const orgKey = typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  const yearKey = year ? String(year) : "";
  if (yearKey && orgKey) return `/board/${yearKey}/${orgKey}${q(msg)}`;
  if (yearKey) return `/board/${yearKey}${q(msg)}`;
  return `/board${q(msg)}`;
}

export function boardResultsPath(org?: OrgRef | string | null, year?: number | string | null, msg?: string) {
  const orgKey = typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  const yearKey = year ? String(year) : "";
  if (orgKey && yearKey) return `/board/results/${orgKey}/${yearKey}${q(msg)}`;
  return `/board/results${q(msg)}`;
}

export function boardPresentPath(org?: OrgRef | string | null, year?: number | string | null) {
  const orgKey = typeof org === "string" ? org : org ? orgRouteKey(org) : "";
  const yearKey = year ? String(year) : "";
  if (orgKey && yearKey) return `/board/present/${orgKey}/${yearKey}`;
  return "/board/present";
}

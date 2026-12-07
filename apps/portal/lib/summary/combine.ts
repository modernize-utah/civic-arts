// Task 2.8, criterion 9: adding organizations together for the combined CASWJ view. Plain functions so
// tests can import them. Counts and hours are added; percents are worked out again from the added numbers;
// unique people are never added across organizations; a gap in any organization makes the total Incomplete
// and names it; CASWJ Funding is shown once and kept out of combined revenue (decision 6).

export type Cat = "earned" | "public" | "private" | "expense" | "inkind";
type Sum = { value: number | null; entered: number; missing: number; estimates: number };
export type OrgFigures = {
  id: string;
  name: string;
  short_name: string;
  kind: "society" | "ao";
  items: {
    activities: number;
    free_activities: number;
    free_unknown: number;
    rehearsals: number;
    cancelled_events: number;
    cancelled_rehearsals: number;
    sums: Record<string, Sum>;
  } | null;
  participants: { west_jordan: number | null; other: number | null };
  enrolled: number | null;
  volunteers: { imported: boolean; hours: number | null; entries: number; unique_volunteers: number };
  finance:
    | { imported: false }
    | {
        imported: true;
        budget_kind: string;
        actual: Record<Cat, number | null>;
        budget: Record<Cat, number | null>;
        proposed: Record<Cat, number | null>;
        projected: Record<Cat, number | null>;
        actual_missing: Record<Cat, number>;
        caswj_funding: { budget: number | null; actual: number | null };
      }
    | null;
  next_proposed: boolean | null;
};

export type Unit = "count" | "hours" | "dollars" | "percent";
export type CombinedRow = {
  label: string;
  unit: Unit;
  value: number | null;
  // Organizations with a gap in this number (the total is Incomplete).
  incomplete: string[];
  // Unique counts: shown per organization only.
  notAdded?: string;
  note?: string;
  perOrg: { name: string; value: number | null; note?: string }[];
};

const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const round2 = (v: number) => Math.round(v * 100) / 100;

function added(label: string, unit: Unit, orgs: OrgFigures[], pick: (o: OrgFigures) => { value: number | null; gap: boolean; note?: string } | null): CombinedRow {
  const perOrg: CombinedRow["perOrg"] = [];
  const incomplete: string[] = [];
  let total: number | null = null;
  for (const o of orgs) {
    const p = pick(o);
    if (!p) continue;
    perOrg.push({ name: o.short_name, value: p.value, note: p.note });
    if (p.gap || p.value === null) incomplete.push(o.short_name);
    if (p.value !== null) total = round2((total ?? 0) + p.value);
  }
  return { label, unit, value: total, incomplete, perOrg };
}

const SUMS: [string, string][] = [
  ["attendance", "Total attendance"],
  ["west_jordan", "West Jordan residents at events"],
  ["other_residents", "Non-West Jordan residents at events"],
  ["unknown", "Residency unknown at events"],
  ["free_used", "Free or discounted tickets used"],
  ["sold", "Tickets sold"],
  ["complimentary", "Complimentary tickets"],
  ["issued", "Tickets issued"],
  ["checked_in", "Tickets checked in"],
];

export function combinePrograms(orgs: OrgFigures[]): CombinedRow[] {
  const aos = orgs.filter((o) => o.kind === "ao" && o.items);
  const rows: CombinedRow[] = [
    added("Activities", "count", aos, (o) => ({ value: o.items!.activities, gap: false })),
    added("Fully free activities", "count", aos, (o) => ({
      value: o.items!.free_activities,
      gap: o.items!.free_unknown > 0,
      note: o.items!.free_unknown > 0 ? `${o.items!.free_unknown} not marked free or paid` : undefined,
    })),
    added("Rehearsals held", "count", aos, (o) => ({ value: o.items!.rehearsals, gap: false })),
    added("Cancelled events and rehearsals", "count", aos, (o) => ({ value: o.items!.cancelled_events + o.items!.cancelled_rehearsals, gap: false })),
  ];
  for (const [key, label] of SUMS) {
    rows.push(
      added(label, "count", aos, (o) => {
        const s = o.items!.sums[key];
        const v = n(s?.value);
        return { value: v, gap: (s?.missing ?? 0) > 0, note: s && s.missing > 0 && s.entered > 0 ? `${s.missing} events not entered` : undefined };
      }),
    );
  }
  return rows;
}

export function combineParticipants(orgs: OrgFigures[]): CombinedRow[] {
  const aos = orgs.filter((o) => o.kind === "ao");
  const wj = added("Participants who live in West Jordan", "count", aos, (o) => ({ value: n(o.participants.west_jordan), gap: false }));
  const other = added("Participants from other communities", "count", aos, (o) => ({ value: n(o.participants.other), gap: false }));
  const total = added("Total participants", "count", aos, (o) => {
    const a = n(o.participants.west_jordan);
    const b = n(o.participants.other);
    return { value: a === null || b === null ? null : a + b, gap: false };
  });
  // Participants are different people per organization (Task 2.0 question 6), so they are not added across
  // organizations; a combined percent would need added numbers, so it is shown per organization only.
  const NOT = "Not added: people can be in more than one organization";
  const pct: CombinedRow = {
    label: "Percent of participants from West Jordan",
    unit: "percent",
    value: null,
    incomplete: total.incomplete,
    notAdded: "Each organization's own percent; no combined percent, since participants are not added",
    perOrg: total.perOrg.map((p, i) => {
      const a = wj.perOrg[i]?.value ?? null;
      return { name: p.name, value: a !== null && p.value ? Math.round((a / p.value) * 1000) / 10 : null };
    }),
  };
  return [
    { ...wj, value: null, notAdded: NOT },
    { ...other, value: null, notAdded: NOT },
    { ...total, value: null, notAdded: NOT },
    pct,
  ];
}

export function combineEnrollment(orgs: OrgFigures[]): CombinedRow[] {
  const aos = orgs.filter((o) => o.kind === "ao");
  const r = added("Participants enrolled", "count", aos, (o) => ({ value: n(o.enrolled), gap: false }));
  return [{ ...r, value: null, notAdded: "Not added: people can be in more than one organization" }];
}

export function combineVolunteers(orgs: OrgFigures[]): CombinedRow[] {
  const v = (o: OrgFigures) => o.volunteers;
  const hours = added("Volunteer hours", "hours", orgs, (o) => ({ value: v(o).imported ? n(v(o).hours) ?? 0 : null, gap: !v(o).imported }));
  const entries = added("Volunteer entries", "count", orgs, (o) => ({ value: v(o).imported ? v(o).entries : null, gap: !v(o).imported }));
  const unique = added("Different volunteers", "count", orgs, (o) => ({ value: v(o).imported ? v(o).unique_volunteers : null, gap: !v(o).imported }));
  return [hours, entries, { ...unique, value: null, notAdded: "Not added: a volunteer can help more than one organization" }];
}

const CAT_LABEL: Record<Cat, string> = {
  earned: "Total earned income",
  public: "Total public support (without CASWJ allocations)",
  private: "Total private support",
  expense: "Total operating expenses",
  inkind: "In-kind donations (kept apart)",
};

export function combineFinance(orgs: OrgFigures[], column: "actual" | "budget" | "proposed" | "projected"): CombinedRow[] {
  const fin = (o: OrgFigures) => (o.finance && o.finance.imported ? o.finance : null);
  // CASWJ Funding is given only as budget (proposed, or approved when the Board approved it) and actual.
  const fundCol = column === "actual" ? "actual" : "budget";
  const funding = (o: OrgFigures) => (o.kind === "ao" ? (n(fin(o)?.caswj_funding[fundCol]) ?? 0) : 0);
  const rows: CombinedRow[] = (["earned", "public", "private", "expense", "inkind"] as Cat[]).map((cat) =>
    added(CAT_LABEL[cat], "dollars", orgs, (o) => {
      const f = fin(o);
      if (!f) return { value: null, gap: true, note: "Not imported" };
      let value = n(f[column][cat]);
      if (cat === "public" && value !== null) value = round2(value - funding(o));
      const gap = column === "actual" && f.actual_missing[cat] > 0;
      return { value, gap, note: gap ? `${f.actual_missing[cat]} lines with no actual` : undefined };
    }),
  );
  const revenue = (["earned", "public", "private"] as Cat[]).map((c) => rows[["earned", "public", "private"].indexOf(c)]);
  const opRevenue: CombinedRow = {
    label: "Total operating revenue (without CASWJ allocations)",
    unit: "dollars",
    value: revenue.every((r) => r.value === null) ? null : round2(revenue.reduce((s, r) => s + (r.value ?? 0), 0)),
    incomplete: [...new Set(revenue.flatMap((r) => r.incomplete))],
    perOrg: revenue[0].perOrg.map((p, i) => {
      const vals = revenue.map((r) => r.perOrg[i]?.value ?? null);
      return { name: p.name, value: vals.every((x) => x === null) ? null : round2(vals.reduce<number>((s, x) => s + (x ?? 0), 0)) };
    }),
  };
  const allocations = added(column === "actual" ? "CASWJ allocations to AOs (shown once)" : "CASWJ allocations to AOs, as budgeted (shown once)", "dollars", orgs.filter((o) => o.kind === "ao"), (o) => {
    const f = fin(o);
    return f ? { value: n(f.caswj_funding[fundCol]), gap: false } : { value: null, gap: true, note: "Not imported" };
  });
  return [rows[0], rows[1], rows[2], opRevenue, rows[3], rows[4], allocations];
}

export function formatValue(unit: Unit, v: number | null): string {
  if (v === null) return "Not entered";
  if (unit === "dollars") return v.toLocaleString("en-US", { style: "currency", currency: "USD" });
  if (unit === "percent") return `${v.toFixed(1)}%`;
  if (unit === "hours") return `${v.toLocaleString("en-US", { maximumFractionDigits: 2 })} hours`;
  return v.toLocaleString("en-US");
}

"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { hintClass } from "@mc/portal-core/ui-classes";
import { areaHeadClass, figureClass, figureNoteClass, figuresClass, figureValueClass, trackedAreaClass } from "@mc/portal-core/ui-annual";
import { missingValueClass } from "@mc/portal-core/ui-charts";
import { AREAS, type Area } from "@mc/portal-core/admin/metrics-format";
import type { OrgLite } from "@mc/portal-core/reporting/reporting-format";
import { reportingPath } from "@/lib/org-routes";
import { numberText } from "@/lib/reporting/compare-format";
import { loadTrackedNumbers } from "@/app/(portal)/annual/annual-queries";

// Dillon 2026-11-11: the annual report shows every other number the portal tracks for the organization,
// under a clear heading for each area (Programs, Attendance, ...). Read-only; the numbers come from
// Reporting, imports, and events, exactly as the Reporting page's totals table works them out.
export function TrackedNumbers({ org, year }: { org: OrgLite; year: number }) {
  const query = useQuery({
    queryKey: ["tracked-numbers", org.id, year],
    queryFn: () => loadTrackedNumbers(org, year),
  });
  if (query.isLoading) return <p data-ui="hint" className={hintClass}>Loading tracked numbers…</p>;
  const calendar = query.data?.calendar;
  const totals = query.data?.totals;
  if (!calendar) return <p data-ui="hint" className={hintClass}>The {year} calendar year is not on Reporting periods yet.</p>;
  if (!totals) return <p data-ui="hint" className={hintClass}>Not available.</p>;
  const byArea = new Map<Area, typeof totals.rows>();
  for (const r of totals.rows) {
    const list = byArea.get(r.metric.area) ?? [];
    list.push(r);
    byArea.set(r.metric.area, list);
  }
  const areas = (Object.keys(AREAS) as Area[]).filter((a) => byArea.has(a));
  if (areas.length === 0) {
    return (
      <p>
        No numbers are tracked for {org.short_name} in {year} yet. They come from{" "}
        <Link href={reportingPath(org, calendar)}>Reporting</Link>.
      </p>
    );
  }
  return (
    <div>
      {areas.map((a) => (
        <section key={a} className={trackedAreaClass} aria-labelledby={`tracked-${a}`}>
          <h4 id={`tracked-${a}`} className={areaHeadClass}>{AREAS[a]}</h4>
          <dl className={figuresClass}>
            {byArea.get(a)!.map((r) => (
              <div key={r.metric.id} className={figureClass}>
                <dt>{r.metric.name}</dt>
                <dd className={r.cur.value === null ? `${figureValueClass} ${missingValueClass}` : figureValueClass}>{numberText(r.unit, r.cur.value)}</dd>
                <dd className={figureNoteClass}>{r.comparisonText}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <p data-ui="hint" className={hintClass}>
        Worked out from <Link href={reportingPath(org, calendar)}>Reporting</Link> for January to December {year}.
        &ldquo;Not entered&rdquo; means no number yet, not zero.
      </p>
    </div>
  );
}

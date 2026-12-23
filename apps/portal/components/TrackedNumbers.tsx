import Link from "next/link";
import { hintClass } from "@mc/portal-core/ui-classes";
import { areaHeadClass, figureClass, figureNoteClass, figuresClass, figureValueClass, trackedAreaClass } from "@mc/portal-core/ui-annual";
import { missingValueClass } from "@mc/portal-core/ui-charts";
import { listMetrics } from "@/lib/admin/metrics";
import { AREAS, type Area } from "@mc/portal-core/admin/metrics-format";
import { periodsFor, type OrgLite } from "@/lib/reporting/reporting";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { loadTotals } from "@/lib/reporting/totals";
import { numberText } from "@/lib/reporting/compare-format";

// Dillon 2026-11-11: the annual report shows every other number the portal tracks for the organization,
// under a clear heading for each area (Programs, Attendance, ...). Read-only; the numbers come from
// Reporting, imports, and events, exactly as the Reporting page's totals table works them out.
export async function TrackedNumbers({ org, year }: { org: OrgLite; year: number }) {
  const periods = await periodsFor(org.id);
  const calendar = periods.find((p) => p.kind === "calendar_year" && p.starts_on === `${year}-01-01`);
  if (!calendar) return <p data-ui="hint" className={hintClass}>The {year} calendar year is not on Reporting periods yet.</p>;
  const metrics = await listMetrics();
  const totals = await loadTotals(org, calendar, periods, metrics);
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
        <Link href={`/reporting?org=${orgRouteKey(org)}&period=${calendar.id}`}>Reporting</Link>.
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
        Worked out from <Link href={`/reporting?org=${orgRouteKey(org)}&period=${calendar.id}`}>Reporting</Link> for January to December {year}.
        &ldquo;Not entered&rdquo; means no number yet, not zero.
      </p>
    </div>
  );
}

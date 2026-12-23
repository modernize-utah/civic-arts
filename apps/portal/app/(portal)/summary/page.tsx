import Form from "next/form";
import { fieldClass, filtersClass, hintClass, sectionClass, tableWrapClass, selectClass, tableClass, sectionHeadClass, cellMissingClass, cellSubClass, coverClass, coverCompactClass } from "@mc/portal-core/ui-classes";
import { coverArtCompactClass, coverBadgeClass, coverInnerClass, coverKickerClass, coverNoteClass, coverOrgClass, coverTitleCompactClass, missingListClass, reportViewClass } from "@mc/portal-core/ui-annual";
import { combinedFigureClass, combinedLabelClass, combinedTotalHintClass, combinedValueClass, missingValueClass, perOrgBarClass, perOrgBarMissingClass, perOrgClass, perOrgItemClass, perOrgNameClass, perOrgValueClass } from "@mc/portal-core/ui-charts";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { ProblemMessage, Badge } from "@mc/portal-core/components/Notice";
import Link from "next/link";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { formatDay } from "@mc/portal-core/admin/history";
import { listMetrics } from "@/lib/admin/metrics";
import { myReportOrgs, periodsFor, utahDay, type OrgLite, type PeriodLite } from "@/lib/reporting/reporting";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { loadTotals } from "@/lib/reporting/totals";
import { loadEnrollment } from "@/lib/reporting/enrollment";
import { GOAL_WORDS, goalLabel, numberText } from "@/lib/reporting/compare-format";
import { budgetSummary } from "@/lib/finance/budgets";
import { CATEGORY_LABEL, money, type Category } from "@mc/portal-core/finance/budget-format";
import { volunteerTotals } from "@/lib/volunteers/volunteers";
import { hoursText, monthLabel } from "@mc/portal-core/volunteers/volunteer-format";
import {
  combineEnrollment,
  combineFinance,
  combineParticipants,
  combinePrograms,
  combineVolunteers,
  formatValue,
  type CombinedRow,
  type OrgFigures,
} from "@/lib/summary/combine";

export const metadata = { title: "Annual summary" };

type Search = { org?: string; period?: string };
const ALL = "all";
// Criterion 7: where each number comes from, by the metric's "How the number gets into the portal" setting.
const SOURCE: Record<string, string> = {
  typed: "Typed on Reporting.",
  events: "From events, rehearsals, or enrollment.",
  import: "From an import.",
  calculated: "Worked out from other numbers.",
};

// Task 2.8: a read-only draft annual summary for one organization and calendar year, or the combined CASWJ
// view (administrators, CASWJ staff, and the Board). Worked out fresh each time; nothing is saved.
export default async function SummaryPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const [access, orgs] = await Promise.all([getAccess(), myReportOrgs()]);
  const combined = Boolean(access?.sees_combined);
  const org = s.org === ALL && combined ? null : (findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 && !combined ? orgs[0] : undefined));
  function asDay(value: Date | string | null | undefined) {
    if (value == null) return null;
    const iso = value instanceof Date ? value.toISOString() : String(value);
    return iso.slice(0, 10);
  }
  const yearRows = await getDb().orm.platform.ReportingPeriod.where((row) => row.kind.eq("calendar_year")).all();
  const calendar = [...yearRows]
    .filter((p) => !p.archivedAt)
    .sort((a, b) => asDay(b.startsOn)!.localeCompare(asDay(a.startsOn)!))
    .map((p) => ({
      id: p.id,
      kind: p.kind as PeriodLite["kind"],
      organization_id: p.organizationId,
      name: p.name,
      starts_on: asDay(p.startsOn)!,
      ends_on: asDay(p.endsOn)!,
    })) as PeriodLite[];
  const period = calendar.find((p) => p.id === s.period);
  const now = new Date().toISOString();

  return (
    <>
      <Breadcrumb items={[{ label: "Annual summary" }]} />
      <h1>Annual summary</h1>
      <p data-ui="hint" className={hintClass}>
        A draft summary of each organization&apos;s year, as of {formatDay(utahDay(now))}. Not certified; worked out fresh each time it is opened.
      </p>
      {orgs.length === 0 && !combined ? (
        <p>You do not have access to any organization&apos;s summary.</p>
      ) : (
        <Form prefetch={false} action="/summary" key={JSON.stringify(s)} data-ui="filters" className={filtersClass + " no-print"} aria-label="Choose a summary">
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="sum-org">Organization</label>
            <select id="sum-org" name="org" defaultValue={org === null ? ALL : (org ? orgRouteKey(org) : "")} required className={selectClass}>
              {org === undefined && <option value="">Choose</option>}
              {combined && <option value={ALL}>All organizations (combined CASWJ view)</option>}
              {orgs.map((o) => (
                <option key={o.id} value={orgRouteKey(o)}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="sum-year">Calendar year</label>
            <select id="sum-year" name="period" defaultValue={period?.id ?? ""} required className={selectClass}>
              {!period && <option value="">Choose</option>}
              {calendar.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton label="Open" pendingLabel="Opening…" />
        </Form>
      )}
      {period && org === null && <Combined year={period} />}
      {period && org && <OneOrg org={org} year={period} />}
    </>
  );
}

function Table({ caption, rows, header }: { caption: string; rows: { label: string; value: string; note?: string; extra?: string }[]; header?: string }) {
  return (
    <div data-ui="table-wrap" className={tableWrapClass}>
      <table className={tableClass} data-ui="table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Number</th>
            <th scope="col">{header ?? "Value"}</th>
            <th scope="col">Notes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{r.value}</td>
              <td>{[r.note, r.extra].filter(Boolean).join(" ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function OneOrg({ org, year }: { org: OrgLite; year: PeriodLite }) {
  const [periods, metrics] = await Promise.all([periodsFor(org.id), listMetrics()]);
  const fy = periods
    .filter((p) => p.kind === "fiscal_year" && p.ends_on >= year.starts_on && p.ends_on <= year.ends_on)
    .sort((a, b) => b.ends_on.localeCompare(a.ends_on))[0];
  const nfy = periods.find((p) => p.kind === "fiscal_year" && p.starts_on >= year.starts_on && p.starts_on <= year.ends_on);
  const [totals, enrollment, vol, fin, next] = await Promise.all([
    loadTotals(org, year, periods, metrics),
    loadEnrollment(org.id, year.id),
    volunteerTotals(org.id, year.starts_on, year.ends_on),
    fy ? budgetSummary(org.id, fy.id) : Promise.resolve(null),
    nfy ? budgetSummary(org.id, nfy.id) : Promise.resolve(null),
  ]);
  const enrolledMetric = metrics.find((m) => m.name === "Participants enrolled");
  const enrolled = enrollment.counts.find((c) => c.metric_id === enrolledMetric?.id && c.category === "all");
  const enrolledValue = enrolled?.value === null || enrolled?.value === undefined ? null : Number(enrolled.value);
  // Finance is left out entirely for people who may not see it (budgetSummary returns null).
  const showFinance = fin !== null || next !== null;

  const missing: string[] = [];
  for (const r of totals.rows) {
    if (r.cur.value === null) missing.push(`${r.metric.name}: not entered`);
    else if (r.cur.incomplete) missing.push(`${r.metric.name}: incomplete`);
  }
  if (org.kind === "ao" && enrolledValue === null) missing.push("Enrollment: not entered");
  if (!vol) missing.push("Volunteer hours: could not be loaded");
  if (showFinance) {
    if (!fy) missing.push("No fiscal year ending in this year on Reporting periods");
    else if (!fin || !fin.imported) missing.push(`Budget for ${fy.name}: not imported`);
    if (nfy && next && !next.imported) missing.push(`Proposed budget for ${nfy.name}: not imported`);
  }
  missing.push("Leadership compliance status: not worked out in the portal yet");

  const sinceText = (r: (typeof totals.rows)[number]) => (r.prev ? `${totals.earlier?.name ?? "Earlier"}: ${numberText(r.unit, r.prev.value)}. ${r.comparisonText}` : r.comparisonText);

  return (
    <div className={`summary ${reportViewClass}`}>
    <SummaryCover kicker="Annual summary" title={`${year.name} Annual Summary`} org={org.name} />
    <section data-ui="section" className={sectionClass}>
      <div data-ui="section-head" className={sectionHeadClass}>
        <h3>What is missing</h3>
        <Badge tone={missing.length === 0 ? "good" : "warn"}>{missing.length === 0 ? "Complete" : `${missing.length} to finish`}</Badge>
      </div>
      {missing.length === 0 ? <p>Nothing is missing.</p> : (
        <ul className={missingListClass}>
          {missing.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      <div data-ui="section-head" className={sectionHeadClass}>
        <h3>Programs, attendance, and participants</h3>
      </div>
      {totals.rows.length === 0 ? (
        <p>Nothing entered yet. Add events, rehearsals, and numbers on <Link href={`/reporting?org=${orgRouteKey(org)}&period=${year.id}`}>Reporting</Link>.</p>
      ) : (
        <div data-ui="table-wrap" className={tableWrapClass}>
          <table className={tableClass} data-ui="table">
            <caption className="sr-only">Totals with goals and the earlier year</caption>
            <thead>
              <tr>
                <th scope="col">Number</th>
                <th scope="col">{year.name}</th>
                <th scope="col">Compared with the earlier year</th>
                <th scope="col">Goal</th>
              </tr>
            </thead>
            <tbody>
              {totals.rows.map((r) => (
                <tr key={r.metric.id}>
                  <th scope="row">{r.metric.name}</th>
                  <td>
                    <strong className={r.cur.value === null ? cellMissingClass : undefined}>{numberText(r.unit, r.cur.value)}</strong>
                    {r.notes.length > 0 && <span className={cellSubClass}> {r.notes.join(". ")}</span>}
                    <span className={cellSubClass}> {SOURCE[r.metric.entry]}</span>
                  </td>
                  <td>{sinceText(r)}</td>
                  <td>{r.goal && r.goal.target !== null ? `${goalLabel(r.unit, r.goal.target, r.goal.at_most)}: ${GOAL_WORDS[r.goalStatus]}` : GOAL_WORDS.none}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {org.kind === "ao" && (
        <>
          <div data-ui="section-head" className={sectionHeadClass}>
            <h3>Enrollment</h3>
          </div>
          <p>
            Participants enrolled: {enrolledValue === null ? "Not entered" : enrolledValue.toLocaleString("en-US")}. Breakdowns are on{" "}
            <Link href={`/reporting?org=${orgRouteKey(org)}&period=${year.id}#enrollment`}>Reporting</Link>. From the enrollment counts.
          </p>
        </>
      )}

      <div data-ui="section-head" className={sectionHeadClass}>
        <h3>Volunteer hours</h3>
      </div>
      {!vol ? (
        <p>
          Volunteer hours could not be loaded. <Link href={`/volunteers?org=${orgRouteKey(org)}&period=${year.id}`}>Volunteer hours</Link>.
        </p>
      ) : (
        <Table
          caption="Volunteer hours, totals only"
          rows={[
            { label: "Volunteer hours", value: hoursText(vol.hours ?? 0), note: "Logged in Time Track." },
            { label: "Different volunteers", value: String(vol.unique_volunteers) },
            { label: "Entries", value: String(vol.entries) },
            ...vol.by_month.map((m) => ({ label: monthLabel(m.month), value: hoursText(m.hours) })),
            ...vol.by_category.map((c) => ({ label: `Task: ${c.name}`, value: hoursText(c.hours) })),
          ]}
        />
      )}

      {showFinance && (
        <>
          <div data-ui="section-head" className={sectionHeadClass}>
            <h3>Budget and actuals</h3>
            <span data-ui="hint" className={hintClass}>{fy ? `${fy.name}, fiscal year July to June` : "No fiscal year"}</span>
          </div>
          {!fy ? (
            <p>No fiscal year ending in {year.name} is on Reporting periods.</p>
          ) : !fin || !fin.imported ? (
            <p>
              Not imported. <Link href={`/budgets?org=${orgRouteKey(org)}&period=${fy.id}`}>Budgets</Link>.
            </p>
          ) : (
            <div data-ui="table-wrap" className={tableWrapClass}>
              <table className={tableClass} data-ui="table">
                <caption>
                  Proposed and Projected budget{fin.budget_kind === "proposed" ? "" : fin.budget_kind === "approved" ? " (approved by the Board)" : " (amended)"}
                  and actuals from the AO sheet, imported {formatDay(utahDay(fin.imported_at))}. QuickBooks is the official record.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Total</th>
                    <th scope="col">Proposed</th>
                    <th scope="col">Projected</th>
                    <th scope="col">Actual (from AO sheet)</th>
                  </tr>
                </thead>
                <tbody>
                  {(["earned", "public", "private", "expense", "inkind"] as Category[]).map((c) => (
                    <tr key={c}>
                      <th scope="row">
                        {CATEGORY_LABEL[c]}
                        {c === "inkind" ? " (kept apart)" : ""}
                      </th>
                      <td>{money(fin.proposed[c] === null ? null : Number(fin.proposed[c]))}</td>
                      <td>{money(fin.projected[c] === null ? null : Number(fin.projected[c]))}</td>
                      <td>
                        {money(fin.actual[c] === null ? null : Number(fin.actual[c]))}
                        {fin.actual_missing[c] > 0 ? ` (Incomplete: ${fin.actual_missing[c]} lines not entered)` : ""}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row">CASWJ Funding (the allocation CASWJ approves)</th>
                    <td colSpan={2}>{money(fin.caswj_funding.budget === null ? null : Number(fin.caswj_funding.budget))} proposed</td>
                    <td>{money(fin.caswj_funding.actual === null ? null : Number(fin.caswj_funding.actual))}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          {nfy && <p>Proposed budget for {nfy.name}: {next && next.imported ? "Complete" : "Incomplete"}.</p>}
        </>
      )}

      <div data-ui="section-head" className={sectionHeadClass}>
        <h3>Leadership compliance</h3>
      </div>
      <p>Not worked out in the portal yet; see the onboarding checklists.</p>
    </section>
    </div>
  );
}

// Dillon 2026-11-11: report views use the approved report styles (annual report design and chart styles,
// approved 2026-11-05 and 2026-11-10): a section head with the navy rule, the total large, and each
// organization as a row with a teal amount bar (one scale per number). Missing is gray, never a bar.
function CombinedTable({ caption, rows }: { caption: string; rows: CombinedRow[] }) {
  return (
    <section aria-label={caption}>
      <div data-ui="section-head" className={sectionHeadClass}>
        <h3>{caption}</h3>
      </div>
      {rows.map((r) => {
        const max = Math.max(0, ...r.perOrg.map((p) => p.value ?? 0));
        return (
          <div key={r.label} className={combinedFigureClass}>
            <div>
              <p className={combinedLabelClass}>{r.label}</p>
              {r.notAdded ? <p data-ui="hint" className={`${hintClass} ${combinedTotalHintClass}`}>{r.notAdded}</p> : <p className={combinedValueClass}>{formatValue(r.unit, r.value)}</p>}
              {!r.notAdded && r.incomplete.length > 0 && <p data-ui="hint" className={`${hintClass} ${combinedTotalHintClass}`}>Incomplete: {r.incomplete.join(", ")}.</p>}
              {r.note && <p data-ui="hint" className={`${hintClass} ${combinedTotalHintClass}`}>{r.note}.</p>}
            </div>
            <ul className={perOrgClass} aria-label={`${r.label}, each organization`}>
              {r.perOrg.map((p) => (
                <li key={p.name} className={perOrgItemClass}>
                  <span className={perOrgNameClass}>{p.name}</span>
                  <span className={p.value === null ? `${perOrgBarClass} ${perOrgBarMissingClass}` : perOrgBarClass} aria-hidden="true">
                    {p.value !== null && p.value > 0 && max > 0 && <span style={{ width: `${Math.max(2, (p.value / max) * 100)}%` }} />}
                  </span>
                  <span className={p.value === null ? `${perOrgValueClass} ${missingValueClass}` : perOrgValueClass}>
                    {formatValue(r.unit, p.value)}
                    {p.note ? ` (${p.note})` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

function SummaryCover({ kicker, title, org }: { kicker: string; title: string; org: string }) {
  return (
    <section className={`${coverClass} ${coverCompactClass}`} aria-labelledby="sum-h" data-ui="cover cover-compact">
      <div className={coverArtCompactClass}>
        { }
        <img src="/brand/caswj_text_white_transparent.svg" alt="Cultural Arts Society of West Jordan" />
      </div>
      <div className={coverInnerClass}>
        <p className={coverKickerClass}>{kicker}</p>
        <h2 className={coverTitleCompactClass} id="sum-h">{title}</h2>
        <p className={coverOrgClass}>{org}</p>
        <p className={coverNoteClass}>
          <span className={coverBadgeClass}><Badge tone="warn">Draft, not certified</Badge></span> Worked out fresh each time it is opened; nothing here is saved or final.
        </p>
      </div>
    </section>
  );
}

async function Combined({ year }: { year: PeriodLite }) {
  let data: unknown = null;
  try {
    data = await callProcedure(await currentActorId(), "combined_summary", { p_year: year.id });
  } catch {
    data = null;
  }
  if (!data) {
    return (
      <ProblemMessage>
        <p>The combined summary could not be loaded. Reload the page.</p>
      </ProblemMessage>
    );
  }
  const c = data as { fiscal_year: { name: string } | null; next_fiscal_year: { name: string } | null; orgs: OrgFigures[] };
  const orgs = c.orgs;
  return (
    <div className={`summary ${reportViewClass}`}>
      <SummaryCover kicker="Annual summary" title={`${year.name} Annual Summary`} org="All organizations (combined CASWJ view)" />
      <section data-ui="section" className={sectionClass}>
      <p data-ui="hint" className={hintClass}>
        Counts and hours are added. Participants, enrolled people, and different volunteers are not added, since one person can be in more than
        one organization. A gap in any organization makes the total Incomplete and names it.
      </p>
      <CombinedTable caption={`Programs and attendance, ${year.name}`} rows={combinePrograms(orgs)} />
      <CombinedTable caption={`Participants, ${year.name}`} rows={[...combineParticipants(orgs), ...combineEnrollment(orgs)]} />
      <CombinedTable caption={`Volunteer hours, ${year.name}`} rows={combineVolunteers(orgs)} />
      {c.fiscal_year ? (
        <>
          <CombinedTable caption={`Actuals from AO sheets, ${c.fiscal_year.name} (fiscal year July to June). QuickBooks is the official record.`} rows={combineFinance(orgs, "actual")} />
          <CombinedTable caption={`Proposed budgets, ${c.fiscal_year.name}`} rows={combineFinance(orgs, "proposed")} />
          <CombinedTable caption={`Projected budgets, ${c.fiscal_year.name}`} rows={combineFinance(orgs, "projected")} />
        </>
      ) : (
        <p>No fiscal year ending in {year.name} is on Reporting periods.</p>
      )}
      {c.next_fiscal_year && (
        <p>
          Proposed budget for {c.next_fiscal_year.name}:{" "}
          {orgs
            .filter((o) => o.kind === "ao")
            .map((o) => `${o.short_name} ${o.next_proposed ? "Complete" : "Incomplete"}`)
            .join("; ")}
          .
        </p>
      )}
      </section>
    </div>
  );
}

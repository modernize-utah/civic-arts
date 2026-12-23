import Form from "next/form";
import { cardClass, fieldClass, filtersClass, formActionsClass, formClass, hintClass, sectionClass, tableWrapClass, selectClass, inputClass, textareaClass, messageClass, tableClass, historyClass, reportExtraClass, itemAddClass, feedbackBodyClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice, ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { BudgetCsv } from "@/components/BudgetCsv";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { formatDay } from "@mc/portal-core/admin/history";
import { periodsFor, utahDay } from "@/lib/reporting/reporting";
import { budgetLines, loadBudget, myFinanceOrgs } from "@/lib/finance/budgets";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { CATEGORY_LABEL, categoryTotals, money, varianceText, type BudgetLine, type Category } from "@mc/portal-core/finance/budget-format";
import { amendBudget, approveBudget, saveBudgetSheetUrl } from "./actions";
import { ArrowRight, CreditCard, ExternalLink, FileSpreadsheet } from "lucide-react";
import { docActionClass, docIconClass, docLinkClass, docLinksClass } from "@mc/portal-core/ui-misc";

export const metadata = { title: "Budgets" };

type Search = { org?: string; period?: string; msg?: string };
const CATS: Category[] = ["earned", "public", "private", "expense"];

// Task 2.6: an organization's General Operating budget and actuals for a fiscal year, from its sheet.
export default async function BudgetsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const [access, orgs, lines] = await Promise.all([getAccess(), myFinanceOrgs(), budgetLines()]);
  const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
  const periods = org ? (await periodsFor(org.id)).filter((p) => p.kind === "fiscal_year") : [];
  const period = periods.find((p) => p.id === s.period) ?? (periods.length === 1 ? periods[0] : undefined);

  return (
    <>
      <Breadcrumb items={[{ label: "Budgets" }]} />
      <h1>Budgets</h1>
      <p data-ui="hint" className={hintClass}>
        Each organization&apos;s General Operating budget and actual figures for a fiscal year (July to June), from its Budget &amp; Actuals
        sheet. Actuals are from the AO sheet; QuickBooks is the official record and is not connected to the portal.
      </p>
      <Notice msg={s.msg} />
      {orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s finance figures.</p>
      ) : (
        <Form prefetch={false} action="/budgets" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} aria-label="Choose a budget">
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="budget-org">Organization</label>
            <select id="budget-org" name="org" defaultValue={org ? orgRouteKey(org) : ""} required className={selectClass}>
              {!org && <option value="">Choose</option>}
              {orgs.map((o) => (
                <option key={o.id} value={orgRouteKey(o)}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          {org && (
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="budget-period">Fiscal year</label>
              <select id="budget-period" name="period" defaultValue={period?.id ?? ""} required className={selectClass}>
                {!period && <option value="">Choose</option>}
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <SubmitButton label={org ? "Open" : "Next"} pendingLabel="Opening…" />
        </Form>
      )}
      {org && periods.length === 0 && <p>There are no fiscal-year periods yet. An administrator adds them on Reporting periods.</p>}
      {org && period && access && <Budget org={org} period={period} lines={lines} isAdmin={access.is_admin} />}
    </>
  );
}

async function Budget({
  org,
  period,
  lines,
  isAdmin,
}: {
  org: { id: string; name: string; short_name: string };
  period: { id: string; name: string; starts_on: string; ends_on: string };
  lines: BudgetLine[];
  isAdmin: boolean;
}) {
  const b = await loadBudget(org.id, period.id);
  // The organization's Budget & Actuals sheet for this fiscal year (read only by finance readers).
  const sheet = await getDb()
    .orm.portal.BudgetSheetLink.where((row) => and(row.organizationId.eq(org.id), row.periodId.eq(period.id)))
    .first();
  const sheetUrl = sheet?.url ?? null;
  const who = (id: string) => b.names[id] ?? "someone";
  const inForce = b.inForce;
  // Every line that has a figure in the current import or the budget in force, in template order.
  const keys = new Map<string, { line: BudgetLine; item: string }>();
  for (const l of [...b.lines, ...(inForce?.lines ?? [])]) {
    const line = lines.find((x) => x.id === l.line_id);
    if (line) keys.set(`${l.line_id}|${l.item_name}`, { line, item: l.item_name });
  }
  const rows = [...keys.values()].sort((x, y) => x.line.sort - y.line.sort || x.item.localeCompare(y.item));
  const fig = (lineId: string, item: string) => b.lines.find((l) => l.line_id === lineId && l.item_name === item);
  const label = (line: BudgetLine, item: string) => (item ? `${line.name === "Other" ? "Other" : line.name}: ${item}` : line.name);
  const col = (pick: (l: (typeof b.lines)[number]) => number | null) => categoryTotals(b.lines.map((l) => ({ line_id: l.line_id, value: pick(l) })), lines);
  const totals = {
    proposed: col((l) => l.proposed),
    projected: col((l) => l.projected),
    actual: col((l) => l.actual),
    budget: inForce ? categoryTotals(inForce.lines.map((l) => ({ line_id: l.line_id, value: l.amount })), lines) : null,
  };
  const revenue = (t: Record<Category, number | null>) =>
    t.earned === null && t.public === null && t.private === null ? null : (t.earned ?? 0) + (t.public ?? 0) + (t.private ?? 0);
  const missingActual = b.lines.filter((l) => l.actual === null && lines.find((x) => x.id === l.line_id)?.category !== "inkind").length;
  const funding = lines.find((l) => l.name === "CASWJ Funding");
  const fundingFig = funding ? fig(funding.id, "") : undefined;
  const stamp = b.current ? `Actuals from AO sheet, imported ${formatDay(utahDay(b.current.created_at))} by ${who(b.current.created_by)}.` : "";

  return (
    <section data-ui="section" className={sectionClass} aria-labelledby="budget-h">
      <h2 id="budget-h">
        {org.short_name} {period.name}
      </h2>
      <p data-ui="hint" className={hintClass}>
        {formatDay(period.starts_on)} to {formatDay(period.ends_on)}.
      </p>
      <SheetCard
        url={sheetUrl}
        org={org}
        period={period}
        isAdmin={isAdmin}
        imported={
          !b.current
            ? null
            : inForce
              ? inForce.kind === "approved"
                ? `Approved by the Board, ${formatDay(inForce.decided_on)}`
                : `Amended (version ${inForce.number}), ${formatDay(inForce.decided_on)}`
              : `Proposed, imported ${formatDay(utahDay(b.current.created_at))}`
        }
      />
      {b.failed && (
        <ProblemMessage>
          <p>Some figures could not be loaded. Reload the page.</p>
        </ProblemMessage>
      )}
      {b.locked && (
        <div className={messageClass} role="status" data-ui="message">
          <p>The fiscal-year report is submitted, so imports, approvals, and amendments are closed until an administrator reopens it.</p>
        </div>
      )}
      {!b.current ? (
        <p>Nothing imported yet for this fiscal year.</p>
      ) : (
        <>
          <p>
            <strong>
              {inForce
                ? inForce.kind === "approved"
                  ? `Approved by the Board on ${formatDay(inForce.decided_on)}`
                  : `Amended (version ${inForce.number}) on ${formatDay(inForce.decided_on)}`
                : "Proposed, not approved yet"}
            </strong>
            . {stamp} QuickBooks is the official record; these figures are not audited or reconciled.
          </p>
          <div data-ui="table-wrap" className={tableWrapClass} id="budget-lines">
            <table className={tableClass} data-ui="table">
              <caption className="sr-only">Budget lines</caption>
              <thead>
                <tr>
                  <th scope="col">Line</th>
                  <th scope="col">Proposed</th>
                  <th scope="col">Projected</th>
                  <th scope="col">Actual (from AO sheet)</th>
                  <th scope="col">Variance, compared with Projected</th>
                </tr>
              </thead>
              <tbody>
                {(["earned", "public", "private", "expense", "inkind"] as Category[]).flatMap((cat) => {
                  const rs = rows.filter((r) => r.line.category === cat);
                  if (rs.length === 0) return [];
                  return [
                    <tr key={`h:${cat}`}>
                      <th scope="rowgroup" colSpan={5}>
                        {CATEGORY_LABEL[cat]}
                        {cat === "inkind" ? " (kept apart from revenue and expenses)" : ""}
                      </th>
                    </tr>,
                    ...rs.map(({ line, item }) => {
                      const f = fig(line.id, item);
                      return (
                        <tr key={`${line.id}|${item}`}>
                          <td>
                            {cat === "expense" ? `${line.grp}: ` : ""}
                            {label(line, item)}
                          </td>
                          <td>{money(f?.proposed ?? null)}</td>
                          <td>{money(f?.projected ?? null)}</td>
                          <td>{money(f?.actual ?? null)}</td>
                          <td>{varianceText(f?.actual ?? null, f?.projected ?? null)}</td>
                        </tr>
                      );
                    }),
                  ];
                })}
              </tbody>
            </table>
          </div>

          <h3>Totals</h3>
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <caption className="sr-only">Totals by category</caption>
              <thead>
                <tr>
                  <th scope="col">Total</th>
                  <th scope="col">Proposed</th>
                  <th scope="col">Projected</th>
                  <th scope="col">Actual (from AO sheet)</th>
                  <th scope="col">Variance, compared with Projected</th>
                </tr>
              </thead>
              <tbody>
                {CATS.flatMap((cat) => {
                  const row = (
                    <tr key={cat}>
                      <th scope="row">Total {CATEGORY_LABEL[cat].toLowerCase()}</th>
                      <td>{money(totals.proposed[cat])}</td>
                      <td>{money(totals.projected[cat])}</td>
                      <td>{money(totals.actual[cat])}</td>
                      <td>{varianceText(totals.actual[cat], totals.projected[cat])}</td>
                    </tr>
                  );
                  if (cat !== "private") return [row];
                  return [
                    row,
                    <tr key="revenue">
                      <th scope="row">Total operating revenue</th>
                      <td>{money(revenue(totals.proposed))}</td>
                      <td>{money(revenue(totals.projected))}</td>
                      <td>{money(revenue(totals.actual))}</td>
                      <td>{varianceText(revenue(totals.actual), revenue(totals.projected))}</td>
                    </tr>,
                  ];
                })}
                <tr>
                  <th scope="row">In-kind donations (kept apart)</th>
                  <td>{money(totals.proposed.inkind)}</td>
                  <td>{money(totals.projected.inkind)}</td>
                  <td>{money(totals.actual.inkind)}</td>
                  <td>{varianceText(totals.actual.inkind, totals.projected.inkind)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {missingActual > 0 && <p data-ui="hint" className={hintClass}>Incomplete: {missingActual} revenue or expense lines have no actual yet. Missing is not zero.</p>}
          {fundingFig && (
            <p>
              CASWJ Funding (the allocation CASWJ approves): {money(fundingFig.proposed)} proposed; {money(fundingFig.projected)} projected;{" "}
              {money(fundingFig.actual)} actual from the AO sheet.
            </p>
          )}

          <h3>Budget notes</h3>
          {b.current.notes ? <p className={feedbackBodyClass}>{b.current.notes}</p> : <p data-ui="hint" className={hintClass}>No budget notes in the sheet.</p>}
        </>
      )}

      {isAdmin && !b.locked && (
        <BudgetCsv
          key={`${b.current?.id ?? "none"}:${inForce?.id ?? "none"}`}
          org={{ id: org.id, name: org.name }}
          period={{ id: period.id, name: period.name }}
          lines={lines}
          approved={inForce?.lines ?? []}
        />
      )}

      {isAdmin && !b.locked && b.current && !inForce && (
        <details data-ui="card" className={`${cardClass} ${itemAddClass}`}>
          <summary className={detailsSummaryClass}>Record the Board&apos;s approval (administrators)</summary>
          <p data-ui="hint" className={hintClass}>The newest import&apos;s Proposed figures become the approved budget. Later imports never change it.</p>
          <form action={approveBudget} data-ui="form" className={formClass}>
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="period" value={period.id} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="approve-date">Date of the Board meeting</label>
              <input id="approve-date" name="decided_on" type="date" required className={inputClass} />
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="approve-note">Note (optional)</label>
              <input id="approve-note" name="note" maxLength={1000} className={inputClass} />
            </div>
            <div data-ui="form-actions" className={formActionsClass}>
              <SubmitButton label="Record approval" pendingLabel="Saving…" />
            </div>
          </form>
        </details>
      )}

      {isAdmin && !b.locked && inForce && (
        <details data-ui="card" className={`${cardClass} ${itemAddClass}`}>
          <summary className={detailsSummaryClass}>Record an amendment (administrators)</summary>
          <p data-ui="hint" className={hintClass}>An amendment is a new numbered version. The earlier versions stay. Leave an amount empty when it is not set.</p>
          <form action={amendBudget} data-ui="form" className={formClass}>
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="period" value={period.id} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="amend-date">Date approved</label>
              <input id="amend-date" name="decided_on" type="date" required className={inputClass} />
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="amend-reason">Why it is being amended</label>
              <textarea id="amend-reason" name="reason" required maxLength={1000} rows={2} className={textareaClass} />
            </div>
            {inForce.lines
              .map((l) => ({ ...l, line: lines.find((x) => x.id === l.line_id) }))
              .filter((l): l is typeof l & { line: BudgetLine } => Boolean(l.line))
              .sort((x, y) => x.line.sort - y.line.sort)
              .map((l) => (
                <div data-ui="field" className={fieldClass} key={`${l.line_id}|${l.item_name}`}>
                  <label htmlFor={`amend-${l.line_id}-${l.item_name}`}>
                    {l.line.grp}: {label(l.line, l.item_name)}
                  </label>
                  <input
                    id={`amend-${l.line_id}-${l.item_name}`}
                    name={`amount:${l.line_id}:${l.item_name}`}
                    inputMode="decimal"
                    defaultValue={l.amount === null ? "" : String(l.amount)} className={inputClass} />
                </div>
              ))}
            <div data-ui="form-actions" className={formActionsClass}>
              <SubmitButton label="Record amendment" pendingLabel="Saving…" />
            </div>
          </form>
        </details>
      )}

      {(b.imports.length > 0 || b.approvals.length > 0) && (
        <details className={reportExtraClass}>
          <summary className={detailsSummaryClass}>History ({b.imports.length} imports, {b.approvals.length} approvals and amendments)</summary>
          <ol className={historyClass}>
            {b.approvals.map((a) => (
              <li key={a.id}>
                {a.kind === "approved" ? "Approved by the Board" : `Amendment, version ${a.number}`} on {formatDay(a.decided_on)}, recorded by{" "}
                {who(a.created_by)}
                {a.note ? `. Note: ${a.note}` : ""}
                {a.reason ? `. Why: ${a.reason}` : ""}
              </li>
            ))}
            {b.imports.map((i, n) => (
              <li key={i.id}>
                {n === 0 ? "Current: " : ""}
                {i.file_name}, imported {formatDay(utahDay(i.created_at))} by {who(i.created_by)}: {i.rows_ready} lines,{" "}
                {i.rows_problem} rows not imported
                {i.total_warnings.length > 0 ? `, ${i.total_warnings.length} sheet totals differed from their lines` : ""}
                {i.problems.length > 0 && (
                  <ul>
                    {i.problems.map((p) => (
                      <li key={`${p.row}:${p.reason}`}>
                        Row {p.row}: {p.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

// The organization's Budget & Actuals Google Sheet for the year, as a file card (Dillon 2026-11-11): the same
// shape as the approved photo upload card, with an icon, a title, a hint, and the action on the right.
// Linked: a solid card with Open sheet. Not linked: a dashed card; administrators paste the link there.
function SheetCard({
  url,
  org,
  period,
  isAdmin,
  imported,
}: {
  url: string | null;
  imported: string | null;
  org: { id: string; short_name: string };
  period: { id: string; name: string };
  isAdmin: boolean;
}) {
  const form = (
    <form action={saveBudgetSheetUrl} className="mt-2 flex flex-wrap gap-2">
      <input type="hidden" name="org" value={org.id} />
      <input type="hidden" name="period" value={period.id} />
      <label htmlFor="sheet-url" className="sr-only">
        Google Sheet link for {org.short_name} {period.name}
      </label>
      <input
        id="sheet-url"
        name="url"
        type="url"
        defaultValue={url ?? ""}
        placeholder="https://docs.google.com/spreadsheets/..."
        className={inputClass + " min-h-11 flex-[1_1_240px] rounded-md border border-input bg-paper px-3 font-[inherit] text-navy"}
      />
      <SubmitButton label="Save link" pendingLabel="Saving…" variant="outline" />
    </form>
  );
  if (!url) {
    return (
      <div className="my-4 mb-6 flex flex-wrap items-center gap-4 rounded-xl border-2 border-dashed border-muted-foreground bg-panel p-6">
        <FileSpreadsheet className="h-9 w-9 shrink-0 self-start text-teal-deep" aria-hidden="true" />
        <div className="grid min-w-0 flex-[1_1_260px] gap-1">
          <strong className="font-heading text-[1.0625rem]">{isAdmin ? "Add the Budget & Actuals sheet" : "Budget & Actuals sheet"}</strong>
          <span data-ui="hint" className={hintClass}>
            {isAdmin
              ? `Paste the link to ${org.short_name}'s Google Sheet for ${period.name}. Only people who can see these figures will see it. Leave it empty to remove a link.`
              : `No sheet linked for ${org.short_name} ${period.name} yet.`}
          </span>
          {isAdmin && form}
        </div>
      </div>
    );
  }
  // Linked: the approved document link cards (annual report design, Budget section, Dillon 2026-11-11):
  // the sheet, and the budget imported into the portal when there is one.
  return (
    <>
      <div className={docLinksClass}>
        <a href={url} target="_blank" rel="noopener noreferrer" className={docLinkClass}>
          <FileSpreadsheet className={docIconClass} aria-hidden="true" />
          <span>
            <b>{period.name} Budget &amp; Actuals</b>
            <small>Google Sheets, opens in a new tab</small>
          </span>
          <span className={docActionClass}>
            Open
            <ExternalLink aria-hidden="true" />
          </span>
        </a>
        {imported && (
          <a href="#budget-lines" className={docLinkClass}>
            <CreditCard className={docIconClass} aria-hidden="true" />
            <span>
              <b>Imported budget in the portal</b>
              <small>{imported}</small>
            </span>
            <span className={docActionClass}>
              View
              <ArrowRight aria-hidden="true" />
            </span>
          </a>
        )}
      </div>
      {isAdmin && (
        <details className="mt-1">
          <summary className="w-fit cursor-pointer text-sm text-teal-deep underline">Change the sheet link</summary>
          {form}
        </details>
      )}
    </>
  );
}

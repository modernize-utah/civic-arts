import Form from "next/form";
import { fieldClass, filtersClass, formActionsClass, formGridClass, hintClass, inlineFormClass, sectionClass, selectClass, inputClass, setupListClass, periodListClass, periodSummaryClass, setupNameClass } from "@mc/portal-core/ui-classes";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { listOrgs } from "@mc/portal-core/admin/data";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { formatDay } from "@mc/portal-core/admin/history";
import { KIND_LABEL, KIND_ORDER, listPeriods, type Period } from "@mc/portal-core/admin/periods";
import { addPeriod, addYear, savePeriod, setArchived } from "./actions";

export const metadata = { title: "Reporting periods" };

// Task 2.1. Administrators only; the database refuses everyone else as well.
export default async function PeriodsPage({ searchParams }: { searchParams: Promise<{ msg?: string; org?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) {
    return (
      <>
        <Breadcrumb items={[{ label: "Reporting periods" }]} />
        <h1>Reporting periods</h1>
        <Notice msg="admin-only" />
      </>
    );
  }
  const [periods, orgs] = await Promise.all([listPeriods(), listOrgs()]);
  const orgName = Object.fromEntries(orgs.map((o) => [o.id, o.short_name]));
  const activeOrgs = orgs.filter((o) => o.active);
  const chosen = findOrgByRoute(orgs, s.org);
  const filter = s.org === "shared" ? "shared" : chosen ? orgRouteKey(chosen) : "";
  const shown = periods.filter((p) =>
    filter === "" ? true : filter === "shared" ? p.organization_id === null : p.organization_id === chosen?.id,
  );
  const thisYear = new Date().getFullYear();

  return (
    <>
      <Breadcrumb items={[{ label: "Reporting periods" }]} />
      <h1>Reporting periods</h1>
      <p data-ui="hint" className={hintClass}>
        Every reported number will belong to a period. Calendar and fiscal years are shared by all organizations; seasons
        belong to one organization; grant and custom periods belong to CASWJ or one organization and may overlap. Periods are
        archived, never deleted.
      </p>
      <Notice msg={s.msg} />

      <section aria-labelledby="add-year-h" data-ui="section" className={sectionClass} id="add-year">
        <h2 id="add-year-h">Add a calendar or fiscal year</h2>
        <form action={addYear} data-ui="form form-grid" className={formGridClass}>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="year-kind">Type</label>
            <select id="year-kind" name="kind" required defaultValue="calendar_year" className={selectClass}>
              <option value="calendar_year">Calendar year (January 1 to December 31)</option>
              <option value="fiscal_year">Fiscal year (July 1 to June 30)</option>
            </select>
          </div>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="year">Year it starts</label>
            <input id="year" name="year" type="number" inputMode="numeric" min={2000} max={2100} required defaultValue={thisYear} className={inputClass} />
          </div>
          <p data-ui="hint" className={hintClass}>The name and dates fill in: 2026, or FY 2026-2027 for a fiscal year starting July 1, 2026.</p>
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Add year" pendingLabel="Adding…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="add-period-h" data-ui="section" className={sectionClass} id="add-period">
        <h2 id="add-period-h">Add a season, grant period, or custom period</h2>
        <form action={addPeriod} data-ui="form form-grid" className={formGridClass}>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="period-kind">Type</label>
            <select id="period-kind" name="kind" required defaultValue="season" className={selectClass}>
              <option value="season">Season</option>
              <option value="grant">Grant period</option>
              <option value="custom">Custom period</option>
            </select>
          </div>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="period-org">Organization</label>
            <select id="period-org" name="organization_id" required defaultValue="" className={selectClass}>
              <option value="" disabled>
                Choose
              </option>
              {activeOrgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="period-name">Name</label>
            <input id="period-name" name="name" required maxLength={120} placeholder="For example, 2026-2027 Season" className={inputClass} />
          </div>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="period-start">Start date</label>
            <input id="period-start" name="starts_on" type="date" required className={inputClass} />
          </div>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="period-end">End date</label>
            <input id="period-end" name="ends_on" type="date" required className={inputClass} />
          </div>
          <p data-ui="hint" className={hintClass}>Seasons of one organization cannot overlap. For a grant period, use the grant&apos;s name.</p>
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Add period" pendingLabel="Adding…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="periods-h" data-ui="section" className={sectionClass} id="periods">
        <h2 id="periods-h">Periods</h2>
        <Form prefetch={false} action="/periods" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} role="search">
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="filter-org">Organization</label>
            <select id="filter-org" name="org" defaultValue={filter} className={selectClass}>
              <option value="">All</option>
              <option value="shared">Shared (calendar and fiscal years)</option>
              {orgs.map((o) => (
                <option key={o.id} value={orgRouteKey(o)}>
                  {o.short_name}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton label="Filter" pendingLabel="Filtering…" variant="outline" />
        </Form>

        {shown.length === 0 && <p>No periods yet.</p>}
        {KIND_ORDER.map((kind) => {
          const list = shown.filter((p) => p.kind === kind);
          if (list.length === 0) return null;
          return (
            <div key={kind}>
              <h3>{KIND_LABEL[kind]}</h3>
              <ul className={`${setupListClass} ${periodListClass}`}>
                {list.map((p) => (
                  <PeriodRow key={p.id} p={p} org={p.organization_id ? orgName[p.organization_id] ?? "" : "All organizations"} />
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </>
  );
}

function PeriodRow({ p, org }: { p: Period; org: string }) {
  const fixed = p.kind === "calendar_year" || p.kind === "fiscal_year";
  return (
    <li id={`p-${p.id}`}>
      <p className={periodSummaryClass}>
        <strong>{p.name}</strong> · {org} · {formatDay(p.starts_on)} to {formatDay(p.ends_on)}{" "}
        {p.archived_at ? <Badge tone="muted">Archived</Badge> : <Badge tone="good">In use</Badge>}
      </p>
      <form action={savePeriod} data-ui="inline-form" className={inlineFormClass}>
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="expected" value={p.updated_at} />
        <label htmlFor={`name-${p.id}`}>Name</label>
        <input id={`name-${p.id}`} name="name" defaultValue={p.name} required maxLength={120} className={inputClass + " " + setupNameClass} />
        {!fixed && (
          <>
            <label htmlFor={`start-${p.id}`}>Start</label>
            <input id={`start-${p.id}`} name="starts_on" type="date" defaultValue={p.starts_on} required className={inputClass} />
            <label htmlFor={`end-${p.id}`}>End</label>
            <input id={`end-${p.id}`} name="ends_on" type="date" defaultValue={p.ends_on} required className={inputClass} />
          </>
        )}
        <SubmitButton label={`Save ${p.name}`} pendingLabel="Saving…" variant="outline" />
      </form>
      <form action={setArchived} data-ui="inline-form" className={inlineFormClass}>
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="expected" value={p.updated_at} />
        <input type="hidden" name="archive" value={p.archived_at ? "no" : "yes"} />
        <SubmitButton
          label={p.archived_at ? `Restore ${p.name}` : `Archive ${p.name}`}
          pendingLabel={p.archived_at ? "Restoring…" : "Archiving…"}
          variant="outline"
        />
      </form>
    </li>
  );
}

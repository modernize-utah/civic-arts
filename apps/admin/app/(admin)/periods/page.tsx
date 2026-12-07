import Form from "next/form";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { listOrgs } from "@/lib/admin/data";
import { formatDay } from "@/lib/admin/history";
import { KIND_LABEL, KIND_ORDER, listPeriods, type Period } from "@/lib/admin/periods";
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
  const filter = s.org ?? "";
  const shown = periods.filter((p) =>
    filter === "" ? true : filter === "shared" ? p.organization_id === null : p.organization_id === filter,
  );
  const thisYear = new Date().getFullYear();

  return (
    <>
      <Breadcrumb items={[{ label: "Reporting periods" }]} />
      <h1>Reporting periods</h1>
      <p className="hint">
        Every reported number will belong to a period. Calendar and fiscal years are shared by all organizations; seasons
        belong to one organization; grant and custom periods belong to CASWJ or one organization and may overlap. Periods are
        archived, never deleted.
      </p>
      <Notice msg={s.msg} />

      <section aria-labelledby="add-year-h" className="section" id="add-year">
        <h2 id="add-year-h">Add a calendar or fiscal year</h2>
        <form action={addYear} className="form form-grid">
          <div className="field">
            <label htmlFor="year-kind">Type</label>
            <select id="year-kind" name="kind" required defaultValue="calendar_year">
              <option value="calendar_year">Calendar year (January 1 to December 31)</option>
              <option value="fiscal_year">Fiscal year (July 1 to June 30)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="year">Year it starts</label>
            <input id="year" name="year" type="number" inputMode="numeric" min={2000} max={2100} required defaultValue={thisYear} />
          </div>
          <p className="hint">The name and dates fill in: 2026, or FY 2026-2027 for a fiscal year starting July 1, 2026.</p>
          <div className="form-actions">
            <SubmitButton label="Add year" pendingLabel="Adding…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="add-period-h" className="section" id="add-period">
        <h2 id="add-period-h">Add a season, grant period, or custom period</h2>
        <form action={addPeriod} className="form form-grid">
          <div className="field">
            <label htmlFor="period-kind">Type</label>
            <select id="period-kind" name="kind" required defaultValue="season">
              <option value="season">Season</option>
              <option value="grant">Grant period</option>
              <option value="custom">Custom period</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="period-org">Organization</label>
            <select id="period-org" name="organization_id" required defaultValue="">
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
          <div className="field">
            <label htmlFor="period-name">Name</label>
            <input id="period-name" name="name" required maxLength={120} placeholder="For example, 2026-2027 Season" />
          </div>
          <div className="field">
            <label htmlFor="period-start">Start date</label>
            <input id="period-start" name="starts_on" type="date" required />
          </div>
          <div className="field">
            <label htmlFor="period-end">End date</label>
            <input id="period-end" name="ends_on" type="date" required />
          </div>
          <p className="hint">Seasons of one organization cannot overlap. For a grant period, use the grant&apos;s name.</p>
          <div className="form-actions">
            <SubmitButton label="Add period" pendingLabel="Adding…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="periods-h" className="section" id="periods">
        <h2 id="periods-h">Periods</h2>
        <Form prefetch={false} action="/periods" key={JSON.stringify(s)} className="filters" role="search">
          <div className="field">
            <label htmlFor="filter-org">Organization</label>
            <select id="filter-org" name="org" defaultValue={filter}>
              <option value="">All</option>
              <option value="shared">Shared (calendar and fiscal years)</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.short_name}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton label="Filter" pendingLabel="Filtering…" className="btn btn-secondary" />
        </Form>

        {shown.length === 0 && <p>No periods yet.</p>}
        {KIND_ORDER.map((kind) => {
          const list = shown.filter((p) => p.kind === kind);
          if (list.length === 0) return null;
          return (
            <div key={kind}>
              <h3>{KIND_LABEL[kind]}</h3>
              <ul className="setup-list period-list">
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
      <p className="period-summary">
        <strong>{p.name}</strong> · {org} · {formatDay(p.starts_on)} to {formatDay(p.ends_on)}{" "}
        {p.archived_at ? <Badge tone="muted">Archived</Badge> : <Badge tone="good">In use</Badge>}
      </p>
      <form action={savePeriod} className="inline-form">
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="expected" value={p.updated_at} />
        <label htmlFor={`name-${p.id}`}>Name</label>
        <input id={`name-${p.id}`} name="name" defaultValue={p.name} required maxLength={120} className="setup-name" />
        {!fixed && (
          <>
            <label htmlFor={`start-${p.id}`}>Start</label>
            <input id={`start-${p.id}`} name="starts_on" type="date" defaultValue={p.starts_on} required />
            <label htmlFor={`end-${p.id}`}>End</label>
            <input id={`end-${p.id}`} name="ends_on" type="date" defaultValue={p.ends_on} required />
          </>
        )}
        <SubmitButton label={`Save ${p.name}`} pendingLabel="Saving…" className="btn btn-secondary" />
      </form>
      <form action={setArchived} className="inline-form">
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="expected" value={p.updated_at} />
        <input type="hidden" name="archive" value={p.archived_at ? "no" : "yes"} />
        <SubmitButton
          label={p.archived_at ? `Restore ${p.name}` : `Archive ${p.name}`}
          pendingLabel={p.archived_at ? "Restoring…" : "Archiving…"}
          className="btn btn-secondary"
        />
      </form>
    </li>
  );
}

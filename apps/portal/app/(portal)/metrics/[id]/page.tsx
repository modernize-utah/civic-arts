import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { LabelFields, MeaningFields } from "@/components/MetricFields";
import { getAccess } from "@/lib/data/client";
import { getMetric } from "@/lib/admin/metrics";
import { formatDay } from "@/lib/admin/history";
import { AREAS, ENTRIES, FREQUENCIES, PERIOD_TYPES, REPORTED_BY, STATUSES, UNITS, currentVersion } from "@/lib/admin/metrics-format";
import { addVersion, saveLabels, setRetired } from "../actions";

export const metadata = { title: "Metric" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MetricPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const { id } = await params;
  const { msg } = await searchParams;
  if (!UUID.test(id)) notFound();
  const [access, m] = await Promise.all([getAccess(), getMetric(id)]);
  if (!m) notFound();
  const isAdmin = Boolean(access?.is_admin);
  const v = currentVersion(m);

  return (
    <>
      <Breadcrumb items={[{ href: "/metrics", label: "Metrics" }, { label: m.name }]} />
      <div className="page-head">
        <h1>{m.name}</h1>
        {m.retired_at ? (
          <Badge tone="muted">Retired</Badge>
        ) : m.status === "open" ? (
          <Badge tone="warn">Open: definition not confirmed</Badge>
        ) : (
          <Badge tone="good">Confirmed</Badge>
        )}
      </div>
      <Notice msg={msg} />

      <section aria-labelledby="details-h" className="section" id="details">
        <h2 id="details-h">Version {m.current_version}</h2>
        {v && (
          <dl className="details">
            <dt>Definition</dt>
            <dd>{v.definition}</dd>
            <dt>Unit</dt>
            <dd>{UNITS[v.unit]}</dd>
            <dt>Entered or calculated</dt>
            <dd>{v.calculated ? `Calculated: ${v.formula}` : "Entered"}</dd>
            <dt>Period type</dt>
            <dd>{PERIOD_TYPES[v.period_type]}</dd>
            <dt>Area</dt>
            <dd>{AREAS[m.area]}</dd>
            <dt>Reported by</dt>
            <dd>{REPORTED_BY[m.reported_by]}</dd>
            <dt>Frequency</dt>
            <dd>{FREQUENCIES[m.frequency]}</dd>
            <dt>How the number gets into the portal</dt>
            <dd>{ENTRIES[m.entry]}</dd>
            <dt>Source today</dt>
            <dd>{m.source ?? "Not given"}</dd>
            <dt>Status</dt>
            <dd>{STATUSES[m.status]}</dd>
          </dl>
        )}
      </section>

      <section aria-labelledby="versions-h" className="section" id="versions">
        <h2 id="versions-h">Versions</h2>
        <ol className="history">
          {m.versions.map((ver) => (
            <li key={ver.id}>
              <strong>Version {ver.version}</strong>,{" "}
              {ver.effective_on ? `from ${formatDay(ver.effective_on)}` : "from the start"}
              {ver.reason ? `. Why: ${ver.reason}` : ""}
              <div className="hint">
                {UNITS[ver.unit]}, {ver.calculated ? `calculated: ${ver.formula}` : "entered"}, {PERIOD_TYPES[ver.period_type]}.{" "}
                {ver.definition}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {isAdmin && (
        <>
          <section aria-labelledby="labels-h" className="section" id="labels">
            <h2 id="labels-h">Change labels</h2>
            <p className="hint">These do not change the meaning, so the version stays the same. The history keeps every change.</p>
            <form action={saveLabels} className="form form-grid">
              <input type="hidden" name="id" value={m.id} />
              <input type="hidden" name="expected" value={m.updated_at} />
              <LabelFields prefix="edit" m={m} />
              <div className="form-actions">
                <SubmitButton label="Save labels" pendingLabel="Saving…" />
              </div>
            </form>
          </section>

          <section aria-labelledby="new-version-h" className="section" id="new-version">
            <h2 id="new-version-h">Change the meaning (new version)</h2>
            <p className="hint">
              Saves version {m.current_version + 1}. Numbers already entered keep version {m.current_version}.
            </p>
            <form action={addVersion} className="form form-grid">
              <input type="hidden" name="id" value={m.id} />
              <MeaningFields prefix="ver" v={v} />
              <div className="field">
                <label htmlFor="ver-effective">Takes effect on</label>
                <input id="ver-effective" name="effective_on" type="date" required />
              </div>
              <div className="field field-wide">
                <label htmlFor="ver-reason">Why it is changing</label>
                <textarea id="ver-reason" name="reason" required maxLength={1000} rows={2} />
              </div>
              <div className="form-actions">
                <SubmitButton label="Save new version" pendingLabel="Saving…" />
              </div>
            </form>
          </section>

          <section aria-labelledby="retire-h" className="section" id="retire">
            <h2 id="retire-h">{m.retired_at ? "Restore" : "Retire"}</h2>
            <form action={setRetired} className="inline-form">
              <input type="hidden" name="id" value={m.id} />
              <input type="hidden" name="expected" value={m.updated_at} />
              <input type="hidden" name="retire" value={m.retired_at ? "no" : "yes"} />
              <p className="hint">
                {m.retired_at
                  ? "Restoring puts it back in use."
                  : "A retired metric stays in the catalog with its versions; it is never deleted."}
              </p>
              <SubmitButton
                label={m.retired_at ? "Restore metric" : "Retire metric"}
                pendingLabel={m.retired_at ? "Restoring…" : "Retiring…"}
                className="btn btn-secondary"
              />
            </form>
          </section>
        </>
      )}
    </>
  );
}

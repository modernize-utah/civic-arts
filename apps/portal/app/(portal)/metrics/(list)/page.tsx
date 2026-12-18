import Link from "next/link";
import { fieldClass, filtersClass, formActionsClass, formGridClass, hintClass, sectionClass, tableWrapClass, selectClass, tableClass } from "@mc/portal-core/ui-classes";
import { rowEditTdClass, rowEditThClass } from "@mc/portal-core/ui-misc";
import { iconButtonClassName } from "@mc/ui";
import { Pencil } from "lucide-react";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { ChipGroup, FilterForm } from "@mc/portal-core/components/ChipGroup";
import { LabelFields, MeaningFields } from "@/components/MetricFields";
import { getAccess } from "@/lib/data/client";
import { listMetrics } from "@/lib/admin/metrics";
import {
  AREAS,
  FREQUENCIES,
  PERIOD_TYPES,
  REPORTED_BY,
  UNITS,
  currentVersion,
  isKey,
  type Area,
} from "@mc/portal-core/admin/metrics-format";
import { addMetric } from "../actions";

export const metadata = { title: "Metrics" };

type Search = { msg?: string; area?: string; status?: string };

// Task 2.2: the metric catalog. Everyone signed in reads it; only administrators see the add form.
export default async function MetricsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const [access, metrics] = await Promise.all([getAccess(), listMetrics()]);
  const isAdmin = Boolean(access?.is_admin);
  const area = s.area && isKey(AREAS, s.area) ? s.area : "";
  const status = s.status === "confirmed" || s.status === "open" || s.status === "retired" ? s.status : "";
  const shown = metrics.filter(
    (m) =>
      (!area || m.area === area) &&
      (status === "retired" ? m.retired_at : !status ? true : !m.retired_at && m.status === status),
  );

  return (
    <>
      <Breadcrumb items={[{ label: "Metrics" }]} />
      <h1>Metrics</h1>
      <p data-ui="hint" className={hintClass}>
        What each reported number means. A change of meaning makes a new version, and
        numbers keep the version they were entered under. {isAdmin ? "" : "Only administrators can change the catalog."}
      </p>
      <Notice msg={s.msg} />

      <FilterForm prefetch={false} action="/metrics" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} role="search">
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="filter-area">Area</label>
          <select id="filter-area" name="area" defaultValue={area} className={selectClass}>
            <option value="">All</option>
            {Object.entries(AREAS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <ChipGroup
          legend="Status"
          name="status"
          action="/metrics"
          query={{ area, status }}
          value={status}
          options={[
            { value: "", label: "All" },
            { value: "confirmed", label: "Confirmed" },
            { value: "open", label: "Open" },
            { value: "retired", label: "Retired" },
          ]}
        />
        <SubmitButton label="Filter" pendingLabel="Filtering…" variant="outline" />
      </FilterForm>

      <section aria-labelledby="metrics-h" data-ui="section" className={sectionClass} id="metrics">
        <h2 id="metrics-h">
          Catalog, {shown.length} {shown.length === 1 ? "metric" : "metrics"}
        </h2>
        {shown.length === 0 && <p>No metrics match.</p>}
        {(Object.keys(AREAS) as Area[]).map((a) => {
          const list = shown.filter((m) => m.area === a);
          if (list.length === 0) return null;
          return (
            <div key={a}>
              <h3>{AREAS[a]}</h3>
              <div data-ui="table-wrap" className={tableWrapClass}>
                <table className={tableClass} data-ui="table">
                  <caption className="sr-only">
                    {AREAS[a]} metrics, {list.length} shown
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Metric</th>
                      <th scope="col">Unit</th>
                      <th scope="col">Entered or calculated</th>
                      <th scope="col">Reported by</th>
                      <th scope="col">Frequency</th>
                      <th scope="col">Period</th>
                      <th scope="col">Status</th>
                      {isAdmin && (
                        <th scope="col" className={rowEditThClass}>
                          <span className="sr-only">Edit</span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((m) => {
                      const v = currentVersion(m);
                      return (
                        <tr key={m.id}>
                          <td>
                            <Link href={`/metrics/${m.id}`}>{m.name}</Link>
                            <div data-ui="hint" className={hintClass}>Version {m.current_version}</div>
                          </td>
                          <td>{v ? UNITS[v.unit] : ""}</td>
                          <td>{v ? (v.calculated ? "Calculated" : "Entered") : ""}</td>
                          <td>{REPORTED_BY[m.reported_by]}</td>
                          <td>{FREQUENCIES[m.frequency]}</td>
                          <td>{v ? PERIOD_TYPES[v.period_type] : ""}</td>
                          <td>
                            {m.retired_at ? (
                              <Badge tone="muted">Retired</Badge>
                            ) : m.status === "open" ? (
                              <Badge tone="warn">Open</Badge>
                            ) : (
                              <Badge tone="good">Confirmed</Badge>
                            )}
                          </td>
                          {isAdmin && (
                            <td className={rowEditTdClass}>
                              <Link href={`/metrics/${m.id}`} className={iconButtonClassName} aria-label={`Edit ${m.name}`} title="Edit">
                                <Pencil aria-hidden="true" focusable="false" />
                              </Link>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </section>

      {isAdmin && (
        <section aria-labelledby="add-metric-h" data-ui="section" className={sectionClass} id="add-metric">
          <h2 id="add-metric-h">Add a metric</h2>
          <form action={addMetric} data-ui="form form-grid" className={formGridClass}>
            <LabelFields prefix="new" />
            <MeaningFields prefix="new" />
            <p data-ui="hint" className={hintClass}>Use a definition from the CASWJ files or confirmed by Dillon. Mark it Open if any part is unclear.</p>
            <div data-ui="form-actions" className={formActionsClass}>
              <SubmitButton label="Add metric" pendingLabel="Adding…" />
            </div>
          </form>
        </section>
      )}
    </>
  );
}

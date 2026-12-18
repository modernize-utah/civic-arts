import { AREAS, ENTRIES, FREQUENCIES, PERIOD_TYPES, REPORTED_BY, STATUSES, UNITS, type Metric, type MetricVersion } from "@mc/portal-core/admin/metrics-format";
import { fieldClass, hintClass, selectClass, inputClass, textareaClass } from "@mc/portal-core/ui-classes";

// Task 2.2 form fields, shared by "Add a metric" and the metric page. Labels change in place;
// meaning fields make a new version.

function Select<T extends Record<string, string>>({
  id,
  name,
  label,
  options,
  value,
}: {
  id: string;
  name: string;
  label: string;
  options: T;
  value?: string;
}) {
  return (
    <div data-ui="field" className={fieldClass}>
      <label htmlFor={id}>{label}</label>
      <select id={id} name={name} required defaultValue={value ?? Object.keys(options)[0]} className={selectClass}>
        {Object.entries(options).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </div>
  );
}

export function LabelFields({ prefix, m }: { prefix: string; m?: Metric }) {
  return (
    <>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-name`}>Name</label>
        <input id={`${prefix}-name`} name="name" required maxLength={160} defaultValue={m?.name} className={inputClass} />
      </div>
      <Select id={`${prefix}-area`} name="area" label="Area" options={AREAS} value={m?.area} />
      <Select id={`${prefix}-by`} name="reported_by" label="Reported by" options={REPORTED_BY} value={m?.reported_by} />
      <Select id={`${prefix}-freq`} name="frequency" label="Frequency" options={FREQUENCIES} value={m?.frequency} />
      <Select id={`${prefix}-status`} name="status" label="Status" options={STATUSES} value={m?.status} />
      <div data-ui="field" className={fieldClass}>
        <Select id={`${prefix}-entry`} name="entry" label="How the number gets into the portal" options={ENTRIES} value={m?.entry ?? "typed"} />
        <p data-ui="hint" className={hintClass}>
          &ldquo;People type it in&rdquo; adds a box on the Reporting page (per period or monthly only). The other choices need an
          import, events or enrollment, or a small programming change.
        </p>
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-source`}>Source today</label>
        <input id={`${prefix}-source`} name="source" maxLength={300} defaultValue={m?.source ?? ""} className={inputClass} />
      </div>
    </>
  );
}

export function MeaningFields({ prefix, v }: { prefix: string; v?: MetricVersion }) {
  return (
    <>
      <div data-ui="field" className={fieldClass + " field-wide"}>
        <label htmlFor={`${prefix}-def`}>Definition</label>
        <textarea id={`${prefix}-def`} name="definition" required maxLength={2000} rows={3} defaultValue={v?.definition} className={textareaClass} />
      </div>
      <Select id={`${prefix}-unit`} name="unit" label="Unit" options={UNITS} value={v?.unit} />
      <Select id={`${prefix}-period`} name="period_type" label="Period type" options={PERIOD_TYPES} value={v?.period_type} />
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-calc`}>Entered or calculated</label>
        <select id={`${prefix}-calc`} name="calculated" defaultValue={v?.calculated ? "yes" : "no"} className={selectClass}>
          <option value="no">Entered</option>
          <option value="yes">Calculated</option>
        </select>
      </div>
      <div data-ui="field" className={fieldClass + " field-wide"}>
        <label htmlFor={`${prefix}-formula`}>Formula in plain words (calculated metrics only)</label>
        <textarea id={`${prefix}-formula`} name="formula" maxLength={1000} rows={2} defaultValue={v?.formula ?? ""} className={textareaClass} />
      </div>
    </>
  );
}

import Form from "next/form";
import { cardClass, checkClass, fieldClass, fieldsetFieldClass, filtersClass, hintClass, inlineFormClass, selectClass, inputClass, textareaClass, checkInputClass, reportExtraClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { inlineFormFieldClass } from "@mc/portal-core/ui-annual";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { fillPrompt, SECTIONS } from "@mc/portal-core/annual/format";
import { saveReportQuestion, saveReportYear } from "../actions";
import { questionListClass, questionRetiredClass, stackFormClass } from "@mc/portal-core/ui-annual";

export const metadata = { title: "Report years" };

type Search = { year?: string; msg?: string };
type Year = {
  year: number; created_on: string; opens_at: string | null; deadline_at: string | null; board_review_starts_on: string | null;
  board_review_ends_on: string | null; board_meeting_on: string | null; finalized_on: string | null; id: string;
};
type Question = {
  id: string; key: string; version: number; section: string; position: number; label: string | null; title: string | null; prompt: string;
  factors: string[]; answer_type: string; max_entries: number | null; required: boolean; shows: string | null; retired_at: string | null;
};

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}
function asDay(value: Date | string | null | undefined) {
  const iso = asIso(value);
  return iso ? iso.slice(0, 10) : null;
}

// Utah wall-clock time for a datetime-local field ("2027-02-14T23:59").
const utahLocal = (iso: string | null) => (iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "America/Denver" }).replace(" ", "T").slice(0, 16) : "");
const QUESTION_SECTIONS = SECTIONS.filter((s) => ["reflection", "financial_compliance", "financial_planning"].includes(s.key));
const TYPES = [
  { value: "text", label: "Written answer" },
  { value: "number", label: "Whole number" },
  { value: "entries", label: "Up to a few entries" },
  { value: "venue_capacity", label: "One choice per venue used" },
];
const SHOWS = [
  { value: "", label: "Nothing" },
  { value: "attendance", label: "Attendance" },
  { value: "volunteer_hours", label: "Volunteer hours" },
  { value: "goals", label: "Goals and results link" },
  { value: "budget", label: "Budget link" },
];

// Task 4.2 decision 1 and criterion 9: administrators set each report year's dates and keep its question list.
export default async function ReportYearsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const access = await getAccess();
  if (!access?.is_admin) redirect("/annual");
  const s = await searchParams;
  const yearRows = await getDb().orm.portal.ReportYear.all();
  const years: Year[] = [...yearRows]
    .sort((a, b) => b.year - a.year)
    .map((y) => ({
      id: y.id,
      year: y.year,
      created_on: asDay(y.createdOn)!,
      opens_at: asIso(y.opensAt),
      deadline_at: asIso(y.deadlineAt),
      board_review_starts_on: asDay(y.boardReviewStartsOn),
      board_review_ends_on: asDay(y.boardReviewEndsOn),
      board_meeting_on: asDay(y.boardMeetingOn),
      finalized_on: asDay(y.finalizedOn),
    }));
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  const questionRows = year
    ? await getDb().orm.portal.ReportQuestion.where((row) => row.yearId.eq(year.id)).all()
    : [];
  const all: Question[] = [...questionRows]
    .sort((a, b) => b.version - a.version)
    .map((q) => ({
      id: q.id,
      key: q.key,
      version: q.version,
      section: q.section,
      position: q.position,
      label: q.label,
      title: q.title,
      prompt: q.prompt,
      factors: [...q.factors],
      answer_type: q.answerType,
      max_entries: q.maxEntries,
      required: q.required,
      shows: q.shows,
      retired_at: asIso(q.retiredAt),
    }));
  const current = Object.values(Object.fromEntries([...all].reverse().map((q) => [q.key, q])))
    .sort((a, b) => a.section.localeCompare(b.section) || a.position - b.position);
  const nextYear = (years[0]?.year ?? new Date().getFullYear()) + 1;

  return (
    <>
      <Breadcrumb items={[{ href: "/annual", label: "Annual report" }, { label: "Report years" }]} />
      <h1>Report years</h1>
      <p data-ui="hint" className={hintClass}>
        Each report year has its own dates, in Utah time. Before Opens, AOs can read the questions but not answer. At the Deadline the report
        closes for everyone. A new year starts with a copy of the previous year&apos;s questions.
      </p>
      <Notice msg={s.msg} />

      <Form prefetch={false} action="/annual/years" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} aria-label="Choose a year">
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="ry-year">Year</label>
          <select id="ry-year" name="year" defaultValue={year?.year} className={selectClass}>
            {years.map((y) => <option key={y.year} value={y.year}>{y.year}</option>)}
          </select>
        </div>
        <SubmitButton label="Open" pendingLabel="Opening…" variant="outline" />
      </Form>

      {year && (
        <section data-ui="card" className={cardClass} aria-labelledby="dates-h">
          <h2 id="dates-h">{year.year} dates</h2>
          <p data-ui="hint" className={hintClass}>Created {year.created_on}.</p>
          <form action={saveReportYear} className={stackFormClass}>
            <input type="hidden" name="year" value={year.year} />
            <div data-ui="field" className={fieldClass}><label htmlFor="opens">Opens (AOs can start answering)</label><input id="opens" type="datetime-local" name="opens_at" defaultValue={utahLocal(year.opens_at)} className={inputClass} /></div>
            <div data-ui="field" className={fieldClass}><label htmlFor="deadline">Deadline (the report closes)</label><input id="deadline" type="datetime-local" name="deadline_at" defaultValue={utahLocal(year.deadline_at)} className={inputClass} /></div>
            <div data-ui="field" className={fieldClass}><label htmlFor="bs">Board review starts</label><input id="bs" type="date" name="board_starts" defaultValue={year.board_review_starts_on ?? ""} className={inputClass} /></div>
            <div data-ui="field" className={fieldClass}><label htmlFor="be">Board review ends</label><input id="be" type="date" name="board_ends" defaultValue={year.board_review_ends_on ?? ""} className={inputClass} /></div>
            <div data-ui="field" className={fieldClass}><label htmlFor="bm">Board meeting</label><input id="bm" type="date" name="meeting" defaultValue={year.board_meeting_on ?? ""} className={inputClass} /></div>
            <div data-ui="field" className={fieldClass}><label htmlFor="fin">Finalized</label><input id="fin" type="date" name="finalized" defaultValue={year.finalized_on ?? ""} className={inputClass} /></div>
            <SubmitButton label="Save dates" pendingLabel="Saving…" />
          </form>
        </section>
      )}

      <section data-ui="card" className={cardClass} aria-labelledby="new-h">
        <h2 id="new-h">Add a report year</h2>
        <form action={saveReportYear} data-ui="inline-form" className={inlineFormClass}>
          <div data-ui="field" className={`${fieldClass} ${inlineFormFieldClass}`}><label htmlFor="ny">Year</label><input id="ny" name="year" inputMode="numeric" defaultValue={nextYear} className={inputClass} /></div>
          <SubmitButton label="Add year" pendingLabel="Adding…" variant="outline" />
        </form>
      </section>

      {year && (
        <section data-ui="card" className={cardClass} aria-labelledby="q-h">
          <h2 id="q-h">{year.year} questions</h2>
          <p data-ui="hint" className={hintClass}>
            Changing a question that someone has already answered makes a new version; their answer stays with the wording they answered.
            {" "}{"{year}"}, {"{next_year}"}, {"{fy_current}"}, and {"{fy_next}"} are filled in on the report.
          </p>
          {QUESTION_SECTIONS.map((sec) => (
            <div key={sec.key}>
              <h3>{sec.title}</h3>
              <ol className={questionListClass}>
                {current.filter((q) => q.section === sec.key).map((q) => (
                  <li key={q.key} id={`q-${q.key}`} className={q.retired_at ? questionRetiredClass : undefined}>
                    <p>
                      <strong>{q.label ? `${q.label}. ` : ""}{fillPrompt(q.title, year.year) || "(continued)"}</strong>
                      {" "}<span data-ui="hint" className={hintClass}>{q.key}, version {q.version}{q.retired_at ? ", removed" : ""}{q.required ? "" : ", optional"}</span>
                    </p>
                    <p>{fillPrompt(q.prompt, year.year)}</p>
                    <details className={reportExtraClass}>
                      <summary className={detailsSummaryClass}>Change</summary>
                      <QuestionForm year={year.year} q={q} />
                    </details>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <details className={reportExtraClass}>
            <summary className={detailsSummaryClass}>Add a question</summary>
            <QuestionForm year={year.year} />
          </details>
        </section>
      )}
    </>
  );
}

function QuestionForm({ year, q }: { year: number; q?: Question }) {
  const id = q?.key ?? "new";
  return (
    <form action={saveReportQuestion} className={stackFormClass}>
      <input type="hidden" name="year" value={year} />
      {q ? <input type="hidden" name="key" value={q.key} /> : (
        <div data-ui="field" className={fieldClass}><label htmlFor={`${id}-key`}>Key (lowercase letters, numbers, underscores)</label><input id={`${id}-key`} name="key" required pattern="[a-z0-9_]{1,40}" className={inputClass} /></div>
      )}
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${id}-section`}>Section</label>
        <select id={`${id}-section`} name="section" defaultValue={q?.section ?? "reflection"} className={selectClass}>
          {QUESTION_SECTIONS.map((s) => <option key={s.key} value={s.key}>{s.title}</option>)}
        </select>
      </div>
      <div data-ui="field" className={fieldClass}><label htmlFor={`${id}-pos`}>Order</label><input id={`${id}-pos`} name="position" inputMode="numeric" defaultValue={q?.position ?? 500} className={inputClass} /></div>
      <div data-ui="field" className={fieldClass}><label htmlFor={`${id}-label`}>Number shown (optional)</label><input id={`${id}-label`} name="label" maxLength={20} defaultValue={q?.label ?? ""} className={inputClass} /></div>
      <div data-ui="field" className={fieldClass}><label htmlFor={`${id}-title`}>Title (optional)</label><input id={`${id}-title`} name="title" maxLength={200} defaultValue={q?.title ?? ""} className={inputClass} /></div>
      <div data-ui="field" className={fieldClass}><label htmlFor={`${id}-prompt`}>Question</label><textarea id={`${id}-prompt`} name="prompt" rows={4} maxLength={2000} required defaultValue={q?.prompt ?? ""} className={textareaClass} /></div>
      <fieldset data-ui="field" className={fieldsetFieldClass}>
        <legend>Factors</legend>
        <label data-ui="check" className={checkClass}><input type="checkbox" name="factor_wellness" defaultChecked={q?.factors.includes("wellness")} className={checkInputClass} /> Wellness</label>
        <label data-ui="check" className={checkClass}><input type="checkbox" name="factor_impact" defaultChecked={q?.factors.includes("impact")} className={checkInputClass} /> Impact</label>
      </fieldset>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${id}-type`}>Answer type</label>
        <select id={`${id}-type`} name="answer_type" defaultValue={q?.answer_type ?? "text"} className={selectClass}>
          {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      <div data-ui="field" className={fieldClass}><label htmlFor={`${id}-max`}>Entries allowed (for entries)</label><input id={`${id}-max`} name="max_entries" inputMode="numeric" defaultValue={q?.max_entries ?? 3} className={inputClass} /></div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${id}-shows`}>Portal numbers shown beside it</label>
        <select id={`${id}-shows`} name="shows" defaultValue={q?.shows ?? ""} className={selectClass}>
          {SHOWS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      <label data-ui="check" className={checkClass}><input type="checkbox" name="required" defaultChecked={q ? q.required : true} className={checkInputClass} /> Required</label>
      {q && <label data-ui="check" className={checkClass}><input type="checkbox" name="retire" defaultChecked={Boolean(q.retired_at)} className={checkInputClass} /> Remove from the report</label>}
      <SubmitButton label={q ? "Save question" : "Add question"} pendingLabel="Saving…" variant="outline" />
    </form>
  );
}

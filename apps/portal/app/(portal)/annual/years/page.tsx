import Form from "next/form";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient, getAccess } from "@/lib/data/client";
import { fillPrompt, SECTIONS } from "@/lib/annual/format";
import { saveReportQuestion, saveReportYear } from "../actions";

export const metadata = { title: "Report years" };

type Search = { year?: string; msg?: string };
type Year = {
  year: number; created_on: string; opens_at: string | null; deadline_at: string | null; board_review_starts_on: string | null;
  board_review_ends_on: string | null; board_meeting_on: string | null; finalized_on: string | null;
};
type Question = {
  id: string; key: string; version: number; section: string; position: number; label: string | null; title: string | null; prompt: string;
  factors: string[]; answer_type: string; max_entries: number | null; required: boolean; shows: string | null; retired_at: string | null;
};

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
  const db = await createClient();
  const { data } = await db.from("report_years").select("*").order("year", { ascending: false });
  const years = (data ?? []) as Year[];
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  const { data: qData } = year
    ? await db.from("report_questions").select("*").eq("year", year.year).order("version", { ascending: false })
    : { data: [] };
  const all = (qData ?? []) as Question[];
  const current = Object.values(Object.fromEntries([...all].reverse().map((q) => [q.key, q])))
    .sort((a, b) => a.section.localeCompare(b.section) || a.position - b.position);
  const nextYear = (years[0]?.year ?? new Date().getFullYear()) + 1;

  return (
    <>
      <Breadcrumb items={[{ href: "/annual", label: "Annual report" }, { label: "Report years" }]} />
      <h1>Report years</h1>
      <p className="hint">
        Each report year has its own dates, in Utah time. Before Opens, AOs can read the questions but not answer. At the Deadline the report
        closes for everyone. A new year starts with a copy of the previous year&apos;s questions.
      </p>
      <Notice msg={s.msg} />

      <Form prefetch={false} action="/annual/years" key={JSON.stringify(s)} className="filters" aria-label="Choose a year">
        <div className="field">
          <label htmlFor="ry-year">Year</label>
          <select id="ry-year" name="year" defaultValue={year?.year}>
            {years.map((y) => <option key={y.year} value={y.year}>{y.year}</option>)}
          </select>
        </div>
        <SubmitButton label="Open" pendingLabel="Opening…" className="btn btn-secondary" />
      </Form>

      {year && (
        <section className="card" aria-labelledby="dates-h">
          <h2 id="dates-h">{year.year} dates</h2>
          <p className="hint">Created {year.created_on}.</p>
          <form action={saveReportYear} className="stack-form">
            <input type="hidden" name="year" value={year.year} />
            <div className="field"><label htmlFor="opens">Opens (AOs can start answering)</label><input id="opens" type="datetime-local" name="opens_at" defaultValue={utahLocal(year.opens_at)} /></div>
            <div className="field"><label htmlFor="deadline">Deadline (the report closes)</label><input id="deadline" type="datetime-local" name="deadline_at" defaultValue={utahLocal(year.deadline_at)} /></div>
            <div className="field"><label htmlFor="bs">Board review starts</label><input id="bs" type="date" name="board_starts" defaultValue={year.board_review_starts_on ?? ""} /></div>
            <div className="field"><label htmlFor="be">Board review ends</label><input id="be" type="date" name="board_ends" defaultValue={year.board_review_ends_on ?? ""} /></div>
            <div className="field"><label htmlFor="bm">Board meeting</label><input id="bm" type="date" name="meeting" defaultValue={year.board_meeting_on ?? ""} /></div>
            <div className="field"><label htmlFor="fin">Finalized</label><input id="fin" type="date" name="finalized" defaultValue={year.finalized_on ?? ""} /></div>
            <SubmitButton label="Save dates" pendingLabel="Saving…" />
          </form>
        </section>
      )}

      <section className="card" aria-labelledby="new-h">
        <h2 id="new-h">Add a report year</h2>
        <form action={saveReportYear} className="inline-form">
          <div className="field"><label htmlFor="ny">Year</label><input id="ny" name="year" inputMode="numeric" defaultValue={nextYear} /></div>
          <SubmitButton label="Add year" pendingLabel="Adding…" className="btn btn-secondary" />
        </form>
      </section>

      {year && (
        <section className="card" aria-labelledby="q-h">
          <h2 id="q-h">{year.year} questions</h2>
          <p className="hint">
            Changing a question that someone has already answered makes a new version; their answer stays with the wording they answered.
            {" "}{"{year}"}, {"{next_year}"}, {"{fy_current}"}, and {"{fy_next}"} are filled in on the report.
          </p>
          {QUESTION_SECTIONS.map((sec) => (
            <div key={sec.key}>
              <h3>{sec.title}</h3>
              <ol className="question-list">
                {current.filter((q) => q.section === sec.key).map((q) => (
                  <li key={q.key} id={`q-${q.key}`} className={q.retired_at ? "retired" : undefined}>
                    <p>
                      <strong>{q.label ? `${q.label}. ` : ""}{fillPrompt(q.title, year.year) || "(continued)"}</strong>
                      {" "}<span className="hint">{q.key}, version {q.version}{q.retired_at ? ", removed" : ""}{q.required ? "" : ", optional"}</span>
                    </p>
                    <p>{fillPrompt(q.prompt, year.year)}</p>
                    <details className="report-extra">
                      <summary>Change</summary>
                      <QuestionForm year={year.year} q={q} />
                    </details>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <details className="report-extra">
            <summary>Add a question</summary>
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
    <form action={saveReportQuestion} className="stack-form">
      <input type="hidden" name="year" value={year} />
      {q ? <input type="hidden" name="key" value={q.key} /> : (
        <div className="field"><label htmlFor={`${id}-key`}>Key (lowercase letters, numbers, underscores)</label><input id={`${id}-key`} name="key" required pattern="[a-z0-9_]{1,40}" /></div>
      )}
      <div className="field">
        <label htmlFor={`${id}-section`}>Section</label>
        <select id={`${id}-section`} name="section" defaultValue={q?.section ?? "reflection"}>
          {QUESTION_SECTIONS.map((s) => <option key={s.key} value={s.key}>{s.title}</option>)}
        </select>
      </div>
      <div className="field"><label htmlFor={`${id}-pos`}>Order</label><input id={`${id}-pos`} name="position" inputMode="numeric" defaultValue={q?.position ?? 500} /></div>
      <div className="field"><label htmlFor={`${id}-label`}>Number shown (optional)</label><input id={`${id}-label`} name="label" maxLength={20} defaultValue={q?.label ?? ""} /></div>
      <div className="field"><label htmlFor={`${id}-title`}>Title (optional)</label><input id={`${id}-title`} name="title" maxLength={200} defaultValue={q?.title ?? ""} /></div>
      <div className="field"><label htmlFor={`${id}-prompt`}>Question</label><textarea id={`${id}-prompt`} name="prompt" rows={4} maxLength={2000} required defaultValue={q?.prompt ?? ""} /></div>
      <fieldset className="field">
        <legend>Factors</legend>
        <label className="check"><input type="checkbox" name="factor_wellness" defaultChecked={q?.factors.includes("wellness")} /> Wellness</label>
        <label className="check"><input type="checkbox" name="factor_impact" defaultChecked={q?.factors.includes("impact")} /> Impact</label>
      </fieldset>
      <div className="field">
        <label htmlFor={`${id}-type`}>Answer type</label>
        <select id={`${id}-type`} name="answer_type" defaultValue={q?.answer_type ?? "text"}>
          {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      <div className="field"><label htmlFor={`${id}-max`}>Entries allowed (for entries)</label><input id={`${id}-max`} name="max_entries" inputMode="numeric" defaultValue={q?.max_entries ?? 3} /></div>
      <div className="field">
        <label htmlFor={`${id}-shows`}>Portal numbers shown beside it</label>
        <select id={`${id}-shows`} name="shows" defaultValue={q?.shows ?? ""}>
          {SHOWS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      <label className="check"><input type="checkbox" name="required" defaultChecked={q ? q.required : true} /> Required</label>
      {q && <label className="check"><input type="checkbox" name="retire" defaultChecked={Boolean(q.retired_at)} /> Remove from the report</label>}
      <SubmitButton label={q ? "Save question" : "Add question"} pendingLabel="Saving…" className="btn btn-secondary" />
    </form>
  );
}

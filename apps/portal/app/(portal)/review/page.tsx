import Form from "next/form";
import { fieldClass, filtersClass, hintClass, tableWrapClass, selectClass, tableClass } from "@mc/portal-core/ui-classes";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice, ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { listOrgs } from "@mc/portal-core/admin/data";
import { getDb } from "@mc/db";
import { dayText, utahDateTime } from "@mc/portal-core/annual/format";
import { boardWindow, REVIEW_STATUS, utahToday, type ReviewStatus } from "@/lib/annual/review";
import { setReadyForBoard } from "./actions";

export const metadata = { title: "Staff review" };

type Row = { organization_id: string; name: string; short_name: string; status: ReviewStatus; open_comments: number; submitted_at: string | null };

// Task 4.4: CASWJ staff and administrators check each submitted annual report, leave comments the AO can see,
// and mark it ready for the Board. Staff never change answers.
export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ year?: string; msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.sees_staff_review) redirect("/");
  function asDay(value: Date | string | null | undefined) {
    if (value == null) return null;
    const iso = value instanceof Date ? value.toISOString() : String(value);
    return iso.slice(0, 10);
  }
  function asIso(value: Date | string | null | undefined) {
    if (value == null) return null;
    return value instanceof Date ? value.toISOString() : String(value);
  }
  const yearRows = await getDb().orm.portal.ReportYear.all();
  const years = [...yearRows]
    .sort((a, b) => b.year - a.year)
    .map((y) => ({
      year: y.year,
      deadline_at: asIso(y.deadlineAt),
      board_review_starts_on: asDay(y.boardReviewStartsOn),
      board_review_ends_on: asDay(y.boardReviewEndsOn),
    }));
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  let rows: Row[] = [];
  let error: unknown = null;
  if (year) {
    try {
      rows = ((await callProcedure(await currentActorId(), "staff_review_list", { p_year: year.year })) ?? []) as Row[];
    } catch (e) {
      error = e;
    }
  }
  const orgs = await listOrgs();
  const orgKey = (id: string) => orgs.find((o) => o.id === id)?.slug ?? id;
  const win = year ? boardWindow(year.board_review_starts_on, year.board_review_ends_on, utahToday()) : "unset";
  const canUndo = win === "unset" || win === "before";

  return (
    <>
      <Breadcrumb items={[{ label: "Staff review" }]} />
      <h1>Staff review</h1>
      <p data-ui="hint" className={hintClass}>
        Each organization&apos;s submitted annual report. Open a report to leave comments on a section or question; the AO sees them and
        can reply. Comments never change an answer. Mark a report ready for the Board when you are done.
      </p>
      <Notice msg={s.msg} />
      {!year ? (
        <p>No report years yet.</p>
      ) : (
        <>
          <Form prefetch={false} action="/review" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} aria-label="Choose a report year">
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="rv-year">Report year</label>
              <select id="rv-year" name="year" defaultValue={year.year} className={selectClass}>
                {years.map((y) => <option key={y.year} value={y.year}>{y.year}</option>)}
              </select>
            </div>
            <SubmitButton label="Show" pendingLabel="Opening…" variant="outline" />
          </Form>
          <p>
            Deadline: <strong>{year.deadline_at ? utahDateTime(year.deadline_at) : "not set"}</strong>. Board review:{" "}
            <strong>{year.board_review_starts_on && year.board_review_ends_on ? `${dayText(year.board_review_starts_on)} to ${dayText(year.board_review_ends_on)}` : "dates not set"}</strong>.
            {!canUndo && " The board review window has opened, so reports marked ready stay ready."}
          </p>
          {error ? (
            <ProblemMessage><p>The list could not be loaded. Reload the page to try again.</p></ProblemMessage>
          ) : (
            <div data-ui="table-wrap" className={tableWrapClass}>
              <table className={tableClass} data-ui="table">
                <caption className="sr-only">Annual reports for {year.year}</caption>
                <thead>
                  <tr>
                    <th scope="col">Organization</th>
                    <th scope="col">Status</th>
                    <th scope="col">Open comments</th>
                    <th scope="col">Submitted</th>
                    <th scope="col">Ready for board</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const st = REVIEW_STATUS[r.status] ?? REVIEW_STATUS.not_submitted;
                    return (
                      <tr key={r.organization_id} id={`r-${r.organization_id}`}>
                        <th scope="row"><Link href={`/annual?org=${orgKey(r.organization_id)}&year=${year.year}`}>{r.name}</Link></th>
                        <td><Badge tone={st.tone}>{st.text}</Badge></td>
                        <td>{r.open_comments}</td>
                        <td>{r.submitted_at ? utahDateTime(r.submitted_at) : "Not yet"}</td>
                        <td>
                          {r.status === "not_submitted" ? (
                            <span data-ui="hint" className={hintClass}>After the AO submits</span>
                          ) : r.status === "ready" && !canUndo ? (
                            <span>Ready</span>
                          ) : (
                            <form action={setReadyForBoard}>
                              <input type="hidden" name="org" value={r.organization_id} />
                              <input type="hidden" name="year" value={year.year} />
                              <input type="hidden" name="ready" value={r.status === "ready" ? "false" : "true"} />
                              <SubmitButton
                                label={r.status === "ready" ? `Undo ready for ${r.short_name}` : `Mark ${r.short_name} ready`}
                                pendingLabel="Saving…"
                                variant={r.status === "ready" ? "outline" : "default"}
                                size="sm"
                              />
                            </form>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}

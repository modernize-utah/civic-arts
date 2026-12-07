import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice, ProblemMessage } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient, getAccess } from "@/lib/data/client";
import { dayText, utahDateTime } from "@/lib/annual/format";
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
  const db = await createClient();
  const { data: yearsData } = await db.from("report_years").select("year, deadline_at, board_review_starts_on, board_review_ends_on").order("year", { ascending: false });
  const years = (yearsData ?? []) as { year: number; deadline_at: string | null; board_review_starts_on: string | null; board_review_ends_on: string | null }[];
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  const { data, error } = year ? await db.rpc("staff_review_list", { p_year: year.year }) : { data: [], error: null };
  const rows = (data ?? []) as Row[];
  const win = year ? boardWindow(year.board_review_starts_on, year.board_review_ends_on, utahToday()) : "unset";
  const canUndo = win === "unset" || win === "before";

  return (
    <>
      <Breadcrumb items={[{ label: "Staff review" }]} />
      <h1>Staff review</h1>
      <p className="hint">
        Each organization&apos;s submitted annual report. Open a report to leave comments on a section or question; the AO sees them and
        can reply. Comments never change an answer. Mark a report ready for the Board when you are done.
      </p>
      <Notice msg={s.msg} />
      {!year ? (
        <p>No report years yet.</p>
      ) : (
        <>
          <Form prefetch={false} action="/review" key={JSON.stringify(s)} className="filters" aria-label="Choose a report year">
            <div className="field">
              <label htmlFor="rv-year">Report year</label>
              <select id="rv-year" name="year" defaultValue={year.year}>
                {years.map((y) => <option key={y.year} value={y.year}>{y.year}</option>)}
              </select>
            </div>
            <SubmitButton label="Show" pendingLabel="Opening…" className="btn btn-secondary" />
          </Form>
          <p>
            Deadline: <strong>{year.deadline_at ? utahDateTime(year.deadline_at) : "not set"}</strong>. Board review:{" "}
            <strong>{year.board_review_starts_on && year.board_review_ends_on ? `${dayText(year.board_review_starts_on)} to ${dayText(year.board_review_ends_on)}` : "dates not set"}</strong>.
            {!canUndo && " The board review window has opened, so reports marked ready stay ready."}
          </p>
          {error ? (
            <ProblemMessage><p>The list could not be loaded. Reload the page to try again.</p></ProblemMessage>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <caption className="visually-hidden">Annual reports for {year.year}</caption>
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
                        <th scope="row"><Link href={`/annual?org=${r.organization_id}&year=${year.year}`}>{r.name}</Link></th>
                        <td><Badge tone={st.tone}>{st.text}</Badge></td>
                        <td>{r.open_comments}</td>
                        <td>{r.submitted_at ? utahDateTime(r.submitted_at) : "Not yet"}</td>
                        <td>
                          {r.status === "not_submitted" ? (
                            <span className="hint">After the AO submits</span>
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
                                className={r.status === "ready" ? "btn btn-secondary btn-small" : "btn btn-primary btn-small"}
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

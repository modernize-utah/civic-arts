import Form from "next/form";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { AnswerField, type AnswerHistory } from "@/components/AnswerField";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { PhotoPanel, type PanelPhoto } from "@/components/PhotoPanel";
import { createClient, getAccess } from "@/lib/data/client";
import type { RichDoc } from "@/lib/annual/rich-text";
import {
  CHECKIN_QUESTIONS,
  CHECKIN_STATUS,
  checkinDraftKey,
  checkinDueOn,
  dayText,
  monthTitle,
  monthValue,
  parseMonth,
  utahDateTime,
  type CheckinStatus,
  volunteersText,
} from "@/lib/annual/format";
import { reopenCheckin, submitCheckin } from "./actions";

export const metadata = { title: "Monthly check-in" };

type Search = { org?: string; month?: string; msg?: string };
type Org = { id: string; name: string; short_name: string; can_enter: boolean; can_submit: boolean };
type MonthRow = { year: number; month: number; due_on: string; status: CheckinStatus; submitted_at: string | null; checkin_id: string | null };

// Task 4.1: each AO's short report for a month. The month's numbers come from the portal; five answers
// save on their own; photos save as they upload; Submit is separate and locks the month.
export default async function CheckinsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const db = await createClient();
  const [access, orgsRes] = await Promise.all([getAccess(), db.rpc("my_checkin_orgs")]);
  const orgs = (orgsRes.data ?? []) as Org[];
  const org = orgs.find((o) => o.id === s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
  const months = org ? (((await db.rpc("checkin_months", { p_org: org.id })).data ?? []) as MonthRow[]) : [];
  const chosen = parseMonth(s.month);
  const now = new Date();
  const thisMonth = monthValue(Number(now.toLocaleString("en-US", { year: "numeric", timeZone: "America/Denver" })),
    Number(now.toLocaleString("en-US", { month: "numeric", timeZone: "America/Denver" })));

  return (
    <>
      <Breadcrumb items={chosen && org ? [{ href: `/checkins?org=${org.id}`, label: "Monthly check-in" }, { label: monthTitle(chosen.year, chosen.month) }] : [{ label: "Monthly check-in" }]} />
      <h1>Monthly check-in</h1>
      <p className="hint">
        A short report for each month: the month&apos;s numbers from the portal, five written answers, and photos. Answers save on
        their own as you type. Submitting is a separate step. Each month is due the second Wednesday of the next month.
      </p>
      <Notice msg={s.msg} />

      {orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s check-ins.</p>
      ) : (
        <Form prefetch={false} action="/checkins" key={JSON.stringify(s)} className="filters" aria-label="Choose a check-in">
          <div className="field">
            <label htmlFor="ci-org">Organization</label>
            <select id="ci-org" name="org" defaultValue={org?.id ?? ""} required>
              {!org && <option value="">Choose</option>}
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          {org && (
            <div className="field">
              <label htmlFor="ci-month">Month</label>
              <input id="ci-month" type="month" name="month" max={thisMonth} defaultValue={chosen ? monthValue(chosen.year, chosen.month) : thisMonth} required />
            </div>
          )}
          <SubmitButton label={org ? "Open" : "Next"} pendingLabel="Opening…" className="btn btn-primary" />
        </Form>
      )}

      {org && !chosen && (
        <section className="card" aria-labelledby="months-h">
          <h2 id="months-h">{org.short_name} months</h2>
          {months.length === 0 ? (
            <p className="hint">No submitted check-ins yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">Month</th><th scope="col">Due</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {months.map((m) => (
                    <tr key={`${m.year}-${m.month}`}>
                      <td><Link href={`/checkins?org=${org.id}&month=${monthValue(m.year, m.month)}`}>{monthTitle(m.year, m.month)}</Link></td>
                      <td>{dayText(m.due_on)}</td>
                      <td><Badge tone={CHECKIN_STATUS[m.status].tone}>{CHECKIN_STATUS[m.status].text}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="hint">Check-ins start with December 2026. Earlier months can be filled in, but they are never marked overdue.</p>
        </section>
      )}

      {org && chosen && access && <Checkin org={org} year={chosen.year} month={chosen.month} months={months} personName={access.display_name} isAdmin={access.is_admin} />}
    </>
  );
}

async function Checkin({ org, year, month, months, personName, isAdmin }: { org: Org; year: number; month: number; months: MonthRow[]; personName: string; isAdmin: boolean }) {
  const db = await createClient();
  const row = months.find((m) => m.year === year && m.month === month);
  const { data: due } = await db.rpc("checkin_numbers", { p_org: org.id, p_year: year, p_month: month });
  const numbers = due as null | { events: number; attendance: number | null; attendance_events: number; attendance_estimate: boolean; rehearsals: number; volunteer_hours: number | null; volunteers: number | null };
  const { data: c } = await db.from("monthly_checkins").select("id, locked, submitted_by, submitted_at")
    .eq("organization_id", org.id).eq("year", year).eq("month", month).maybeSingle();
  const future = new Date(Date.UTC(year, month - 1, 1)) > new Date();
  if (!c && !org.can_enter) {
    return <p>This month has no submitted check-in.</p>;
  }
  const [answersRes, historyRes, peopleRes, photosRes, eventsRes] = c
    ? await Promise.all([
        db.from("checkin_answers").select("id, question, body, body_doc, row_version, updated_by, updated_at").eq("checkin_id", c.id),
        db.from("checkin_answer_history").select("answer_id, row_version, body, changed_by, changed_at").eq("organization_id", org.id).order("row_version", { ascending: false }),
        db.rpc("checkin_people", { p_org: org.id }),
        db.from("report_photos").select("id, storage_path, photographer, caption, row_version, content_type, added_by, added_at").eq("checkin_id", c.id).order("added_at"),
        db.from("checkin_events").select("action, reason, actor_person_id, created_at").eq("checkin_id", c.id).order("created_at"),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }];
  const names = Object.fromEntries(((peopleRes.data ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  const answers = (answersRes.data ?? []) as { id: string; question: string; body: string | null; body_doc: RichDoc | null; row_version: number; updated_by: string; updated_at: string }[];
  const history = (historyRes.data ?? []) as { answer_id: string; row_version: number; body: string | null; changed_by: string; changed_at: string }[];
  const photoRows = (photosRes.data ?? []) as { id: string; storage_path: string; photographer: string | null; caption: string | null; row_version: number; content_type: string; added_by: string }[];
  const signed = photoRows.length
    ? (await db.storage.from("report-photos").createSignedUrls(photoRows.map((p) => p.storage_path), 3600)).data ?? []
    : [];
  const photos: PanelPhoto[] = photoRows.map((p, i) => ({
    id: p.id, url: signed[i]?.signedUrl ?? null, photographer: p.photographer, caption: p.caption, row_version: p.row_version,
    content_type: p.content_type, added_by: names[p.added_by] ?? "someone",
  }));
  const events = (eventsRes.data ?? []) as { action: string; reason: string | null; actor_person_id: string; created_at: string }[];
  const locked = Boolean(c?.locked);
  const canEdit = org.can_enter && !locked && !future;
  const status: CheckinStatus = row?.status ?? (locked ? "submitted_on_time" : "not_started");
  const dueOn = row?.due_on ?? checkinDueOn(year, month);
  const store = checkinDraftKey(org.id, year, month);
  const items = CHECKIN_QUESTIONS.map((q) => ({ key: q.key, label: q.label, filled: Boolean(answers.find((a) => a.question === q.key && a.body)) }));
  const noPhotographer = photos.filter((p) => !p.photographer).length;
  // A missing number reads as words, not as a figure (design fixes 2, C.2).
  const n = (v: number | null | undefined, word = "") => (v === null || v === undefined ? <span className="fact-missing">Not entered</span> : `${Number(v).toLocaleString("en-US")}${word}`);

  return (
    <article className="checkin" aria-labelledby="ci-h">
      <header className="checkin-head">
        <p className="kicker">{org.name}</p>
        <h2 id="ci-h">{monthTitle(year, month)} check-in</h2>
        <p className="checkin-due">
          {dueOn && <span>Due <strong>{dayText(dueOn)}</strong></span>}
          <Badge tone={CHECKIN_STATUS[status].tone}>{CHECKIN_STATUS[status].text}</Badge>
        </p>
        {/* Email reminders Part 1 (criterion 11): administrators send a reminder about a finished month not yet submitted (a month is due the month after). */}
        {isAdmin && !locked && Date.UTC(year, month, 1) <= Date.now() && (
          <p><Link href={`/reminders/send?type=checkin&ref=${encodeURIComponent(JSON.stringify({ org: org.id, year, month }))}`}>Send a reminder</Link></p>
        )}
      </header>

      <section className="card" aria-labelledby="ci-numbers">
        <h3 id="ci-numbers">The month&apos;s numbers</h3>
        <p className="hint">From what is entered in the portal for {monthTitle(year, month)}. Read only.</p>
        {numbers ? (
          <div className="beside">
            <p className="fact"><b>{n(numbers.events)}</b>Events held</p>
            <p className="fact"><b>{n(numbers.attendance)}{numbers.attendance_estimate ? " (estimate)" : ""}</b>Attendance{numbers.attendance !== null ? ` (${numbers.attendance_events} of ${numbers.events} events counted)` : ""}</p>
            <p className="fact"><b>{n(numbers.rehearsals)}</b>Rehearsals held</p>
            <p className="fact"><b>{n(numbers.volunteer_hours, " hours")}</b>Volunteer hours{numbers.volunteers ? `, ${volunteersText(numbers.volunteers)}` : ""}</p>
          </div>
        ) : (
          <p className="hint">The numbers are not available.</p>
        )}
        {org.can_enter && <p className="hint"><Link href={`/reporting?org=${org.id}`}>Events and rehearsals are entered on Reporting</Link>; <Link href="/volunteers">volunteer hours on Volunteer hours</Link>.</p>}
      </section>

      <section className="card" aria-labelledby="ci-answers">
        <h3 id="ci-answers">Answers</h3>
        {future && <p className="hint">This month has not started yet.</p>}
        {CHECKIN_QUESTIONS.map((q) => {
          const a = answers.find((x) => x.question === q.key);
          const h: AnswerHistory[] = a
            ? history.filter((x) => x.answer_id === a.id).map((x) => ({ row_version: x.row_version, value: { text: x.body }, by: names[x.changed_by] ?? "someone", at: x.changed_at }))
            : [];
          return (
            <div key={q.key} className="q">
              <h4>{q.label}</h4>
              <AnswerField
                kind="checkin"
                org={org.id}
                year={year}
                month={month}
                qkey={q.key}
                label={q.label}
                prompt={q.label}
                hint={q.hint || undefined}
                saved={{ value: a ? { text: a.body, doc: a.body_doc } : null, row_version: a?.row_version ?? 0, at: a?.updated_at ?? null, by: a ? (names[a.updated_by] ?? null) : null }}
                history={h}
                locked={!canEdit}
                personName={personName}
                storeKey={store}
              />
            </div>
          );
        })}
      </section>

      <section className="card" aria-labelledby="ci-photos">
        <h3 id="ci-photos">Photos</h3>
        <PhotoPanel target={{ org: org.id, kind: "checkin", year, month }} photos={photos} canEdit={canEdit} />
      </section>

      <section className="card" id="submit" aria-labelledby="ci-submit">
        <h3 id="ci-submit">Submit</h3>
        {locked ? (
          <p>
            Submitted by {c?.submitted_by ? names[c.submitted_by] ?? "someone" : "someone"} on {c?.submitted_at ? utahDateTime(c.submitted_at) : ""}.
            The check-in is read-only.
          </p>
        ) : org.can_submit && !future ? (
          <ConfirmSubmit
            action={submitCheckin}
            fields={{ org: org.id, year: String(year), month: String(month) }}
            label="Submit check-in"
            question={`Submit the ${monthTitle(year, month)} check-in for ${org.short_name}? It becomes read-only. Only a CASWJ administrator can reopen it.`}
            items={items}
            confirmEmptyName="confirm_empty"
            disabledReason={noPhotographer > 0 ? "Add the photographer's name to every photo before submitting." : undefined}
          />
        ) : (
          <p className="hint">An AO leader or a CASWJ administrator submits the check-in.</p>
        )}
        {locked && isAdmin && (
          <form action={reopenCheckin} className="confirm">
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="year" value={year} />
            <input type="hidden" name="month" value={month} />
            <div className="field">
              <label htmlFor="ci-reason">Reason for reopening</label>
              <input id="ci-reason" name="reason" required maxLength={1000} />
            </div>
            <SubmitButton label="Reopen" pendingLabel="Reopening…" className="btn btn-secondary" />
          </form>
        )}
        {events.length > 0 && (
          <details className="report-extra">
            <summary>History ({events.length})</summary>
            <ol className="history">
              {events.map((e) => (
                <li key={e.created_at}>
                  {e.action === "submitted" ? "Submitted" : "Reopened"} by {names[e.actor_person_id] ?? "someone"}, {utahDateTime(e.created_at)}
                  {e.reason ? `. Reason: ${e.reason}` : ""}
                </li>
              ))}
            </ol>
          </details>
        )}
      </section>
    </article>
  );
}

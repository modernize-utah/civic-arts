import Form from "next/form";
import { cardClass, fieldClass, filtersClass, hintClass, tableWrapClass, selectClass, inputClass, tableClass, confirmClass, historyClass, reportExtraClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { factMissingClass } from "@mc/portal-core/ui-misc";
import { besideClass, checkinDueClass, checkinHeadClass, factClass, kickerClass, questionClass } from "@mc/portal-core/ui-annual";
import Link from "next/link";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { AnswerField, type AnswerHistory } from "@/components/AnswerField";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { PhotoPanel, type PanelPhoto } from "@/components/PhotoPanel";
import { callProcedure, currentActorId, getAccess, serverStorage } from "@/lib/data/client";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import type { RichDoc } from "@mc/portal-core/annual/rich-text";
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
} from "@mc/portal-core/annual/format";
import { reopenCheckin, submitCheckin } from "./actions";

export const metadata = { title: "Monthly check-in" };

type Search = { org?: string; month?: string; msg?: string };
type Org = { id: string; name: string; short_name: string; slug?: string; can_enter: boolean; can_submit: boolean };
type MonthRow = { year: number; month: number; due_on: string; status: CheckinStatus; submitted_at: string | null; checkin_id: string | null };

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

// Task 4.1: each AO's short report for a month. The month's numbers come from the portal; five answers
// save on their own; photos save as they upload; Submit is separate and locks the month.
export default async function CheckinsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const actorId = await currentActorId();
  const [access, orgsRaw] = await Promise.all([
    getAccess(),
    callProcedure(actorId, "my_checkin_orgs").catch(() => []),
  ]);
  const orgs = (orgsRaw ?? []) as Org[];
  const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
  const months = org ? (((await callProcedure(actorId, "checkin_months", { p_org: org.id }).catch(() => [])) ?? []) as MonthRow[]) : [];
  const chosen = parseMonth(s.month);
  const now = new Date();
  const thisMonth = monthValue(Number(now.toLocaleString("en-US", { year: "numeric", timeZone: "America/Denver" })),
    Number(now.toLocaleString("en-US", { month: "numeric", timeZone: "America/Denver" })));

  return (
    <>
      <Breadcrumb items={chosen && org ? [{ href: `/checkins?org=${orgRouteKey(org)}`, label: "Monthly check-in" }, { label: monthTitle(chosen.year, chosen.month) }] : [{ label: "Monthly check-in" }]} />
      <h1>Monthly check-in</h1>
      <p data-ui="hint" className={hintClass}>
        A short report for each month: the month&apos;s numbers from the portal, five written answers, and photos. Answers save on
        their own as you type. Submitting is a separate step. Each month is due the second Wednesday of the next month.
      </p>
      <Notice msg={s.msg} />

      {orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s check-ins.</p>
      ) : (
        <Form prefetch={false} action="/checkins" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} aria-label="Choose a check-in">
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="ci-org">Organization</label>
            <select id="ci-org" name="org" defaultValue={org ? orgRouteKey(org) : ""} required className={selectClass}>
              {!org && <option value="">Choose</option>}
              {orgs.map((o) => <option key={o.id} value={orgRouteKey(o)}>{o.name}</option>)}
            </select>
          </div>
          {org && (
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="ci-month">Month</label>
              <input id="ci-month" type="month" name="month" max={thisMonth} defaultValue={chosen ? monthValue(chosen.year, chosen.month) : thisMonth} required className={inputClass} />
            </div>
          )}
          <SubmitButton label={org ? "Open" : "Next"} pendingLabel="Opening…" />
        </Form>
      )}

      {org && !chosen && (
        <section data-ui="card" className={cardClass} aria-labelledby="months-h">
          <h2 id="months-h">{org.short_name} months</h2>
          {months.length === 0 ? (
            <p data-ui="hint" className={hintClass}>No submitted check-ins yet.</p>
          ) : (
            <div data-ui="table-wrap" className={tableWrapClass}>
              <table className={tableClass} data-ui="table">
                <thead><tr><th scope="col">Month</th><th scope="col">Due</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {months.map((m) => (
                    <tr key={`${m.year}-${m.month}`}>
                      <td><Link href={`/checkins?org=${orgRouteKey(org)}&month=${monthValue(m.year, m.month)}`}>{monthTitle(m.year, m.month)}</Link></td>
                      <td>{dayText(m.due_on)}</td>
                      <td><Badge tone={CHECKIN_STATUS[m.status].tone}>{CHECKIN_STATUS[m.status].text}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p data-ui="hint" className={hintClass}>Check-ins start with December 2026. Earlier months can be filled in, but they are never marked overdue.</p>
        </section>
      )}

      {org && chosen && access && <Checkin org={org} year={chosen.year} month={chosen.month} months={months} personName={access.display_name} isAdmin={access.is_admin} />}
    </>
  );
}

async function Checkin({ org, year, month, months, personName, isAdmin }: { org: Org; year: number; month: number; months: MonthRow[]; personName: string; isAdmin: boolean }) {
  const actorId = await currentActorId();
  const db = getDb();
  const row = months.find((m) => m.year === year && m.month === month);
  const numbers = (await callProcedure(actorId, "checkin_numbers", { p_org: org.id, p_year: year, p_month: month }).catch(() => null)) as null | {
    events: number; attendance: number | null; attendance_events: number; attendance_estimate: boolean; rehearsals: number; volunteer_hours: number | null; volunteers: number | null;
  };
  const checkin = await db.orm.portal.MonthlyCheckin.where((r) =>
    and(r.organizationId.eq(org.id), r.year.eq(year), r.month.eq(month)),
  ).first();
  const c = checkin
    ? { id: checkin.id, locked: checkin.locked, submitted_by: checkin.submittedById, submitted_at: asIso(checkin.submittedAt) }
    : null;
  const future = new Date(Date.UTC(year, month - 1, 1)) > new Date();
  if (!c && !org.can_enter) {
    return <p>This month has no submitted check-in.</p>;
  }
  const [answerRows, historyRows, peopleRaw, photoRaw, eventRows] = c
    ? await Promise.all([
        db.orm.portal.CheckinAnswer.where((r) => r.checkinId.eq(c.id)).all(),
        db.orm.portal.CheckinAnswerHistory.where((r) => r.organizationId.eq(org.id)).all(),
        callProcedure(actorId, "checkin_people", { p_org: org.id }).catch(() => []),
        db.orm.portal.ReportPhoto.where((r) => r.checkinId.eq(c.id)).all(),
        db.orm.portal.CheckinEvent.where((r) => r.checkinId.eq(c.id)).all(),
      ])
    : [[], [], [], [], []];
  const names = Object.fromEntries(((peopleRaw ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  const answers = [...answerRows].map((a) => ({
    id: a.id,
    question: a.question,
    body: a.body,
    body_doc: a.bodyDoc as RichDoc | null,
    row_version: a.rowVersion,
    updated_by: a.updatedById,
    updated_at: asIso(a.updatedAt)!,
  }));
  const history = [...historyRows]
    .sort((a, b) => b.rowVersion - a.rowVersion)
    .map((h) => ({
      answer_id: h.answerId,
      row_version: h.rowVersion,
      body: h.body,
      changed_by: h.changedById,
      changed_at: asIso(h.changedAt)!,
    }));
  const photoRows = [...photoRaw]
    .sort((a, b) => asIso(a.addedAt)!.localeCompare(asIso(b.addedAt)!))
    .map((p) => ({
      id: p.id,
      storage_path: p.storagePath,
      photographer: p.photographer,
      caption: p.caption,
      row_version: p.rowVersion,
      content_type: p.contentType,
      added_by: p.addedById,
    }));
  const signed = photoRows.length
    ? (await serverStorage("report-photos").createSignedUrls(photoRows.map((p) => p.storage_path), 3600)).data ?? []
    : [];
  const photos: PanelPhoto[] = photoRows.map((p, i) => ({
    id: p.id, url: signed[i]?.signedUrl ?? null, photographer: p.photographer, caption: p.caption, row_version: p.row_version,
    content_type: p.content_type, added_by: names[p.added_by] ?? "someone",
  }));
  const events = [...eventRows]
    .sort((a, b) => asIso(a.createdAt)!.localeCompare(asIso(b.createdAt)!))
    .map((e) => ({
      action: e.action,
      reason: e.reason,
      actor_person_id: e.actorUserId,
      created_at: asIso(e.createdAt)!,
    }));
  const locked = Boolean(c?.locked);
  const canEdit = org.can_enter && !locked && !future;
  const status: CheckinStatus = row?.status ?? (locked ? "submitted_on_time" : "not_started");
  const dueOn = row?.due_on ?? checkinDueOn(year, month);
  const store = checkinDraftKey(org.id, year, month);
  const items = CHECKIN_QUESTIONS.map((q) => ({ key: q.key, label: q.label, filled: Boolean(answers.find((a) => a.question === q.key && a.body)) }));
  const noPhotographer = photos.filter((p) => !p.photographer).length;
  // A missing number reads as words, not as a figure (design fixes 2, C.2).
  const n = (v: number | null | undefined, word = "") => (v === null || v === undefined ? <span className={factMissingClass}>Not entered</span> : `${Number(v).toLocaleString("en-US")}${word}`);

  return (
    <article aria-labelledby="ci-h">
      <header className={checkinHeadClass}>
        <p className={kickerClass}>{org.name}</p>
        <h2 id="ci-h">{monthTitle(year, month)} check-in</h2>
        <p className={checkinDueClass}>
          {dueOn && <span>Due <strong>{dayText(dueOn)}</strong></span>}
          <Badge tone={CHECKIN_STATUS[status].tone}>{CHECKIN_STATUS[status].text}</Badge>
        </p>
        {/* Email reminders Part 1 (criterion 11): administrators send a reminder about a finished month not yet submitted (a month is due the month after). */}
        {/* Request-time: show send-reminder only once the month has begun. */}
        {/* eslint-disable-next-line react-hooks/purity -- intentional request clock */}
        {isAdmin && !locked && Date.UTC(year, month, 1) <= Date.now() && (
          <p><Link href={`/reminders/send?type=checkin&ref=${encodeURIComponent(JSON.stringify({ org: org.id, year, month }))}`}>Send a reminder</Link></p>
        )}
      </header>

      <section data-ui="card" className={cardClass} aria-labelledby="ci-numbers">
        <h3 id="ci-numbers">The month&apos;s numbers</h3>
        <p data-ui="hint" className={hintClass}>From what is entered in the portal for {monthTitle(year, month)}. Read only.</p>
        {numbers ? (
          <div className={besideClass}>
            <p className={factClass}><b>{n(numbers.events)}</b>Events held</p>
            <p className={factClass}><b>{n(numbers.attendance)}{numbers.attendance_estimate ? " (estimate)" : ""}</b>Attendance{numbers.attendance !== null ? ` (${numbers.attendance_events} of ${numbers.events} events counted)` : ""}</p>
            <p className={factClass}><b>{n(numbers.rehearsals)}</b>Rehearsals held</p>
            <p className={factClass}><b>{n(numbers.volunteer_hours, " hours")}</b>Volunteer hours{numbers.volunteers ? `, ${volunteersText(numbers.volunteers)}` : ""}</p>
          </div>
        ) : (
          <p data-ui="hint" className={hintClass}>The numbers are not available.</p>
        )}
        {org.can_enter && <p data-ui="hint" className={hintClass}><Link href={`/reporting?org=${orgRouteKey(org)}`}>Events and rehearsals are entered on Reporting</Link>; <Link href="/volunteers">volunteer hours on Volunteer hours</Link>.</p>}
      </section>

      <section data-ui="card" className={cardClass} aria-labelledby="ci-answers">
        <h3 id="ci-answers">Answers</h3>
        {future && <p data-ui="hint" className={hintClass}>This month has not started yet.</p>}
        {CHECKIN_QUESTIONS.map((q) => {
          const a = answers.find((x) => x.question === q.key);
          const h: AnswerHistory[] = a
            ? history.filter((x) => x.answer_id === a.id).map((x) => ({ row_version: x.row_version, value: { text: x.body }, by: names[x.changed_by] ?? "someone", at: x.changed_at }))
            : [];
          return (
            <div key={q.key} className={questionClass}>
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

      <section data-ui="card" className={cardClass} aria-labelledby="ci-photos">
        <h3 id="ci-photos">Photos</h3>
        <PhotoPanel target={{ org: org.id, kind: "checkin", year, month }} photos={photos} canEdit={canEdit} />
      </section>

      <section data-ui="card" className={cardClass} id="submit" aria-labelledby="ci-submit">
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
          <p data-ui="hint" className={hintClass}>An AO leader or a CASWJ administrator submits the check-in.</p>
        )}
        {locked && isAdmin && (
          <form action={reopenCheckin} className={confirmClass} data-ui="confirm">
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="year" value={year} />
            <input type="hidden" name="month" value={month} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="ci-reason">Reason for reopening</label>
              <input id="ci-reason" name="reason" required maxLength={1000} className={inputClass} />
            </div>
            <SubmitButton label="Reopen" pendingLabel="Reopening…" variant="outline" />
          </form>
        )}
        {events.length > 0 && (
          <details className={reportExtraClass}>
            <summary className={detailsSummaryClass}>History ({events.length})</summary>
            <ol className={historyClass}>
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

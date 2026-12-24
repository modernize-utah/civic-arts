"use client";

import { useQuery } from "@tanstack/react-query";
import { cardClass, fieldClass, hintClass, inputClass, confirmClass, historyClass, reportExtraClass, detailsSummaryClass, tableWrapClass, tableClass } from "@mc/portal-core/ui-classes";
import { factMissingClass } from "@mc/portal-core/ui-misc";
import { besideClass, checkinDueClass, checkinHeadClass, factClass, kickerClass, questionClass } from "@mc/portal-core/ui-annual";
import Link from "next/link";
import { Badge } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { AnswerField, type AnswerHistory } from "@/components/AnswerField";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { PhotoPanel } from "@/components/PhotoPanel";
import { checkinsPath, reportingPath, volunteersPath } from "@/lib/org-routes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import {
  CHECKIN_QUESTIONS,
  CHECKIN_STATUS,
  checkinDraftKey,
  checkinDueOn,
  dayText,
  monthTitle,
  monthValue,
  utahDateTime,
  type CheckinStatus,
  volunteersText,
} from "@mc/portal-core/annual/format";
import { reopenCheckin, submitCheckin } from "./actions";
import { loadCheckinMonth, loadCheckinMonths, type MonthRow } from "./checkin-queries";

export type Org = { id: string; name: string; short_name: string; slug?: string; can_enter: boolean; can_submit: boolean };
export type { MonthRow };

export function CheckinMonths({ orgSlug }: { orgSlug: string }) {
  const query = useQuery({
    queryKey: ["checkin-months", orgSlug],
    queryFn: () => loadCheckinMonths(orgSlug),
  });
  if (query.isLoading) return <p>Loading months…</p>;
  const org = query.data?.org;
  const months = query.data?.months ?? [];
  if (!org) return <p>That organization is not available.</p>;
  return (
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
                  <td><Link href={checkinsPath(orgRouteKey(org), monthValue(m.year, m.month))}>{monthTitle(m.year, m.month)}</Link></td>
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
  );
}

export function Checkin({ orgSlug, month: monthParam }: { orgSlug: string; month: string }) {
  const query = useQuery({
    queryKey: ["checkin", orgSlug, monthParam],
    queryFn: () => loadCheckinMonth(orgSlug, monthParam),
  });
  if (query.isLoading) return <p>Loading the check-in…</p>;
  const data = query.data;
  if (!data) return <p>That check-in is not available.</p>;
  if (data.empty) return <p>This month has no submitted check-in.</p>;
  const { org, year, month, months, personName, isAdmin, numbers, names, answers, history, photos, events } = data;
  const c = data.checkin;
  const row = months.find((m) => m.year === year && m.month === month);
  const future = new Date(Date.UTC(year, month - 1, 1)) > new Date();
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
        {org.can_enter && <p data-ui="hint" className={hintClass}><Link href={reportingPath(org)}>Events and rehearsals are entered on Reporting</Link>; <Link href={volunteersPath(org)}>volunteer hours on Volunteer hours</Link>.</p>}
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

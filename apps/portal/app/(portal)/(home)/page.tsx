import Link from "next/link";
import { hintClass, labelClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { Badge } from "@mc/portal-core/components/Notice";
import { isProduction } from "@/lib/release";
import { CHECKIN_STATUS, dayText, monthTitle, monthValue, type CheckinStatus } from "@mc/portal-core/annual/format";
import { adminPath } from "@/lib/origins";

type Reminder = { organization_id: string; short_name: string; year: number; month: number; due_on: string; status: CheckinStatus };

export default async function Home() {
  const access = await getAccess();
  // A role preview (View as) has no first name: greet the role instead.
  const firstName = access?.viewing?.mode === "role" ? access.viewing.label : (access?.display_name.split(" ")[0] ?? "");
  // Task 4.1 decision 7: check-ins due within 7 days or overdue, in the portal only (no email).
  const reminders = access?.sees_checkins
    ? (((await callProcedure(await currentActorId(), "my_checkin_reminders").catch(() => [])) ?? []) as Reminder[])
    : [];

  return (
    <>
      {!isProduction && <p data-ui="label" className={labelClass}>Development prototype, sample data only</p>}
      <h1>Welcome, {firstName}</h1>
      {isProduction ? (
        <p>
          This is the CASWJ Portal for the Cultural Arts Society of West Jordan and its artistic organizations.
        </p>
      ) : (
        <p>
          This is the Phase 1 foundation for the Cultural Arts Society of West Jordan. People, roles, and imports are
          being built one task at a time. Apart from sign-in accounts, everything here is sample data.
        </p>
      )}
      {access?.person_id && access.viewing?.mode !== "role" && (
        <p>
          <Link href={adminPath(`/profiles/${access.person_id}`)}>Your profile</Link>
          {" · "}
          <Link href={adminPath(`/people/${access.person_id}#contact`)}>Your contact details</Link>
        </p>
      )}

      {/* Design review 2026-11 (Part 6, fewer cards): sections are headings and dividers, not boxes. */}
      <section className="home-block" aria-labelledby="home-roles">
        <h2 id="home-roles">Your roles</h2>
        <ul className="home-roles m-0 w-full list-none p-0 [&_>li]:flex [&_>li]:flex-wrap [&_>li]:items-center [&_>li]:justify-start [&_>li]:gap-x-3 [&_>li]:gap-y-1 [&_>li]:border-b [&_>li]:border-border [&_>li]:px-2 [&_>li]:py-3 [&_>li:last-child]:border-b-0">
          {access?.memberships.map((m: { short_name: string; role: string; organization: string }) => (
            <li key={`${m.short_name}-${m.role}`}>
              <strong>{m.role}</strong>
              <span>{m.organization}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="home-columns">
        <section className="home-block" aria-labelledby="home-tasks">
          <h2 id="home-tasks">Your tasks</h2>
          {reminders.length === 0 ? (
            <p>No monthly check-ins are due in the next 7 days or overdue.</p>
          ) : (
            <ul className="reminder-list">
              {reminders.map((r) => (
                <li key={`${r.organization_id}-${r.year}-${r.month}`}>
                  <Link href={`/checkins?org=${r.organization_id}&month=${monthValue(r.year, r.month)}`}>
                    {r.short_name} {monthTitle(r.year, r.month)} check-in
                  </Link>{" "}
                  <Badge tone={CHECKIN_STATUS[r.status].tone}>{CHECKIN_STATUS[r.status].text}</Badge>
                  <span data-ui="hint" className={hintClass}> Due {dayText(r.due_on)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="home-block" aria-labelledby="home-feedback">
          <h2 id="home-feedback">Feedback</h2>
          <p>Send a request or report a problem to CASWJ administrators or the board.</p>
          <p className="home-actions">
            <Link href="/feedback" className={buttonVariants({ variant: "default" })}>
              Send feedback
            </Link>
            <Link href="/releases" className={buttonVariants({ variant: "outline" })}>
              See what changed
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}

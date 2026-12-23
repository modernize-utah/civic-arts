import Link from "next/link";
import { fieldClass, hintClass, sectionClass, tableWrapClass, textareaClass, cellSubClass, tableClass, cellMissingClass, historyClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { redirect } from "next/navigation";
import { Notice, Badge } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { utahDateTime } from "@mc/portal-core/annual/format";
import { isProduction, release } from "@/lib/release";
import { SECTIONS, summarize, type LaunchFacts, type StepState, type Tick } from "@mc/portal-core/launch";
import { tickStep, untickStep } from "./actions";
import { stackFormClass } from "@mc/portal-core/ui-annual";
import { portalPath } from "@/lib/origins";

const PORTAL_STEPS = new Set([
  "/annual/years",
  "/budgets",
  "/volunteers",
  "/reporting",
  "/onboarding/setup",
  "/checkins",
  "/annual",
  "/help",
  "/",
]);

function StepLink({ href, label }: { href: string; label: string }) {
  if (PORTAL_STEPS.has(href)) {
    return (
      <a href={portalPath(href)}>
        {label} (in Portal)
      </a>
    );
  }
  return <Link href={href}>{label}</Link>;
}

export const metadata = { title: "Launch" };

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

// Launch checklist (docs/tasks/task-launch-checklist-criteria.md, approved 2026-11-12). System administrators only;
// the database refuses everyone else (launch_facts, launch_ticks). Automatic steps come from records the portal
// already keeps; hand steps keep who and when. The page sends no email and imports nothing.
export default async function LaunchPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/?msg=not-allowed");
  let facts: LaunchFacts | null = null;
  try {
    facts = (await callProcedure(await currentActorId(), "launch_facts")) as LaunchFacts;
  } catch {
    facts = null;
  }
  const tickRows = await getDb().orm.platform.LaunchTick.all();
  if (!facts) {
    return (
      <>
        <h1>Launch</h1>
        <Notice msg="failed" />
      </>
    );
  }
  const ticks: Tick[] = [...tickRows]
    .sort((a, b) => new Date(b.tickedAt).getTime() - new Date(a.tickedAt).getTime())
    .map((t) => ({
      step_key: t.stepKey,
      ticked_by: t.tickedById,
      ticked_at: asIso(t.tickedAt),
      unticked_by: t.untickedById,
      unticked_at: t.untickedAt ? asIso(t.untickedAt) : null,
      untick_reason: t.untickReason,
    }));
  const ids = [...new Set(ticks.flatMap((t) => [t.ticked_by, t.unticked_by]).filter((x): x is string => Boolean(x)))];
  const users = ids.length ? await getDb().orm.auth.User.all() : [];
  const profiles = ids.length ? await getDb().orm.platform.UserProfile.all() : [];
  const profileName = Object.fromEntries(profiles.map((p) => [p.userId, p.displayName]));
  const names: Record<string, string> = Object.fromEntries(
    users.filter((u) => ids.includes(u.id)).map((u) => [u.id, profileName[u.id] || u.name]),
  );
  const who = (id: string | null) => (id ? names[id] ?? "An administrator" : "");
  const sum = summarize(facts, ticks);
  const labels = Object.fromEntries(SECTIONS.flatMap((s) => s.steps).map((s) => [s.key, s.label]));
  // Criterion 8: every tick and untick, newest first.
  const history = ticks
    .flatMap((t) => [
      { at: t.ticked_at, text: `${who(t.ticked_by)} ticked "${labels[t.step_key] ?? t.step_key}"` },
      ...(t.unticked_at ? [{ at: t.unticked_at, text: `${who(t.unticked_by)} unticked "${labels[t.step_key] ?? t.step_key}": ${t.untick_reason}` }] : []),
    ])
    .sort((a, b) => b.at.localeCompare(a.at));

  const badge = (st: StepState) => {
    if (st.status === "auto_done") return <Badge tone="good">Done (automatic)</Badge>;
    // The name and date go on their own line so a long name wraps on phones.
    if (st.status === "ticked") return <><Badge tone="good">Done (ticked)</Badge><div className={cellSubClass}>by {who(st.tick.ticked_by)}, {utahDateTime(st.tick.ticked_at)}</div></>;
    if (st.status === "attention") return <Badge tone="bad">Needs attention</Badge>;
    return <Badge tone="muted">Not done</Badge>;
  };

  return (
    <>
      <h1>Launch{isProduction ? "" : ` (${release.environment})`}</h1>
      <p data-ui="hint" className={hintClass}>
        Every step before announcing the portal to the artistic organizations. Steps marked automatic tick themselves from the
        portal&apos;s own records. Tick the others yourself after you check them; your name and the date are kept. This page sends no
        email and imports nothing.{isProduction ? "" : " This is the rehearsal copy; the real checklist is the one on the live portal."}
      </p>
      <Notice msg={msg} />

      <section data-ui="section" className={sectionClass} aria-labelledby="launch-summary-h">
        <h2 id="launch-summary-h">{sum.done} of {sum.total} done</h2>
        {sum.left.length === 0 ? <p>Everything is done.</p> : (
          <details>
            <summary className={detailsSummaryClass}>{sum.left.length} left</summary>
            <ul>{sum.left.map((l) => <li key={l}>{l}</li>)}</ul>
          </details>
        )}
      </section>

      {sum.sections.map(({ section, states, done, total }) => (
        <section data-ui="section" className={sectionClass} key={section.id} aria-labelledby={`launch-${section.id}-h`}>
          <h2 id={`launch-${section.id}-h`}>{section.title} <span data-ui="hint" className={hintClass}>({done} of {total} done)</span></h2>
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <thead><tr><th scope="col">Step</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
              <tbody>
                {section.steps.map((step, i) => {
                  const st = states[i];
                  return (
                    <tr key={step.key} id={`step-${step.key}`}>
                      <td>
                        <StepLink href={step.href} label={step.label} />
                        {"detail" in st && st.detail && <div className={cellSubClass}>{st.detail}</div>}
                        {step.kind === "hand" && step.hint && <div className={cellSubClass}>{step.hint}</div>}
                      </td>
                      <td>{badge(st)}</td>
                      <td>
                        {step.kind === "auto" ? <span className={cellMissingClass}>Automatic</span> : st.status === "ticked" ? (
                          <details>
                            <summary className={detailsSummaryClass}>Untick</summary>
                            <form action={untickStep} className={stackFormClass}>
                              <input type="hidden" name="key" value={step.key} />
                              <div data-ui="field" className={fieldClass}>
                                <label htmlFor={`reason-${step.key}`}>Why it is being unticked</label>
                                <textarea id={`reason-${step.key}`} name="reason" required maxLength={500} rows={2} className={textareaClass} />
                              </div>
                              <SubmitButton label="Untick" pendingLabel="Saving…" variant="outline" size="sm" />
                            </form>
                          </details>
                        ) : (
                          <form action={tickStep}>
                            <input type="hidden" name="key" value={step.key} />
                            <SubmitButton label="Tick as done" pendingLabel="Saving…" size="sm" />
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section data-ui="section" className={sectionClass} aria-labelledby="launch-history-h">
        <h2 id="launch-history-h">History</h2>
        {history.length === 0 ? <p>No steps ticked yet.</p> : (
          <ol className={historyClass}>
            {history.map((h, i) => <li key={i}>{utahDateTime(h.at)}: {h.text}</li>)}
          </ol>
        )}
      </section>
    </>
  );
}

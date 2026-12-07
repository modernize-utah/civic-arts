import Link from "next/link";
import { redirect } from "next/navigation";
import { Notice, Badge } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient, getAccess } from "@/lib/data/client";
import { utahDateTime } from "@/lib/annual/format";
import { isProduction, release } from "@/lib/release";
import { SECTIONS, summarize, type LaunchFacts, type StepState, type Tick } from "@/lib/launch";
import { tickStep, untickStep } from "./actions";

export const metadata = { title: "Launch" };

// Launch checklist (docs/tasks/task-launch-checklist-criteria.md, approved 2026-11-12). System administrators only;
// the database refuses everyone else (launch_facts, launch_ticks). Automatic steps come from records the portal
// already keeps; hand steps keep who and when. The page sends no email and imports nothing.
export default async function LaunchPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/?msg=not-allowed");
  const db = await createClient();
  const [factsRes, ticksRes] = await Promise.all([
    db.rpc("launch_facts"),
    db.from("launch_ticks").select("step_key, ticked_by, ticked_at, unticked_by, unticked_at, untick_reason").order("ticked_at", { ascending: false }),
  ]);
  if (factsRes.error || !factsRes.data || ticksRes.error) {
    return (
      <>
        <h1>Launch</h1>
        <Notice msg="failed" />
      </>
    );
  }
  const facts = factsRes.data as LaunchFacts;
  const ticks = (ticksRes.data ?? []) as Tick[];
  const ids = [...new Set(ticks.flatMap((t) => [t.ticked_by, t.unticked_by]).filter((x): x is string => Boolean(x)))];
  const names: Record<string, string> = ids.length
    ? Object.fromEntries(((await db.from("people").select("id, display_name").in("id", ids)).data ?? []).map((p) => [p.id, p.display_name]))
    : {};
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
    if (st.status === "ticked") return <><Badge tone="good">Done (ticked)</Badge><div className="cell-sub">by {who(st.tick.ticked_by)}, {utahDateTime(st.tick.ticked_at)}</div></>;
    if (st.status === "attention") return <Badge tone="bad">Needs attention</Badge>;
    return <Badge tone="muted">Not done</Badge>;
  };

  return (
    <>
      <h1>Launch{isProduction ? "" : ` (${release.environment})`}</h1>
      <p className="hint">
        Every step before announcing the portal to the artistic organizations. Steps marked automatic tick themselves from the
        portal&apos;s own records. Tick the others yourself after you check them; your name and the date are kept. This page sends no
        email and imports nothing.{isProduction ? "" : " This is the rehearsal copy; the real checklist is the one on the live portal."}
      </p>
      <Notice msg={msg} />

      <section className="section" aria-labelledby="launch-summary-h">
        <h2 id="launch-summary-h">{sum.done} of {sum.total} done</h2>
        {sum.left.length === 0 ? <p>Everything is done.</p> : (
          <details>
            <summary>{sum.left.length} left</summary>
            <ul>{sum.left.map((l) => <li key={l}>{l}</li>)}</ul>
          </details>
        )}
      </section>

      {sum.sections.map(({ section, states, done, total }) => (
        <section className="section" key={section.id} aria-labelledby={`launch-${section.id}-h`}>
          <h2 id={`launch-${section.id}-h`}>{section.title} <span className="hint">({done} of {total} done)</span></h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Step</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
              <tbody>
                {section.steps.map((step, i) => {
                  const st = states[i];
                  return (
                    <tr key={step.key} id={`step-${step.key}`}>
                      <td>
                        <Link href={step.href}>{step.label}</Link>
                        {"detail" in st && st.detail && <div className="cell-sub">{st.detail}</div>}
                        {step.kind === "hand" && step.hint && <div className="cell-sub">{step.hint}</div>}
                      </td>
                      <td>{badge(st)}</td>
                      <td>
                        {step.kind === "auto" ? <span className="cell-missing">Automatic</span> : st.status === "ticked" ? (
                          <details>
                            <summary>Untick</summary>
                            <form action={untickStep} className="stack-form">
                              <input type="hidden" name="key" value={step.key} />
                              <div className="field">
                                <label htmlFor={`reason-${step.key}`}>Why it is being unticked</label>
                                <textarea id={`reason-${step.key}`} name="reason" required maxLength={500} rows={2} />
                              </div>
                              <SubmitButton label="Untick" pendingLabel="Saving…" className="btn btn-secondary btn-small" />
                            </form>
                          </details>
                        ) : (
                          <form action={tickStep}>
                            <input type="hidden" name="key" value={step.key} />
                            <SubmitButton label="Tick as done" pendingLabel="Saving…" className="btn btn-primary btn-small" />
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

      <section className="section" aria-labelledby="launch-history-h">
        <h2 id="launch-history-h">History</h2>
        {history.length === 0 ? <p>No steps ticked yet.</p> : (
          <ol className="history">
            {history.map((h, i) => <li key={i}>{utahDateTime(h.at)}: {h.text}</li>)}
          </ol>
        )}
      </section>
    </>
  );
}

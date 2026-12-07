import Link from "next/link";
import { redirect } from "next/navigation";
import { Notice, Badge } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient, getAccess } from "@/lib/data/client";
import { utahDateTime } from "@/lib/annual/format";
import { SKIP_REASONS, STEP_LABELS, TYPE_LABELS, type ReminderStep, type ReminderType } from "@/lib/reminders/email";
import { retryReminder } from "./actions";

export const metadata = { title: "Reminders" };

type Line = {
  id: string;
  person_id: string;
  email: string;
  reminder_type: ReminderType;
  step: ReminderStep;
  details: { title?: string; ao?: string };
  sent_by: string | null;
  status: "pending" | "sent" | "failed" | "skipped";
  reason: string | null;
  retry_of: string | null;
  created_at: string;
};

const STALE_MS = 15 * 60 * 1000;

// Email reminders Part 1 (criterion 16): every reminder email sent, skipped or failed. Administrators see every line
// and can retry a failed one once; everyone else sees only their own lines (enforced by the database).
export default async function RemindersPage({ searchParams }: { searchParams: Promise<{ msg?: string; sent?: string; failed?: string; skipped?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access) redirect("/sign-in");
  const db = await createClient();
  const { data, error } = await db
    .from("reminder_log")
    .select("id, person_id, email, reminder_type, step, details, sent_by, status, reason, retry_of, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  const lines = (data ?? []) as Line[];
  const ids = [...new Set(lines.flatMap((l) => [l.person_id, l.sent_by]).filter((x): x is string => Boolean(x)))];
  const names: Record<string, string> = ids.length
    ? Object.fromEntries(((await db.from("people").select("id, display_name").in("id", ids)).data ?? []).map((p) => [p.id, p.display_name]))
    : {};
  const retried = new Set(lines.map((l) => l.retry_of).filter(Boolean));
  const now = Date.now();
  const status = (l: Line) => {
    if (l.status === "sent") return <Badge tone="good">Sent</Badge>;
    if (l.status === "skipped") return <><Badge tone="muted">Skipped</Badge><div className="cell-sub">{SKIP_REASONS[l.reason ?? ""] ?? l.reason}</div></>;
    if (l.status === "failed") return <><Badge tone="bad">Failed</Badge><div className="cell-sub">{l.reason}</div></>;
    if (now - new Date(l.created_at).getTime() > STALE_MS) return <><Badge tone="bad">No result</Badge><div className="cell-sub">The send never reported back</div></>;
    return <Badge tone="warn">Sending</Badge>;
  };
  const canRetry = (l: Line) =>
    access.is_admin && !l.retry_of && !retried.has(l.id) &&
    (l.status === "failed" || (l.status === "pending" && now - new Date(l.created_at).getTime() > STALE_MS));
  const counts = s.sent !== undefined ? `Sent ${Number(s.sent) || 0}, failed ${Number(s.failed) || 0}, not sent ${Number(s.skipped) || 0}.` : null;

  return (
    <>
      <h1>Reminders</h1>
      <p className="hint">
        {access.is_admin
          ? "Every reminder email the portal has sent, skipped or failed, newest first (the latest 200)."
          : "The reminder emails the portal has sent you, newest first."}
      </p>
      {access.is_admin && (
        <p><Link href="/reminders/settings">Reminder settings</Link></p>
      )}
      <Notice msg={s.msg}>{counts && <p>{counts}</p>}</Notice>
      {error && <Notice msg="failed" />}

      {lines.length === 0 ? (
        <p>No reminder emails yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">When</th>
                {access.is_admin && <th scope="col">To</th>}
                <th scope="col">About</th>
                <th scope="col">Kind</th>
                <th scope="col">Result</th>
                {access.is_admin && <th scope="col">Action</th>}
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id}>
                  <td>{utahDateTime(l.created_at)}</td>
                  {access.is_admin && (
                    <td>{names[l.person_id] ?? "A person"}<div className="cell-sub">{l.email}</div></td>
                  )}
                  <td>
                    {l.details.title ?? TYPE_LABELS[l.reminder_type]}
                    {l.details.ao && <div className="cell-sub">{l.details.ao}</div>}
                  </td>
                  <td>
                    {STEP_LABELS[l.step]}
                    {l.sent_by && <div className="cell-sub">by {names[l.sent_by] ?? "an administrator"}{l.retry_of ? " (retry)" : ""}</div>}
                  </td>
                  <td>{status(l)}</td>
                  {access.is_admin && (
                    <td>
                      {canRetry(l) && l.status === "pending" ? (
                        // No result came back: the email may have arrived, so retrying could send it twice.
                        <details>
                          <summary>Retry</summary>
                          <p className="cell-sub">The send never reported back, so this email may already have arrived. Retrying could send it twice.</p>
                          <form action={retryReminder}>
                            <input type="hidden" name="id" value={l.id} />
                            <SubmitButton label="Send it again" pendingLabel="Sending…" className="btn btn-secondary btn-small" />
                          </form>
                        </details>
                      ) : canRetry(l) ? (
                        <form action={retryReminder}>
                          <input type="hidden" name="id" value={l.id} />
                          <SubmitButton label="Retry" pendingLabel="Sending…" className="btn btn-secondary btn-small" />
                        </form>
                      ) : <span className="cell-missing">None</span>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

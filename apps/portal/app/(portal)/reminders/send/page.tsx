import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice, Badge } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient, getAccess } from "@/lib/data/client";
import { utahDateTime } from "@/lib/annual/format";
import { buildReminderEmail, SKIP_REASONS, TYPE_LABELS, type ItemDetails, type ReminderType } from "@/lib/reminders/email";
import { portalBase } from "@/lib/reminders/send";
import { sendAdminReminder } from "../actions";
import { adminPath } from "@/lib/origins";

export const metadata = { title: "Send a reminder" };

type Recipient = { person_id: string; name: string; email: string; status: "pending" | "skipped" | "already"; reason: string | null; already_by: string | null; already_at: string | null };

// Email reminders Part 1 (criteria 11 and 12): an administrator sees who a reminder will go to and a preview of the
// email, adds an optional note, and sends. Nothing is written until Send.
export default async function SendReminderPage({ searchParams }: { searchParams: Promise<{ type?: string; ref?: string; msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/reminders?msg=not-allowed");
  const type = s.type as ReminderType;
  let ref: unknown = null;
  try { ref = JSON.parse(s.ref ?? ""); } catch { /* shown as not found below */ }
  const db = await createClient();
  const res = ["checkin", "annual", "onboarding"].includes(type) && ref
    ? await db.rpc("admin_reminder", { p_type: type, p_ref: ref, p_note: null, p_send: false })
    : { data: null, error: { message: "not_found" } };
  if (res.error || !res.data) {
    return (
      <>
        <Breadcrumb items={[{ href: "/reminders", label: "Reminders" }, { label: "Send a reminder" }]} />
        <h1>Send a reminder</h1>
        <Notice msg="reminder-not-found" />
      </>
    );
  }
  const data = res.data as { details: ItemDetails; sender: string; recipients: Recipient[] };
  const willSend = data.recipients.filter((r) => r.status === "pending");
  const sample = willSend[0] ?? data.recipients[0];
  const preview = sample
    ? buildReminderEmail({ log_id: "", name: sample.name, email: sample.email, reminder_type: type, step: "admin", details: data.details, note: "(your note, if you add one)", sender: data.sender }, portalBase())
    : null;

  return (
    <>
      <Breadcrumb items={[{ href: "/reminders", label: "Reminders" }, { label: "Send a reminder" }]} />
      <h1>Send a reminder</h1>
      <p>{TYPE_LABELS[type]}: <strong>{data.details.title}</strong>, {data.details.ao}</p>
      <Notice msg={s.msg} />

      <section className="section" aria-labelledby="to-h">
        <h2 id="to-h">Who it goes to</h2>
        {data.recipients.length === 0 ? (
          <p>Nobody gets this reminder yet. Tick roles for it on the <Link href={adminPath("/roles")}>Roles</Link> page{type === "onboarding" ? <>, or positions in <Link href="/reminders/settings#reminders">Reminder settings</Link></> : null}.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Person</th><th scope="col">Email</th><th scope="col">Will it send?</th></tr></thead>
              <tbody>
                {data.recipients.map((r) => (
                  <tr key={r.person_id}>
                    <td>{r.name}</td>
                    <td>{r.email}</td>
                    <td>
                      {r.status === "pending" && <Badge tone="good">Yes</Badge>}
                      {r.status === "skipped" && <><Badge tone="muted">No</Badge><div className="cell-sub">{SKIP_REASONS[r.reason ?? ""] ?? r.reason}</div></>}
                      {r.status === "already" && <><Badge tone="muted">No</Badge><div className="cell-sub">Already sent today by {r.already_by} at {r.already_at ? utahDateTime(r.already_at) : ""}</div></>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {preview && (
        <section className="section" aria-labelledby="preview-h">
          <h2 id="preview-h">Preview</h2>
          <p><strong>Subject:</strong> {preview.subject}</p>
          <pre className="email-preview">{preview.text}</pre>
        </section>
      )}

      <form action={sendAdminReminder} className="form">
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="ref" value={s.ref} />
        <div className="field">
          <label htmlFor="note">Note (optional, up to 500 characters)</label>
          <textarea id="note" name="note" rows={3} maxLength={500} aria-describedby="note-hint" />
          <p className="hint" id="note-hint">Shown in the email with your name. Do not include youth names or report answers.</p>
        </div>
        <div className="form-actions">
          <SubmitButton label={willSend.length ? `Send to ${willSend.length} ${willSend.length === 1 ? "person" : "people"}` : "Send"} pendingLabel="Sending…" />
          <Link href="/reminders" className="btn btn-secondary">Cancel</Link>
        </div>
      </form>
    </>
  );
}

import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { buildReminderEmail, FROM, PORTAL_URL, type ReminderLine } from "./email";

// Email reminders Part 1 (docs/tasks/task-email-reminders-criteria.md): sends through Google Workspace SMTP from
// portal@wjarts.org with its own app password (decision 1). Both settings live only in Vercel's encrypted
// settings (criterion 19): REMINDER_SMTP_USER and REMINDER_SMTP_PASSWORD. The database has already decided who
// gets each email and has already logged every dev address that is not on the test list as skipped (criterion 17).

// Links go to the site the person uses: the live portal on production; the dev site on dev.
export function portalBase(): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.PORTAL_ENVIRONMENT === "production" || !host ? PORTAL_URL : `https://${host}`;
}

let transport: Transporter | null = null;

function mailer(): Transporter | null {
  const user = process.env.REMINDER_SMTP_USER;
  const pass = process.env.REMINDER_SMTP_PASSWORD;
  if (!user || !pass) return null;
  transport ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  return transport;
}

export type SendResult = { ok: true } | { ok: false; reason: string };

// Sends one line. Never throws: a problem comes back as a reason for the log.
export async function sendReminder(line: ReminderLine): Promise<SendResult> {
  const t = mailer();
  if (!t) return { ok: false, reason: "Sending is not set up (the app password is missing in Vercel)" };
  const mail = buildReminderEmail(line, portalBase());
  try {
    await t.sendMail({ from: FROM, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html });
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Keep the reason short and free of the password or the full server reply.
    return { ok: false, reason: msg.replace(/\s+/g, " ").slice(0, 300) };
  }
}

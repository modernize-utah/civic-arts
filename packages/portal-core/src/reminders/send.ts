import "server-only";
import { mailConfigured, sendMail } from "@mc/mail";
import { buildReminderEmail, PORTAL_URL, type ReminderLine } from "./email";

// Email reminders Part 1: sends through the shared Resend mail package. RESEND_API_KEY and FROM_EMAIL live in
// Vercel. The database has already decided who gets each email and has already logged every dev address that is
// not on the test list as skipped.

// Links go to the site the person uses: the live portal on production; the dev site on dev.
export function portalBase(): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.PORTAL_ENVIRONMENT === "production" || !host ? PORTAL_URL : `https://${host}`;
}

export type SendResult = { ok: true } | { ok: false; reason: string };

// Sends one line. Never throws: a problem comes back as a reason for the log.
export async function sendReminder(line: ReminderLine): Promise<SendResult> {
  if (!mailConfigured()) return { ok: false, reason: "Sending is not set up (the Resend key or from address is missing in Vercel)" };
  const mail = buildReminderEmail(line, portalBase());
  try {
    await sendMail({ to: mail.to, subject: mail.subject, text: mail.text, html: mail.html });
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Keep the reason short and free of the API key or the full server reply.
    return { ok: false, reason: msg.replace(/\s+/g, " ").slice(0, 300) };
  }
}

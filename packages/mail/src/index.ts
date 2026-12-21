import { isLocalEnvironment, mailEnv, mailFrom } from "@mc/config/env";

// Shared Resend sender. Auth, portal reminders, admin reminders, and Time Track all call sendMail.

export class MailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MailError";
  }
}

export type SendMailInput = {
  to: string;
  subject: string;
  text: string;
  html: string;
  from?: string;
};

export function mailConfigured() {
  return Boolean(mailEnv().RESEND_API_KEY && mailFrom());
}

export async function sendMail({ to, subject, text, html, from }: SendMailInput) {
  const env = mailEnv();
  const apiKey = env.RESEND_API_KEY;
  const sender = from ?? mailFrom();
  if (!apiKey || !sender) {
    if (isLocalEnvironment()) {
      console.warn(`[mail] ${subject} -> ${to}`);
      return;
    }
    throw new MailError("Email is not configured.");
  }

  let response: Response;
  try {
    response = await fetch(env.RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: sender,
        to: [to],
        subject,
        html,
        text,
      }),
    });
  } catch {
    throw new MailError("The email could not be sent.");
  }

  if (!response.ok) {
    throw new MailError("The email could not be sent.");
  }
}

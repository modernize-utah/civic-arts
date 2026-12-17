import nodemailer, { type Transporter } from "nodemailer";
import { productName } from "@mc/brand";
import { isLocalEnvironment, smtpEnv } from "@mc/config/env";

// Sign-in codes go out over SMTP. Locally, with no SMTP settings, the code is printed to the server log instead.

let transport: Transporter | null = null;

export { isLocalEnvironment };

function mailer(): Transporter | null {
  const { AUTH_SMTP_HOST: host, AUTH_SMTP_PORT: port, AUTH_SMTP_USER: user, AUTH_SMTP_PASSWORD: pass } = smtpEnv();
  if (!user || !pass) return null;
  transport ??= nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
  return transport;
}

const purposes: Record<string, string> = {
  "sign-in": "sign in",
  "email-verification": "confirm your email",
  "forget-password": "reset your password",
};

export async function sendSignInCode(email: string, code: string, type: string) {
  const t = mailer();
  if (!t) {
    if (isLocalEnvironment()) {
      console.warn(`[auth] ${type} code for ${email}: ${code}`);
      return;
    }
    console.error("[auth] sign-in email is not set up: AUTH_SMTP_USER and AUTH_SMTP_PASSWORD are missing");
    throw new Error("Email codes cannot be sent right now.");
  }
  const purpose = purposes[type] ?? "continue";
  await t.sendMail({
    from: smtpEnv().AUTH_EMAIL_FROM ?? `${productName} <${smtpEnv().AUTH_SMTP_USER}>`,
    to: email,
    subject: `Your ${productName} code: ${code}`,
    text: `Use this code to ${purpose}: ${code}\n\nIt expires in a few minutes. If you did not ask for it, you can ignore this email.`,
    html: `<p>Use this code to ${purpose}:</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${code}</p><p>It expires in a few minutes. If you did not ask for it, you can ignore this email.</p>`,
  });
}

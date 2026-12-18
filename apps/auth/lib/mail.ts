import { productName } from "@mc/brand";
import { isLocalEnvironment } from "@mc/config/env";
import { mailConfigured, sendMail } from "@mc/mail";

// Sign-in codes go out through the shared Resend mail package. Locally, with no Resend settings, the code is printed to the server log instead.

export { isLocalEnvironment };

const purposes: Record<string, string> = {
  "sign-in": "sign in",
  "email-verification": "confirm your email",
  "forget-password": "reset your password",
};

export async function sendSignInCode(email: string, code: string, type: string) {
  if (!mailConfigured()) {
    if (isLocalEnvironment()) {
      console.warn(`[auth] ${type} code for ${email}: ${code}`);
      return;
    }
    console.error("[auth] sign-in email is not set up: RESEND_API_KEY and FROM_EMAIL are missing");
    throw new Error("Email codes cannot be sent right now.");
  }
  const purpose = purposes[type] ?? "continue";
  await sendMail({
    to: email,
    subject: `Your ${productName} code: ${code}`,
    text: `Use this code to ${purpose}: ${code}\n\nIt expires in a few minutes. If you did not ask for it, you can ignore this email.`,
    html: `<p>Use this code to ${purpose}:</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${code}</p><p>It expires in a few minutes. If you did not ask for it, you can ignore this email.</p>`,
  });
}

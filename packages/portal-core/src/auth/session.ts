// Sign-in rules shared by proxy.ts and tests. Decided by Dillon 2026-11-04.

export const MAX_SIGN_IN_AGE_SECONDS = 14 * 24 * 60 * 60; // 14 days, then a new code
export const CODE_LENGTH = 6;

// /fishbone-tool: the public strategy-session board, approved 2026-11-13 (docs/decision-log.md).
// /api/reminders/run: the daily reminder run (email reminders, 2026-11-15). It has no sign-in; the route refuses any
// call without the run key, and the database checks the key again.
export const PUBLIC_PATHS = [
  "/sign-in",
  "/access-ended",
  "/privacy",
  "/terms",
  "/fishbone-tool",
  "/api/reminders/run",
  // External services. Authorize stays signed-in so the email-code screen runs first.
  "/oauth/token",
  "/.well-known",
  "/api/v1",
  "/api/integrations/deliver",
];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

type Amr = { method?: string; timestamp?: number };

// When the person last entered a code, from the token's authentication record (amr).
export function signedInAt(claims: { amr?: unknown } | null | undefined): number | null {
  const amr = claims?.amr;
  if (!Array.isArray(amr)) return null;
  const times = (amr as Amr[]).map((a) => a?.timestamp).filter((t): t is number => typeof t === "number");
  return times.length ? Math.max(...times) : null;
}

// Missing sign-in time counts as expired, so the safe outcome is asking for a new code.
export function signInExpired(claims: { amr?: unknown } | null | undefined, nowSeconds: number): boolean {
  const at = signedInAt(claims);
  return at === null || nowSeconds - at > MAX_SIGN_IN_AGE_SECONDS;
}

// Only same-site paths are allowed as a return address after sign-in.
export function safeNext(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  if (/[\u0000-\u001f\u007f]/.test(next)) return "/";
  if (isPublicPath(next.split("?")[0])) return "/";
  return next;
}

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null;
}

export function normalizeCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.replace(/\s/g, "");
  return new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code) ? code : null;
}

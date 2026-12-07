import { timingSafeEqual } from "node:crypto";
import { createClient } from "@/lib/data/client";
import { sendReminder } from "@/lib/reminders/send";
import type { ReminderLine } from "@/lib/reminders/email";

// Email reminders Part 1: the daily scheduled run (vercel.json, criteria 8 to 10 and 13). Vercel calls this address
// once a day with "Authorization: Bearer <CRON_SECRET>". Nobody is signed in: this route checks that run key,
// then the database claims today's due reminders and records each result (criterion 20).
export const dynamic = "force-dynamic";

function keyFrom(req: Request): string | null {
  const secret = process.env.CRON_SECRET;
  const header = req.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!secret || secret.length < 32 || given.length !== secret.length) return null;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret)) ? secret : null;
}

export async function GET(req: Request) {
  const key = keyFrom(req);
  if (!key) return Response.json({ error: "not_allowed" }, { status: 401 });

  const db = createClient();
  const claimed = await db.rpc("reminder_run_claim", { p_key: key });
  if (claimed.error) return Response.json({ error: "claim_failed" }, { status: 500 });

  const lines = (claimed.data ?? []) as ReminderLine[];
  let sent = 0;
  let failed = 0;
  for (const line of lines) {
    const result = await sendReminder(line);
    if (result.ok) sent++;
    else failed++;
    // A result that cannot be recorded leaves the line pending; the log shows it and an administrator can retry it.
    await db.rpc("reminder_run_finish", { p_key: key, p_id: line.log_id, p_ok: result.ok, p_reason: result.ok ? null : result.reason });
  }
  return Response.json({ claimed: lines.length, sent, failed });
}

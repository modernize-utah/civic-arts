import { timingSafeEqual } from "node:crypto";
import { callProcedure, ProcedureError } from "@/lib/data/client";
import { postDelivery, type DeliveryRow } from "@mc/portal-core/services/deliver";

export const dynamic = "force-dynamic";

function runKey(request: Request): string | null {
  const secret = process.env.INTEGRATION_RUN_KEY;
  const header = request.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!secret || secret.length < 32 || given.length !== secret.length) return null;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret)) ? secret : null;
}

export async function GET(request: Request) {
  const key = runKey(request);
  if (!key) return Response.json({ error: "not_allowed" }, { status: 401 });

  let rows: DeliveryRow[];
  try {
    rows = ((await callProcedure(null, "integration_claim_deliveries", { p_key: key })) ?? []) as DeliveryRow[];
  } catch (error) {
    if (error instanceof ProcedureError) return Response.json({ error: "claim_failed" }, { status: 500 });
    throw error;
  }

  let sent = 0;
  let failed = 0;
  for (const row of rows) {
    const result = await postDelivery(row);
    if (result.ok) sent += 1;
    else failed += 1;
    await callProcedure(null, "integration_finish_delivery", {
      p_key: key,
      p_id: row.delivery_id,
      p_ok: result.ok,
      p_reason: result.error,
    }).catch(() => null);
  }
  return Response.json({ claimed: rows.length, sent, failed });
}

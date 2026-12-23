"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { UUID } from "@mc/portal-core/validation";

// Role reminder ticks live on the Admin role page. Sending and settings stay in Portal.

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

function code(error: Parameters<typeof errorCode>[0]): string {
  const text = `${error?.message ?? ""}`;
  if (/bad_value/.test(text)) return "invalid";
  return errorCode(error);
}

export async function saveReminderTicks(formData: FormData) {
  const role = str(formData, "role_id");
  const back = UUID.test(role) ? `/roles/${role}` : "/roles";
  const go = (m: string): never => redirect(`${back}?msg=${m}#reminders`);
  const actorId = await currentActorId();
  if (!UUID.test(role)) go("invalid");
  const wanted = new Set(formData.getAll("types").map(String));
  const offered = str(formData, "scope") === "ao" ? (["checkin", "annual"] as const) : (["weekly"] as const);
  for (const t of offered) {
    try {
      await callProcedure(actorId, "set_reminder_tick", { p_type: t, p_role: role, p_position: null, p_on: wanted.has(t) });
    } catch (error) {
      go(code(asPgError(error)));
    }
  }
  go("reminder-ticks-saved");
}

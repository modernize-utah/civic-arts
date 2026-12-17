"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { HAND_KEYS } from "@mc/portal-core/launch";

// Launch checklist (docs/tasks/task-launch-checklist-criteria.md): tick and untick hand steps. System administrators
// only; the database refuses everyone else (tick_launch_step, untick_launch_step).

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function back(msg: string, key?: string): never {
  redirect(`/launch?msg=${msg}${key ? `#step-${key}` : ""}`);
}

function asError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

function code(error: Parameters<typeof errorCode>[0]): string {
  const text = `${error?.message ?? ""}`;
  // A tick racing another lands on the one-open-tick index instead of the function's own check.
  if (/already_ticked|launch_ticks_one_open/.test(text)) return "launch-already";
  if (/not_ticked/.test(text)) return "launch-not-ticked";
  if (/reason_required/.test(text)) return "launch-reason";
  return errorCode(error);
}

export async function tickStep(formData: FormData) {
  const key = str(formData, "key");
  if (!HAND_KEYS.includes(key)) back("invalid");
  try {
    await callProcedure(await currentActorId(), "tick_launch_step", { p_key: key });
    back(key === "announcement_sent" ? "launch-announced" : "launch-ticked", key);
  } catch (error) {
    back(code(asError(error)), key);
  }
}

export async function untickStep(formData: FormData) {
  const key = str(formData, "key");
  const reason = str(formData, "reason");
  if (!HAND_KEYS.includes(key)) back("invalid");
  if (!reason || reason.length > 500) back("launch-reason", key);
  try {
    await callProcedure(await currentActorId(), "untick_launch_step", { p_key: key, p_reason: reason });
    back("launch-unticked", key);
  } catch (error) {
    back(code(asError(error)), key);
  }
}

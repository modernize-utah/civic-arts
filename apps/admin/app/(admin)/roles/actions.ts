"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { UUID } from "@mc/portal-core/validation";

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

export async function saveRole(formData: FormData) {
  const rawId = String(formData.get("id") ?? "");
  const id = UUID.test(rawId) ? rawId : null;
  const back = `/roles/${id ?? "new"}`;
  const name = String(formData.get("name") ?? "").trim();
  const scope = String(formData.get("scope") ?? "");
  if (!name || (scope !== "society" && scope !== "ao")) redirect(`${back}?msg=invalid`);

  try {
    const data = await callProcedure(await currentActorId(), "save_role", {
      p_role: id,
      p_name: name,
      p_description: String(formData.get("description") ?? ""),
      p_scope: scope,
      p_active: formData.get("active") === "on",
      p_permissions: formData.getAll("permissions").map(String),
      p_expected: id ? String(formData.get("expected") ?? "") : null,
    });
    redirect(`/roles/${data}?msg=role-saved`);
  } catch (error) {
    redirect(`${back}?msg=${errorCode(asPgError(error))}`);
  }
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function saveRole(formData: FormData) {
  const rawId = String(formData.get("id") ?? "");
  const id = UUID.test(rawId) ? rawId : null;
  const back = `/roles/${id ?? "new"}`;
  const name = String(formData.get("name") ?? "").trim();
  const scope = String(formData.get("scope") ?? "");
  if (!name || (scope !== "society" && scope !== "ao")) redirect(`${back}?msg=invalid`);

  const db = await createClient();
  const { data, error } = await db.rpc("save_role", {
    p_role: id,
    p_name: name,
    p_description: String(formData.get("description") ?? ""),
    p_scope: scope,
    p_active: formData.get("active") === "on",
    p_permissions: formData.getAll("permissions").map(String),
    p_expected: id ? String(formData.get("expected") ?? "") : null,
  });
  if (error) redirect(`${back}?msg=${errorCode(error)}`);
  redirect(`/roles/${data}?msg=role-saved`);
}

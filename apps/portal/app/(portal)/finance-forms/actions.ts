"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { FORM_URL } from "@/lib/annual/org-profile";
import { isFinanceIcon } from "@/lib/finance/form-icons";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

// Step 15 (D.1, D.2): administrators keep the finance Google Form links (add, rename, change address, change icon,
// reorder, turn off). save_finance_form checks every rule again.
export async function saveFinanceForm(formData: FormData) {
  const id = str(formData, "id");
  const target: (msg: string) => never = (msg) => redirect(`/finance-forms?msg=${msg}#${id && UUID.test(id) ? `form-${id}` : "finance-forms-list"}`);
  if (id && !UUID.test(id)) target("form-invalid");
  const url = str(formData, "url");
  const name = str(formData, "name");
  const icon = str(formData, "icon");
  if (!name || name.length > 80 || !FORM_URL.test(url) || url.length > 500) target("form-invalid");
  if (!isFinanceIcon(icon)) target("form-icon");
  const db = await createClient();
  const { error } = await db.rpc("save_finance_form", {
    p_id: id || null, p_name: name, p_url: url, p_position: /^\d+$/.test(str(formData, "position")) ? Number(str(formData, "position")) : null,
    p_active: formData.get("active") === "on", p_expected: Number(str(formData, "row_version")) || 0, p_icon: icon,
  });
  revalidatePath("/finance-forms");
  if (!error) target("form-saved");
  target(/form_conflict/.test(error.message) ? "form-conflict" : /bad_icon/.test(error.message) ? "form-icon" : /bad_form/.test(error.message) ? "form-invalid" : errorCode(error));
}

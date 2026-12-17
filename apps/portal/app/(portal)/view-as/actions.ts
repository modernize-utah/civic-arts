"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { callProcedure, currentActorId } from "@/lib/data/client";

// View as (issue #22) is started in Admin; the portal only ends it.

// Back to the administrator's own access, on the page they were on (it shows "not allowed" or redirects home
// itself if they cannot use it).
export async function stopViewAs(formData: FormData) {
  const back = String(formData.get("back") ?? "/");
  await callProcedure(await currentActorId(), "stop_view_as", { p_reason: "stopped" }).catch(() => null);
  revalidatePath("/", "layout");
  const safe = back.startsWith("/") && !back.startsWith("//") ? back : "/";
  redirect(`${safe}${safe.includes("?") ? "&" : "?"}msg=view-as-stopped`);
}

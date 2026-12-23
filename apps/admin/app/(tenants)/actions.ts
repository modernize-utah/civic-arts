"use server";

import { createMyTenant, deleteMyTenant, updateMyTenant, uploadMyLogo, type TenantInput } from "@mc/brand/server";
import { redirect } from "next/navigation";
import { currentTenantUser } from "@/lib/tenant-session";

function inputFrom(formData: FormData): TenantInput {
  const read = (key: string) => String(formData.get(key) ?? "").trim();
  return {
    name: read("name"),
    slug: read("slug").toLowerCase(),
    description: read("description"),
    websiteUrl: read("websiteUrl"),
    parentWebsiteLink: read("parentWebsiteLink"),
    primary: read("primary"),
    primaryForeground: read("primaryForeground"),
    highlight: read("highlight"),
    accent: read("accent"),
    success: read("success"),
    surface: read("surface"),
    surfaceForeground: read("surfaceForeground"),
    foreground: read("foreground"),
    headingFont: read("headingFont"),
    bodyFont: read("bodyFont"),
  };
}

export async function createTenantAction(formData: FormData) {
  const user = await currentTenantUser();
  let tenantId = "";
  try {
    const tenant = await createMyTenant(user.id, inputFrom(formData));
    tenantId = tenant.id;
  } catch (error) {
    redirect(`/tenants/new?error=${encodeURIComponent(error instanceof Error ? error.message : "Could not create the tenant.")}`);
  }
  redirect(`/tenants/${tenantId}`);
}

export async function updateTenantAction(tenantId: string, formData: FormData) {
  const user = await currentTenantUser();
  try {
    await updateMyTenant(user.id, tenantId, inputFrom(formData));
    const file = formData.get("logo");
    const kind = String(formData.get("logoKind") ?? "wordmark");
    if (file instanceof File && file.size > 0 && (kind === "mark" || kind === "wordmark" || kind === "wordmarkOnLight")) {
      await uploadMyLogo(user.id, tenantId, kind, file);
    }
  } catch (error) {
    redirect(`/tenants/${tenantId}?error=${encodeURIComponent(error instanceof Error ? error.message : "Could not save the tenant.")}`);
  }
  redirect(`/tenants/${tenantId}?saved=1`);
}

export async function deleteTenantAction(tenantId: string) {
  const user = await currentTenantUser();
  await deleteMyTenant(user.id, tenantId);
  redirect("/tenants");
}

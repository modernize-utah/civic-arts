"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { encryptSecret, integrationKeyReady, newSecret, tokenHash } from "@/lib/services/crypto";
import { postDelivery, type DeliveryRow } from "@/lib/services/deliver";
import { EVENT_TYPES } from "@/lib/services/scopes";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REVEAL = "caswj_service_reveal";

function back(id: string | null, msg: string) {
  redirect(`${id ? `/services/${id}` : "/services/new"}?msg=${msg}`);
}

async function showOnce(id: string, label: string, value: string) {
  const store = await cookies();
  store.set(REVEAL, `${label}\n${value}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/services",
    maxAge: 120,
    secure: process.env.PORTAL_ENVIRONMENT === "production",
  });
  redirect(`/services/${id}?msg=secret-shown`);
}

export async function clearServiceSecret(formData: FormData) {
  const store = await cookies();
  store.delete(REVEAL);
  const id = String(formData.get("id") ?? "");
  redirect(UUID.test(id) ? `/services/${id}` : "/services");
}

export async function createService(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const isPublic = formData.get("public_client") === "on";
  const skip = formData.get("skip_confirmation") === "on";
  const secret = isPublic ? null : newSecret("caswj_cs_");
  const db = await createClient();
  const { data, error } = await db.rpc("save_service_client", {
    p_name: name,
    p_public: isPublic,
    p_skip_confirmation: skip,
    p_secret_hash: secret ? tokenHash(secret) : null,
    p_secret_prefix: secret ? secret.slice(0, 12) : null,
  });
  if (error || !data) back(null, errorCode(error));
  if (secret) await showOnce(String(data), "Client secret", secret);
  redirect(`/services/${data}?msg=service-saved`);
}

export async function updateService(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) back(null, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("update_service_client", {
    p_id: id,
    p_name: String(formData.get("name") ?? ""),
    p_skip_confirmation: formData.get("skip_confirmation") === "on",
  });
  if (error) back(id, errorCode(error));
  redirect(`/services/${id}?msg=service-saved`);
}

export async function revokeService(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) back(null, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("revoke_service_client", { p_id: id });
  if (error) back(id, errorCode(error));
  redirect(`/services/${id}?msg=service-revoked`);
}

export async function rotateServiceSecret(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) back(null, "invalid");
  const secret = newSecret("caswj_cs_");
  const db = await createClient();
  const { error } = await db.rpc("set_service_client_secret", {
    p_id: id,
    p_secret_hash: tokenHash(secret),
    p_secret_prefix: secret.slice(0, 12),
  });
  if (error) back(id, errorCode(error));
  await showOnce(id, "Client secret", secret);
}

export async function addDomain(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const db = await createClient();
  const { error } = await db.rpc("add_service_domain", { p_id: id, p_host: String(formData.get("host") ?? "") });
  if (error) back(id, errorCode(error));
  redirect(`/services/${id}?msg=domain-added`);
}

export async function removeDomain(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const db = await createClient();
  const { error } = await db.rpc("remove_service_domain", { p_id: id, p_host: String(formData.get("host") ?? "") });
  if (error) back(id, errorCode(error));
  redirect(`/services/${id}?msg=saved`);
}

export async function addRedirect(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const db = await createClient();
  const { error } = await db.rpc("add_service_redirect", { p_id: id, p_uri: String(formData.get("uri") ?? "") });
  if (error) back(id, errorCode(error));
  redirect(`/services/${id}?msg=redirect-added`);
}

export async function removeRedirect(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const db = await createClient();
  const { error } = await db.rpc("remove_service_redirect", { p_id: id, p_uri: String(formData.get("uri") ?? "") });
  if (error) back(id, errorCode(error));
  redirect(`/services/${id}?msg=saved`);
}

export async function saveServiceAccess(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const db = await createClient();
  const orgs = formData.getAll("orgs").map(String).filter((value) => UUID.test(value));
  const scopes = formData.getAll("scopes").map(String);
  const { error: orgError } = await db.rpc("set_service_organizations", { p_id: id, p_orgs: orgs });
  if (orgError) back(id, errorCode(orgError));
  const { error } = await db.rpc("set_service_scopes", { p_id: id, p_scopes: scopes });
  if (error) back(id, errorCode(error));
  redirect(`/services/${id}?msg=saved`);
}

export async function createApiToken(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const token = newSecret("caswj_at_");
  const db = await createClient();
  const { error } = await db.rpc("add_service_api_token", {
    p_id: id,
    p_token_hash: tokenHash(token),
    p_token_prefix: token.slice(0, 12),
  });
  if (error) back(id, errorCode(error));
  await showOnce(id, "API token", token);
}

export async function revokeApiToken(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const token = String(formData.get("token") ?? "");
  const db = await createClient();
  const { error } = await db.rpc("revoke_service_api_token", { p_id: id, p_token: token });
  if (error) back(id, errorCode(error));
  redirect(`/services/${id}?msg=token-revoked`);
}

export async function addWebhook(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!integrationKeyReady()) back(id, "integration-key-missing");
  const secret = newSecret("caswj_wh_");
  const ciphertext = encryptSecret(secret);
  if (!ciphertext) back(id, "integration-key-missing");
  const events = formData.getAll("events").map(String).filter((value) => (EVENT_TYPES as readonly string[]).includes(value));
  const org = String(formData.get("organization") ?? "");
  const db = await createClient();
  const { error } = await db.rpc("add_service_webhook", {
    p_id: id,
    p_url: String(formData.get("url") ?? ""),
    p_ciphertext: ciphertext,
    p_events: events,
    p_org: UUID.test(org) ? org : null,
  });
  if (error) back(id, errorCode(error));
  await showOnce(id, "Webhook signing secret", secret);
}

export async function revokeWebhook(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const webhook = String(formData.get("webhook") ?? "");
  const db = await createClient();
  const { error } = await db.rpc("revoke_service_webhook", { p_id: id, p_webhook: webhook });
  if (error) back(id, errorCode(error));
  redirect(`/services/${id}?msg=webhook-revoked`);
}

export async function createDeliveryKey() {
  const db = await createClient();
  const { data, error } = await db.rpc("new_integration_run_key");
  if (error || !data) redirect("/services?msg=" + errorCode(error));
  const store = await cookies();
  store.set(REVEAL, `Delivery key\n${data}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/services",
    maxAge: 120,
    secure: process.env.PORTAL_ENVIRONMENT === "production",
  });
  redirect("/services?msg=delivery-key");
}

export async function sendPendingEvents() {
  const db = await createClient();
  const claimed = await db.rpc("integration_claim_deliveries_admin");
  if (claimed.error) redirect("/services?msg=" + errorCode(claimed.error));
  for (const row of (claimed.data ?? []) as DeliveryRow[]) {
    const result = await postDelivery(row);
    await db.rpc("integration_finish_delivery_admin", {
      p_id: row.delivery_id,
      p_ok: result.ok,
      p_error: result.error,
    });
  }
  redirect("/services?msg=events-sent");
}

"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { encryptSecret, integrationKeyReady, newSecret, tokenHash } from "@mc/portal-core/services/crypto";
import { postDelivery, type DeliveryRow } from "@mc/portal-core/services/deliver";
import { EVENT_TYPES } from "@mc/portal-core/services/scopes";
import { UUID } from "@mc/portal-core/validation";

const REVEAL = "caswj_service_reveal";

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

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
  try {
    const data = await callProcedure(await currentActorId(), "save_service_client", {
      p_name: name,
      p_public: isPublic,
      p_skip_confirmation: skip,
      p_secret_hash: secret ? tokenHash(secret) : null,
      p_secret_prefix: secret ? secret.slice(0, 12) : null,
    });
    if (!data) back(null, "failed");
    if (secret) await showOnce(String(data), "Client secret", secret);
    redirect(`/services/${data}?msg=service-saved`);
  } catch (error) {
    back(null, errorCode(asPgError(error)));
  }
}

export async function updateService(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) back(null, "invalid");
  try {
    await callProcedure(await currentActorId(), "update_service_client", {
      p_id: id,
      p_name: String(formData.get("name") ?? ""),
      p_skip_confirmation: formData.get("skip_confirmation") === "on",
    });
    redirect(`/services/${id}?msg=service-saved`);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function revokeService(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) back(null, "invalid");
  try {
    await callProcedure(await currentActorId(), "revoke_service_client", { p_id: id });
    redirect(`/services/${id}?msg=service-revoked`);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function rotateServiceSecret(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) back(null, "invalid");
  const secret = newSecret("caswj_cs_");
  try {
    await callProcedure(await currentActorId(), "set_service_client_secret", {
      p_id: id,
      p_secret_hash: tokenHash(secret),
      p_secret_prefix: secret.slice(0, 12),
    });
    await showOnce(id, "Client secret", secret);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function addDomain(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  try {
    await callProcedure(await currentActorId(), "add_service_domain", { p_id: id, p_host: String(formData.get("host") ?? "") });
    redirect(`/services/${id}?msg=domain-added`);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function removeDomain(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  try {
    await callProcedure(await currentActorId(), "remove_service_domain", { p_id: id, p_host: String(formData.get("host") ?? "") });
    redirect(`/services/${id}?msg=saved`);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function addRedirect(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  try {
    await callProcedure(await currentActorId(), "add_service_redirect", { p_id: id, p_uri: String(formData.get("uri") ?? "") });
    redirect(`/services/${id}?msg=redirect-added`);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function removeRedirect(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  try {
    await callProcedure(await currentActorId(), "remove_service_redirect", { p_id: id, p_uri: String(formData.get("uri") ?? "") });
    redirect(`/services/${id}?msg=saved`);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function saveServiceAccess(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const orgs = formData.getAll("orgs").map(String).filter((value) => UUID.test(value));
  const scopes = formData.getAll("scopes").map(String);
  const actorId = await currentActorId();
  try {
    await callProcedure(actorId, "set_service_organizations", { p_id: id, p_orgs: orgs });
    await callProcedure(actorId, "set_service_scopes", { p_id: id, p_scopes: scopes });
    redirect(`/services/${id}?msg=saved`);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function createApiToken(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const token = newSecret("caswj_at_");
  try {
    await callProcedure(await currentActorId(), "add_service_api_token", {
      p_id: id,
      p_token_hash: tokenHash(token),
      p_token_prefix: token.slice(0, 12),
    });
    await showOnce(id, "API token", token);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function revokeApiToken(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const token = String(formData.get("token") ?? "");
  try {
    await callProcedure(await currentActorId(), "revoke_service_api_token", { p_id: id, p_token: token });
    redirect(`/services/${id}?msg=token-revoked`);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function addWebhook(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!integrationKeyReady()) back(id, "integration-key-missing");
  const secret = newSecret("caswj_wh_");
  const ciphertext = encryptSecret(secret);
  if (!ciphertext) back(id, "integration-key-missing");
  const events = formData.getAll("events").map(String).filter((value) => (EVENT_TYPES as readonly string[]).includes(value));
  const org = String(formData.get("organization") ?? "");
  try {
    await callProcedure(await currentActorId(), "add_service_webhook", {
      p_id: id,
      p_url: String(formData.get("url") ?? ""),
      p_ciphertext: ciphertext,
      p_events: events,
      p_org: UUID.test(org) ? org : null,
    });
    await showOnce(id, "Webhook signing secret", secret);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function revokeWebhook(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const webhook = String(formData.get("webhook") ?? "");
  try {
    await callProcedure(await currentActorId(), "revoke_service_webhook", { p_id: id, p_webhook: webhook });
    redirect(`/services/${id}?msg=webhook-revoked`);
  } catch (error) {
    back(id, errorCode(asPgError(error)));
  }
}

export async function createDeliveryKey() {
  try {
    const data = await callProcedure(await currentActorId(), "new_integration_run_key");
    if (!data) redirect("/services?msg=failed");
    const store = await cookies();
    store.set(REVEAL, `Delivery key\n${data}`, {
      httpOnly: true,
      sameSite: "lax",
      path: "/services",
      maxAge: 120,
      secure: process.env.PORTAL_ENVIRONMENT === "production",
    });
    redirect("/services?msg=delivery-key");
  } catch (error) {
    redirect("/services?msg=" + errorCode(asPgError(error)));
  }
}

export async function sendPendingEvents() {
  const actorId = await currentActorId();
  let rows: DeliveryRow[];
  try {
    rows = ((await callProcedure(actorId, "integration_claim_deliveries_admin")) ?? []) as DeliveryRow[];
  } catch (error) {
    redirect("/services?msg=" + errorCode(asPgError(error)));
  }
  for (const row of rows) {
    const result = await postDelivery(row);
    await callProcedure(actorId, "integration_finish_delivery_admin", {
      p_id: row.delivery_id,
      p_ok: result.ok,
      p_error: result.error,
    }).catch(() => null);
  }
  redirect("/services?msg=events-sent");
}

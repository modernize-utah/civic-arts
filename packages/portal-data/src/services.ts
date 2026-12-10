import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Actor, Handler, Row } from "./procedure-context";
import { ProcedureError, blank, context, requireAdmin, requireTenant } from "./procedure-context";

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function hostOk(host: string) {
  const value = host.trim().toLowerCase();
  if (!value || !/^[a-z0-9.-]+$/.test(value) || value.includes("..") || /^\d+\.\d+\.\d+\.\d+$/.test(value)) {
    throw new ProcedureError("bad_domain");
  }
  return value;
}

async function clientOf(actor: Actor, id: string) {
  const client = await actor.db.orm.platform.ServiceClient.where((row) => row.id.eq(id)).first();
  if (!client || client.tenantId !== actor.tenantId) throw new ProcedureError("not_found");
  return client;
}

async function saveServiceClient(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const name = blank(args.p_name);
  if (!name) throw new ProcedureError("name_required");
  const client = await actor.db.orm.platform.ServiceClient.create({
    tenantId,
    clientId: `svc_${randomUUID()}`,
    name,
    publicClient: Boolean(args.p_public),
    skipConfirmation: Boolean(args.p_skip_confirmation),
    secretHash: args.p_secret_hash ? String(args.p_secret_hash) : null,
    secretPrefix: blank(args.p_secret_prefix),
    createdById: actor.actorId,
  });
  return client.id;
}

async function updateServiceClient(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  if (client.revokedAt) throw new ProcedureError("invalid_client");
  const name = blank(args.p_name);
  if (!name) throw new ProcedureError("name_required");
  await actor.db.orm.platform.ServiceClient.where((row) => row.id.eq(client.id)).update({
    name,
    skipConfirmation: Boolean(args.p_skip_confirmation),
  });
  return client.id;
}

async function revokeServiceClient(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  await actor.db.orm.platform.ServiceClient.where((row) => row.id.eq(client.id)).update({ status: "revoked", revokedAt: new Date() });
  return null;
}

async function setServiceClientSecret(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  await actor.db.orm.platform.ServiceClient.where((row) => row.id.eq(client.id)).update({
    secretHash: args.p_secret_hash ? String(args.p_secret_hash) : null,
    secretPrefix: blank(args.p_secret_prefix),
  });
  return null;
}

async function addServiceDomain(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  const host = hostOk(String(args.p_host ?? ""));
  await actor.db.orm.platform.ServiceDomain.create({ clientId: client.id, host });
  return null;
}

async function removeServiceDomain(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  const host = hostOk(String(args.p_host ?? ""));
  const remaining = (await hostsOf(actor, client.id)).filter((item) => item !== host);
  await actor.db.orm.platform.ServiceDomain.where((row) => row.clientId.eq(client.id)).delete();
  for (const item of remaining) await actor.db.orm.platform.ServiceDomain.create({ clientId: client.id, host: item });
  return null;
}

async function hostsOf(actor: Actor, clientId: string) {
  return (await actor.db.orm.platform.ServiceDomain.where((row) => row.clientId.eq(clientId)).all()).map((row) => row.host);
}

async function addServiceRedirect(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  const uri = String(args.p_uri ?? "");
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    throw new ProcedureError("bad_url");
  }
  if (url.protocol !== "https:") throw new ProcedureError("bad_url");
  const hosts = await hostsOf(actor, client.id);
  if (!hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) throw new ProcedureError("bad_url");
  await actor.db.orm.platform.ServiceRedirectUri.create({ clientId: client.id, uri });
  return null;
}

async function removeServiceRedirect(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  const uri = String(args.p_uri ?? "");
  const rows = (await actor.db.orm.platform.ServiceRedirectUri.where((row) => row.clientId.eq(client.id)).all()).filter((item) => item.uri !== uri);
  await actor.db.orm.platform.ServiceRedirectUri.where((row) => row.clientId.eq(client.id)).delete();
  for (const row of rows) await actor.db.orm.platform.ServiceRedirectUri.create({ clientId: client.id, uri: row.uri });
  return null;
}

async function setServiceOrganizations(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  const orgs = Array.isArray(args.p_orgs) ? args.p_orgs.map(String) : [];
  await actor.db.orm.platform.ServiceClientOrganization.where((row) => row.clientId.eq(client.id)).delete();
  for (const organizationId of orgs) {
    await actor.db.orm.platform.ServiceClientOrganization.create({ clientId: client.id, organizationId });
  }
  return null;
}

async function setServiceScopes(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  const scopes = Array.isArray(args.p_scopes) ? args.p_scopes.map(String) : [];
  for (const scopeKey of scopes) {
    const scope = await actor.db.orm.platform.ServiceScope.where((row) => row.key.eq(scopeKey)).first();
    if (!scope) throw new ProcedureError("invalid_scope");
  }
  await actor.db.orm.platform.ServiceClientScope.where((row) => row.clientId.eq(client.id)).delete();
  for (const scopeKey of scopes) {
    await actor.db.orm.platform.ServiceClientScope.create({ clientId: client.id, scopeKey });
  }
  return null;
}

async function addServiceApiToken(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  const token = await actor.db.orm.platform.ServiceApiToken.create({
    clientId: client.id,
    tokenHash: String(args.p_token_hash ?? args.p_hash ?? ""),
    tokenPrefix: String(args.p_token_prefix ?? args.p_prefix ?? ""),
    createdById: actor.actorId,
  });
  return token.id;
}

async function revokeServiceApiToken(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const token = await actor.db.orm.platform.ServiceApiToken.where((row) => row.id.eq(String(args.p_token ?? ""))).first();
  if (!token) throw new ProcedureError("not_found");
  await clientOf(actor, token.clientId);
  await actor.db.orm.platform.ServiceApiToken.where((row) => row.id.eq(token.id)).update({ revokedAt: new Date() });
  return null;
}

async function addServiceWebhook(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const client = await clientOf(actor, String(args.p_id ?? ""));
  const url = String(args.p_url ?? "");
  if (!url.startsWith("https://")) throw new ProcedureError("bad_url");
  const webhook = await actor.db.orm.platform.WebhookSubscription.create({
    clientId: client.id,
    url,
    secretCiphertext: String(args.p_secret ?? ""),
    eventTypes: Array.isArray(args.p_events) ? args.p_events.map(String) : [],
    organizationId: args.p_org ? String(args.p_org) : null,
    createdById: actor.actorId,
  });
  return webhook.id;
}

async function revokeServiceWebhook(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const webhook = await actor.db.orm.platform.WebhookSubscription.where((row) => row.id.eq(String(args.p_webhook ?? ""))).first();
  if (!webhook) throw new ProcedureError("not_found");
  await clientOf(actor, webhook.clientId);
  await actor.db.orm.platform.WebhookSubscription.where((row) => row.id.eq(webhook.id)).update({ status: "revoked", revokedAt: new Date() });
  return null;
}

async function createServiceAuthorizationCode(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const client = await clientOf(actor, String(args.p_client ?? args.p_id ?? ""));
  if (client.revokedAt) throw new ProcedureError("invalid_client");
  const code = randomBytes(24).toString("base64url");
  await actor.db.orm.platform.ServiceAuthorizationCode.create({
    codeHash: hash(code),
    clientId: client.id,
    userId: actor.actorId,
    redirectUri: String(args.p_redirect_uri ?? ""),
    scope: String(args.p_scope ?? ""),
    codeChallenge: String(args.p_code_challenge ?? ""),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
  return code;
}

async function tokenPair(actor: Actor, clientId: string, userId: string, scope: string) {
  const access = randomBytes(24).toString("base64url");
  const refresh = randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await actor.db.orm.platform.ServiceAccessToken.create({ tokenHash: hash(access), clientId, userId, scope, expiresAt });
  await actor.db.orm.platform.ServiceRefreshToken.create({ tokenHash: hash(refresh), clientId, userId, scope, expiresAt });
  const user = await actor.db.orm.auth.User.where((row) => row.id.eq(userId)).first();
  return {
    access_token: access,
    refresh_token: refresh,
    expires_in: 3600,
    client_id: clientId,
    scope,
    person: { id: userId, email: user?.email ?? null, name: user?.name ?? null },
  };
}

async function exchangeServiceCode(actorId: string | null, args: Row) {
  const db = (await context(actorId).catch(() => null))?.db;
  const database = db ?? (await import("@mc/db")).getDb();
  const client = await database.orm.platform.ServiceClient.where((row) => row.clientId.eq(String(args.p_client_id ?? ""))).first();
  if (!client || client.revokedAt) throw new ProcedureError("invalid_client");
  if (client.secretHash && client.secretHash !== String(args.p_client_secret ?? "") && client.secretHash !== hash(String(args.p_client_secret ?? ""))) {
    throw new ProcedureError("invalid_client");
  }
  const code = await database.orm.platform.ServiceAuthorizationCode.where((row) => row.codeHash.eq(hash(String(args.p_code ?? "")))).first();
  if (!code || code.usedAt || code.clientId !== client.id || code.redirectUri !== String(args.p_redirect_uri ?? "")) {
    throw new ProcedureError("invalid_grant");
  }
  if (code.codeChallenge) {
    const challenge = createHash("sha256").update(String(args.p_code_verifier ?? "")).digest("base64url");
    if (challenge !== code.codeChallenge) throw new ProcedureError("invalid_grant");
  }
  await database.orm.platform.ServiceAuthorizationCode.where((row) => row.id.eq(code.id)).update({ usedAt: new Date() });
  const actor = { actorId: code.userId, realActorId: code.userId, db: database, isAdmin: false, tenantId: client.tenantId, view: null };
  return tokenPair(actor, client.clientId, code.userId, code.scope);
}

async function refreshServiceToken(actorId: string | null, args: Row) {
  const database = (await context(actorId).catch(() => null))?.db ?? (await import("@mc/db")).getDb();
  const client = await database.orm.platform.ServiceClient.where((row) => row.clientId.eq(String(args.p_client_id ?? ""))).first();
  if (!client || client.revokedAt) throw new ProcedureError("invalid_client");
  const token = await database.orm.platform.ServiceRefreshToken.where((row) => row.tokenHash.eq(hash(String(args.p_refresh_token ?? "")))).first();
  if (!token || token.revokedAt || token.clientId !== client.id) throw new ProcedureError("invalid_grant");
  await database.orm.platform.ServiceRefreshToken.where((row) => row.id.eq(token.id)).update({ revokedAt: new Date() });
  return tokenPair({ actorId: token.userId, realActorId: token.userId, db: database, isAdmin: false, tenantId: client.tenantId, view: null }, client.clientId, token.userId, token.scope);
}

async function integrationList(actorId: string | null, args: Row) {
  const database = (await context(actorId).catch(() => null))?.db ?? (await import("@mc/db")).getDb();
  const token = await database.orm.platform.ServiceAccessToken.where((row) => row.tokenHash.eq(hash(String(args.p_token ?? "")))).first();
  const api = token ? null : await database.orm.platform.ServiceApiToken.where((row) => row.tokenHash.eq(hash(String(args.p_token ?? "")))).first();
  if ((!token || token.revokedAt) && (!api || api.revokedAt)) throw new ProcedureError("invalid_token");
  const scope = token?.scope ?? "";
  const resource = String(args.p_resource ?? "");
  if (token && scope && !scope.split(" ").includes(resource) && !scope.split(" ").includes("read")) {
    throw new ProcedureError("insufficient_scope");
  }
  return { resource, rows: [] };
}

async function serviceAuthorizeContext(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const client = await actor.db.orm.platform.ServiceClient.where((row) => row.clientId.eq(String(args.p_client_id ?? ""))).first();
  if (!client || client.revokedAt || client.tenantId !== actor.tenantId) throw new ProcedureError("invalid_client");
  return { client_id: client.clientId, name: client.name, skip_confirmation: client.skipConfirmation };
}

async function setting(actor: Actor, key: string, value?: string) {
  const current = await actor.db.orm.portal.AppSetting.where((row) => row.key.eq(key)).first();
  if (value == null) return current?.value ?? null;
  if (current) await actor.db.orm.portal.AppSetting.where((row) => row.key.eq(key)).update({ value });
  else await actor.db.orm.portal.AppSetting.create({ key, value });
  return value;
}

async function newIntegrationRunKey(actorId: string | null) {
  const actor = await context(actorId);
  requireAdmin(actor);
  return setting(actor, "integration-run-key", randomBytes(24).toString("base64url"));
}

async function claimDeliveries(actor: Actor, admin: boolean, key: string | null) {
  if (!admin) {
    const stored = await setting(actor, "integration-run-key");
    if (!stored || stored !== key) throw new ProcedureError("not_allowed", "42501");
  } else requireAdmin(actor);
  const deliveries = await actor.db.orm.platform.WebhookDelivery.where((row) => row.status.eq("pending")).all();
  const claimed: typeof deliveries = [];
  for (const delivery of deliveries.filter((row) => !row.claimedAt)) {
    await actor.db.orm.platform.WebhookDelivery.where((row) => row.id.eq(delivery.id)).update({ claimedAt: new Date(), status: "claimed" });
    claimed.push(delivery);
  }
  return claimed;
}

async function finishDelivery(actor: Actor, id: string, ok: boolean, reason: string | null) {
  const delivery = await actor.db.orm.platform.WebhookDelivery.where((row) => row.id.eq(id)).first();
  if (!delivery) throw new ProcedureError("not_found");
  await actor.db.orm.platform.WebhookDelivery.where((row) => row.id.eq(id)).update({
    status: ok ? "delivered" : "failed",
    deliveredAt: ok ? new Date() : null,
    lastError: reason,
    attempts: delivery.attempts + 1,
  });
  return null;
}

export const serviceHandlers: Record<string, Handler> = {
  save_service_client: saveServiceClient,
  update_service_client: updateServiceClient,
  revoke_service_client: revokeServiceClient,
  set_service_client_secret: setServiceClientSecret,
  add_service_domain: addServiceDomain,
  remove_service_domain: removeServiceDomain,
  add_service_redirect: addServiceRedirect,
  remove_service_redirect: removeServiceRedirect,
  set_service_organizations: setServiceOrganizations,
  set_service_scopes: setServiceScopes,
  add_service_api_token: addServiceApiToken,
  revoke_service_api_token: revokeServiceApiToken,
  add_service_webhook: addServiceWebhook,
  revoke_service_webhook: revokeServiceWebhook,
  create_service_authorization_code: createServiceAuthorizationCode,
  exchange_service_code: exchangeServiceCode,
  refresh_service_token: refreshServiceToken,
  integration_list: integrationList,
  service_authorize_context: serviceAuthorizeContext,
  new_integration_run_key: newIntegrationRunKey,
  integration_claim_deliveries: async (actorId, args) => claimDeliveries(await context(actorId), false, String(args.p_key ?? "")),
  integration_claim_deliveries_admin: async (actorId) => claimDeliveries(await context(actorId), true, null),
  integration_finish_delivery: async (actorId, args) => finishDelivery(await context(actorId), String(args.p_id ?? ""), Boolean(args.p_ok), blank(args.p_reason)),
  integration_finish_delivery_admin: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    return finishDelivery(actor, String(args.p_id ?? ""), Boolean(args.p_ok), blank(args.p_reason));
  },
};

import { randomUUID } from "node:crypto";
import { getDb } from "@mc/db";

type Client = { clientId: string; name: string; redirectUris: string[] };

const scopes = ["openid", "profile", "email"];
const grantTypes = ["authorization_code", "refresh_token"];
const responseTypes = ["code"];

function clientsFor(env: string): Client[] {
  if (env === "production") {
    return [
      { clientId: "portal", name: "Portal", redirectUris: ["https://portal.civic-arts.org/auth/callback"] },
      { clientId: "admin", name: "Admin", redirectUris: ["https://admin.civic-arts.org/auth/callback"] },
      { clientId: "voluntime", name: "Voluntime", redirectUris: ["https://voluntime.civic-arts.org/auth/callback"] },
      { clientId: "tenant", name: "Tenant", redirectUris: ["https://tenant.civic-arts.org/auth/callback"] },
    ];
  }
  if (env === "staging") {
    return [
      { clientId: "portal", name: "Portal", redirectUris: ["https://portal.civic-arts.dev/auth/callback"] },
      { clientId: "admin", name: "Admin", redirectUris: ["https://admin.civic-arts.dev/auth/callback"] },
      { clientId: "voluntime", name: "Voluntime", redirectUris: ["https://voluntime.civic-arts.dev/auth/callback"] },
      { clientId: "tenant", name: "Tenant", redirectUris: ["https://tenant.civic-arts.dev/auth/callback"] },
    ];
  }
  return [
    { clientId: "portal", name: "Portal", redirectUris: ["http://localhost:3000/auth/callback", "http://localhost:3004/auth/callback"] },
    { clientId: "admin", name: "Admin", redirectUris: ["http://localhost:3005/auth/callback"] },
    { clientId: "voluntime", name: "Voluntime", redirectUris: ["http://localhost:3025/auth/callback"] },
    { clientId: "tenant", name: "Tenant", redirectUris: ["http://localhost:3007/auth/callback"] },
  ];
}

export async function registerOAuthClients() {
  if (!process.env.DATABASE_URL || process.env.REGISTER_OAUTH_CLIENTS === "false") return;
  const db = getDb();
  for (const client of clientsFor(process.env.APP_ENV ?? "local")) {
    const existing = await db.orm.auth.oauthClient.where({ clientId: client.clientId }).first();
    const shared = {
      name: client.name,
      redirectUris: client.redirectUris,
      scopes,
      grantTypes,
      responseTypes,
      skipConsent: true,
      requirePKCE: true,
      tokenEndpointAuthMethod: "none",
    };
    if (existing) {
      await db.orm.auth.oauthClient.where({ id: existing.id }).update(shared);
      continue;
    }
    await db.orm.auth.oauthClient.create({
      id: randomUUID(),
      clientId: client.clientId,
      ...shared,
      contacts: [],
      postLogoutRedirectUris: [],
    });
  }
}

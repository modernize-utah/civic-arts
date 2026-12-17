import { callProcedure, ProcedureError } from "@/lib/data/client";
import { ID_TOKEN_SECONDS } from "@mc/portal-core/services/scopes";
import { signJwt, signingKeys } from "@mc/portal-core/services/crypto";

export const dynamic = "force-dynamic";

type Person = { id?: string; email?: string | null; name?: string | null; memberships?: unknown };
type TokenBody = {
  client_id?: string;
  scope?: string;
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  person?: Person;
};

function oauthError(error: string, status = 400) {
  return Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
}

function messageCode(message: string): string {
  if (/invalid_client/.test(message)) return "invalid_client";
  if (/invalid_scope/.test(message)) return "invalid_scope";
  if (/invalid_grant/.test(message)) return "invalid_grant";
  return "invalid_grant";
}

function idToken(origin: string, clientId: string, scope: string, person: Person): string | null {
  const keys = signingKeys();
  if (!keys || !person.id) return null;
  const now = Math.floor(Date.now() / 1000);
  const claims: Record<string, unknown> = {
    iss: origin,
    aud: clientId,
    sub: person.id,
    iat: now,
    exp: now + ID_TOKEN_SECONDS,
  };
  const granted = new Set(scope.split(" ").filter(Boolean));
  if (granted.has("email") && person.email) claims.email = person.email;
  if (granted.has("profile") && person.name) claims.name = person.name;
  if (granted.has("memberships") && person.memberships) claims.memberships = person.memberships;
  return signJwt(keys.current.pem, keys.current.kid, claims);
}

async function readFields(request: Request): Promise<URLSearchParams> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const body = (await request.json()) as Record<string, unknown>;
    const fields = new URLSearchParams();
    for (const [key, value] of Object.entries(body)) if (typeof value === "string") fields.set(key, value);
    return fields;
  }
  return new URLSearchParams(await request.text());
}

export async function POST(request: Request) {
  const fields = await readFields(request);
  const grant = fields.get("grant_type");
  const clientId = fields.get("client_id") ?? "";
  const clientSecret = fields.get("client_secret") ?? "";

  if (grant !== "authorization_code" && grant !== "refresh_token") return oauthError("unsupported_grant_type");

  try {
    const body = (await callProcedure(
      null,
      grant === "authorization_code" ? "exchange_service_code" : "refresh_service_token",
      grant === "authorization_code"
        ? {
            p_client_id: clientId,
            p_client_secret: clientSecret,
            p_code: fields.get("code") ?? "",
            p_redirect_uri: fields.get("redirect_uri") ?? "",
            p_code_verifier: fields.get("code_verifier") ?? "",
          }
        : {
            p_client_id: clientId,
            p_client_secret: clientSecret,
            p_refresh_token: fields.get("refresh_token") ?? "",
          },
    )) as TokenBody;
    const token = idToken(new URL(request.url).origin, body.client_id ?? clientId, body.scope ?? "", body.person ?? {});
    if (!token) return oauthError("server_error", 500);
    return Response.json(
      {
        access_token: body.access_token,
        token_type: "Bearer",
        expires_in: body.expires_in,
        refresh_token: body.refresh_token,
        id_token: token,
        scope: body.scope,
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    const message = error instanceof ProcedureError ? error.message : error instanceof Error ? error.message : "";
    return oauthError(messageCode(message));
  }
}

import { signingKeys } from "@mc/portal-core/services/crypto";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const keys = signingKeys();
  return Response.json({
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/oauth/token`,
    jwks_uri: `${origin}/.well-known/jwks.json`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    subject_types_supported: ["public"],
    id_token_signing_alg_values_supported: ["RS256"],
    code_challenge_methods_supported: ["S256"],
    scopes_supported: ["openid", "profile", "email", "memberships", "people.read", "organizations.read", "roles.read", "memberships.read", "positions.read"],
    token_endpoint_auth_methods_supported: ["client_secret_post", "none"],
    signing_keys_ready: Boolean(keys),
  });
}

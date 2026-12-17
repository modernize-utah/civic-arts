import { signingKeys } from "@mc/portal-core/services/crypto";

export const dynamic = "force-dynamic";

export function GET() {
  const keys = signingKeys();
  const list = keys ? [keys.current.publicJwk, ...(keys.previous ? [keys.previous.publicJwk] : [])] : [];
  return Response.json({ keys: list }, { headers: { "cache-control": "public, max-age=300" } });
}

// A stand-in for the auth app: it publishes a signing key and hands out id tokens for any person, so smoke tests can
// sign in without email codes. Portal and admin trust it because the smoke config points AUTH_ISSUER here.
// Test use only: anyone who can reach it can sign in as anyone.
import { createServer } from "node:http";
import { createRequire } from "node:module";

const require = createRequire(new URL("../../../../packages/auth/package.json", import.meta.url));
const { SignJWT, exportJWK, generateKeyPair } = require("jose");

const port = Number(process.env.SMOKE_ISSUER_PORT ?? 3402);
const origin = `http://127.0.0.1:${port}`;
const { publicKey, privateKey } = await generateKeyPair("RS256");
const jwk = { ...(await exportJWK(publicKey)), kid: "smoke", alg: "RS256", use: "sig" };

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", origin);
  const send = (status, body, type = "application/json") => {
    response.writeHead(status, { "content-type": type });
    response.end(typeof body === "string" ? body : JSON.stringify(body));
  };
  if (url.pathname === "/health") return send(200, "ok", "text/plain");
  if (url.pathname === "/api/auth/jwks") return send(200, { keys: [jwk] });
  if (url.pathname === "/token") {
    const sub = url.searchParams.get("sub");
    const aud = url.searchParams.get("aud");
    if (!sub || !aud) return send(400, { error: "sub and aud are required" });
    const token = await new SignJWT({ email: url.searchParams.get("email") ?? "", name: url.searchParams.get("name") ?? "" })
      .setProtectedHeader({ alg: "RS256", kid: "smoke" })
      .setSubject(sub)
      .setAudience(aud)
      .setIssuer(`${origin}/api/auth`)
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(privateKey);
    return send(200, { token });
  }
  send(404, { error: "not_found" });
}).listen(port, "127.0.0.1");

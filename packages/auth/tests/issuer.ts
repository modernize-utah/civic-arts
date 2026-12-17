// A stand-in for the auth app: serves signing keys, exchanges codes for tokens and answers user info, so sign-in
// can be tested end to end without the network.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { SignJWT, exportJWK, generateKeyPair } from "jose";

export type Issuer = {
  origin: string;
  /** An ID token signed by this issuer, for `clientId` unless overridden. */
  idToken(claims?: { sub?: string; email?: string; name?: string; aud?: string; expiresIn?: string; issuer?: string }): Promise<string>;
  /** The last form body posted to the token endpoint. */
  lastTokenRequest(): URLSearchParams | null;
  close(): Promise<void>;
};

export async function startIssuer(clientId: string): Promise<Issuer> {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "test", alg: "RS256", use: "sig" };
  let origin = "";
  let tokenRequest: URLSearchParams | null = null;

  const idToken: Issuer["idToken"] = async (claims = {}) =>
    new SignJWT({ email: claims.email ?? "ada@example.test", name: claims.name ?? "Ada Lovelace" })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setSubject(claims.sub ?? "user-1")
      .setIssuer(claims.issuer ?? `${origin}/api/auth`)
      .setAudience(claims.aud ?? clientId)
      .setIssuedAt()
      .setExpirationTime(claims.expiresIn ?? "1h")
      .sign(privateKey);

  const server: Server = createServer(async (request, response) => {
    const json = (status: number, body: unknown) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(body));
    };
    if (request.url === "/api/auth/jwks") return json(200, { keys: [jwk] });
    if (request.url === "/api/auth/oauth2/token" && request.method === "POST") {
      let body = "";
      for await (const chunk of request) body += chunk;
      tokenRequest = new URLSearchParams(body);
      if (tokenRequest.get("code") !== "good-code") return json(400, { error: "invalid_grant" });
      return json(200, { access_token: "access-1", id_token: await idToken(), expires_in: 900 });
    }
    if (request.url === "/api/auth/oauth2/userinfo") {
      if (request.headers.authorization !== "Bearer access-1") return json(401, {});
      return json(200, { sub: "user-1", email: "ada@example.test", name: "Ada King" });
    }
    json(404, {});
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    origin,
    idToken,
    lastTokenRequest: () => tokenRequest,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

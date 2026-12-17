// External services: address checks, PKCE, JWT signing, and webhook signatures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify, createPublicKey } from "node:crypto";
import { domainOk, hostIsPrivate, redirectUriOk, webhookUrlOk } from "@mc/portal-core/services/urls";
import { decryptSecret, encryptSecret, pkceS256, signJwt, tokenHash, verifierOk, webhookSignature } from "@mc/portal-core/services/crypto";
import { eventBody, type DeliveryRow } from "@mc/portal-core/services/deliver";

test("callbacks are exact https addresses, with localhost only for development", () => {
  assert.equal(redirectUriOk("https://clocked.example/callback"), true);
  assert.equal(redirectUriOk("http://localhost:3000/callback"), true);
  assert.equal(redirectUriOk("http://clocked.example/callback"), false);
  assert.equal(redirectUriOk("https://10.0.0.5/callback"), false);
  assert.equal(redirectUriOk("https://user:pass@clocked.example/callback"), false);
  assert.equal(webhookUrlOk("https://clocked.example/hooks"), true);
  assert.equal(webhookUrlOk("http://localhost:3000/hooks"), false);
  assert.equal(webhookUrlOk("https://127.0.0.1/hooks"), false);
  assert.equal(domainOk("clocked.example"), true);
  assert.equal(domainOk("localhost"), true);
  assert.equal(domainOk("10.1.2.3"), false);
  assert.equal(domainOk("*.example.com"), false);
  assert.equal(hostIsPrivate("192.168.1.4"), true);
  assert.equal(hostIsPrivate("8.8.8.8"), false);
});

test("PKCE S256 matches the verifier, and a webhook signature covers the time and body", () => {
  const verifier = "a".repeat(43);
  assert.equal(verifierOk(verifier), true);
  assert.equal(verifierOk("short"), false);
  assert.equal(pkceS256(verifier), pkceS256(verifier));
  assert.notEqual(pkceS256(verifier), pkceS256(`${verifier}x`));
  const body = "{\"id\":\"1\"}";
  const header = webhookSignature("secret", body, 1_700_000_000);
  assert.equal(header, webhookSignature("secret", body, 1_700_000_000));
  assert.notEqual(header, webhookSignature("secret", body + " ", 1_700_000_000));
  assert.match(header, /^t=1700000000,v1=[0-9a-f]{64}$/);
  assert.equal(tokenHash("same"), tokenHash("same"));
});

test("an ID token verifies with the public key, and a webhook secret round-trips", () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const token = signJwt(pem, "portal-1", { sub: "person", aud: "client" });
  const [header, payload, signature] = token.split(".");
  const headerJson = JSON.parse(Buffer.from(header, "base64url").toString());
  assert.equal(headerJson.kid, "portal-1");
  assert.equal(headerJson.alg, "RS256");
  assert.equal(JSON.parse(Buffer.from(payload, "base64url").toString()).sub, "person");
  assert.equal(
    createVerify("RSA-SHA256").update(`${header}.${payload}`).end().verify(publicKey, Buffer.from(signature, "base64url")),
    true,
  );
  assert.equal(createPublicKey(pem).asymmetricKeyType, "rsa");

  process.env.INTEGRATION_SECRET_KEY = "x".repeat(32);
  const packed = encryptSecret("whsec");
  assert.ok(packed?.startsWith("v1:"));
  assert.equal(decryptSecret(packed!), "whsec");
  assert.equal(decryptSecret("v1:not-valid"), null);
  delete process.env.INTEGRATION_SECRET_KEY;
});

test("the event body is the envelope the receiver verifies", () => {
  const row: DeliveryRow = {
    delivery_id: "d",
    url: "https://clocked.example/hooks",
    secret_ciphertext: "v1:x",
    event_id: "e1",
    type: "person.updated",
    occurred_at: "2026-11-19T00:00:00.000Z",
    data: { id: "p", name: "Ada", email: "ada@example.com", active: true },
  };
  assert.deepEqual(JSON.parse(eventBody(row)), {
    id: "e1",
    type: "person.updated",
    occurred_at: "2026-11-19T00:00:00.000Z",
    data: row.data,
  });
});

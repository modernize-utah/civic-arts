import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  createPrivateKey,
  createPublicKey,
  createSign,
  randomBytes,
  type KeyObject,
} from "node:crypto";

export type PublicJwk = { kty: "RSA"; n?: string; e?: string; alg: "RS256"; use: "sig"; kid: string };

export function tokenHash(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function newSecret(prefix: string): string {
  return prefix + randomBytes(32).toString("base64url");
}

export function pkceS256(verifier: string): string {
  return createHash("sha256").update(verifier, "utf8").digest("base64url");
}

export function verifierOk(value: string): boolean {
  return /^[A-Za-z0-9._~-]{43,128}$/.test(value);
}

function pem(value: string | undefined): string | null {
  if (!value) return null;
  const key = value.replace(/\\n/g, "\n").trim();
  return key.includes("PRIVATE KEY") ? key : null;
}

export type SigningKey = { pem: string; kid: string; publicJwk: PublicJwk };

function toJwk(privatePem: string, kid: string): PublicJwk {
  const jwk = createPublicKey(createPrivateKey(privatePem)).export({ format: "jwk" });
  return { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", use: "sig", kid };
}

// Current key signs. The previous key stays on the JWKS document during rotation.
export function signingKeys(): { current: SigningKey; previous: SigningKey | null } | null {
  const currentPem = pem(process.env.OIDC_SIGNING_KEY);
  if (!currentPem) return null;
  const kid = process.env.OIDC_SIGNING_KEY_ID?.trim() || "portal-1";
  const previousPem = pem(process.env.OIDC_SIGNING_KEY_PREVIOUS);
  const previousKid = process.env.OIDC_SIGNING_KEY_PREVIOUS_ID?.trim() || "";
  return {
    current: { pem: currentPem, kid, publicJwk: toJwk(currentPem, kid) },
    previous: previousPem && previousKid ? { pem: previousPem, kid: previousKid, publicJwk: toJwk(previousPem, previousKid) } : null,
  };
}

function b64url(value: Buffer | string): string {
  const buf = typeof value === "string" ? Buffer.from(value, "utf8") : value;
  return buf.toString("base64url");
}

export function signJwt(key: KeyObject | string, kid: string, payload: Record<string, unknown>): string {
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid }));
  const body = b64url(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const privateKey = typeof key === "string" ? createPrivateKey(key) : key;
  const signature = createSign("RSA-SHA256").update(data).end().sign(privateKey);
  return `${data}.${b64url(signature)}`;
}

export function webhookSignature(secret: string, body: string, unixSeconds: number): string {
  const mac = createHmac("sha256", secret).update(`${unixSeconds}.${body}`).digest("hex");
  return `t=${unixSeconds},v1=${mac}`;
}

function secretKey(): Buffer | null {
  const material = process.env.INTEGRATION_SECRET_KEY;
  if (!material || material.length < 32) return null;
  return createHash("sha256").update(material, "utf8").digest();
}

export function integrationKeyReady(): boolean {
  return secretKey() !== null;
}

// Webhook secrets must be readable later so the portal can sign. Stored as ciphertext.
export function encryptSecret(plain: string): string | null {
  const key = secretKey();
  if (!key) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `v1:${Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64url")}`;
}

export function decryptSecret(packed: string): string | null {
  const key = secretKey();
  if (!key || !packed.startsWith("v1:")) return null;
  const buf = Buffer.from(packed.slice(3), "base64url");
  if (buf.length < 12 + 16 + 1) return null;
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const enc = buf.subarray(28);
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

import { lookup } from "node:dns/promises";
import { decryptSecret, webhookSignature } from "./crypto.ts";
import { hostIsPrivate, uriHost } from "./urls.ts";

export type DeliveryRow = {
  delivery_id: string;
  url: string;
  secret_ciphertext: string;
  event_id: string;
  type: string;
  occurred_at: string;
  data: unknown;
};

// Refuse a webhook that points at this machine or a private network, including after DNS.
export async function destinationAllowed(url: string): Promise<boolean> {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return false;
  }
  if (!uriHost(url) || hostIsPrivate(host)) return false;
  try {
    const found = await lookup(host, { all: true, verbatim: true });
    return found.length > 0 && found.every((entry) => !hostIsPrivate(entry.address));
  } catch {
    return false;
  }
}

export function eventBody(row: DeliveryRow): string {
  return JSON.stringify({
    id: row.event_id,
    type: row.type,
    occurred_at: row.occurred_at,
    data: row.data,
  });
}

export async function postDelivery(row: DeliveryRow): Promise<{ ok: boolean; error: string | null }> {
  if (!(await destinationAllowed(row.url))) return { ok: false, error: "private_host" };
  const secret = decryptSecret(row.secret_ciphertext);
  if (!secret) return { ok: false, error: "secret_unreadable" };
  const body = eventBody(row);
  const signature = webhookSignature(secret, body, Math.floor(Date.now() / 1000));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(row.url, {
      method: "POST",
      headers: { "content-type": "application/json", "CASWJ-Signature": signature },
      body,
      redirect: "manual",
      signal: controller.signal,
    });
    if (response.status >= 200 && response.status < 300) return { ok: true, error: null };
    return { ok: false, error: `http_${response.status}` };
  } catch {
    return { ok: false, error: "network" };
  } finally {
    clearTimeout(timer);
  }
}

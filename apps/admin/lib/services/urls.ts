// Callback and webhook address checks. The database repeats these rules on every save.

const HOST =
  /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/;

export function uriHost(value: string): string | null {
  const match = /^https?:\/\/([^/?#\s@]+)/i.exec(value);
  if (!match) return null;
  const host = match[1].replace(/:\d+$/, "").replace(/^\[|\]$/g, "").toLowerCase();
  return host || null;
}

export function hostIsPrivate(host: string): boolean {
  const h = host.toLowerCase();
  if (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h === "metadata.google.internal" ||
    h.endsWith(".local") ||
    h.endsWith(".localhost")
  ) {
    return true;
  }
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (!v4) return h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80");
  const a = Number(v4[1]);
  const b = Number(v4[2]);
  if ([a, b, Number(v4[3]), Number(v4[4])].some((n) => n > 255)) return true;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function domainOk(host: string): boolean {
  const h = host.trim().toLowerCase();
  if (!HOST.test(h) || h.length > 253) return false;
  if (h === "localhost" || h === "127.0.0.1") return true;
  return !hostIsPrivate(h);
}

export function redirectUriOk(uri: string): boolean {
  if (!uri || uri.length > 500 || /[\s#\\@]/.test(uri)) return false;
  const https = uri.startsWith("https://");
  const local = /^http:\/\/(localhost|127\.0\.0\.1)(:[0-9]{1,5})?(\/|$)/.test(uri);
  if (!https && !local) return false;
  const host = uriHost(uri);
  if (!host) return false;
  if (host !== "localhost" && host !== "127.0.0.1" && hostIsPrivate(host)) return false;
  return true;
}

export function webhookUrlOk(uri: string): boolean {
  const host = uriHost(uri);
  return redirectUriOk(uri) && uri.startsWith("https://") && host !== null && !hostIsPrivate(host);
}

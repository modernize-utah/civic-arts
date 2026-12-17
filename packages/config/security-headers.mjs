// Response headers every app sends. The full Content-Security-Policy is report-only until each app shows no
// first-party violations; the enforced policy carries the directives that are safe everywhere (frame-ancestors
// is ignored in report-only mode). Partial prerendering rules out per-request nonces, so scripts stay
// 'unsafe-inline'.

const isDev = process.env.NODE_ENV === "development";

function policy(directives) {
  return Object.entries(directives)
    .map(([name, sources]) => [name, ...sources].join(" "))
    .join("; ");
}

/**
 * @param {{ extraSources?: Partial<Record<string, string[]>> }} [options]
 *   Extra sources per CSP directive, e.g. `{ "frame-src": ["https://challenges.cloudflare.com"] }`.
 * @returns {{ key: string; value: string }[]}
 */
export function securityHeaders(options = {}) {
  const extra = options.extraSources ?? {};
  const base = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : []), "https://vercel.live"],
    "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://vercel.live"],
    // Rich text and brand logos may embed images from any https URL, including Vercel Blob.
    "img-src": ["'self'", "data:", "blob:", "https:"],
    "font-src": ["'self'", "data:", "https://fonts.gstatic.com", "https://vercel.live"],
    "connect-src": ["'self'", "https://vercel.live"],
    "frame-src": ["'self'", "https://vercel.live"],
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  for (const [name, sources] of Object.entries(extra)) base[name] = [...(base[name] ?? []), ...(sources ?? [])];

  return [
    { key: "Content-Security-Policy", value: policy({ "frame-ancestors": ["'none'"], "object-src": ["'none'"], "base-uri": ["'self'"] }) },
    { key: "Content-Security-Policy-Report-Only", value: policy(base) },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  ];
}

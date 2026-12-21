import path from "node:path";
import { fileURLToPath } from "node:url";
import { securityHeaders } from "@mc/config/security-headers";
import type { NextConfig } from "next";

const deploymentId = process.env.VERCEL_DEPLOYMENT_ID;

// Cloudflare Turnstile guards the public forms.
const securityHeaderList = securityHeaders({
  extraSources: { "script-src": ["https://challenges.cloudflare.com"], "frame-src": ["https://challenges.cloudflare.com"] },
});

const nextConfig: NextConfig = {
  transpilePackages: ["@mc/config", "@mc/ui", "@mc/auth", "@mc/brand", "@mc/mail"],
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ["127.0.0.1", "localhost", "*.localhost"],
  devIndicators: false,
  // A new deployment id busts asset URLs and turns a skewed client navigation
  // into a full page load on the first click.
  ...(deploymentId ? { deploymentId } : {}),
  serverExternalPackages: ["@react-pdf/renderer"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaderList }];
  },
  experimental: {
    appNavFailHandling: true,
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  turbopack: {
    root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

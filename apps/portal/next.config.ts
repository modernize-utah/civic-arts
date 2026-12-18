import { securityHeaders } from "@mc/config/security-headers";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mc/config", "@mc/ui", "@mc/auth", "@mc/portal-core", "@mc/portal-data", "@mc/brand", "@mc/mail"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders() }];
  },
  poweredByHeader: false,
  // Task 4.6: the PDF tool runs on the server as is, and reads the official wordmark file for the cover.
  serverExternalPackages: ["@react-pdf/renderer"],
  outputFileTracingIncludes: {
    "/board/**": ["./public/brand/caswj_text_white_transparent.svg"],
    // Help reads the guide files at request time (docs/tasks/task-help-criteria.md).
    "/help/**": ["./docs/guide/*.md"],
    "/help": ["./docs/guide/*.md"],
  },
  experimental: {
    // Task 6: contact files may be up to 1 MB (decision 4), plus the rest of the form.
    // Task 2.7: a volunteer file of up to 5,000 entries arrives as checked rows (decision 11).
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;

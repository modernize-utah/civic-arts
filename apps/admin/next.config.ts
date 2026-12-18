import { securityHeaders } from "@mc/config/security-headers";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mc/config", "@mc/ui", "@mc/auth", "@mc/portal-core", "@mc/portal-data", "@mc/brand", "@mc/mail"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders() }];
  },
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;

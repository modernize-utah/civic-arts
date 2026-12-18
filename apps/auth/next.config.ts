import { securityHeaders } from "@mc/config/security-headers";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mc/config", "@mc/ui", "@mc/brand", "@mc/db", "@mc/mail"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders() }];
  },
};

export default nextConfig;

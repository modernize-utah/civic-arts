import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mc/ui", "@mc/auth", "@mc/portal-data", "@mc/brand"],
  poweredByHeader: false,
  serverExternalPackages: ["@prisma/client"],
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;

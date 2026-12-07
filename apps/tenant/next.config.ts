import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mc/ui", "@mc/auth", "@mc/brand"],
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
};

export default nextConfig;

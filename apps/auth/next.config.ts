import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mc/ui", "@mc/brand", "@mc/db"],
};

export default nextConfig;

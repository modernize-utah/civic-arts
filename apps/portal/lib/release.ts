import pkg from "@/package.json";
import { environmentLabel } from "@/lib/release-environment";

// Shown in the footer and attached to feedback later (Phase 1 Task 7).
export const release = {
  version: pkg.version,
  commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "local",
  environment: environmentLabel({
    PORTAL_ENVIRONMENT: process.env.PORTAL_ENVIRONMENT,
    VERCEL_ENV: process.env.VERCEL_ENV,
  }),
};

export function releaseLabel(): string {
  return `Version ${release.version} (${release.commit}, ${release.environment})`;
}

// The live portal (PORTAL_ENVIRONMENT=production): no sample-data wording, no sample records.
export const isProduction = release.environment === "production";

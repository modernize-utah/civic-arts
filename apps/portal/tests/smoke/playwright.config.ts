import { defineConfig, devices } from "@playwright/test";

// Portal and admin against the test database, signed in through a local stand-in issuer (issuer.mjs).
// DATABASE_URL must point at a disposable database: the setup adds tenants and people, and teardown removes them.
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("Set DATABASE_URL to the test database (never production).");

const issuerPort = 3402;
const portalPort = 3411;
const adminPort = 3405;
const issuer = `http://127.0.0.1:${issuerPort}`;

const appEnv = (clientId: string) => ({
  APP_ENV: "local",
  AUTH_ISSUER: issuer,
  AUTH_CLIENT_ID: clientId,
  DATABASE_URL: databaseUrl,
  NEXT_TELEMETRY_DISABLED: "1",
});

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  globalSetup: "./global-setup.mjs",
  globalTeardown: "./global-teardown.mjs",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  // The first visit to each page compiles it in next dev.
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    colorScheme: "light",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node tests/smoke/issuer.mjs",
      cwd: "../..",
      url: `${issuer}/health`,
      env: { SMOKE_ISSUER_PORT: String(issuerPort) },
      reuseExistingServer: false,
    },
    {
      command: `pnpm exec next dev --port ${portalPort}`,
      cwd: "../..",
      url: `http://127.0.0.1:${portalPort}/sign-in`,
      env: appEnv("portal"),
      timeout: 300_000,
      reuseExistingServer: false,
    },
    {
      command: `pnpm exec next dev --port ${adminPort}`,
      cwd: "../../../admin",
      url: `http://127.0.0.1:${adminPort}/sign-in`,
      env: appEnv("admin"),
      timeout: 300_000,
      reuseExistingServer: false,
    },
  ],
});

export const smoke = { issuer, portal: `http://localhost:${portalPort}`, admin: `http://localhost:${adminPort}` };

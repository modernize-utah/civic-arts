// In-app links stay on the current app. Cross-app URLs are allowed only for explicit app switches.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const portalRoot = fileURLToPath(new URL("../..", import.meta.url));
const adminRoot = fileURLToPath(new URL("../../../admin", import.meta.url));

const SKIP_DIR = new Set(["node_modules", ".next", "tests", "docs", "public"]);

function walk(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIR.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else if (/\.(ts|tsx)$/.test(name)) files.push(path);
  }
  return files;
}

const PORTAL_ONLY = [
  "/annual",
  "/budgets",
  "/volunteers",
  "/reporting",
  "/checkins",
  "/onboarding",
  "/help",
  "/reminders",
  "/calendar",
  "/board",
  "/summary",
  "/metrics",
  "/feedback",
  "/review",
  "/meetings",
  "/finance-forms",
  "/my-reminders",
  "/oauth/authorize",
];

function portalOnlyHit(text: string, route: string): boolean {
  const escaped = route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:href|redirect|action)\\s*[=:(]\\s*[\`'"]${escaped}(?:[/?#\`'"]|$)`).test(text)
    || new RegExp(`[\`'"]${escaped}(?:[/?#]|[\`'"])`).test(text) && /(?:href|redirect\(|action=)/.test(text);
}

test("Portal uses adminPath only for the Admin nav switch", () => {
  const allowed = new Set(["lib/nav.ts", "lib/origins.ts", "components/PortalFrame.tsx"]);
  const hits: string[] = [];
  for (const file of walk(portalRoot)) {
    const rel = relative(portalRoot, file);
    if (allowed.has(rel)) continue;
    const text = readFileSync(file, "utf8");
    if (/\badminPath\b/.test(text)) hits.push(rel);
  }
  assert.deepEqual(hits, []);
});

test("Admin does not use same-origin links or redirects to Portal-only routes", () => {
  const hits: string[] = [];
  for (const file of walk(adminRoot)) {
    const rel = relative(adminRoot, file);
    const text = readFileSync(file, "utf8");
    for (const route of PORTAL_ONLY) {
      if (portalOnlyHit(text, route) && !text.includes("portalPath(")) {
        hits.push(`${rel} → ${route}`);
      }
    }
  }
  assert.deepEqual(hits, []);
});

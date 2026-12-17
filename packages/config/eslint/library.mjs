import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { sharedRules } from "./rules.mjs";

// Shared lint rules for workspace packages. They hold React components and server code for the Next.js apps,
// so they use the same rule set without the app-only page checks.
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  ...sharedRules,
  { rules: { "@next/next/no-html-link-for-pages": "off" } },
  globalIgnores(["src/generated/**", "dist/**"]),
]);

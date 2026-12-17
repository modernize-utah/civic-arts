import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { sharedRules } from "./rules.mjs";

// Shared lint rules for every Next.js app. An app adds its own overrides after these.
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  ...sharedRules,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "storybook-static/**",
    "next-env.d.ts",
    "src/generated/**",
    ".cursor/**",
  ]),
]);

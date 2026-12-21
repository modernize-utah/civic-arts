import { defineConfig, globalIgnores } from "eslint/config";
import next from "@mc/config/eslint/next";

export default defineConfig([
  ...next,
  {
    // react-pdf's Image renders into a PDF, where alt text does not exist.
    files: ["src/lib/report-pdf/**"],
    rules: { "jsx-a11y/alt-text": "off" },
  },
  globalIgnores(["apps/**", "emails/dist/**"]),
]);

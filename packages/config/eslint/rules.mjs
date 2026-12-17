export const sharedRules = [
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      // Images come from our own Blob routes or public/, already sized, so next/image adds little.
      "@next/next/no-img-element": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" }],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports", disallowTypeAnnotations: false }],
      // Warn until the Supabase-shaped data shim (createClient(): any) is replaced by typed @mc/db access.
      "@typescript-eslint/no-explicit-any": "warn",
      eqeqeq: ["error", "smart"],
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
  {
    files: ["**/*.tsx"],
    rules: {
      // React Compiler rules flag patterns that predate them (fishbone engine, form effects); burn down then promote to error.
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
    },
  },
  {
    files: ["**/*.test.*", "tests/**", "scripts/**", "**/*.config.*", "**/emails/render.ts"],
    rules: { "no-console": "off" },
  },
  {
    // Loose Prisma / Supabase-shaped shims until typed @mc/db access covers these call sites.
    files: [
      "**/prisma-types.ts",
      "**/shared-prisma.ts",
      "**/fishbone-tool/engine.ts",
    ],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
];

// Which environment the footer and feedback name. Vercel calls every deployment from main
// "production", but in Phase 1 main deploys to the dev team (Vercel CASWJ Dev and the
// shared Postgres database), so "production" would mislead reviewers. Only an explicit
// PORTAL_ENVIRONMENT setting (for example on the future production project) overrides this.
export function environmentLabel(env: {
  PORTAL_ENVIRONMENT?: string;
  VERCEL_ENV?: string;
}): string {
  const explicit = env.PORTAL_ENVIRONMENT?.trim();
  if (explicit) return explicit;
  if (env.VERCEL_ENV === "production") return "dev";
  return env.VERCEL_ENV || "development";
}

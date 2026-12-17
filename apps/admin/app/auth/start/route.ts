import { authStartRoute } from "@mc/auth/next";

export const GET = authStartRoute({
  clientId: "admin",
  redirectUri: "http://localhost:3005/auth/callback",
  // "Create an organization" sends people straight to the sign-up screen, then to the new-tenant form.
  prepare: (url) => (url.searchParams.get("intent") === "signup" ? { next: "/tenants/new", params: { screen: "signup" } } : {}),
});

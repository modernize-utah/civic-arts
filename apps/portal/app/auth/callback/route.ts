import { authCallbackRoute } from "@mc/auth/next";
import { onPortalSignIn } from "@mc/portal-core/auth/sign-in";

export const GET = authCallbackRoute({
  clientId: "portal",
  redirectUri: "http://localhost:3000/auth/callback",
  failurePath: "/sign-in?status=wrong-code",
  onSignIn: onPortalSignIn,
});

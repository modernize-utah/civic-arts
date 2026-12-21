import { authCallbackRoute } from "@mc/auth/next";
import { signInFromAuthority } from "@/lib/api/features/auth";
import { setSessionCookies } from "@/lib/server/session";

export const GET = authCallbackRoute({
  clientId: "timetrack",
  redirectUri: "http://localhost:3025/auth/callback",
  fallback: "/dashboard",
  failurePath: "/login?error=auth",
  onSignIn: async (person) => {
    const session = await signInFromAuthority({ subject: person.subject, email: person.email, name: person.name });
    await setSessionCookies(session);
  },
});

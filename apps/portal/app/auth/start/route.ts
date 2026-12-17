import { authStartRoute } from "@mc/auth/next";

export const GET = authStartRoute({ clientId: "portal", redirectUri: "http://localhost:3000/auth/callback" });

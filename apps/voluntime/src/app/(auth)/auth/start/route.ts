import { authStartRoute } from "@mc/auth/next";

export const GET = authStartRoute({ clientId: "voluntime", redirectUri: "http://localhost:3025/auth/callback", fallback: "/dashboard" });

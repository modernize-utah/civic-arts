import { oauthProvider } from "@better-auth/oauth-provider";
import { betterAuth } from "better-auth";
import { emailOTP, jwt } from "better-auth/plugins";
import { authNamespaceAdapter } from "./adapter";
import { isLocalEnvironment, sendSignInCode } from "./mail";
import { registerOAuthClients } from "./oauth-clients";

const localOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:3002",
  "http://localhost:3005",
  "http://localhost:3006",
  "http://localhost:3025",
];

function trustedOrigins() {
  const configured = (process.env.AUTH_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return [...new Set([...(isLocalEnvironment() ? localOrigins : []), ...configured])];
}

export const auth = betterAuth({
  database: authNamespaceAdapter(),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: { enabled: true },
  trustedOrigins: trustedOrigins(),
  plugins: [
    jwt(),
    emailOTP({
      async sendVerificationOTP({ email, otp, type }) {
        await sendSignInCode(email, otp, type);
      },
    }),
    oauthProvider({
      loginPage: "/sign-in",
      consentPage: "/consent",
    }),
  ],
});

void registerOAuthClients().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "oauth client registration failed";
  console.error(`[auth] oauth clients were not registered: ${message}`);
});

import { z } from "zod";

// Typed access to environment variables. Each reader validates on first call, not at import, so `next build`
// can import a module whose variables are only set at runtime.

const optional = z.string().trim().min(1).optional().catch(undefined);

const appSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).catch("development"),
  APP_ENV: optional,
  VERCEL_ENV: optional,
});

const authClientSchema = z.object({
  AUTH_ISSUER: z.url().default("http://localhost:3002"),
  AUTH_CLIENT_ID: optional,
  AUTH_CLIENT_SECRET: optional,
  AUTH_REDIRECT_URI: z.url().optional(),
});

const mailSchema = z.object({
  RESEND_API_KEY: optional,
  FROM_EMAIL: optional,
  EMAIL_FROM: optional,
  RESEND_API_URL: z.string().url().default("https://api.resend.com/emails"),
});

const storageSchema = z.object({
  BLOB_READ_WRITE_TOKEN: optional,
  AUTH_CLIENT_SECRET: optional,
});

export class EnvError extends Error {
  constructor(name: string, issues: z.core.$ZodIssue[]) {
    super(`Invalid ${name} environment: ${issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    this.name = "EnvError";
  }
}

function reader<S extends z.ZodType>(name: string, schema: S, source: () => NodeJS.ProcessEnv = () => process.env) {
  let cached: z.infer<S> | undefined;
  return (): z.infer<S> => {
    if (cached) return cached;
    const result = schema.safeParse(source());
    if (!result.success) throw new EnvError(name, result.error.issues);
    if (process.env.NODE_ENV === "production") cached = result.data;
    return result.data;
  };
}

export const appEnv = reader("app", appSchema);
export const mailEnv = reader("mail", mailSchema);
export const storageEnv = reader("storage", storageSchema);

/** From address for Resend. FROM_EMAIL is the current name; EMAIL_FROM is accepted as a fallback. */
export function mailFrom() {
  const env = mailEnv();
  return env.FROM_EMAIL ?? env.EMAIL_FROM;
}

const authClientEnv = reader("auth client", authClientSchema);

/** True on a developer machine: APP_ENV is local/development, or it is unset outside a production build. */
export function isLocalEnvironment() {
  const { APP_ENV, NODE_ENV } = appEnv();
  return APP_ENV === "local" || APP_ENV === "development" || (!APP_ENV && NODE_ENV !== "production");
}

/** OAuth client settings for an app that signs in through the auth app. Defaults point at local dev ports. */
export function authClient(defaults: { clientId: string; redirectUri: string }) {
  const env = authClientEnv();
  return {
    issuer: env.AUTH_ISSUER,
    clientId: env.AUTH_CLIENT_ID ?? defaults.clientId,
    clientSecret: env.AUTH_CLIENT_SECRET,
    redirectUri: env.AUTH_REDIRECT_URI ?? defaults.redirectUri,
  };
}

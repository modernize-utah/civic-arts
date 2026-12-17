import { readSession } from "@mc/auth";
import { cookies } from "next/headers";
import { cache } from "react";
import { ensureDirectoryPerson, loadAccess } from "./directory";

export async function currentActorId() {
  const session = await currentSession();
  return session?.sub ?? null;
}

async function currentSession() {
  const jar = await cookies();
  return readSession({
    issuer: process.env.AUTH_ISSUER ?? "http://localhost:3002",
    clientId: process.env.AUTH_CLIENT_ID ?? "portal",
    cookieHeader: jar
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; "),
  });
}

export const getAccess = cache(async (): Promise<Awaited<ReturnType<typeof loadAccess>>> => {
  const session = await currentSession();
  if (!session) return null;
  return loadAccess(session.sub);
});

export async function ensurePerson(input: { subject: string; email: string; name: string }) {
  return ensureDirectoryPerson(input);
}

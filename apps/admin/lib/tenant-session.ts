import { readSession } from "@mc/auth";
import { ensureVoluntimeUser } from "@mc/brand/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function currentTenantUser() {
  const jar = await cookies();
  const session = await readSession({
    issuer: process.env.AUTH_ISSUER ?? "http://localhost:3002",
    clientId: process.env.AUTH_CLIENT_ID ?? "admin",
    cookieHeader: jar.getAll().map((cookie) => `${cookie.name}=${cookie.value}`).join("; "),
  });
  if (!session) redirect("/auth/start");
  return ensureVoluntimeUser({ subject: session.sub, email: session.email, name: session.name });
}

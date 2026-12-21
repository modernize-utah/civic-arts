import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

function queryFrom(params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  return query;
}

export default async function ConsentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = queryFrom(await searchParams);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect(`/sign-in?${query.toString()}`);
  }
  let next = "/sign-in";
  try {
    const result = await auth.api.oauth2Consent({
      body: { accept: true, oauth_query: query.toString() },
      headers: await headers(),
    });
    if (result && typeof result === "object" && "url" in result && typeof result.url === "string") {
      next = result.url;
    }
  } catch {
    next = "/sign-in";
  }
  redirect(next);
}

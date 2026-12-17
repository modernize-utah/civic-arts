import { Button, GradientBand, Wordmark } from "@mc/ui";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

async function continueConsent(formData: FormData) {
  "use server";
  const oauthQuery = String(formData.get("oauth_query") ?? "");
  const result = await auth.api.oauth2Consent({
    body: { accept: true, oauth_query: oauthQuery },
    headers: await headers(),
  });
  if (result && typeof result === "object" && "url" in result && typeof result.url === "string") {
    redirect(result.url);
  }
  redirect("/sign-in");
}

export default async function ConsentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    const back = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === "string") back.set(key, value);
    }
    redirect(`/sign-in?${back.toString()}`);
  }
  const clientId = typeof params.client_id === "string" ? params.client_id : "this app";
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  return (
    <>
      <GradientBand />
      <main className="mx-auto grid max-w-md gap-4 px-6 py-10">
        <Wordmark />
        <h1 className="font-heading leading-tight text-h1-sm md:text-h1">Continue</h1>
        <p>
          Signed in as {session.user.email}. {clientId} can use your name and email.
        </p>
        <form action={continueConsent}>
          <input type="hidden" name="oauth_query" value={query.toString()} />
          <Button type="submit">Continue</Button>
        </form>
      </main>
    </>
  );
}

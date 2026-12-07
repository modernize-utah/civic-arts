import { createClient } from "@/lib/data/client";
import { ProblemMessage } from "@/components/Notice";

export const metadata = { title: "Sign in to a service" };

const PROBLEMS: Record<string, string> = {
  invalid_client: "This service is not registered, or its access has been revoked.",
  invalid_redirect: "This service's callback address is not one that was registered.",
  invalid_request: "The sign-in request is missing something the portal requires. The service should send the person here again.",
};

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const error = params.error ? PROBLEMS[params.error] : undefined;
  const db = await createClient();
  let context: { name: string; scope: string } | null = null;
  let contextError: string | null = error ?? null;
  if (!error) {
    const { data, error: rpcError } = await db.rpc("service_authorize_context", {
      p_client_id: params.client_id ?? "",
      p_redirect_uri: params.redirect_uri ?? "",
      p_scope: params.scope ?? "",
      p_code_challenge: params.code_challenge ?? "",
    });
    if (rpcError || !data) {
      const message = rpcError?.message ?? "";
      contextError = /invalid_client/.test(message)
        ? PROBLEMS.invalid_client
        : /invalid_redirect/.test(message)
          ? PROBLEMS.invalid_redirect
          : PROBLEMS.invalid_request;
    } else {
      context = data as { name: string; scope: string };
    }
  }

  const hidden = ["client_id", "redirect_uri", "response_type", "scope", "state", "code_challenge", "code_challenge_method"] as const;

  return (
    <>
      <h1>Sign in to a service</h1>
      {contextError && <ProblemMessage as="p">{contextError}</ProblemMessage>}
      {context && (
        <>
          <p>
            <strong>{context.name}</strong> is asking to sign you in with your CASWJ Portal account.
          </p>
          <p className="hint">It will receive: {context.scope.split(" ").join(", ")}.</p>
          <form action="/oauth/authorize" method="post" className="form">
            {hidden.map((name) => (
              <input key={name} type="hidden" name={name} value={params[name] ?? ""} />
            ))}
            <button className="btn btn-primary" type="submit" name="decision" value="approve">
              Continue
            </button>
            <button className="btn btn-secondary" type="submit" name="decision" value="deny">
              Cancel
            </button>
          </form>
        </>
      )}
    </>
  );
}

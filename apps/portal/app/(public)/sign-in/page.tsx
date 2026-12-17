import { buttonVariants } from "@mc/ui";
import { safeNext } from "@mc/portal-core/auth/session";

export const metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; next?: string }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  return (
    <div className="max-w-[440px]">
      <h1>Sign in to Arts IS</h1>
      <p>Information Systems for the Arts</p>
      <p>Use the shared auth service. Email codes are issued there.</p>
      <a className={buttonVariants()} href={`/auth/start?next=${encodeURIComponent(next)}`}>
        Sign in
      </a>
    </div>
  );
}

import { Button } from "@mc/ui";
import { safeNext } from "@/lib/auth/session";

export const metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  return (
    <div className="signin">
      <h1>Sign in to Arts IS Admin</h1>
      <p>Information Systems for the Arts</p>
      <p>Use the shared auth service.</p>
      <Button render={<a href={`/auth/start?next=${encodeURIComponent(next)}`} />}>Sign in</Button>
    </div>
  );
}

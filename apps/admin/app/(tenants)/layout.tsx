import Link from "next/link";
import { currentTenantUser } from "@/lib/tenant-session";

function isNextRedirect(error: unknown) {
  return typeof error === "object" && error !== null && "digest" in error && String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT");
}

export default async function TenantLayout({ children }: { children: React.ReactNode }) {
  try {
    await currentTenantUser();
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    const message = error instanceof Error ? error.message : "This account is not linked.";
    return (
      <main className="mx-auto grid max-w-xl gap-4 px-6 py-16">
        <h1 className="font-heading text-h1-sm md:text-h1">Account not linked</h1>
        <p>{message}</p>
        <Link href="/auth/start" className="text-sm underline">Try signing in again</Link>
      </main>
    );
  }
  return children;
}

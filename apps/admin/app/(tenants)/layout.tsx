import { brandForCookie } from "@mc/brand/server";
import Link from "next/link";
import { photoUrls, profileCards } from "@mc/portal-core/profiles";
import { AdminFrame } from "@/components/AdminFrame";
import { getAccess } from "@/lib/data/client";
import { currentTenantUser } from "@/lib/tenant-session";

function isNextRedirect(error: unknown) {
  return typeof error === "object" && error !== null && "digest" in error && String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT");
}

export default async function TenantLayout({ children }: { children: React.ReactNode }) {
  try {
    const user = await currentTenantUser();
    const [brand, access] = await Promise.all([brandForCookie("admin"), getAccess()]);
    const personId = access?.person_id ?? user.id;
    const personName = access?.display_name ?? "Account";
    const cards = personId ? await profileCards(personId).catch(() => []) : [];
    const photoPath = cards[0]?.photo_path;
    const photoUrl = photoPath ? (await photoUrls([photoPath]))[photoPath] : undefined;
    return (
      <AdminFrame
        personName={personName}
        personId={personId}
        photoUrl={photoUrl}
        wordmarkUrl={brand.wordmark}
        markUrl={brand.mark}
        tenants={brand.tenants}
        selectedId={brand.selectedId}
        tenantName={brand.tenantName}
        parentWebsiteLink={brand.parentWebsiteLink}
        currentApp="tenants"
      >
        {children}
      </AdminFrame>
    );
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
}

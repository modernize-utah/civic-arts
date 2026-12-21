import { listMyTenants } from "@mc/brand/server";
import { Button } from "@mc/ui";
import Link from "next/link";
import { signOut } from "@/app/(public)/sign-in/actions";
import { currentTenantUser } from "@/lib/tenant-session";

export default async function TenantListPage() {
  const user = await currentTenantUser();
  const tenants = await listMyTenants(user.id);
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-6 py-12">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-h1-sm md:text-h1">Your tenants</h1>
        <form action={signOut}>
          <Button type="submit" variant="outline">Sign out</Button>
        </form>
      </div>
      {tenants.length === 0 ? <p>You have not created a tenant yet.</p> : null}
      <ul className="grid gap-3">
        {tenants.map((tenant) => (
          <li key={tenant.id}>
            <Link href={`/tenants/${tenant.id}`} className="block rounded-lg border px-4 py-3">
              <span className="font-heading text-xl">{tenant.name}</span>
              {tenant.slug ? <span className="mt-1 block text-sm text-muted-foreground">{tenant.slug}.timetrack.artsis.org</span> : null}
            </Link>
          </li>
        ))}
      </ul>
      <Button render={<Link href="/tenants/new" />}>Create a tenant</Button>
    </main>
  );
}

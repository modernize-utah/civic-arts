import { listMyTenants } from "@mc/brand/server";
import { Button } from "@mc/ui";
import Link from "next/link";
import { signOutAction } from "@/app/actions";
import { currentUser } from "@/lib/session";

export default async function TenantListPage() {
  const user = await currentUser();
  const tenants = await listMyTenants(user.id);
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-6 py-12">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-4xl">Your tenants</h1>
        <form action={signOutAction}>
          <Button type="submit" variant="outline">Sign out</Button>
        </form>
      </div>
      {tenants.length === 0 ? <p>You have not created a tenant yet.</p> : null}
      <ul className="grid gap-3">
        {tenants.map((tenant) => (
          <li key={tenant.id}>
            <Link href={`/tenants/${tenant.id}`} className="block rounded-lg border px-4 py-3">
              <span className="font-heading text-xl">{tenant.name}</span>
              {tenant.slug ? <span className="mt-1 block text-sm text-muted-foreground">{tenant.slug}.voluntime.civic-arts.org</span> : null}
            </Link>
          </li>
        ))}
      </ul>
      <Button render={<Link href="/tenants/new" />}>Create a tenant</Button>
    </main>
  );
}

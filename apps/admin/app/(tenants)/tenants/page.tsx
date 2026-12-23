import { listMyTenants } from "@mc/brand/server";
import { Button } from "@mc/ui";
import Link from "next/link";
import { currentTenantUser } from "@/lib/tenant-session";

export default async function TenantListPage() {
  const user = await currentTenantUser();
  const tenants = await listMyTenants(user.id);
  return (
    <div className="grid gap-6">
      <h1>Tenants</h1>
      {tenants.length === 0 ? <p>No tenants yet.</p> : null}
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
    </div>
  );
}

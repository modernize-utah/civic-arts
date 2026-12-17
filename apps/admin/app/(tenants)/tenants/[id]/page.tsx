import { getMyTenant } from "@mc/brand/server";
import { ConfirmSubmit } from "@mc/ui";
import Link from "next/link";
import { deleteTenantAction, updateTenantAction } from "@/app/(tenants)/actions";
import { TenantForm } from "@/components/TenantForm";
import { currentTenantUser } from "@/lib/tenant-session";

export default async function EditTenantPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const user = await currentTenantUser();
  const tenant = await getMyTenant(user.id, id);
  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-6 py-12">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-h1-sm md:text-h1">{tenant.name}</h1>
        <Link href="/tenants" className="text-sm underline">All tenants</Link>
      </div>
      {query.saved ? <p>Saved.</p> : null}
      {query.error ? <p className="border-l-4 border-pink bg-pink/10 px-3 py-2">{query.error}</p> : null}
      {tenant.markUrl || tenant.wordmarkUrl || tenant.wordmarkOnLightUrl ? (
        <div className="flex flex-wrap gap-4">
          {[tenant.markUrl, tenant.wordmarkUrl, tenant.wordmarkOnLightUrl].filter(Boolean).map((src) => (
            <img key={src} src={src!} alt="" className="h-16 w-auto rounded border bg-white object-contain p-2" />
          ))}
        </div>
      ) : null}
      <TenantForm tenant={tenant} action={updateTenantAction.bind(null, tenant.id)} />
      <form action={deleteTenantAction.bind(null, tenant.id)}>
        <ConfirmSubmit label="Delete this tenant" pendingLabel="Deleting…" title={`Delete ${tenant.name}?`} description="People in this tenant lose access to it. This cannot be undone." />
      </form>
    </main>
  );
}

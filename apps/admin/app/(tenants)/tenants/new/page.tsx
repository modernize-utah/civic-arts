import { createTenantAction } from "@/app/(tenants)/actions";
import { TenantForm } from "@/components/TenantForm";

export default async function NewTenantPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="grid gap-6">
      <h1>Create a tenant</h1>
      {error ? <p className="border-l-4 border-pink bg-pink/10 px-3 py-2">{error}</p> : null}
      <TenantForm action={createTenantAction} />
    </div>
  );
}

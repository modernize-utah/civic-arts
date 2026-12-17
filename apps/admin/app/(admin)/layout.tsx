import { brandForCookie } from "@mc/brand/server";
import { redirect } from "next/navigation";
import { TableCardLabels } from "@mc/portal-core/components/TableCardLabels";
import { AdminFrame } from "@/components/AdminFrame";
import { getAccess } from "@/lib/data/client";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const access = await getAccess();
  if (!access || !access.is_admin) redirect("/access-ended");
  const brand = await brandForCookie("admin");
  return (
    <AdminFrame personName={access.display_name} wordmarkUrl={brand.wordmark} markUrl={brand.mark} tenants={brand.tenants} selectedId={brand.selectedId}>
      {children}
      <TableCardLabels />
    </AdminFrame>
  );
}

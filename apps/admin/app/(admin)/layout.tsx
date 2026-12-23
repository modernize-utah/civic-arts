import { brandForCookie } from "@mc/brand/server";
import { redirect } from "next/navigation";
import { TableCardLabels } from "@mc/portal-core/components/TableCardLabels";
import { photoUrls, profileCards } from "@mc/portal-core/profiles";
import { AdminFrame } from "@/components/AdminFrame";
import { getAccess } from "@/lib/data/client";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const access = await getAccess();
  if (!access || !access.is_admin) redirect("/access-ended");
  const brand = await brandForCookie("admin");
  const cards = access.person_id ? await profileCards(access.person_id).catch(() => []) : [];
  const photoPath = cards[0]?.photo_path;
  const photoUrl = photoPath ? (await photoUrls([photoPath]))[photoPath] : undefined;
  return (
    <AdminFrame
      personName={access.display_name}
      personId={access.person_id}
      photoUrl={photoUrl}
      wordmarkUrl={brand.wordmark}
      markUrl={brand.mark}
      tenants={brand.tenants}
      selectedId={brand.selectedId}
      tenantName={brand.tenantName}
      parentWebsiteLink={brand.parentWebsiteLink}
    >
      {children}
      <TableCardLabels />
    </AdminFrame>
  );
}

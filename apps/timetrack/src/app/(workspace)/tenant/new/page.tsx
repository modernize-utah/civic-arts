import { redirect } from "next/navigation";
import { adminTenantHref } from "@/lib/admin-origin";

export default function NewTenantPage() {
  redirect(adminTenantHref());
}

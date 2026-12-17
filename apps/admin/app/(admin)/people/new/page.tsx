import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { redirect } from "next/navigation";
import { getAccess } from "@/lib/data/client";
import { listOrgs, listRoles } from "@mc/portal-core/admin/data";
import { RegisterForm } from "./RegisterForm";
import { isProduction } from "@/lib/release";

export const metadata = { title: "Register a person" };

export default async function RegisterPage() {
  const access = await getAccess();
  if (!access?.is_admin) redirect("/people?msg=not-allowed");
  const [orgs, roles] = await Promise.all([listOrgs(), listRoles()]);

  return (
    <>
      <Breadcrumb items={[{ href: "/people", label: "People" }, { label: "Register a person" }]} />
      <h1>Register a person</h1>
      <RegisterForm
        orgs={orgs.filter((o) => o.active).map((o) => ({ id: o.id, name: o.name }))}
        roles={roles.filter((r) => r.active).map((r) => ({ id: r.id, name: r.name }))}
        production={isProduction}
      />
    </>
  );
}

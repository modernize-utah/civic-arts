import Link from "next/link";
import { hintClass, sectionClass, tableWrapClass, tableClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { createDeliveryKey, sendPendingEvents } from "./actions";
import { SecretReveal } from "./Reveal";

export const metadata = { title: "Services" };

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) {
    return (
      <>
        <Breadcrumb items={[{ label: "Services" }]} />
        <h1>Services</h1>
        <Notice msg="admin-only" />
      </>
    );
  }
  const data = [...(await getDb().orm.platform.ServiceClient.all())].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <Breadcrumb items={[{ label: "Services" }]} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1>Services</h1>
        <Link href="/services/new" className={buttonVariants({ variant: "default" })}>
          Register a service
        </Link>
      </div>
      <Notice msg={msg} />
      <SecretReveal />
      <p data-ui="hint" className={hintClass}>
        A registered service can sign people in through this portal, read the directory, and receive events when those
        records change. Each grant is turned on separately. An empty organization list grants nothing.
      </p>
      <div data-ui="table-wrap" className={tableWrapClass}>
        <table className={tableClass} data-ui="table">
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col">Client id</th>
              <th scope="col">Sign-in</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.length === 0 && (
              <tr>
                <td colSpan={4}>No services yet.</td>
              </tr>
            )}
            {data.map((row) => (
              <tr key={row.id}>
                <td>
                  <Link href={`/services/${row.id}`}>{row.name}</Link>
                </td>
                <td>
                  <code>{row.clientId}</code>
                </td>
                <td>{row.publicClient ? "Public client" : "Client secret"}</td>
                <td>
                  <Badge tone={row.status === "active" ? "good" : "muted"}>{row.status === "active" ? "Active" : "Revoked"}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section data-ui="section" className={sectionClass} aria-labelledby="delivery-h">
        <h2 id="delivery-h">Event delivery</h2>
        <p data-ui="hint" className={hintClass}>
          Pending events go out once a day when a delivery key is set in the project as INTEGRATION_RUN_KEY. You can also send
          what is waiting now. Webhook secrets need INTEGRATION_SECRET_KEY, and sign-in tokens need OIDC_SIGNING_KEY.
        </p>
        <form action={sendPendingEvents}>
          <SubmitButton label="Send pending events" pendingLabel="Sending…" />
        </form>
        <form action={createDeliveryKey}>
          <SubmitButton label="Create a new delivery key" pendingLabel="Creating…" variant="outline" />
        </form>
      </section>
    </>
  );
}

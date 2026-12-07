import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { getAccess, createClient } from "@/lib/data/client";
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
  const db = await createClient();
  const { data } = await db
    .from("service_clients")
    .select("id, client_id, name, status, public_client")
    .order("name");
  return (
    <>
      <Breadcrumb items={[{ label: "Services" }]} />
      <div className="page-head">
        <h1>Services</h1>
        <Link href="/services/new" className="btn btn-primary">
          Register a service
        </Link>
      </div>
      <Notice msg={msg} />
      <SecretReveal />
      <p className="hint">
        A registered service can sign people in through this portal, read the directory, and receive events when those
        records change. Each grant is turned on separately. An empty organization list grants nothing.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col">Client id</th>
              <th scope="col">Sign-in</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).length === 0 && (
              <tr>
                <td colSpan={4}>No services yet.</td>
              </tr>
            )}
            {(data ?? []).map((row) => (
              <tr key={row.id}>
                <td>
                  <Link href={`/services/${row.id}`}>{row.name}</Link>
                </td>
                <td>
                  <code>{row.client_id}</code>
                </td>
                <td>{row.public_client ? "Public client" : "Client secret"}</td>
                <td>
                  <Badge tone={row.status === "active" ? "good" : "muted"}>{row.status === "active" ? "Active" : "Revoked"}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="section" aria-labelledby="delivery-h">
        <h2 id="delivery-h">Event delivery</h2>
        <p className="hint">
          Pending events go out once a day when a delivery key is set in the project as INTEGRATION_RUN_KEY. You can also send
          what is waiting now. Webhook secrets need INTEGRATION_SECRET_KEY, and sign-in tokens need OIDC_SIGNING_KEY.
        </p>
        <form action={sendPendingEvents}>
          <SubmitButton label="Send pending events" pendingLabel="Sending…" />
        </form>
        <form action={createDeliveryKey}>
          <SubmitButton label="Create a new delivery key" pendingLabel="Creating…" className="btn btn-secondary" />
        </form>
      </section>
    </>
  );
}

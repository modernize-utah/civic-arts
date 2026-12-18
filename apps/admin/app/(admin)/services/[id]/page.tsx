import { notFound } from "next/navigation";
import { fieldClass, formClass, formGridClass, hintClass, sectionClass, inputClass, checkInputClass, selectClass } from "@mc/portal-core/ui-classes";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { ConfirmSubmit, buttonVariants } from "@mc/ui";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { listOrgs } from "@mc/portal-core/admin/data";
import { EVENT_TYPES } from "@mc/portal-core/services/scopes";
import { SecretReveal } from "../Reveal";
import {
  addDomain,
  addRedirect,
  addWebhook,
  createApiToken,
  removeDomain,
  removeRedirect,
  revokeApiToken,
  revokeService,
  revokeWebhook,
  rotateServiceSecret,
  saveServiceAccess,
  updateService,
} from "../actions";
import { UUID } from "@mc/portal-core/validation";

export const metadata = { title: "Service" };

export default async function ServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const { id } = await params;
  const { msg } = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) {
    return (
      <>
        <Breadcrumb items={[{ href: "/services", label: "Services" }, { label: "Service" }]} />
        <h1>Service</h1>
        <Notice msg="admin-only" />
      </>
    );
  }
  if (!UUID.test(id)) notFound();
  const db = getDb();
  const [client, domains, redirects, orgs, scopes, tokens, hooks, catalog, organizations] = await Promise.all([
    db.orm.platform.ServiceClient.where((row) => row.id.eq(id)).first(),
    db.orm.platform.ServiceDomain.where((row) => row.clientId.eq(id)).all(),
    db.orm.platform.ServiceRedirectUri.where((row) => row.clientId.eq(id)).all(),
    db.orm.platform.ServiceClientOrganization.where((row) => row.clientId.eq(id)).all(),
    db.orm.platform.ServiceClientScope.where((row) => row.clientId.eq(id)).all(),
    db.orm.platform.ServiceApiToken.where((row) => row.clientId.eq(id)).all(),
    db.orm.platform.WebhookSubscription.where((row) => row.clientId.eq(id)).all(),
    db.orm.platform.ServiceScope.all(),
    listOrgs(),
  ]);
  if (!client) notFound();
  const active = client.status === "active";
  const orgSet = new Set(orgs.map((row) => row.organizationId));
  const scopeSet = new Set(scopes.map((row) => row.scopeKey));
  const domainRows = [...domains].sort((a, b) => a.host.localeCompare(b.host));
  const redirectRows = [...redirects].sort((a, b) => a.uri.localeCompare(b.uri));
  const tokenRows = [...tokens].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const hookRows = [...hooks].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const catalogRows = [...catalog].sort((a, b) => a.key.localeCompare(b.key));

  return (
    <>
      <Breadcrumb items={[{ href: "/services", label: "Services" }, { label: client.name }]} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1>{client.name}</h1>
        <Badge tone={active ? "good" : "muted"}>{active ? "Active" : "Revoked"}</Badge>
      </div>
      <Notice msg={msg} />
      <SecretReveal id={id} />
      <p>
        Client id <code>{client.clientId}</code>. Authorize address <code>/oauth/authorize</code>. Token address{" "}
        <code>/oauth/token</code>. Directory <code>/api/v1/people</code> and the other published resources. Discovery{" "}
        <code>/.well-known/openid-configuration</code>.
      </p>
      <p data-ui="hint" className={hintClass}>
        {client.publicClient
          ? "Public client. The service uses PKCE and does not send a secret."
          : `Confidential client. Secret prefix ${client.secretPrefix ?? "not set"}.`}
      </p>

      {active && (
        <form action={updateService} data-ui="form form-grid" className={formGridClass}>
          <input type="hidden" name="id" value={id} />
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="name">Name</label>
            <input id="name" name="name" required maxLength={80} defaultValue={client.name} className={inputClass} />
          </div>
          <div data-ui="field" className={fieldClass}>
            <label>
              <input type="checkbox" name="skip_confirmation" defaultChecked={client.skipConfirmation} className={checkInputClass} /> Skip the confirmation screen
            </label>
          </div>
          <SubmitButton label="Save" pendingLabel="Saving…" />
        </form>
      )}

      <section data-ui="section" className={sectionClass} aria-labelledby="access-h">
        <h2 id="access-h">Organizations and scopes</h2>
        <p data-ui="hint" className={hintClass}>Nothing is shared until an organization and a scope are both ticked. People outside those organizations are left out.</p>
        {active ? (
          <form action={saveServiceAccess} data-ui="form" className={formClass}>
            <input type="hidden" name="id" value={id} />
            <fieldset>
              <legend>Organizations</legend>
              {organizations.map((org) => (
                <label key={org.id}>
                  <input type="checkbox" name="orgs" value={org.id} defaultChecked={orgSet.has(org.id)} className={checkInputClass} /> {org.short_name} — {org.name}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Scopes</legend>
              {catalogRows.map((scope) => (
                <label key={scope.key}>
                  <input type="checkbox" name="scopes" value={scope.key} defaultChecked={scopeSet.has(scope.key)} className={checkInputClass} /> {scope.key}
                  <span data-ui="hint" className={hintClass}> — {scope.description}</span>
                </label>
              ))}
            </fieldset>
            <SubmitButton label="Save access" pendingLabel="Saving…" />
          </form>
        ) : (
          <p>{[...scopeSet].join(", ") || "No scopes."}</p>
        )}
      </section>

      <section data-ui="section" className={sectionClass} aria-labelledby="domains-h">
        <h2 id="domains-h">Authorized domains and callbacks</h2>
        <ul>
          {domainRows.map((row) => (
            <li key={row.host}>
              {row.host}{" "}
              {active && (
                <form action={removeDomain}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="host" value={row.host} />
                  <button type="submit" className={buttonVariants({ variant: "outline" })}>
                    Remove
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <ul>
          {redirectRows.map((row) => (
            <li key={row.uri}>
              <code>{row.uri}</code>{" "}
              {active && (
                <form action={removeRedirect}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="uri" value={row.uri} />
                  <button type="submit" className={buttonVariants({ variant: "outline" })}>
                    Remove
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {active && (
          <>
            <form action={addDomain} data-ui="form form-grid" className={formGridClass}>
              <input type="hidden" name="id" value={id} />
              <div data-ui="field" className={fieldClass}>
                <label htmlFor="host">Domain</label>
                <input id="host" name="host" required autoComplete="off" placeholder="service.example.com" className={inputClass} />
              </div>
              <SubmitButton label="Add domain" pendingLabel="Adding…" variant="outline" />
            </form>
            <form action={addRedirect} data-ui="form form-grid" className={formGridClass}>
              <input type="hidden" name="id" value={id} />
              <div data-ui="field" className={fieldClass}>
                <label htmlFor="uri">Callback URL</label>
                <input id="uri" name="uri" required autoComplete="off" placeholder="https://service.example.com/callback" className={inputClass} />
              </div>
              <SubmitButton label="Add callback" pendingLabel="Adding…" variant="outline" />
            </form>
          </>
        )}
      </section>

      <section data-ui="section" className={sectionClass} aria-labelledby="tokens-h">
        <h2 id="tokens-h">API tokens</h2>
        <p data-ui="hint" className={hintClass}>A token lets the service read on its own, with the scopes and organizations saved above. It is shown once.</p>
        <ul>
          {tokenRows.map((row) => (
            <li key={row.id}>
              <code>{row.tokenPrefix}</code> {row.revokedAt ? "Revoked" : "Active"}
              {active && !row.revokedAt && (
                <form action={revokeApiToken}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="token" value={row.id} />
                  <ConfirmSubmit label="Revoke" title={`Revoke the token ${row.tokenPrefix}…?`} description="Anything using this token stops working immediately." size="sm" />
                </form>
              )}
            </li>
          ))}
        </ul>
        {active && (
          <form action={createApiToken}>
            <input type="hidden" name="id" value={id} />
            <SubmitButton label="Create an API token" pendingLabel="Creating…" variant="outline" />
          </form>
        )}
      </section>

      <section data-ui="section" className={sectionClass} aria-labelledby="hooks-h">
        <h2 id="hooks-h">Webhooks</h2>
        <p data-ui="hint" className={hintClass}>
          Each delivery is signed with CASWJ-Signature: t=unix time, v1=HMAC-SHA256 of the time, a period, and the raw body, using
          this subscription&apos;s secret. Receivers should reject timestamps older than about five minutes. The event id is the
          dedupe key.
        </p>
        <ul>
          {hookRows.map((row) => (
            <li key={row.id}>
              <code>{row.url}</code> — {row.eventTypes.join(", ")} — {row.status}
              {active && row.status === "active" && (
                <form action={revokeWebhook}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="webhook" value={row.id} />
                  <ConfirmSubmit label="Revoke" title="Revoke this webhook?" description={`Events stop going to ${row.url}.`} size="sm" />
                </form>
              )}
            </li>
          ))}
        </ul>
        {active && (
          <form action={addWebhook} data-ui="form" className={formClass}>
            <input type="hidden" name="id" value={id} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="url">Webhook URL</label>
              <input id="url" name="url" required placeholder="https://service.example.com/hooks" className={inputClass} />
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="organization">Limit to one organization</label>
              <select id="organization" name="organization" defaultValue="" className={selectClass}>
                <option value="">Every allowed organization</option>
                {organizations.filter((org) => orgSet.has(org.id)).map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.short_name}
                  </option>
                ))}
              </select>
            </div>
            <fieldset>
              <legend>Events</legend>
              {EVENT_TYPES.map((type) => (
                <label key={type}>
                  <input type="checkbox" name="events" value={type} className={checkInputClass} /> {type}
                </label>
              ))}
            </fieldset>
            <SubmitButton label="Add webhook" pendingLabel="Adding…" variant="outline" />
          </form>
        )}
      </section>

      {active && (
        <section data-ui="section" className={sectionClass} aria-labelledby="revoke-h">
          <h2 id="revoke-h">Revoke</h2>
          {!client.publicClient && (
            <form action={rotateServiceSecret}>
              <input type="hidden" name="id" value={id} />
              <ConfirmSubmit label="Rotate the client secret" pendingLabel="Rotating…" title="Rotate the client secret?" description="The current secret stops working right away. The service needs the new secret before it can sign people in again." />
            </form>
          )}
          <form action={revokeService}>
            <input type="hidden" name="id" value={id} />
            <ConfirmSubmit label="Revoke this service" pendingLabel="Revoking…" title="Revoke this service?" description="Revoking stops new sign-ins, reads, and event delivery immediately." />
          </form>
          <p data-ui="hint" className={hintClass}>Revoking stops new sign-ins, reads, and event delivery immediately.</p>
        </section>
      )}
    </>
  );
}

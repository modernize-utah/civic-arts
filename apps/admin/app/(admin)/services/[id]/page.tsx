import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { getAccess, createClient } from "@/lib/data/client";
import { listOrgs } from "@/lib/admin/data";
import { EVENT_TYPES } from "@/lib/services/scopes";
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

export const metadata = { title: "Service" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  const db = await createClient();
  const [{ data: client }, domains, redirects, orgs, scopes, tokens, hooks, catalog, organizations] = await Promise.all([
    db.from("service_clients").select("id, client_id, name, status, public_client, skip_confirmation, secret_prefix").eq("id", id).maybeSingle(),
    db.from("service_domains").select("host").eq("client_id", id).order("host"),
    db.from("service_redirect_uris").select("uri").eq("client_id", id).order("uri"),
    db.from("service_client_organizations").select("organization_id").eq("client_id", id),
    db.from("service_client_scopes").select("scope_key").eq("client_id", id),
    db.from("service_api_tokens").select("id, token_prefix, created_at, revoked_at, last_used_at").eq("client_id", id).order("created_at", { ascending: false }),
    db.from("webhook_subscriptions").select("id, url, event_types, organization_id, status").eq("client_id", id).order("created_at", { ascending: false }),
    db.from("service_scopes").select("key, description, kind").order("key"),
    listOrgs(),
  ]);
  if (!client) notFound();
  const active = client.status === "active";
  const orgSet = new Set((orgs.data ?? []).map((row) => row.organization_id));
  const scopeSet = new Set((scopes.data ?? []).map((row) => row.scope_key));

  return (
    <>
      <Breadcrumb items={[{ href: "/services", label: "Services" }, { label: client.name }]} />
      <div className="page-head">
        <h1>{client.name}</h1>
        <Badge tone={active ? "good" : "muted"}>{active ? "Active" : "Revoked"}</Badge>
      </div>
      <Notice msg={msg} />
      <SecretReveal id={id} />
      <p>
        Client id <code>{client.client_id}</code>. Authorize address <code>/oauth/authorize</code>. Token address{" "}
        <code>/oauth/token</code>. Directory <code>/api/v1/people</code> and the other published resources. Discovery{" "}
        <code>/.well-known/openid-configuration</code>.
      </p>
      <p className="hint">
        {client.public_client
          ? "Public client. The service uses PKCE and does not send a secret."
          : `Confidential client. Secret prefix ${client.secret_prefix ?? "not set"}.`}
      </p>

      {active && (
        <form action={updateService} className="form form-grid">
          <input type="hidden" name="id" value={id} />
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" required maxLength={80} defaultValue={client.name} />
          </div>
          <div className="field">
            <label>
              <input type="checkbox" name="skip_confirmation" defaultChecked={client.skip_confirmation} /> Skip the confirmation screen
            </label>
          </div>
          <SubmitButton label="Save" pendingLabel="Saving…" />
        </form>
      )}

      <section className="section" aria-labelledby="access-h">
        <h2 id="access-h">Organizations and scopes</h2>
        <p className="hint">Nothing is shared until an organization and a scope are both ticked. People outside those organizations are left out.</p>
        {active ? (
          <form action={saveServiceAccess} className="form">
            <input type="hidden" name="id" value={id} />
            <fieldset>
              <legend>Organizations</legend>
              {organizations.map((org) => (
                <label key={org.id}>
                  <input type="checkbox" name="orgs" value={org.id} defaultChecked={orgSet.has(org.id)} /> {org.short_name} — {org.name}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Scopes</legend>
              {(catalog.data ?? []).map((scope) => (
                <label key={scope.key}>
                  <input type="checkbox" name="scopes" value={scope.key} defaultChecked={scopeSet.has(scope.key)} /> {scope.key}
                  <span className="hint"> — {scope.description}</span>
                </label>
              ))}
            </fieldset>
            <SubmitButton label="Save access" pendingLabel="Saving…" />
          </form>
        ) : (
          <p>{[...scopeSet].join(", ") || "No scopes."}</p>
        )}
      </section>

      <section className="section" aria-labelledby="domains-h">
        <h2 id="domains-h">Authorized domains and callbacks</h2>
        <ul>
          {(domains.data ?? []).map((row) => (
            <li key={row.host}>
              {row.host}{" "}
              {active && (
                <form action={removeDomain}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="host" value={row.host} />
                  <button type="submit" className="btn btn-secondary">
                    Remove
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <ul>
          {(redirects.data ?? []).map((row) => (
            <li key={row.uri}>
              <code>{row.uri}</code>{" "}
              {active && (
                <form action={removeRedirect}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="uri" value={row.uri} />
                  <button type="submit" className="btn btn-secondary">
                    Remove
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {active && (
          <>
            <form action={addDomain} className="form form-grid">
              <input type="hidden" name="id" value={id} />
              <div className="field">
                <label htmlFor="host">Domain</label>
                <input id="host" name="host" required autoComplete="off" placeholder="service.example.com" />
              </div>
              <SubmitButton label="Add domain" pendingLabel="Adding…" className="btn btn-secondary" />
            </form>
            <form action={addRedirect} className="form form-grid">
              <input type="hidden" name="id" value={id} />
              <div className="field">
                <label htmlFor="uri">Callback URL</label>
                <input id="uri" name="uri" required autoComplete="off" placeholder="https://service.example.com/callback" />
              </div>
              <SubmitButton label="Add callback" pendingLabel="Adding…" className="btn btn-secondary" />
            </form>
          </>
        )}
      </section>

      <section className="section" aria-labelledby="tokens-h">
        <h2 id="tokens-h">API tokens</h2>
        <p className="hint">A token lets the service read on its own, with the scopes and organizations saved above. It is shown once.</p>
        <ul>
          {(tokens.data ?? []).map((row) => (
            <li key={row.id}>
              <code>{row.token_prefix}</code> {row.revoked_at ? "Revoked" : "Active"}
              {active && !row.revoked_at && (
                <form action={revokeApiToken}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="token" value={row.id} />
                  <button type="submit" className="btn btn-secondary">
                    Revoke
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {active && (
          <form action={createApiToken}>
            <input type="hidden" name="id" value={id} />
            <SubmitButton label="Create an API token" pendingLabel="Creating…" className="btn btn-secondary" />
          </form>
        )}
      </section>

      <section className="section" aria-labelledby="hooks-h">
        <h2 id="hooks-h">Webhooks</h2>
        <p className="hint">
          Each delivery is signed with CASWJ-Signature: t=unix time, v1=HMAC-SHA256 of the time, a period, and the raw body, using
          this subscription&apos;s secret. Receivers should reject timestamps older than about five minutes. The event id is the
          dedupe key.
        </p>
        <ul>
          {(hooks.data ?? []).map((row) => (
            <li key={row.id}>
              <code>{row.url}</code> — {row.event_types.join(", ")} — {row.status}
              {active && row.status === "active" && (
                <form action={revokeWebhook}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="webhook" value={row.id} />
                  <button type="submit" className="btn btn-secondary">
                    Revoke
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {active && (
          <form action={addWebhook} className="form">
            <input type="hidden" name="id" value={id} />
            <div className="field">
              <label htmlFor="url">Webhook URL</label>
              <input id="url" name="url" required placeholder="https://service.example.com/hooks" />
            </div>
            <div className="field">
              <label htmlFor="organization">Limit to one organization</label>
              <select id="organization" name="organization" defaultValue="">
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
                  <input type="checkbox" name="events" value={type} /> {type}
                </label>
              ))}
            </fieldset>
            <SubmitButton label="Add webhook" pendingLabel="Adding…" className="btn btn-secondary" />
          </form>
        )}
      </section>

      {active && (
        <section className="section" aria-labelledby="revoke-h">
          <h2 id="revoke-h">Revoke</h2>
          {!client.public_client && (
            <form action={rotateServiceSecret}>
              <input type="hidden" name="id" value={id} />
              <SubmitButton label="Rotate the client secret" pendingLabel="Rotating…" className="btn btn-secondary" />
            </form>
          )}
          <form action={revokeService}>
            <input type="hidden" name="id" value={id} />
            <SubmitButton label="Revoke this service" pendingLabel="Revoking…" className="btn btn-secondary" />
          </form>
          <p className="hint">Revoking stops new sign-ins, reads, and event delivery immediately.</p>
        </section>
      )}
    </>
  );
}

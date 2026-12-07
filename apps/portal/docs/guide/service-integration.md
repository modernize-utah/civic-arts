# External authority and sync service pattern

Generic instructions for building (or integrating with) a service that can act as the **system of record** for authentication, people, roles, and organization/group structure—and for consuming services that delegate those concerns to an external authority.

Use this when multiple apps in a family share the same identity and directory model: one authority owns the data; consumers pull snapshots and/or receive push events.

---

## Roles

| Role                  | Responsibility                                                                                                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Authority service** | System of record. Authenticates users. Owns people, roles, organization metadata, departments/groups, and memberships. Exposes pull APIs and emits webhooks on change.                              |
| **Consumer service**  | Stores a local projection for product use. When external URLs are configured, treats the authority as SoR: local directory UI becomes read-only; mutations go to (or only come from) the authority. |
| **Integrator**        | Implements the authority endpoints and registers webhook subscriptions with each consumer (or a shared registry).                                                                                   |

A single product may be authority for some tenants and consumer for others.

---

## 1. Authentication authority flow

When a consumer tenant has an **authentication authority URL**, the consumer is not the login authority.

### Redirect (consumer → authority)

On login, the consumer redirects the browser to the authority with OAuth 2.1–style query parameters:

| Param           | Purpose                                                       |
| --------------- | ------------------------------------------------------------- |
| `response_type` | `id_token` (JWT returned to callback)                         |
| `client_id`     | Consumer tenant / organization identifier                     |
| `redirect_uri`  | Consumer callback URL                                         |
| `state`         | Opaque, signed, short-lived value; must be returned unchanged |
| `scope`         | e.g. `openid email profile`                                   |

### Callback (authority → consumer)

After the user authenticates, the authority returns the user to `redirect_uri` (GET or POST) with:

- `state` — exact value from the redirect
- A JWT in one of: `id_token`, `token`, or `jwt`

### JWT expectations

- Signed so the consumer can verify it (shared secret HS256, or a documented JWKS/OIDC profile agreed by the family of services).
- Includes at least `email` and/or a stable subject (`sub`) the consumer can map to an existing local user.
- Consumer maps the JWT to an **existing** active member of that tenant. Auth does **not** invent directory records; provision users via directory sync first.

### Consumer behavior when authority URL is set

- Disable local password (or other local) login for that tenant.
- Reject callback tokens that do not map to an active local membership.

---

## 2. Directory pull APIs (consumer → authority)

The authority exposes **HTTPS GET** (or documented equivalent) endpoints that return a **full snapshot** of each supported entity set. The consumer stores:

- People / roles management URL (+ optional cron)
- Organization / group management URL (+ optional cron)
- Outbound bearer token (or JWT) used when calling those URLs

### Supported entity sets

| Endpoint purpose      | Snapshot contents                                                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| People & roles        | Roles (code, name, scope, permissions) + people (email, role, profile fields, active flag)                                                     |
| Organization & groups | Org metadata (name, description, website) + departments/groups (`externalId`, name) + memberships (email ↔ group, role, primary/manager flags) |

### Contract rules

- Responses are JSON and honor a published schema (consumer should expose a **contract** document route and a **validate** action that GETs the URL and schema-checks the body).
- Auth on pull: `Authorization: Bearer <outbound token or JWT>`.
- Matching keys:
  - People → email
  - Roles → code and/or `externalId`
  - Departments/groups → `externalId`
  - Memberships → email + department/group `externalId`
- Snapshot semantics: payload is the desired set. Records missing from the snapshot are deactivated or unlinked locally (soft-deactivate people; remove group memberships that are no longer listed).
- Bootstrap order: sync **people/roles before** group memberships (memberships require an active person).

### Scheduling

Consumers may:

- Pull on demand (admin “Pull from source”)
- Evaluate a per-tenant cron and pull when due
- Rely on webhooks for near-real-time updates (recommended together with periodic pull)

---

## 3. Webhooks for CRUD events (authority → consumers)

The authority does not only serve pulls. On **create, update, and delete** (or deactivate) of directory entities, it notifies every **registered webhook** for that tenant/entity family.

### Entity events that must notify

Emit (or include in a snapshot push) when any of these change:

- Person
- Role
- Department / group
- Organization metadata
- Group membership (person ↔ department/group)

Practical delivery options (pick one and document it):

1. **Event payload** — `{ "type": "person.updated", "data": { ... } }` per change
2. **Snapshot push** — POST the same full JSON shape as the pull API (simpler for consumers that already apply snapshots)

Consumers in this pattern typically accept the **snapshot** body on their ingest routes so pull and push share one apply path.

### Registration

Per consuming tenant, store:

- Webhook URL(s) for people/roles and/or organization/groups (or a single URL with routing)
- A high-entropy **webhook secret** (shown once at mint/rotate)

Consumers expose ingest routes such as:

- `POST /webhooks/.../people-roles`
- `POST /webhooks/.../organization-groups`

### HMAC signing (required)

Every webhook delivery must include a signature header so receivers can reject forged or replayed requests.

**Algorithm:**

```text
t   = unix seconds at send time
body = raw HTTP request body (exact bytes)
mac = hex(HMAC_SHA256(webhook_secret, `${t}.${body}`))
header = `t=${t},v1=${mac}`
```

**Header name (convention):** `Clocked-In-Signature` may be renamed per product family; document one canonical name (e.g. `X-Service-Signature: t=...,v1=...`).

**Receiver rules:**

- Verify HMAC with timing-safe compare
- Reject if `|now - t|` exceeds a small skew window (e.g. 5 minutes)
- Parse JSON only after verification
- Return non-2xx on failure so the authority can retry

### Authority delivery duties

- On each relevant CRUD (or batched shortly after), POST to **every registered** webhook for that scope
- Sign with that subscription’s secret
- Retry with backoff on network / 5xx failures
- Do not send the secret in the request; only the signature

---

## 4. Consumer settings model (reusable)

Store per tenant (non-secret vs secret):

| Field                              | Type                 | Notes                   |
| ---------------------------------- | -------------------- | ----------------------- |
| Authentication authority URL       | https URL \| null    | Login redirect target   |
| People/roles management URL        | https URL \| null    | Pull snapshot           |
| People/roles cron                  | 5-field cron \| null | Requires URL            |
| Organization/groups management URL | https URL \| null    | Pull snapshot           |
| Organization/groups cron           | 5-field cron \| null | Requires URL            |
| Outbound tokens                    | encrypted secrets    | Bearer for pulls        |
| Webhook secrets                    | encrypted secrets    | HMAC for inbound pushes |

When a management URL is set, that domain becomes **read-only** in the consumer (no local create/update/delete for those entities; hide invites if people are externally managed).

---

## 5. Minimal build checklist for an authority service

- [ ] Authorize URL that accepts `client_id`, `redirect_uri`, `state`, `response_type`, `scope`
- [ ] After login, return JWT + `state` to `redirect_uri`
- [ ] GET people/roles snapshot endpoint (Bearer auth)
- [ ] GET organization/groups snapshot endpoint (Bearer auth)
- [ ] On CRUD for people, roles, departments/groups, org details, and memberships: POST signed webhooks to all registrations
- [ ] Mint/rotate webhook secrets; never log plaintext after display
- [ ] Publish contract documents matching the snapshot schemas
- [ ] Integration test: validate pull → apply; push with good/bad HMAC; auth round-trip for a provisioned user

---

## 6. Minimal build checklist for a consumer service

- [ ] Tenant settings UI/API for the URLs, cron, outbound tokens, webhook secret rotation
- [ ] Login redirect when auth authority URL is set; callback verifies JWT and opens a local session
- [ ] Pull + validate + apply for both entity families
- [ ] Inbound webhook routes with HMAC verification and same apply path as pull
- [ ] Cron ticker or equivalent for due pulls
- [ ] Enforce SoR read-only rules when URLs are set
- [ ] Contract GET + MCP/docs so authority authors do not reverse-engineer behavior

---

## Design principles

1. **One SoR per concern per tenant** — either local or external, not both writable.
2. **Snapshots are authoritative** — missing rows mean remove/deactivate locally.
3. **Pull and push share one schema** — avoid drift between cron and webhooks.
4. **Provision before authenticate** — auth maps to existing members only.
5. **Sign every push** — HMAC over `timestamp.body` with per-subscription secrets.
6. **Keep secrets out of preference JSON** returned to clients; encrypt at rest.

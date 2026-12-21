# White-label subdomain hosting on timetrack.artsis.org

Time Track stays one deployment for every community. CASWJ is one tenant (`caswj.timetrack.artsis.org` when its slug is `caswj`). Sister tenants and other communities launch the same way, each with its own slug, theme, and marks. They do not get a separate Vercel project, and the product is not hosted at `portal.wjarts.org` or `wjarts.org/portal`.

Platform chrome stays Time Track. Each tenant uploads its own wordmark and mark. Do not invent a CASWJ flame in the product.

Each environment is a single deployment of this codebase with its own database and environment variables. The apex host serves multi-tenant Time Track, and each launched tenant is served on its own subdomain (`{slug}.{APP_HOST}`).

Launching an tenant writes `Tenant.slug` in that environment's database from **Settings → Tenant** on the apex host. It does not require creating a separate Vercel project.

During cutover, `voluntime.artsis.org`, `voluntime.civic-arts.org`, and their tenant subdomains remain aliases of the same deployment.

## Host rules and environment variables

| Variable     | Production                              | Staging                                               | Local (default)                             |
| ------------ | --------------------------------------- | ----------------------------------------------------- | ------------------------------------------- |
| `APP_URL`    | `https://timetrack.artsis.org`          | `https://timetrack.civic-arts.dev`                    | `http://localhost:3025`                     |
| `APP_HOST`   | `timetrack.artsis.org`                  | `timetrack.civic-arts.dev`                            | unset (or `localhost` for subdomain checks) |
| `FROM_EMAIL` | `Time Track <noreply@artsis.org>`       | `Time Track (staging) <noreply@artsis.org>`           | `Time Track <noreply@artsis.org>`           |

- **Apex host**: `APP_HOST`, `www.{APP_HOST}`, `localhost`, `127.0.0.1`, or any host that is not a single DNS label under `APP_HOST` (such as `*.vercel.app` or `*.baddley.us`). Serves multi-tenant Time Track with public sign-up and the tenant switcher.
- **Tenant host**: `{slug}.{APP_HOST}` (for example, `caswj.timetrack.artsis.org` on production and `caswj.timetrack.civic-arts.dev` on staging). Tenant resolution pins Next.js pages, server actions, and API requests to that tenant.
- **Reserved labels**: `www`, `app`, `api`, `staging`, `mail`, `admin`, `static`, `blob`, `status`, `support`, `help`, `docs`. Reserving `staging` prevents any production tenant from claiming `staging.timetrack.artsis.org`.
- **Unknown tenant slug**: returns 404 Not Found.
- **Tenant host behavior**: invite-only (no public `/signup` or `POST /auth/user`), uses that tenant's theme and marks before and after login, hides the tenant switcher, and requires active membership in that tenant (even for SuperAdmins).
- **Cookies**: session cookies (`ci_access`, `ci_refresh`, `clocked-in-org`) remain host-only (`Domain` attribute is never set), isolating `timetrack.civic-arts.dev`, `*.timetrack.civic-arts.dev`, `timetrack.artsis.org`, and `*.timetrack.artsis.org`.

## DNS and Vercel domains

DNS wildcards match only a single label. Configure both environments on the single Vercel project:

### Production (`main` branch)

- `timetrack.artsis.org`
- `*.timetrack.artsis.org`
- `timetrack.civic-arts.org`
- `*.timetrack.civic-arts.org`
- Keep `voluntime.artsis.org`, `*.voluntime.artsis.org`, `voluntime.civic-arts.org`, and `*.voluntime.civic-arts.org` as redirects until traffic has moved.

### Staging (`staging` branch)

- `timetrack.civic-arts.dev`
- `*.timetrack.civic-arts.dev`
- Keep `voluntime.civic-arts.dev` as a redirect until traffic has moved.

## Email and Resend

- Verify `artsis.org` in Resend so `FROM_EMAIL` can send from `noreply@artsis.org`.
- When an tenant has a `slug`, invitation links (`https://{slug}.{APP_HOST}/accept?code=...`) and password-reset links (`https://{slug}.{APP_HOST}/forgot-password?code=...`) automatically point to the tenant's launched host. When `slug` is null, links use `APP_URL`.

## Local subdomain verification

Browsers resolve `*.localhost` to loopback automatically:

1. Set a slug (e.g. `caswj`) on an tenant from `http://localhost:3025/settings/tenant`.
2. Open `http://caswj.localhost:3025/login`.

## Production seed

CASWJ staff run the **named** workbook import on the production database (`SEED_ALLOW_REAL_NAMES=1` on that machine). Do not commit real names and do not auto-seed them from CI. Staging uses `npm run db:seed:caswj:anon`.

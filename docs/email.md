# Email

Auth, portal, admin, and Time Track send mail through Resend. Each app keeps its own templates and calls the shared `@mc/mail` package.

## Sender

| App | Vercel project | `FROM_EMAIL` |
| --- | --- | --- |
| Auth | `civic-arts-auth` | `Auth <noreply@artsis.org>` |
| Portal | `civic-arts-portal` | `Portal <noreply@artsis.org>` |
| Admin | `civic-arts-admin` | `Admin <noreply@artsis.org>` |
| Time Track | `civic-arts-timetrack` | `Time Track <noreply@artsis.org>` |

`artsis.org` is the verified Resend domain. `portal@wjarts.org` remains a contact address, not the sending identity.

## Environment

| Name | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend sending key. Secret. |
| `FROM_EMAIL` | Verified from address, including the display name. |
| `RESEND_API_URL` | Optional. Defaults to `https://api.resend.com/emails`. Tests point this at the local mail sink. |
| `EMAIL_FROM` | Accepted only as a fallback if `FROM_EMAIL` is unset. |

Locally, if the key or from address is missing, `@mc/mail` logs the message and returns. Auth still prints the sign-in code to the server log. In production, missing settings fail the send.

Do not commit `.env` files or print the API key.

## Local mail sink

Time Track HTTP and e2e tests start `apps/timetrack/tests/http/mail-sink.mjs` and set:

```
RESEND_API_URL=http://127.0.0.1:5399/emails
```

## Code

- Package: `packages/mail`
- Env reader: `packages/config/src/env.ts` (`mailEnv`, `mailFrom`)
- Auth codes: `apps/auth/lib/mail.ts`
- Portal and admin reminders: `packages/portal-core/src/reminders/send.ts`
- Time Track: `apps/timetrack/src/lib/api/mail.ts`

## Production

Set `RESEND_API_KEY` and `FROM_EMAIL` on each Vercel project above for Production. The apps read those values at runtime after the Resend mail change is deployed.

# CASWJ Portal

Operations, information, and reporting platform for the Cultural Arts Society of West Jordan. Project rules are in CLAUDE.md; requirements, decisions, and plans are in docs/.

## Run locally

```
npm install
npm run dev
```

Then open http://localhost:3000. Sample data only in development.

Reminder mail uses `RESEND_API_KEY` and `FROM_EMAIL` in `.env`. Sign-in codes are sent by the auth app. See [docs/email.md](../../docs/email.md).

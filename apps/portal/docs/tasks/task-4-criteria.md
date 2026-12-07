# Task 4: Invitation-only email code sign-in

Status: Approved 2026-11-04 (14 days, 6-digit codes, 10 minutes; email sender later). Built and committed locally (e8ad9ed). 39 database and 6 app tests pass; signed-out redirects checked locally. Not pushed. Migration 3 not applied to dev. Dashboard settings and the hand test still to do.

How criterion 2's second check works: the app has no secret key, so the server cannot look up registrations privately before sending. Instead, revoking an email blocks that sign-in account in Supabase (banned_until), and the hook refuses new accounts. Whether Supabase refuses to send a code to a blocked account must be confirmed in the dev hand test. Data access is refused either way.

Remaining setup, one step at a time:
1. Apply migration 20261104000003_signin.sql to caswj-portal-dev. (Done 2026-11-04; verified functions, triggers, and permissions.)
2. Dashboard: enable the Before User Created hook (Postgres, app.before_user_created). (Done by Dillon 2026-11-04. Verified: a code request for not.registered@example.com showed the standard message, created no account, and sent nothing.)
3. Dashboard: Email OTP expiration 600 seconds. (Done by Dillon 2026-11-04.)
4. Dashboard: Magic Link and Confirm signup email templates show {{ .Token }} instead of a link. (Done by Dillon 2026-11-04, after connecting custom SMTP: Supabase blocks template edits without it.)
5. Dillon's own person record in dev. (Approved and added 2026-11-04: Dillon Workman, executivedirector@wjarts.org, System administrator at CASWJ, is_sample false. Uses his individual address because admin@wjarts.org is a Google Group. The only real person record in dev.)
6. Push, then hand test sign-in on the Vercel deployment.

Hand test on localhost, 2026-11-04: Dillon received the code from CASWJ Portal (portal@wjarts.org), signed in, and saw Home with his name and System administrator role. Verified in dev afterward: his account linked to his person record automatically, the link is in the history, and only one sign-in account exists. Added at Dillon's request: the code field submits on its own once 6 digits are typed or pasted (hint shown under the field; Sign in button kept). Tested locally: a wrong code auto-submitted and showed the wrong-code message. Dillon signed in and out on the Vercel deployment (sign out verified). At his request: fields dim and lock and buttons grey out with "Sending your code…", "Checking your code…", "Signing in…" while the server works (verified locally); the email field uses autocomplete="username" for browser and password-manager autofill. These busy and disabled styles are proposals pending Dillon's review. Revoke hand test, first run (2026-11-04, Dillon approved revoking his own dev email): on refresh he was signed out and saw the access-ended page (criterion 6 passed). Requesting a code showed "We could not send a code right now" instead of the standard message, which would reveal that the email is registered. Cause: the block used banned_until = 'infinity', which Supabase Auth cannot read ("Database error finding user", status 500). His access was restored right after. Fixed in migration 20261104000004_finite_ban.sql (100-year block) with a test; applied to dev 2026-11-04. Enter-key fix (739d07b) also added.

Revoke hand test, second run (2026-11-04): the block was a real date (2126-11-04). Requesting a code showed the standard "If that email is registered" message (no leak). Supabase still emailed a code to the blocked account, but entering it was refused ("That code is not right or has expired") and no sign-in was recorded. Dillon's access restored and verified afterward.

Result for criterion 2: a revoked person cannot sign in or see data, and the form reveals nothing, but Supabase does still send them a code email. Stopping that email would need a server-side registration check with the secret key (on hold, see decision log). Task 4 hand testing is complete.

Source check (Supabase docs, read 2026-11-04): email one-time codes use the Magic Link template with `{{ .Token }}` and are verified with `verifyOtp` (type `email`); default code expiry is 1 hour, one request per 60 seconds per user. A "Before User Created" hook (Postgres function, Free plan) can refuse account creation by checking a table. Supabase's built-in email sender only delivers to the Supabase project's team members, about 2 messages per hour; anyone else needs a custom SMTP sender. On the Free plan sessions last until sign-out; time-limited sessions and inactivity timeouts are Pro-only. Next.js 16 protects pages in `proxy.ts` with `getClaims()`.

## Who and what

- Anyone with an active registered email can sign in with a 6-digit code sent to that email. No passwords. No self-registration.
- Every page requires sign-in except Sign in, Privacy Policy, and Terms of Use.
- After sign-in, Home shows the person's name and their active memberships. The sidebar shows who is signed in and a Sign out button.

## Acceptance criteria

1. Sign in asks for an email, then a 6-digit code. The email contains the code, not a link.
2. Only an email in allowed_emails that is not revoked can get a working sign-in. The database refuses to create a sign-in account for any other email (Before User Created hook), and the server checks again before sending a code.
3. The screen says the same thing whether or not an email is registered: "If that email is registered, we sent a code." Nobody can use the form to find out who is registered.
4. On first sign-in, the account is linked to the matching person record automatically. The link is recorded in the history.
5. A wrong or expired code shows a clear message and lets the person try again or request a new code. Request limits are enforced and explained, not silent.
6. A person whose email is revoked, or who has no active membership, sees a plain "Your access has ended or is paused. Contact CASWJ." page on their next request and is signed out. They cannot reach any data (already enforced in the database by Task 3).
7. Pages are protected on the server (`proxy.ts` with `getClaims()`), not only hidden in the interface. Signed-out requests to any protected page go to Sign in and come back to the page afterward.
8. Sign out ends the session on this device and returns to Sign in.
9. No secret key is used anywhere in the app. All data access uses the signed-in person's own session, so the Task 3 rules apply.
10. Automated tests cover the hook (registered, unregistered, revoked, and capitalization), account linking, and the access-ended path. The code-entry flow is checked by hand in the dev deployment using a Supabase team member's email.

## Decisions needed (proposed defaults in brackets)

1. How long a sign-in lasts before the person must enter a new code. Free plan sessions never expire on their own; the app can enforce a limit itself by checking when the code was entered. [Proposed: 14 days.]
2. How long a code stays valid. [Proposed: 10 minutes, down from Supabase's 1-hour default.]
3. Email sender for anyone outside the Supabase team. Supabase's built-in sender cannot reach them. This is a new service connection (for example the wjarts.org Google Workspace or a transactional email service) and is a separate approval step. Task 4 can be built and tested without it; nobody else can sign in until it is set up.
4. Your own sign-in in dev: one real person record (your name and admin@wjarts.org, System administrator) so you can test. Everything else stays fictional.

## Out of scope

Sending invitations (Task 5), custom email design, multi-factor sign-in, and the email sender connection itself.

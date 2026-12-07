# Task 5c: Onboarding link (draft)

Status: Decisions answered by Dillon 2026-11-05 (session 6). Deferred: built in the phase that approves sending email from the portal, not in Phase 1. Criteria to be rechecked against that phase before code.

## What Dillon asked for (2026-11-05)

Onboarding through the portal by a private link: the portal makes a link for one new person, it goes to their personal email, and it shows the checklist items chosen for their case. The link lasts 7 days and works as their registration link every time until then. Finishing it does not grant portal access.

## Who and what

- An administrator creates the link from the person's Onboarding section. The person must already be registered and have at least one onboarding group.
- The link opens a page that needs no sign-in. It shows the person's first name, their checklist items, and what to do for each one.
- Phase 1 sends no email (notifications are out of scope without Dillon's approval). The portal shows the link once for the administrator to copy and send from their own email. Sending from the portal is a later step with its own approval.
- Phase 1 uses sample people only.

## What the person can do on the link page (proposed)

Each item shows one of:
- Information only, with a link (for example the Google Form for Committee Member Enrollment & CASWJ Email Request, or VolunTime).
- "I have done this": the person marks it. It shows to administrators as "Marked done by the person, waiting for an administrator", and an administrator confirms it. Administrators still check items off (Task 5b rule).
- Nothing to do here (for example "Added to ops chat", which an administrator does).

Signing the code of conduct, the conflict of interest form, and background check consent are NOT done on this page in Phase 1. The page links to wherever those are signed today (decision 3).

## Acceptance criteria

1. Only administrators can create, see, or cancel a link. The full link is shown once, when created; after that the portal shows only when it was made, when it expires, and whether it was used.
2. The link is a long random code (at least 128 bits). The database stores only a fingerprint (hash) of it, never the link itself.
3. The link works for 7 days from creation, any number of times, then stops. An expired or cancelled link shows a plain message: "This link has expired. Please contact CASWJ for a new one." It never says whose link it was.
4. Creating a new link for a person cancels any earlier one.
5. The page shows only that person's first name and checklist: no email, no other people, no history, no portal navigation. It cannot be found by search engines (no-index) and is not cached.
6. A person's "I have done this" is recorded with the time and "by the person (link)". It never marks an item done by itself; an administrator confirms. Every-year items follow the Task 5b calendar-year rule once confirmed.
7. Finishing the page grants nothing: no portal access, no membership, no position.
8. Too many wrong or expired link attempts from one place are slowed down (rate limit), so codes cannot be guessed.
9. Every link created, used, cancelled, and every "I have done this" writes the person's history.
10. Adults only. The page never asks for youth names or records.
11. Automated tests cover: hash stored, not the link; expiry at 7 days; new link cancels old; another person's checklist never shown; marking by the person does not confirm; nothing granted on finish; cancelled and expired links refused.

## Out of scope

Sending email from the portal, e-signatures, background check processing, uploading documents, self-registration (the person must already be registered by an administrator), real people.

## Decisions (answered 2026-11-05)

1. The person can mark "I have done this"; an administrator confirms (as proposed).
2. Each item gets a short instruction and an optional link, written and edited by administrators on the Items and groups page. The developer drafts starting text from Dillon's item list for review.
3. Where the code of conduct, conflict of interest form, and background check consent are signed: Dillon will send the links later (input still needed).
4. The link expires 7 days to the minute after it is made.
5. The page shows the person's first name only.
6. Not in Phase 1. Build it in the phase that approves sending email from the portal.

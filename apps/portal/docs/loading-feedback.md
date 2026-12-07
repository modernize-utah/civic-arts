# Loading and feedback principles

Status: Draft, v0.1 (2026-11-05). Not yet reviewed by Dillon. Guidance for new building, not a task. Nothing here is scheduled; these get backlogged once more of the app is built (Dillon, 2026-11-05).

Companion to docs/ui-ux-principles.md. Same format: each principle has a source rule, an implementation, and notes, kept separate on purpose.

Source: Video E, "How apps fake being fast" (shared by Dillon, 2026-11-05). Six patterns. Overall rule: fake the feel, never the facts. Every status the portal shows must come from real application state.

## F1. Skeletons match the final layout

**Source rule:** Placeholders match the size and layout of the final cards or rows.

**Implementation:**
- Page title, navigation, and filters stay visible while data loads.
- Every data view renders loading, empty, error, and loaded states explicitly.
- A background refresh keeps the current data on screen with a small refresh indicator.
- Use `loading.tsx` or a Suspense boundary per data section.
- Skeleton shapes get `aria-hidden="true"`. Expose one loading message to assistive technology and put `aria-busy` on the results region.
- Missing metrics show "No data entered". A confirmed zero shows 0.

```ts
type DashboardState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; rows: T[]; refreshing: boolean };
```

**Notes:** Backlog issue #1. Use only where there is a real wait. As of 2026-11-05 Home loads instantly (it reads only `getAccess()`, already loaded by the layout). People and Person are the first candidates.

## F2. Progress reflects real work

**Source rule:** Show real progress, not a timer.

**Implementation:**
- Percentage only when it can be measured.
- Stage label ("Checking rows") when the current step is known. Label counts by stage, for example "120 of 340 rows checked".
- Generic "Importing…" with an indeterminate indicator when the server returns only a final response.
- Show completion only after the server confirms it, then a summary of added and rejected rows.

```ts
type ImportProgress =
  | { status: "queued" }
  | { status: "running"; stage: "validating" | "saving"; processed?: number; total?: number }
  | { status: "complete"; imported: number; rejected: number }
  | { status: "failed"; message: string };
```

**Notes:** Task 6 (sample contact import) has no job system and its criteria are not yet approved. Add job infrastructure only if a test with a synthetic file at the size limit shows a real wait. Retries must not create duplicates; the `import_batches_no_duplicate_file` index already blocks re-importing the same file except after a failure. Commit is all-or-nothing, so there is no meaningful partial count while saving. Use synthetic (example.com) data in examples and tests.

## F3. Optimistic updates for reversible, low-risk actions only

**Source rule:** Update the screen immediately; fix it up if the server disagrees.

**Implementation:**
- Change the screen at once, using `useOptimistic` or the existing mutation path.
- On success, reconcile with the server's answer. On failure, restore the previous value and show a message.
- Block a second change to the same item while the first is pending.
- Never for submit, approve, or finalize. Those use idle → submitting → submitted, with a separate error state that keeps the person's input and guards against duplicate submission on retry.

**Notes:** Candidate: onboarding checklist mark done / undo (`app/(portal)/onboarding/actions.ts`). These actions currently redirect, and they record who and when, so attribution must still be correct after an optimistic change.

## F4. Progressive images

**Source rule:** Show a lightweight preview first, then the full image.

**Implementation:**
- Reserve space with width and height or aspect ratio.
- Show the thumbnail first, then swap to the full image once it loads.
- Lazy-load offscreen images.
- If the full image fails, keep the preview and offer a retry.

**Notes:** No images in Phase 1.

## F5. Background uploads for drafts

**Source rule:** Start uploading when the file is chosen; let the person keep filling in the form.

**Implementation:**
- Tie each upload to an authorized draft.
- On final submit, the server checks that the upload belongs to that draft and has finished.
- Handle replacement, cancellation, and retry. Expire abandoned draft uploads.

**Notes:** Needs Supabase Storage. Later phase only. Uploading never means approval to publish (handoff §14).

## F6. Smooth, but honest

**Source rule:** A bar that speeds up near the end, and a search that shows how much work is happening.

**Implementation:**
- Animate between real updates using the motion tokens in `app/globals.css`, and keep the reduced-motion rule.
- Never show a bar that crawls or jumps without real progress behind it.

## Open, for the backlog pass

- Who waits, and on what device and connection (office desktop or volunteer phone)?
- How we'll know a change helped. Suggested: a named reviewer confirms there is never a blank or frozen-looking screen, plus a before/after recording on a slow connection (Chrome "Slow 4G").
- No analytics exist in the portal; adding any needs its own approval.

## Status in the portal

| Principle | Status (2026-11-05) |
| --- | --- |
| F1 skeletons | Built 0.25.0 (Style batch 2) on People and Person; Step 9 (0.29.0, issue #48): own shapes on 15 main data pages and each Reporting zone, the general skeleton on every other signed-in page. Every signed-in page has its own loading.tsx, so a parent skeleton never replaces a page's own shapes on a reload (Dillon 2026-11-16). No minimum time; still with reduced motion. Public pages and the fishbone tool have none |
| F2 real progress | Not applicable until Task 6 is approved |
| F3 optimistic / submit states | Partly: `SubmitButton` shows a pending label via `useFormStatus`; `EmailInput` sets `aria-busy` |
| F4 progressive images | Not applicable (no images) |
| F5 background uploads | Not applicable (no storage) |
| F6 honest motion | Motion tokens and reduced-motion rule in place |

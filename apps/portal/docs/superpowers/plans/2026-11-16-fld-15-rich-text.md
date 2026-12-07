# FLD-15 Rich Text Answer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every written check-in and annual report answer gets the FLD-15 editor, stored as an allow-listed JSON document with a database-made plain-text copy.

**Architecture:** One shared TypeScript module (`lib/annual/rich-text.ts`) cleans documents, makes the plain text and the compare key; the server actions clean before calling the database; one migration adds four `jsonb` columns, a validating plain-text function, and the changed save and snapshot functions. The editor is a client component loaded only on the two report pages; read views draw the document with React (screen) and `@react-pdf/renderer` (PDF).

**Tech Stack:** Next.js 16, React 19, Supabase Postgres (PGlite in tests), Tiptap 3.32.2 (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, pinned exact; released 2026-10-30, more than two weeks old).

**Spec:** docs/tasks/task-fld-15-rich-text-criteria.md (approved at Checkpoint 1, 2026-11-16).

## Global Constraints

- Allowed blocks: `doc`, `paragraph` (attr `indent` 0 to 3 only), `bulletList`, `orderedList`, `listItem`, `hardBreak`, `text`. Allowed marks: `bold`, `italic`, `underline`, `link` (attr `href` only; `https://`, `http://`, `mailto:`; at most 2,048 characters). Lists at most 3 deep. Document at most 30,000 bytes.
- New refusal `bad_format`: "Not saved. The formatting could not be read. Your typing is kept."
- Plain text limit 3,000 characters, counted on the database-made copy; `answer_too_long` as today.
- No `dangerouslySetInnerHTML`, no HTML strings. Every color from app/tokens.css. Reduced-motion rule kept.
- Only new `.rte` rules in app/globals.css (Step 11 edits the same file).
- Permissions unchanged: same functions, same RLS, no new table.

## Plain-text format (TS and SQL must match)

- Blocks joined by `\n`. A paragraph is its text; `hardBreak` is `\n`.
- A list at depth d (1 to 3): each item's first line is `"  ".repeat(d-1)` + `"• "` (bullet) or `"N. "` (ordered, N from 1) + text; the item's further lines are `"  ".repeat(d)` + text; nested lists render at depth d+1.
- Whole result trimmed of spaces, tabs and newlines at both ends; empty becomes null (no answer).

## Review Focus

1. An old answer with no document opens in the editor: it must not autosave by itself (compare key of `textToDoc(text)` equals the saved base).
2. Tiptap adds attrs (`indent: 0`, link `target`/`rel`/`class`, ordered list `start`/`type`): the compare key and the cleaner must drop them, so loading never looks "changed".
3. An empty editor (one empty paragraph) is "no answer": doc and text both null, and the "filled" signal stays off.
4. A restored browser draft from before this change has `text` but no `doc`: it restores as paragraphs.
5. Pasting rich HTML brings only plain text (A.8).

---

### Task 1: The shared cleaner, plain text and compare key (TDD)

**Files:** Create `lib/annual/rich-text.ts`; Test `tests/app/rich-text.test.ts`.

**Interfaces (Produces):**
- `type RichMark`, `type RichNode`, `type RichDoc = { type: "doc"; content: RichNode[] }`
- `cleanDoc(input: unknown): RichDoc | null` — rebuilds from allowed parts; unknown nodes keep their text (unknown block → paragraph; unknown inline → text); bad links drop the mark, keep the text; lists deeper than 3 are lifted to paragraphs inside the level-3 item; marks in fixed order bold, italic, underline, link; adjacent text with equal marks merged; `indent: 0` omitted; returns null when the result has no text, or when `JSON.stringify` exceeds 30,000 bytes.
- `docToText(doc: RichDoc | null): string` — the format above ("" for null).
- `textToDoc(text: string | null | undefined): RichDoc | null` — one paragraph per line.
- `docKey(doc: unknown): string` — `""` when `cleanDoc` is null, else `JSON.stringify(cleanDoc(doc))`.
- `wordCount(text: string): number`
- `safeHref(raw: string): string | null` — adds `https://` when no scheme; null unless https/http/mailto and ≤ 2,048.
- `RICH_LIMITS = { depth: 3, indent: 3, bytes: 30000, href: 2048 }`

- [ ] Step 1: tests — kept parts round-trip; `script`/`image`/`table` keep text; `javascript:` link dropped; `data:` dropped; 4-level list lifted; 30,001-byte doc → null; Tiptap attrs ignored by `docKey`; `docKey(textToDoc("a\nb")) === docKey(cleaned editor JSON for the same)`; plain text for nested bullets and numbers matches the format; empty paragraph doc → null and `""`; `safeHref("example.org") === "https://example.org"`; `wordCount("one  two\nthree") === 3`.
- [ ] Step 2: `node --test tests/app/rich-text.test.ts` fails (module missing).
- [ ] Step 3: implement.
- [ ] Step 4: tests pass. Commit.

### Task 2: Form, parse and server actions

**Files:** Modify `lib/annual/format.ts` (AnswerValue/AnswerForm gain `doc`, `toForm`, `formKey`, `parseAnswer`, `ANSWER_PROBLEMS.bad_format`), `app/(portal)/checkins/actions.ts`, `app/(portal)/annual/actions.ts`; Test `tests/app/annual.test.ts`.

- `toForm("text", v)` sets `doc = v.doc ?? textToDoc(v.text)`; `formKey("text", f) = docKey(f.doc)`; `parseAnswer("text", f)` returns `{ text: docToText(doc) || null, doc }` and refuses over 3,000 plain characters.
- Actions: `saveCheckinAnswer` sends `p_doc: cleanDoc(value.doc)`; `saveAnnualAnswer` adds `payload.doc`; both return `doc` from `body_doc` / `doc`, and the conflict reads `body_doc` / `text_doc`.
- [ ] Tests for the four format functions with docs (incl. Review Focus 1 to 3), then implement, then commit.

### Task 3: Migration `20261116000007_rich_text_answers.sql` (supabase-postgres-best-practices)

- Four nullable `jsonb` columns (B.1), no backfill, no index (never filtered on).
- `app.rich_inline(jsonb) returns text`, `app.rich_lines(jsonb, int) returns text[]`, `app.rich_text_plain(jsonb) returns text` (immutable, `search_path = ''`, raise `bad_format` P0001 on anything outside B.2). Revoked from public, anon, authenticated.
- `save_checkin_answer`: drop the 6-argument version, create with `p_doc jsonb default null` (old callers keep working, B.5); same grants.
- `save_report_answer`: same signature; reads `p_value -> 'doc'` for text answers.
- Both store the doc in the answer and the history row and return it.
- `app.build_snapshot`: answers gain `'doc', a.text_doc`.
- Test `tests/db/rich-text.test.mjs`: as WJS leader save formatted check-in and annual answers (body/text_value equal `docToText` of the same fixture, history has doc); WJYT leader refused for WJS; board and staff refused; crafted `script`, `image`, `javascript:` link, 4 levels, 30,001 bytes → `bad_format`; 3,001 plain chars → `answer_too_long`; no doc → as today; snapshot carries `doc`.
- [ ] Write test, run (fails), write migration, run `npm run test:db` (all pass), commit.

### Task 4: Editor component and AnswerField

**Files:** Create `components/RichTextEditor.tsx` (client; Tiptap StarterKit with heading, code, codeBlock, blockquote, strike, horizontalRule disabled; Link with `openOnClick: false, autolink: false`, `isAllowedUri` → `safeHref`; a small `Indent` extension adding `indent` to paragraphs with commands; key rules A.5 to A.7; paste as plain text via `editorProps.handlePaste`/`clipboardTextParser`; toolbar `role="toolbar"` with roving tabindex; inline link row). Modify `components/AnswerField.tsx` to use it through `next/dynamic` (A.13) with word count and character line; read-only shows `RichText`. Add `.rte` rules in `app/globals.css` using tokens.

- [ ] Build, typecheck, commit.

### Task 5: Formatted read views

**Files:** Create `components/RichText.tsx` (`RichText({ doc, text })`: React elements, links `rel="noopener noreferrer"`, falls back to plain text). Modify `components/ReportView.tsx`, `lib/annual/report-data.ts` (`SnapAnswer.doc`, load `text_doc`), `app/(portal)/annual/(report)/page.tsx`, `app/(portal)/checkins/page.tsx` (select doc columns), `lib/annual/final-pdf.tsx` (rich answer with Helvetica faces: Helvetica-Bold, Helvetica-Oblique, Helvetica-BoldOblique are built into PDF, so no font file is needed).

- [ ] Build, commit.

### Task 6: Checks and checkpoints

- Checkpoint 2 (dev dry run and apply), SQL checks as sample people, Playwright at 320, 390 and 1400px, PDF on dev, /code-review, docs, Checkpoint 3 question.

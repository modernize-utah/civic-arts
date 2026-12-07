# Task: FLD-15 rich text answer (Step 12, issue #50)

Status: Approved by Dillon at Checkpoint 1, 2026-11-16 (question window). Not built.

Split out of Style batch 4 (Step 10, #38) at its Checkpoint 1 on 2026-11-16 because it needs server-side cleaning and a storage decision. Runs alongside Step 11, Style batch 5 (dark theme, #39), which Dillon asked for by name on 2026-11-16.

**Database change: yes. Checkpoint 2 applies** (four new columns, two changed save functions, one changed snapshot function).
**New package: yes.** Tiptap (MIT, free), chosen by Dillon because the approved FLD-15 list behavior needs a real editor (see Decisions).

## Scope decided by Dillon (2026-11-16, question window)

1. Fields: every written answer in the monthly check-in and the annual report, through the shared `AnswerField`. Number, entries (the "First, Second, Third" boxes) and venue answers stay as they are.
2. Formatting: the full set approved for FLD-15 on 2026-11-11 (docs/design-system.md), including the Tab and Backspace list rules.
3. Editor: add Tiptap rather than hand-building one.
4. Storage: a structured document (JSON) in a new `jsonb` column, checked on the server and in the database against a short list of allowed parts. A plain-text copy stays in the existing column.

## What exists today (read 2026-11-16, main 26db7e0)

- Written answers are plain text: `checkin_answers.body` and `report_answers.text_value`, each `<= 3000` characters, with history in `checkin_answer_history.body` and `report_answer_history.text_value`.
- Saves go through `public.save_checkin_answer` and `public.save_report_answer` (row version check, history row, attribution). The browser calls them from `app/(portal)/checkins/actions.ts` and `app/(portal)/annual/actions.ts`.
- `components/AnswerField.tsx` edits, autosaves (1.2 s after typing stops and on leaving the box), keeps unsaved typing in the browser, handles "Keep theirs" / "Use mine", shows read-only answers and the History list.
- Read views: `components/ReportView.tsx` (annual report and board review), the frozen final report built by `app.build_snapshot` (`20261111000001_review_board_final.sql`), and the PDF in `lib/annual/final-pdf.tsx` (`@react-pdf/renderer`).
- No editor and no HTML sanitizer in `package.json`.

## Part A: the editor (FLD-15, class `.rte`)

A.1 Every `type === "text"` answer that can be edited shows the FLD-15 editor in place of the textarea: a toolbar and an editable area, with the label, prompt and hint as today (the check-in story hint "Do not name youth participants." stays).
A.2 Toolbar, in this order: Bold, Italic, Underline, Bulleted list, Numbered list, Decrease indent, Increase indent, Link, Clear formatting. Buttons are at least 44px, with a visible name for screen readers and `aria-pressed` on the toggles; pressed buttons show navy. The toolbar is `role="toolbar"`: Tab enters it once, arrow keys move along it, Home and End go to the ends.
A.3 Ctrl+B, Ctrl+I and Ctrl+U (Cmd on Mac) work as the buttons do.
A.4 Link: the Link button opens an inline row under the toolbar (not a pop-up) with an address box and Add and Remove buttons; Escape closes it and returns focus to the text. Only `https://`, `http://` and `mailto:` addresses are accepted; anything else shows a problem line (FLD-08) and is not added. A typed address with no scheme gets `https://`.
A.5 Lists: up to three levels. Bullets are disc, circle, square; numbers are 1, a, i. In a list, Tab and Shift+Tab change the level. Decided 2026-11-17 (Dillon, after the hand check of 0.31.1): Tab on the first bullet of a list moves that bullet a level in, as in Google Docs, even with no bullet above it (stored as an item with an empty first line followed by the list, which shows no bullet, no number and no line of its own; the next item at the outer level keeps number 1). Shift+Tab moves it back out with no empty bullet left behind; Shift+Tab on the first item of a list indented in 0.31.1 steps that list back out. Typing "- " or "* " starts a bulleted list and "1. " a numbered list. Outside a list, at the third level, or when nothing can move, Tab moves focus on as usual, so keyboard users are never trapped.
A.6 Paragraph indent: Decrease and Increase indent move a paragraph in 28px steps, three at most.
A.7 Shift+Tab on a top-level bullet turns it back into a paragraph. Backspace at the start of a bullet or number removes the marker and ends the list there: the text becomes a paragraph in the same place, keeping its indent, and the items after it stay a list. An empty new bullet plus Backspace leaves the list for a blank paragraph. Decided 2026-11-17 (Dillon): Enter on an empty bullet at any level ends the list in one press (a plain line, no empty bullet left). Backspace at the start of a first bullet that Tab moved in steps it back out a level. Decided 2026-11-17 (Dillon): Backspace at the start of a paragraph right after a list joins its text onto the end of the list's last line, as in a word processor, so removing a bullet takes two presses (marker, then join) and never puts the text back into the list.
A.8 Decided 2026-11-17 (Dillon, after a paste test during the build): pasted formatting comes through only as the allowed parts (bold, italic, underline, links with https, http or mailto, bulleted and numbered lists up to three levels), cleaned by the same allow-list. Fonts, colors, highlight, headings, quotes, images and other marks drop; a table comes in as one line per row; nothing in the pasted HTML runs or loads. Text with no formatting (from a text editor or email) comes in with line breaks as paragraphs. Word's own lists still arrive as text lines.
A.9 Below the editor: a word count ("212 words") and the autosave line as today. The "N of 3,000 characters" line still appears near the limit, counted on the plain text (see B.4).
A.10 Autosave, unsaved-typing recovery, "Keep theirs" / "Use mine", Retry, the leave-page warning and the "answer filled" signal for Submit work exactly as today. Autosave never submits.
A.11 Read-only answers (submitted, locked section, view-as, board readers) show the formatted answer with no toolbar.
A.12 Uses the existing tokens (app/tokens.css) for every color, so Step 11's dark theme can restyle it; motion follows the reduced-motion rule.
A.13 The editor code loads only on the check-in and annual report pages, not on every page.

## Part B: storage and server-side cleaning (database change)

B.1 New nullable `jsonb` columns: `checkin_answers.body_doc`, `checkin_answer_history.body_doc`, `report_answers.text_doc`, `report_answer_history.text_doc`. Existing answers keep `null` and show as plain text, as today. No backfill.
B.2 The allowed parts (nothing else is stored):
- Blocks: `doc`, `paragraph` (one attribute, `indent` 0 to 3), `bulletList`, `orderedList` (a top-level list may carry one attribute, `indent` 0 to 3, migration 20261117000001, made by 0.31.1 only; the plain copy ignores it. A list item whose first line is empty and followed by a list has no line of its own and takes no number in the plain copy, migration 20261117000002), `listItem`, `hardBreak`, `text`.
- Marks: `bold`, `italic`, `underline`, `link` (one attribute, `href`, `https://`, `http://` or `mailto:`, at most 2,048 characters).
- Lists nested at most three deep. Whole document at most 30,000 bytes.
B.3 Two layers of cleaning:
- The server action (TypeScript, shared `lib/annual/rich-text.ts`) rebuilds the document from the allowed parts only, dropping anything else but keeping its text, before calling the database.
- `save_checkin_answer` and `save_report_answer` check the document again and refuse anything outside B.2 (new refusal `bad_format`: "Not saved. The formatting could not be read. Your typing is kept.").
B.4 The database makes the plain-text copy itself from the document (paragraphs on their own lines, list items starting with "• " or "1."), stores it in `body` / `text_value`, and applies the existing 3,000-character limit to it. The browser's plain text is never trusted. Emails, the "filled" check, history summaries and anything else that reads the old column keep working.
B.5 A save with no document (old callers, number answers) works exactly as today.
B.6 History rows store the document too, so attribution and version history keep the formatting.
B.7 `app.build_snapshot` adds the document to each answer in new finalized snapshots. Snapshots finalized before this change are not touched; they show as plain text.
B.8 Permissions are unchanged: the same functions, the same row-level security, the same cross-AO checks. No new table.

## Part C: showing formatted answers

C.1 Formatted answers are drawn with React from the document (no `dangerouslySetInnerHTML`, no HTML string anywhere), so text is always escaped. Links open in the same tab with `rel="noopener noreferrer"` and use the approved link style (deep teal, underlined).
C.2 Where: `AnswerField` read-only view, `ReportView` (annual report, board review), the finalized report view, and the PDF.
C.3 PDF: bold, italic, underline, lists (three levels with their markers), indents and links. If the PDF font has no italic or bold-italic face today, the build adds the matching official font file or says so in the checkpoint report.
C.4 Kept as plain text on purpose: the History list, the "Changed by … to: …" conflict line, and old answers with no document.

## Decisions

Dillon (2026-11-16, question window): the four in "Scope decided by Dillon".

Claude's calls, for Dillon to check:
- Packages: `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` (which includes underline, link and list keys in current Tiptap), plus one small extension written here for paragraph indent. No Tiptap Pro or paid extension. Exact versions go in the build report.
- The database, not the browser or the server action, makes the plain-text copy (B.4), so the 3,000 limit and emails can't be fooled.
- Word count always shown; the character line kept only near the limit, because the limit is still in characters.
- History and conflict lines stay plain text to keep them short (C.4).
- Smaller option, as docs/simplicity-principles.md asks: Dillon chose the full set and Tiptap over a smaller hand-built set on 2026-11-16, so it is not offered again.

## What could go wrong

- Unsafe content stored or shown (a script or a `javascript:` link): prevented by the allowlist in two layers (B.3) and React drawing (C.1). Checked with crafted saves straight to the database.
- Plain-text copy out of step with the document: the database makes it (B.4), so they can't differ.
- Old answers or old finalized snapshots show badly: they have no document and fall back to today's plain text (B.1, B.7). Checked on dev data.
- Tiptap's own list keys differ from the approved Backspace and Tab rules (A.5 to A.7): each rule has its own scripted check; where Tiptap differs, the build adds a small key handler.
- Page weight: Tiptap adds roughly 100 to 150 KB to the two report pages only (A.13). The build report gives the measured size.
- Autosave or conflict handling breaks because the answer is now a document: compared as normalized JSON, with the same tests as today plus rich ones.
- Overlap with Step 11 (dark theme): both touch app/globals.css. Only new `.rte` rules are added here, using tokens; whichever step merges second rebases.
- PDF lacks italic or bold fonts (C.3): checked by making a PDF on dev.
- Screen readers: the editor is a labeled multi-line text box and the toolbar announces pressed states. Checked with Chrome's accessibility tree; Dillon checks VoiceOver by hand.

## How it will be checked, and as which roles

- Unit tests: the TypeScript cleaner (allowed parts kept, others dropped, links with other schemes dropped, depth and size limits), plain-text conversion, normalized compare for autosave.
- Database (dev, after the Checkpoint 2 apply), as sample people in SQL:
  - AO member saves a formatted answer for their own AO in a check-in and in the annual report; the plain-text copy and history row are right.
  - The same member is refused for another AO; a board reader and CASWJ staff (read-only) are refused saves and can read.
  - Crafted documents are refused with `bad_format`: an unknown block type (such as `script` or `image`), a `javascript:` link, four list levels, 30,001 bytes; plain text over 3,000 characters is refused with `answer_too_long`.
  - A save with no document behaves as today.
  - A new finalized snapshot carries the document; an old one is unchanged.
- Playwright on dev as administrator (scripted), at 320px, 390px and 1400px: every toolbar button, the keyboard shortcuts, toolbar arrow keys, link row (good and bad addresses, Escape), the three list levels and markers, Tab and Shift+Tab in and out of lists, every Backspace rule in A.7, plain-text paste of formatted content, 44px targets, focus rings, reduced motion, autosave and reload, "Keep theirs" / "Use mine" with two tabs, read-only view, ReportView and the PDF.
- Non-administrator views (AO member editing, board reader read-only) are checked in the database as sample people, as above, because their sign-in needs a code. The report says so.
- /code-review on the diff and the supabase-postgres-best-practices skill on the migration before Checkpoint 3.
- Dillon by hand on the dev preview: type a formatted check-in answer, use lists with Tab and Backspace, add a link, reload, and open the annual report PDF; one try with VoiceOver.

## After shipping

- Release row for the new version on the Releases page (dev; production per issue #49).
- Production migration applied with Dillon's approval at Checkpoint 3, as for earlier migrations.
- Docs: docs/design-system.md (FLD-15 "in code"), docs/data-dictionary.md (four columns, `bad_format`), docs/decision-log.md, docs/style-guide-audit.md row, docs/session-handoff.md, docs/progress.md.
- Style Guide page: FLD-15 note says "in the portal".
- Help guides: offer Dillon updates at Checkpoint 3 for the check-in and annual report sections of the AO members guide.
- Progress page republished from docs/progress.md.
- Issue #50 closed with the commit.

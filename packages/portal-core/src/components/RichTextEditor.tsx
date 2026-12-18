"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { EditorContent, Extension, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { ListItem } from "@tiptap/extension-list";
import { joinTextblockBackward, lift } from "@tiptap/pm/commands";
import { DOMParser as SchemaParser, Slice, type Node as PMNode } from "@tiptap/pm/model";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { Plugin, TextSelection, type EditorState } from "@tiptap/pm/state";
import { Mapping, ReplaceAroundStep } from "@tiptap/pm/transform";
import { Bold, IndentDecrease, IndentIncrease, Italic, Link, List, ListOrdered, RemoveFormatting, Underline } from "lucide-react";
import { buttonVariants } from "@mc/ui";
import { cleanDoc, docKey, RICH_LIMITS, safeHref, type RichDoc } from "../annual/rich-text";
import { inputClass, rteAreaClass, rteBodyClass, rteBtnClass, rteClass, rteFootClass, rteInvalidClass, rteLinkClass, rteLinkProblemClass, rtePlaceholderClass, rteSepClass, rteToolbarClass } from "@mc/portal-core/ui-classes";

// Step 12: the FLD-15 rich text answer (.rte, approved 2026-11-11; docs/design-system.md). Loaded only by
// AnswerField through next/dynamic, so Tiptap reaches the check-in and annual report pages alone (A.13).
// The document it hands back is cleaned again by the server action and checked by the database.

// How many lists the cursor is inside (0 outside a list).
function listDepth(state: EditorState): number {
  const $from = state.selection.$from;
  let n = 0;
  for (let d = $from.depth; d > 0; d--) if (["bulletList", "orderedList"].includes($from.node(d).type.name)) n++;
  return n;
}

const isList = (n: PMNode | null | undefined) => Boolean(n && (n.type.name === "bulletList" || n.type.name === "orderedList"));

// A lead item: an empty first line with a list right after it (isLeadItem in lib/annual/rich-text.ts). Tab on a
// first bullet makes one, as in Google Docs (Dillon, 2026-11-17), so the bullet moves a level in with nothing
// above it. It shows no bullet, no number and no line while the cursor is not on that line.
const isLead = (n: PMNode) => n.type.name === "listItem" && n.childCount > 1 && n.firstChild!.content.size === 0 && isList(n.child(1));

// How many list levels an item holds below itself (0 when it has no sub-list).
function levelsBelow(n: PMNode): number {
  let most = 0;
  n.forEach((c) => { if (isList(c)) c.forEach((i) => { most = Math.max(most, 1 + levelsBelow(i)); }); });
  return most;
}

// Paragraph indent, 28px steps, three at most (A.6). A top-level list may carry the same indent (0.31.1); the
// editor no longer makes one, but Shift+Tab still steps an indented list back out.
const Indent = Extension.create({
  name: "rteIndent",
  addGlobalAttributes() {
    return [{
      types: ["paragraph", "bulletList", "orderedList"],
      attributes: {
        indent: {
          default: 0,
          parseHTML: (el) => Math.min(Number(el.getAttribute("data-indent")) || 0, RICH_LIMITS.indent),
          renderHTML: (a) => (a.indent ? { "data-indent": a.indent } : {}),
        },
      },
    }];
  },
  addProseMirrorPlugins() {
    return [new Plugin({
      // Only wrapping and lifting steps (lists made, items moved a level) can need these fixes, so typing and
      // loading an answer (setContent) skip the walk.
      appendTransaction: (trs, old, state) => {
        if (!trs.some((t) => t.steps.some((s) => s instanceof ReplaceAroundStep))) return null;
        const tr = state.tr;
        // A paragraph that becomes a list item drops its indent: list text is never indented in its bullet.
        state.doc.descendants((node, pos, parent) => {
          if (node.type.name === "paragraph" && parent?.type.name === "listItem" && node.attrs.indent) {
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: 0 });
          }
        });
        // A lead item whose list moved away (Shift+Tab, Enter or Backspace on its only bullet) would be left as
        // an empty bullet: it goes, and so does its list if it was the only item.
        const mapping = new Mapping();
        trs.forEach((t) => mapping.appendMapping(t.mapping));
        const gone: [number, number][] = [];
        old.doc.descendants((node, pos) => {
          if (!isLead(node)) return;
          const at = mapping.mapResult(pos, 1);
          if (at.deleted) return;
          const $at = state.doc.resolve(at.pos);
          const now = $at.nodeAfter;
          if (!now || now.type.name !== "listItem" || now.childCount !== 1 || now.firstChild!.content.size !== 0) return;
          const list = $at.parent;
          if (list.childCount === 1 && $at.depth >= 1) gone.push([$at.before(), $at.after()]);
          else gone.push([at.pos, at.pos + now.nodeSize]);
        });
        for (const [from, to] of gone.sort((a, b) => b[0] - a[0])) {
          if (state.selection.from >= from && state.selection.from <= to) continue;
          tr.delete(tr.mapping.map(from), tr.mapping.map(to));
        }
        return tr.docChanged ? tr : null;
      },
      props: {
        decorations: (state) => {
          const marks: Decoration[] = [];
          const at = state.selection.from;
          state.doc.descendants((node, pos) => {
            if (!isLead(node)) return;
            const lineEnd = pos + 1 + node.firstChild!.nodeSize;
            if (at > pos && at < lineEnd) return;
            marks.push(Decoration.node(pos, pos + node.nodeSize, { class: "rte-lead" }));
          });
          return DecorationSet.create(state.doc, marks);
        },
      },
    })];
  },
});

function indentParagraph(editor: Editor, step: 1 | -1) {
  const cur = Number(editor.getAttributes("paragraph").indent) || 0;
  const next = Math.max(0, Math.min(RICH_LIMITS.indent, cur + step));
  if (next !== cur) editor.chain().focus().updateAttributes("paragraph", { indent: next }).run();
}

// The list item the cursor is in, and its depth in the document (null outside a list).
function currentItem(state: EditorState): { item: PMNode; depth: number } | null {
  const $from = state.selection.$from;
  for (let d = $from.depth; d > 0; d--) if ($from.node(d).type.name === "listItem") return { item: $from.node(d), depth: d };
  return null;
}

// Tab on a first bullet, which has no bullet above to move under: it moves a level in inside a new lead item,
// as in Google Docs. False when the result would pass three levels.
function nestFirstItem(editor: Editor): boolean {
  const { state } = editor;
  const found = currentItem(state);
  if (!found) return false;
  const { item, depth } = found;
  const $from = state.selection.$from;
  if ($from.index(depth - 1) !== 0 || listDepth(state) + 1 + levelsBelow(item) > RICH_LIMITS.depth) return false;
  const { listItem, paragraph } = state.schema.nodes;
  const list = $from.node(depth - 1);
  const start = $from.before(depth);
  const lead = listItem.create(null, [paragraph.create(), list.type.create(null, item)]);
  // The item moves 4 positions on: the lead item's start, its empty line (2) and the new list's start.
  const tr = state.tr.replaceWith(start, start + item.nodeSize, lead);
  tr.setSelection(TextSelection.create(tr.doc, state.selection.from + 4, state.selection.to + 4));
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

// Tab in a list: an item moves under the one above, or a first bullet moves a level in; three levels at most.
function tabInList(editor: Editor): boolean {
  const d = listDepth(editor.state);
  if (d === 0 || d >= RICH_LIMITS.depth) return false;
  // Never past three levels, counting the levels the item already holds below it.
  const found = currentItem(editor.state);
  if (found && d + 1 + levelsBelow(found.item) > RICH_LIMITS.depth) return false;
  return editor.commands.sinkListItem("listItem") || nestFirstItem(editor);
}

// Shift+Tab on the first item of an indented top-level list (0.31.1) steps the list back out.
function outdentWholeList(editor: Editor): boolean {
  const { state } = editor;
  const $from = state.selection.$from;
  if (listDepth(state) !== 1 || $from.depth < 3 || $from.index(1) !== 0) return false;
  const list = $from.node(1);
  const cur = Number(list.attrs.indent) || 0;
  if (cur === 0) return false;
  editor.view.dispatch(state.tr.setNodeMarkup($from.before(1), undefined, { ...list.attrs, indent: cur - 1 }));
  return true;
}

// Shift+Tab in a list: the item moves a level out; at the top level it becomes a paragraph.
function shiftTabInList(editor: Editor): boolean {
  if (listDepth(editor.state) === 0) return false;
  return outdentWholeList(editor) || editor.commands.liftListItem("listItem");
}

// List items keep Enter but not Tiptap's Tab keys: ListRules below owns Tab, so when it does not handle Tab
// nothing else does and focus moves on. Enter on an empty bullet at any level ends the list in one press
// (Dillon, 2026-11-17); otherwise Enter makes a new bullet.
const RteListItem = ListItem.extend({
  addKeyboardShortcuts() {
    return {
      Enter: () => {
        const { state } = this.editor;
        const { $from, empty } = state.selection;
        const found = currentItem(state);
        if (empty && found && found.item.childCount === 1 && $from.parent.content.size === 0) {
          const chain = this.editor.chain();
          for (let d = listDepth(state); d > 0; d--) chain.liftListItem(this.name);
          // Handled even if a lift could not run, so Enter never also splits the line.
          chain.run();
          return true;
        }
        return this.editor.commands.splitListItem(this.name);
      },
    };
  },
});

// The approved list keys (A.5, A.7). Runs before Tiptap's own list keys.
const ListRules = Extension.create({
  name: "rteListRules",
  priority: 1000,
  addKeyboardShortcuts() {
    return {
      // Outside a list, at the third level, or when nothing can move, Tab is not handled, so focus moves on
      // and no one is ever trapped.
      Tab: ({ editor }) => tabInList(editor),
      "Shift-Tab": ({ editor }) => shiftTabInList(editor),
      Backspace: ({ editor }) => {
        const { state, view } = editor;
        const { $from, empty } = state.selection;
        if (!empty || $from.parentOffset !== 0 || $from.parent.type.name !== "paragraph") return false;
        if ($from.depth >= 2 && $from.node(-1).type.name === "listItem" && $from.index(-1) === 0) {
          // The first bullet under a lead item steps back out a level first (the bullet it came from).
          if ($from.depth >= 4 && $from.index(-2) === 0 && isLead($from.node(-3))) return editor.commands.liftListItem("listItem");
          // At the start of an item: the marker goes, the text stays where it is as a paragraph, and the items
          // after it stay a list. An empty new item leaves the list for a blank paragraph.
          return lift(state, view.dispatch) || editor.commands.liftListItem("listItem");
        }
        // Right after a list: the text joins the end of the list's last line, as in a word processor, instead
        // of going back into the list as a new item (Dillon's hand check, 2026-11-17).
        const index = $from.index(-1);
        const before = index > 0 ? $from.node(-1).child(index - 1) : null;
        // Handled even if no join is possible, so the default never pulls the text back into the list.
        if (isList(before)) {
          joinTextblockBackward(state, view.dispatch);
          return true;
        }
        return false;
      },
    };
  },
});

// Paste (A.8, decided 2026-11-17 by Dillon): formatting from another document comes through only as the
// allowed parts (bold, italic, underline, safe links, lists up to three levels); fonts, colors, headings,
// tables and images drop. The HTML is read in an inert document, so nothing in it runs or loads.
function pasteFormatted(view: EditorView, html: string): boolean {
  const page = new window.DOMParser().parseFromString(html, "text/html");
  // Google Docs puts a sub-list beside its item instead of inside it; move it into the item before it.
  page.body.querySelectorAll("ul > ul, ul > ol, ol > ul, ol > ol").forEach((list) => {
    const before = list.previousElementSibling;
    if (before?.tagName === "LI") before.appendChild(list);
  });
  // Tables are not kept: each row becomes a line, with its cells spaced apart.
  page.body.querySelectorAll("table").forEach((table) => {
    const rows = [...table.querySelectorAll("tr")].map((tr) => {
      const p = page.createElement("p");
      p.textContent = [...tr.querySelectorAll("th, td")].map((c) => c.textContent?.trim()).filter(Boolean).join("   ");
      return p;
    });
    table.replaceWith(...rows);
  });
  const clean = cleanDoc(SchemaParser.fromSchema(view.state.schema).parse(page.body).toJSON());
  if (!clean) return false;
  view.dispatch(view.state.tr.replaceSelection(Slice.maxOpen(view.state.schema.nodeFromJSON(clean).content)).scrollIntoView());
  return true;
}

type Tool = { key: string; label: string; title: string; icon: typeof Bold; pressed?: boolean; run: () => void };

export default function RichTextEditor({
  id,
  labelId,
  describedBy,
  invalid,
  value,
  words,
  onChange,
  onBlur,
}: {
  id: string;
  labelId: string;
  describedBy: string;
  invalid: boolean;
  value: RichDoc | null;
  words: number;
  onChange: (doc: RichDoc) => void;
  onBlur: () => void;
}) {
  const onChangeRef = useRef(onChange);
  const onBlurRef = useRef(onBlur);
  useEffect(() => {
    onChangeRef.current = onChange;
    onBlurRef.current = onBlur;
  });
  const linkInput = useRef<HTMLInputElement>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const [linkProblem, setLinkProblem] = useState<string>();
  const [focusIndex, setFocusIndex] = useState(0);
  const toolbar = useRef<HTMLDivElement>(null);
  const sent = useRef<RichDoc | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false, blockquote: false, code: false, codeBlock: false, horizontalRule: false, strike: false,
        trailingNode: false, dropcursor: false, listItem: false, listKeymap: false,
        link: {
          openOnClick: false, autolink: false, linkOnPaste: false,
          HTMLAttributes: { rel: "noopener noreferrer", target: null },
          isAllowedUri: (url: string) => Boolean(safeHref(url)),
        },
      }),
      RteListItem,
      Indent,
      ListRules,
    ],
    content: value ?? undefined,
    editorProps: {
      attributes: {
        id, class: `rte-body ${rteBodyClass}`, role: "textbox", "aria-multiline": "true", "aria-labelledby": labelId,
        "aria-describedby": `${id}-words ${id}-keys ${describedBy}`.trim(),
      },
      // Formatted paste keeps only the allowed parts; plain text comes in with line breaks as paragraphs.
      // pasteText runs the paste again with no clipboard data, which this lets through to the plain path.
      handlePaste: (view, event) => {
        const data = event.clipboardData;
        if (!data) return false;
        const html = data.getData("text/html");
        if (!html || !pasteFormatted(view, html)) view.pasteText(data.getData("text/plain"));
        return true;
      },
      // Only text moved inside the answer may be dropped; nothing from outside.
      handleDrop: (_view, _event, _slice, moved) => !moved,
    },
    onUpdate: ({ editor: e }) => {
      sent.current = e.getJSON() as RichDoc;
      onChangeRef.current(sent.current);
    },
  });

  // "Keep theirs" or restored typing replaces the answer from outside. The document this editor just sent
  // back is skipped without comparing, so typing never pays for a compare.
  useEffect(() => {
    if (!editor || value === sent.current) return;
    if (docKey(editor.getJSON()) !== docKey(value)) editor.commands.setContent(value ?? "", { emitUpdate: false });
  }, [editor, value]);
  useEffect(() => {
    editor?.view.dom.setAttribute("aria-invalid", invalid ? "true" : "false");
  }, [editor, invalid]);

  // The address box takes focus when the link row opens.
  useEffect(() => {
    if (linkOpen) linkInput.current?.focus();
  }, [linkOpen]);

  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => e ? {
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"),
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), link: e.isActive("link"),
    } : null,
  });

  // #55: empty is a single paragraph with nothing in it (an empty bullet is not empty). Read on each render: typing
  // re-renders this editor through onChange, and the editor appearing re-renders it too.
  const doc = editor?.state.doc;
  const empty = !doc || (doc.childCount === 1 && doc.firstChild?.type.name === "paragraph" && doc.firstChild.content.size === 0);

  const openLink = () => {
    if (!editor) return;
    setLinkValue(editor.getAttributes("link").href ?? "");
    setLinkProblem(undefined);
    setLinkOpen(true);
  };
  const closeLink = () => {
    setLinkOpen(false);
    setLinkProblem(undefined);
    editor?.commands.focus();
  };
  const addLink = () => {
    if (!editor) return;
    const href = safeHref(linkValue);
    if (!href) {
      setLinkProblem("Use an address that starts with https://, http:// or mailto:.");
      return;
    }
    const { empty } = editor.state.selection;
    if (empty && !editor.isActive("link")) {
      editor.chain().focus().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    } else editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setLinkOpen(false);
    setLinkProblem(undefined);
  };
  const removeLink = () => {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkOpen(false);
  };

  const inList = () => (editor ? listDepth(editor.state) > 0 : false);
  const tools: (Tool | "sep")[] = editor ? [
    { key: "bold", label: "Bold", title: "Bold (Ctrl+B)", icon: Bold, pressed: Boolean(s?.bold), run: () => editor.chain().focus().toggleBold().run() },
    { key: "italic", label: "Italic", title: "Italic (Ctrl+I)", icon: Italic, pressed: Boolean(s?.italic), run: () => editor.chain().focus().toggleItalic().run() },
    { key: "underline", label: "Underline", title: "Underline (Ctrl+U)", icon: Underline, pressed: Boolean(s?.underline), run: () => editor.chain().focus().toggleUnderline().run() },
    "sep",
    { key: "bullet", label: "Bulleted list", title: "Bulleted list", icon: List, pressed: Boolean(s?.bullet), run: () => editor.chain().focus().toggleBulletList().run() },
    { key: "ordered", label: "Numbered list", title: "Numbered list", icon: ListOrdered, pressed: Boolean(s?.ordered), run: () => editor.chain().focus().toggleOrderedList().run() },
    { key: "outdent", label: "Decrease indent", title: "Decrease indent (Shift+Tab in a list)", icon: IndentDecrease,
      run: () => (inList() ? (editor.commands.focus(), shiftTabInList(editor)) : indentParagraph(editor, -1)) },
    { key: "indent", label: "Increase indent", title: "Increase indent (Tab in a list)", icon: IndentIncrease,
      run: () => (inList() ? (editor.commands.focus(), tabInList(editor)) : indentParagraph(editor, 1)) },
    "sep",
    { key: "link", label: "Link", title: "Add a link", icon: Link, pressed: Boolean(linkOpen || s?.link), run: () => (linkOpen ? closeLink() : openLink()) },
    { key: "clear", label: "Clear formatting", title: "Clear formatting", icon: RemoveFormatting,
      run: () => editor.chain().focus().unsetAllMarks().clearNodes().updateAttributes("paragraph", { indent: 0 }).run() },
  ] : [];
  const buttons = tools.filter((t): t is Tool => t !== "sep");

  // One tab stop for the whole toolbar; arrow keys, Home and End move along it (A.2).
  const onToolbarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = buttons.length - 1;
    const next = e.key === "ArrowRight" ? (focusIndex + 1) % buttons.length
      : e.key === "ArrowLeft" ? (focusIndex - 1 + buttons.length) % buttons.length
      : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (next < 0) return;
    e.preventDefault();
    setFocusIndex(next);
    toolbar.current?.querySelectorAll<HTMLButtonElement>(".rte-btn")[next]?.focus();
  };

  let i = -1;
  return (
    // Leaving the whole answer (text, toolbar or link row) saves it; moving between its parts does not.
    <div
      className={invalid ? `${rteClass} ${rteInvalidClass}` : rteClass}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onBlurRef.current(); }}
    >
      <div ref={toolbar} className={rteToolbarClass} role="toolbar" aria-label="Formatting" aria-controls={id} onKeyDown={onToolbarKey}>
        {tools.map((t, k) => {
          if (t === "sep") return <span key={`sep${k}`} className={rteSepClass} aria-hidden="true" />;
          i++;
          const at = i;
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              className={rteBtnClass}
              aria-label={t.label}
              title={t.title}
              aria-pressed={t.pressed === undefined ? undefined : Boolean(t.pressed)}
              aria-expanded={t.key === "link" ? linkOpen : undefined}
              tabIndex={at === focusIndex ? 0 : -1}
              onMouseDown={(e) => e.preventDefault()}
              onFocus={() => setFocusIndex(at)}
              onClick={t.run}
            >
              <Icon aria-hidden="true" focusable="false" />
            </button>
          );
        })}
      </div>
      {linkOpen && (
        <div className={rteLinkClass} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); closeLink(); } }}>
          <label className="sr-only" htmlFor={`${id}-url`}>Link address</label>
          <input
            ref={linkInput}
            id={`${id}-url`}
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://"
            value={linkValue}
            aria-invalid={linkProblem ? true : undefined}
            aria-describedby={linkProblem ? `${id}-url-problem` : undefined}
            onChange={(e) => setLinkValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }} className={inputClass} />
          <button type="button" className={buttonVariants({ variant: "default", size: "sm" })} onClick={addLink}>Add link</button>
          {s?.link && <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={removeLink}>Remove link</button>}
          <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={closeLink}>Cancel</button>
          {linkProblem && <p id={`${id}-url-problem`} className={rteLinkProblemClass}>{linkProblem}</p>}
        </div>
      )}
      {/* #55 (Step 13, C.6): "Type or paste your answer" while the answer is empty. Decoration only: screen readers
          hear the question label, never the placeholder. */}
      <div className={rteAreaClass}>
        <EditorContent editor={editor} />
        {!editor && <div className={`rte-body ${rteBodyClass}`} aria-hidden="true" />}
        {empty && <span className={rtePlaceholderClass} aria-hidden="true">Type or paste your answer</span>}
      </div>
      <div className={rteFootClass}>
        <span id={`${id}-words`}>{words.toLocaleString("en-US")} {words === 1 ? "word" : "words"}</span>
        <span id={`${id}-keys`}>In a list, Tab and Shift+Tab change the level, Enter on an empty item ends the list, and Backspace at the start of an item removes its bullet (or moves it back out a level). Outside a list, Tab moves on.</span>
      </div>
    </div>
  );
}

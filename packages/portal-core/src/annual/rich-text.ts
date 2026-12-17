// Step 12 (FLD-15, issue #50): written answers as a small structured document. Shared by the browser and
// the server actions; the database checks the same allow-list again in app.rich_text_plain and makes the
// plain-text copy itself (migration 20261116000007). Keep docToText in step with that function.

export type RichMark = { type: "bold" | "italic" | "underline" } | { type: "link"; attrs: { href: string } };
export type RichNode = {
  type: "paragraph" | "bulletList" | "orderedList" | "listItem" | "hardBreak" | "text";
  attrs?: { indent: number };
  content?: RichNode[];
  text?: string;
  marks?: RichMark[];
};
export type RichDoc = { type: "doc"; content: RichNode[] };

export const RICH_LIMITS = { depth: 3, indent: 3, bytes: 30000, href: 2048 } as const;
const MARK_ORDER = ["bold", "italic", "underline", "link"] as const;

type Raw = { type?: unknown; attrs?: unknown; content?: unknown; text?: unknown; marks?: unknown };
const asNode = (x: unknown): Raw | null => (x && typeof x === "object" && !Array.isArray(x) ? (x as Raw) : null);
const kids = (n: Raw): unknown[] => (Array.isArray(n.content) ? n.content : []);
const isList = (t: unknown) => t === "bulletList" || t === "orderedList";

// A link address the editor may add: https, http or mailto. An address typed with no scheme gets https://.
export function safeHref(raw: string): string | null {
  let h = (raw ?? "").trim();
  if (!h || /[\s\u0000-\u001f\u007f]/.test(h)) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(h)) h = `https://${h}`;
  if (!/^(https?:\/\/[^/]|mailto:.)/i.test(h) || h.length > RICH_LIMITS.href) return null;
  return h;
}

function cleanMarks(raw: unknown): RichMark[] {
  const found = new Map<string, RichMark>();
  for (const m of Array.isArray(raw) ? raw : []) {
    const n = asNode(m);
    if (!n) continue;
    if (n.type === "bold" || n.type === "italic" || n.type === "underline") found.set(n.type, { type: n.type });
    else if (n.type === "link") {
      const href = safeHref(String((asNode(n.attrs) as { href?: unknown } | null)?.href ?? ""));
      if (href) found.set("link", { type: "link", attrs: { href } });
    }
  }
  return MARK_ORDER.flatMap((k) => (found.has(k) ? [found.get(k)!] : []));
}

// Inline parts: text and line breaks; anything else gives up its text and nothing more.
function cleanInline(list: unknown[]): RichNode[] {
  const out: RichNode[] = [];
  const push = (n: RichNode) => {
    const last = out[out.length - 1];
    if (n.type === "text" && last?.type === "text" && JSON.stringify(last.marks ?? []) === JSON.stringify(n.marks ?? [])) {
      last.text += n.text!;
    } else out.push(n);
  };
  for (const x of list) {
    const n = asNode(x);
    if (!n) continue;
    if (n.type === "text") {
      if (typeof n.text !== "string" || n.text === "") continue;
      const marks = cleanMarks(n.marks);
      push(marks.length ? { type: "text", text: n.text, marks } : { type: "text", text: n.text });
    } else if (n.type === "hardBreak") push({ type: "hardBreak" });
    else for (const k of cleanInline(kids(n))) push(k);
  }
  return out;
}

// An indent of 1 to 3 (28px steps); anything else is no indent.
const indentOf = (n: Raw): number => {
  const v = (asNode(n.attrs) as { indent?: unknown } | null)?.indent;
  return typeof v === "number" && Number.isInteger(v) && v > 0 ? Math.min(v, RICH_LIMITS.indent) : 0;
};

function paragraph(content: RichNode[], indent = 0): RichNode {
  const p: RichNode = { type: "paragraph" };
  if (indent) p.attrs = { indent };
  if (content.length) p.content = content;
  return p;
}

const inlineOnly = (n: Raw) => kids(n).every((k) => {
  const c = asNode(k);
  return !c || c.type === "text" || c.type === "hardBreak" || !Array.isArray(c.content);
});

// Blocks at list depth `depth` (0 at the top). Lists past the third level become paragraphs.
function cleanBlocks(list: unknown[], depth: number): RichNode[] {
  const out: RichNode[] = [];
  let loose: unknown[] = [];
  const flush = () => {
    if (loose.length) out.push(paragraph(cleanInline(loose)));
    loose = [];
  };
  for (const x of list) {
    const n = asNode(x);
    if (!n) continue;
    if (n.type === "text" || n.type === "hardBreak") {
      loose.push(n);
      continue;
    }
    flush();
    if (n.type === "paragraph") out.push(paragraph(cleanInline(kids(n)), indentOf(n)));
    else if (isList(n.type)) {
      if (depth >= RICH_LIMITS.depth) out.push(...cleanBlocks(kids(n).flatMap((i) => kids(asNode(i) ?? {})), depth));
      else {
        const items = kids(n).map((i) => {
          const item = asNode(i);
          const body = cleanBlocks(item?.type === "listItem" ? kids(item) : [i], depth + 1);
          if (body[0]?.type !== "paragraph") body.unshift({ type: "paragraph" });
          return { type: "listItem", content: body } as RichNode;
        });
        // A top-level list may be indented as a whole (Tab on its first item, decided 2026-11-17 by Dillon).
        const indent = depth === 0 ? indentOf(n) : 0;
        if (items.length) out.push({ type: n.type as "bulletList" | "orderedList", ...(indent ? { attrs: { indent } } : {}), content: items });
      }
    } else if (n.type === "listItem") out.push(...cleanBlocks(kids(n), depth));
    else if (inlineOnly(n)) out.push(paragraph(cleanInline(kids(n))));
    else out.push(...cleanBlocks(kids(n), depth));
  }
  flush();
  return out;
}

// Rebuilds a document from the allowed parts only. Null only when it has no typed text (no answer);
// size is checked apart with docTooBig, so a large answer is refused, never mistaken for an empty one.
export function cleanDoc(input: unknown): RichDoc | null {
  const n = asNode(input);
  if (!n || n.type !== "doc") return null;
  const d: RichDoc = { type: "doc", content: cleanBlocks(kids(n), 0) };
  return hasText(d.content) ? d : null;
}

// The size the database measures (octet_length of jsonb text, which puts a space after every ":" and ",").
const jsonbText = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(jsonbText).join(", ")}]`
  : v && typeof v === "object" ? `{${Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => `${JSON.stringify(k)}: ${jsonbText(x)}`).join(", ")}}`
  : JSON.stringify(v);
export const docBytes = (doc: unknown): number => new TextEncoder().encode(jsonbText(doc)).length;
export const docTooBig = (doc: unknown): boolean => docBytes(doc) > RICH_LIMITS.bytes;

// Typed characters, not list markers, decide whether there is an answer.
const hasText = (list: RichNode[] = []): boolean => list.some((n) => (n.type === "text" ? /\S/.test(n.text ?? "") : hasText(n.content)));

const inlineText =(list: RichNode[] = []) => list.map((n) => (n.type === "hardBreak" ? "\n" : n.text ?? "")).join("");

// A "lead" item: an empty first line with a list right after it. Tab on a first bullet makes one (Google Docs
// style, Dillon 2026-11-17), so the bullet moves a level in with nothing above it. A lead item shows no
// bullet and no line of its own (editor, read view, PDF, plain copy, app.rich_lines).
export function isLeadItem(item: RichNode): boolean {
  const [first, second] = item.content ?? [];
  return first?.type === "paragraph" && !first.content?.length && (second?.type === "bulletList" || second?.type === "orderedList");
}

function lines(n: RichNode, depth: number): string[] {
  if (n.type === "paragraph") return inlineText(n.content).split("\n");
  if (n.type !== "bulletList" && n.type !== "orderedList") return [];
  let number = 0;
  return (n.content ?? []).flatMap((item) => {
    const lead = isLeadItem(item);
    // A lead item takes no number, so the next item at its level is still 1.
    if (!lead) number++;
    const marker = n.type === "bulletList" ? "• " : `${number}. `;
    const out: string[] = [];
    (item.content ?? []).forEach((child, ci) => {
      if (lead && ci === 0) return;
      if (child.type !== "paragraph") return void out.push(...lines(child, depth + 1));
      lines(child, depth).forEach((l, li) => out.push(ci === 0 && li === 0 ? "  ".repeat(depth - 1) + marker + l : "  ".repeat(depth) + l));
    });
    return out;
  });
}

// The plain-text copy: paragraphs on their own lines, list items with "• " or "1. ", two spaces per level.
// Indent (of a paragraph or a whole list) does not show in it, here or in app.rich_text_plain.
export function docToText(doc: RichDoc | null): string {
  if (!doc) return "";
  return doc.content.flatMap((b) => lines(b, 1)).join("\n").replace(/^[ \t\n]+|[ \t\n]+$/g, "");
}

// An answer saved before rich text: one paragraph per line.
export function textToDoc(text: string | null | undefined): RichDoc | null {
  const t = (text ?? "").trim();
  if (!t) return null;
  return { type: "doc", content: t.split("\n").map((l) => paragraph(l ? [{ type: "text", text: l }] : [])) };
}

// For "has this changed?": the cleaned document, so the editor's own extra attributes never count.
export function docKey(doc: unknown): string {
  const d = cleanDoc(doc);
  return d ? JSON.stringify(d) : "";
}

export function wordCount(text: string): number {
  return text.replace(/^[ \t]*(?:•|\d+\.) /gm, "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

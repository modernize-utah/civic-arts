// Step 12 (FLD-15, issue #50): the shared cleaner, plain text and compare key. All text is made up.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanDoc, docBytes, docKey, docToText, docTooBig, isLeadItem, safeHref, textToDoc, wordCount, type RichNode } from "@mc/portal-core/annual/rich-text";

// An empty paragraph has no content key, as Tiptap writes it.
const p = (...content: unknown[]) => (content.length ? { type: "paragraph", content } : { type: "paragraph" });
const t = (text: string, marks?: unknown[]) => (marks ? { type: "text", text, marks } : { type: "text", text });
const doc = (...content: unknown[]) => ({ type: "doc", content });
const li = (...content: unknown[]) => ({ type: "listItem", content });
const ul = (...items: unknown[]) => ({ type: "bulletList", content: items });
const ol = (...items: unknown[]) => ({ type: "orderedList", content: items });

test("allowed parts are kept as they are", () => {
  const d = doc(
    { type: "paragraph", attrs: { indent: 2 }, content: [t("Bold ", [{ type: "bold" }]), t("and plain")] },
    p(t("a link", [{ type: "link", attrs: { href: "https://wjarts.org" } }]), { type: "hardBreak" }, t("next")),
    ul(li(p(t("one")), ol(li(p(t("inner")))))),
  );
  assert.deepEqual(cleanDoc(d), d);
});

test("unknown blocks and inline parts keep their text only", () => {
  const d = doc({ type: "script", content: [t("alert(1)")] }, p({ type: "image", attrs: { src: "x" } }, t("after")),
    { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [p(t("cell"))] }] }] });
  assert.deepEqual(cleanDoc(d), doc(p(t("alert(1)")), p(t("after")), p(t("cell"))));
});

test("links with other schemes lose the link but keep the text", () => {
  for (const href of ["javascript:alert(1)", "data:text/html,x", "vbscript:x", " JavaScript:alert(1)", "https://" + "a".repeat(2050)]) {
    assert.deepEqual(cleanDoc(doc(p(t("x", [{ type: "link", attrs: { href } }])))), doc(p(t("x"))), href.slice(0, 20));
  }
  assert.deepEqual(cleanDoc(doc(p(t("m", [{ type: "link", attrs: { href: "mailto:a@example.org" } }])))),
    doc(p(t("m", [{ type: "link", attrs: { href: "mailto:a@example.org" } }]))));
});

test("unknown marks and extra attributes are dropped; marks in a fixed order; equal neighbours merged", () => {
  const d = doc({ type: "paragraph", attrs: { indent: 0, class: "x" }, content: [
    t("a", [{ type: "underline" }, { type: "strike" }, { type: "bold" }]),
    t("b", [{ type: "bold" }, { type: "underline" }]),
    t("c", [{ type: "link", attrs: { href: "https://a.org", target: "_blank", rel: "x", class: null } }]),
  ] });
  assert.deepEqual(cleanDoc(d), doc(p(t("ab", [{ type: "bold" }, { type: "underline" }]), t("c", [{ type: "link", attrs: { href: "https://a.org" } }]))));
});

test("indent stays within 0 to 3", () => {
  assert.deepEqual(cleanDoc(doc({ type: "paragraph", attrs: { indent: 9 }, content: [t("x")] })),
    doc({ type: "paragraph", attrs: { indent: 3 }, content: [t("x")] }));
  assert.deepEqual(cleanDoc(doc({ type: "paragraph", attrs: { indent: "2" }, content: [t("x")] })), doc(p(t("x"))));
});

test("lists deeper than three levels are lifted into the third level", () => {
  const deep = doc(ul(li(p(t("1")), ul(li(p(t("2")), ul(li(p(t("3")), ul(li(p(t("4")))))))))));
  assert.deepEqual(cleanDoc(deep), doc(ul(li(p(t("1")), ul(li(p(t("2")), ul(li(p(t("3")), p(t("4"))))))))));
});

test("list items always start with a paragraph; lists hold only items", () => {
  assert.deepEqual(cleanDoc(doc(ul(li(ul(li(p(t("x")))))))), doc(ul(li(p(), ul(li(p(t("x"))))))));
  assert.deepEqual(cleanDoc(doc(ul(p(t("stray"))))), doc(ul(li(p(t("stray"))))));
});

test("no text means no answer", () => {
  assert.equal(cleanDoc(doc(p())), null);
  assert.equal(cleanDoc(doc(p(t("   ")), ul(li(p())))), null);
  assert.equal(cleanDoc(null), null);
  assert.equal(cleanDoc("text"), null);
  assert.equal(cleanDoc({ type: "paragraph" }), null);
});

// Code review 2026-11-17: an over-size document is refused, never mistaken for an empty answer.
test("size is measured as the database stores it, and too big is not empty", () => {
  const d = doc(p(t("a", [{ type: "bold" }]), { type: "hardBreak" }), p());
  assert.equal(docBytes(d), '{"type": "doc", "content": [{"type": "paragraph", "content": [{"text": "a", "type": "text", "marks": [{"type": "bold"}]}, {"type": "hardBreak"}]}, {"type": "paragraph"}]}'.length);
  assert.equal(docBytes(doc(p(t("é")))), JSON.stringify(doc(p(t("é")))).length + 1 + 9);
  const content = Array.from({ length: 1200 }, (_, i) => t("ab", [{ type: i % 2 ? "bold" : "italic" }]));
  const big = doc({ type: "paragraph", content });
  assert.notEqual(cleanDoc(big), null);
  assert.equal(docTooBig(cleanDoc(big)), true);
  assert.equal(docTooBig(doc(p(t("short")))), false);
});

test("plain text: paragraphs on their own lines, bullets and numbers by level", () => {
  const d = doc(
    p(t("Intro")),
    ul(li(p(t("one")), ul(li(p(t("sub")), ol(li(p(t("deep a"))), li(p(t("deep b"))))))), li(p(t("two")), p(t("more")))),
    ol(li(p(t("first"), { type: "hardBreak" }, t("wrapped"))), li(p(t("second")))),
    p(),
    p(t("End")),
  );
  assert.equal(docToText(cleanDoc(d)), [
    "Intro", "• one", "  • sub", "    1. deep a", "    2. deep b", "• two", "  more", "1. first", "  wrapped", "2. second", "", "End",
  ].join("\n"));
  assert.equal(docToText(null), "");
});

test("old plain answers become paragraphs and compare equal to the editor's copy", () => {
  assert.deepEqual(textToDoc("a\n\nb"), doc(p(t("a")), p(), p(t("b"))));
  assert.equal(textToDoc(""), null);
  assert.equal(textToDoc(null), null);
  const editor = doc({ type: "paragraph", attrs: { indent: 0 }, content: [t("a")] }, { type: "paragraph", attrs: { indent: 0 } },
    { type: "paragraph", attrs: { indent: 0 }, content: [t("b")] });
  assert.equal(docKey(editor), docKey(textToDoc("a\n\nb")));
  assert.equal(docToText(textToDoc(" a\nb ")), "a\nb");
});

test("compare key: empty is empty; a change in formatting is a change", () => {
  assert.equal(docKey(doc(p())), "");
  assert.equal(docKey(null), "");
  assert.notEqual(docKey(doc(p(t("a")))), docKey(doc(p(t("a", [{ type: "bold" }])))));
});

test("link addresses", () => {
  assert.equal(safeHref("example.org"), "https://example.org");
  assert.equal(safeHref("  http://example.org/a "), "http://example.org/a");
  assert.equal(safeHref("MAILTO:a@example.org"), "MAILTO:a@example.org");
  assert.equal(safeHref("javascript:alert(1)"), null);
  assert.equal(safeHref("ftp://x.org"), null);
  assert.equal(safeHref(""), null);
  assert.equal(safeHref("https://" + "a".repeat(2041)), null);
});

test("word count", () => {
  assert.equal(wordCount("one  two\nthree"), 3);
  assert.equal(wordCount("  "), 0);
  assert.equal(wordCount("• one\n1. two"), 2);
});

// Step 12 fixes (Dillon's hand check, 2026-11-17): Tab on a first item indents the whole list, 0 to 3.
test("a top-level list keeps an indent of 1 to 3; nested lists and other attributes do not", () => {
  const ind = (type: string, indent: unknown, ...items: unknown[]) => ({ type, attrs: { indent }, content: items });
  assert.deepEqual(cleanDoc(doc(ind("bulletList", 2, li(p(t("a")))))), doc(ind("bulletList", 2, li(p(t("a"))))));
  assert.deepEqual(cleanDoc(doc(ind("orderedList", 9, li(p(t("a")))))), doc(ind("orderedList", 3, li(p(t("a"))))));
  // Tiptap's own list attributes (start, type) and an indent of 0 leave no attrs.
  assert.deepEqual(cleanDoc(doc({ type: "orderedList", attrs: { start: 1, type: null, indent: 0 }, content: [li(p(t("a")))] })), doc(ol(li(p(t("a"))))));
  assert.deepEqual(cleanDoc(doc(ind("bulletList", "2", li(p(t("a")))))), doc(ul(li(p(t("a"))))));
  // Only the top level is indented; a nested list's indent is dropped.
  assert.deepEqual(cleanDoc(doc(ul(li(p(t("a")), ind("bulletList", 1, li(p(t("b")))))))), doc(ul(li(p(t("a")), ul(li(p(t("b"))))))));
  // The plain copy is the same with or without the indent, as for paragraphs.
  assert.equal(docToText(cleanDoc(doc(ind("bulletList", 2, li(p(t("a"))))))), "• a");
});

// Dillon 2026-11-17 (hand check of 0.31.1): Tab on a first bullet nests it a level, as in Google Docs. The
// level above is an item with an empty first line (a "lead" item); it shows no bullet and no line of its own.
test("a lead item (empty first line, then a list) has no line of its own in the plain copy", () => {
  const d = doc(ul(li(p(), ul(li(p(t("A"))), li(p(t("A2"))))), li(p(t("B")))));
  assert.deepEqual(cleanDoc(d), d);
  // The copy is trimmed at the start, here and in the database, so a lead at the top loses its first indent.
  assert.equal(docToText(cleanDoc(d)), "• A\n  • A2\n• B");
  assert.equal(docToText(cleanDoc(doc(p(t("Intro")), ...d.content))), "Intro\n  • A\n  • A2\n• B");
  // A lead item takes no number: the next item at its level is still 1.
  assert.equal(docToText(cleanDoc(doc(p(t("Intro")), ol(li(p(), ol(li(p(t("a"))))), li(p(t("b"))), li(p(t("c"))))))), "Intro\n  1. a\n1. b\n2. c");
  // Two levels down from one first bullet.
  assert.equal(docToText(cleanDoc(doc(ol(li(p(), ol(li(p(), ol(li(p(t("deep"))))))))))), "1. deep");
  // An empty item without a list after it is still a bullet line.
  assert.equal(docToText(cleanDoc(doc(ul(li(p(t("a"))), li(p()), li(p(t("b"))))))), "• a\n• \n• b");
  assert.equal(isLeadItem(li(p(), ul(li(p(t("x"))))) as RichNode), true);
  assert.equal(isLeadItem(li(p(t("x")), ul(li(p(t("y"))))) as RichNode), false);
  assert.equal(isLeadItem(li(p()) as RichNode), false);
});

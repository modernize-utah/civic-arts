// Help (docs/tasks/task-help-criteria.md): every menu page has a guide section, the guides parse, and each person
// sees the right guides.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { GUIDES, guidesFor, inline, pageFor, pagesIn, parseGuide } from "../../lib/help.ts";
import { navLinks } from "../../lib/nav.ts";

const read = (id: string) => readFileSync(new URL(`../../docs/guide/${id}.md`, import.meta.url), "utf8");

test("every guide file exists, has the SOP date block, and every screenshot exists", () => {
  for (const g of GUIDES) {
    const blocks = parseGuide(read(g.id));
    assert.equal(blocks[0].kind, "h1", g.id);
    const meta = blocks.find((b) => b.kind === "meta");
    assert.ok(meta && meta.kind === "meta", `${g.id} has the date block`);
    const labels = meta.items.map((m) => m.label);
    for (const l of ["Published", "Last Revised", "Version", "Reviewed for portal version", "Owner"]) assert.ok(labels.includes(l), `${g.id}: ${l}`);
    for (const b of blocks) {
      if (b.kind === "img") assert.ok(existsSync(new URL(`../../public${b.src}`, import.meta.url)), `${g.id}: ${b.src}`);
    }
  }
});

test("every menu page has a section in at least one guide (criterion 6)", () => {
  const covered = new Set(GUIDES.flatMap((g) => pagesIn(parseGuide(read(g.id))).map((c) => c.page)));
  const pathOf = (href: string) => (href.startsWith("http") ? new URL(href).pathname : href);
  const missing = navLinks().map((n) => pathOf(n.href)).filter((h) => h !== "/help" && !covered.has(h));
  assert.deepEqual(missing, []);
});

test("each person sees the guides for their roles; administrators see all", () => {
  assert.deepEqual(guidesFor({ is_admin: true }).length, GUIDES.length);
  assert.deepEqual(guidesFor({ is_admin: false, sees_annual: true }), ["ao-members", "getting-started"]);
  assert.deepEqual(guidesFor({ is_admin: false, sees_annual: true, sees_onboarding: true }), ["ao-chairs", "ao-members", "getting-started"]);
  assert.deepEqual(guidesFor({ is_admin: false, reads_all_orgs: true, sees_annual: true }), ["caswj-staff", "getting-started"]);
  assert.deepEqual(guidesFor({ is_admin: false, sees_board: true }), ["board-reviewers", "getting-started"]);
  assert.ok(!guidesFor({ is_admin: false, sees_annual: true, sees_board: true }).includes("developers"));
});

test("Help for this page finds the most specific page", () => {
  const covered = ["/", "/people", "/annual", "/annual/final", "/board", "/board/results"];
  assert.equal(pageFor("/people/123", covered), "/people");
  assert.equal(pageFor("/annual/final?org=x", covered), "/annual/final");
  assert.equal(pageFor("/board/results", covered), "/board/results");
  assert.equal(pageFor("/", covered), "/");
  assert.equal(pageFor("/venues", covered), null);
});

test("the reader handles bold, code, lists, tables, and page markers", () => {
  const blocks = parseGuide("# T\n\nPublished: A\nOwner: B\n\n## Sec one\n<!-- page: /x -->\n\n1. Click **Save**.\n   - sub `code`\n2. Two\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n");
  assert.deepEqual(blocks.map((b) => b.kind), ["h1", "meta", "h2", "ol", "table"]);
  assert.deepEqual(pagesIn(blocks), [{ page: "/x", id: "sec-one" }]);
  assert.deepEqual(inline("Click **Save** now"), [{ text: "Click " }, { text: "Save", bold: true }, { text: " now" }]);
});

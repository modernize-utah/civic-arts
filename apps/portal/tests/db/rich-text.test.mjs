// Step 12 (FLD-15, issue #50): formatted written answers. Numbers match docs/tasks/task-fld-15-rich-text-criteria.md
// (B.1 to B.8). Made-up samples only; no youth names.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, ORG } from "./harness.mjs";
import { docBytes, docToText } from "../../lib/annual/rich-text.ts";

let db;
before(async () => {
  db = await createDb();
});

async function refused(promise, pattern, label) {
  await assert.rejects(promise, (err) => {
    assert.match(`${err.code} ${err.message}`, pattern, `${label}: got ${err.code} ${err.message}`);
    return true;
  }, label);
}

const t = (text, marks) => (marks ? { type: "text", text, marks } : { type: "text", text });
const p = (...content) => (content.length ? { type: "paragraph", content } : { type: "paragraph" });
const doc = (...content) => ({ type: "doc", content });
const li = (...content) => ({ type: "listItem", content });
const ul = (...items) => ({ type: "bulletList", content: items });
const ol = (...items) => ({ type: "orderedList", content: items });

// Every allowed part once.
const RICH = doc(
  { type: "paragraph", attrs: { indent: 1 }, content: [t("Our ", [{ type: "bold" }]), t("season", [{ type: "italic" }, { type: "underline" }])] },
  ul(li(p(t("Rehearsals")), ul(li(p(t("Strings")), ol(li(p(t("Week one"))), li(p(t("Week two"))))))), li(p(t("Concert"), { type: "hardBreak" }, t("in May")))),
  p(),
  p(t("See ", []), t("the site", [{ type: "link", attrs: { href: "https://wjarts.org" } }]), t(" or "), t("write", [{ type: "link", attrs: { href: "mailto:info@example.org" } }])),
);

const saveC = (q, body, d, expected = 0, org = ORG.WJS) =>
  q("select public.save_checkin_answer($1, 2026, 9, 'story', $2, $3, $4) as r", [org, body, expected, d === undefined ? null : JSON.stringify(d)])
    .then((r) => r.rows[0].r);
const saveOld = (q, body, expected = 0) =>
  q("select public.save_checkin_answer($1, 2026, 9, 'went_well', $2, $3) as r", [ORG.WJS, body, expected]).then((r) => r.rows[0].r);

async function openYear(sys) {
  await sys(`update report_years set opens_at = now() - interval '1 day', deadline_at = now() + interval '30 days' where year = 2026`);
  return (await sys(`select key from app.current_report_questions where year = 2026 and answer_type = 'text' and retired_at is null
    order by section, position limit 1`)).rows[0].key;
}
const saveA = (q, key, value, expected = 0, org = ORG.WJS) =>
  q("select public.save_report_answer($1, 2026, $2, $3, $4) as r", [org, key, JSON.stringify(value), expected]).then((r) => r.rows[0].r);

test("B.3, B.4, B.6: a check-in answer keeps its document; the database makes the plain copy and history", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const r = await saveC(q, "the browser's text is ignored", RICH);
    assert.equal(r.body, docToText(RICH));
    assert.deepEqual(r.body_doc, RICH);
    const row = (await sys("select body, body_doc from checkin_answers where id = $1", [r.id])).rows[0];
    assert.equal(row.body, "Our season\n• Rehearsals\n  • Strings\n    1. Week one\n    2. Week two\n• Concert\n  in May\n\nSee the site or write");
    assert.deepEqual(row.body_doc, RICH);
    const h = (await sys("select body, body_doc from checkin_answer_history where answer_id = $1 and row_version = 1", [r.id])).rows[0];
    assert.equal(h.body, row.body);
    assert.deepEqual(h.body_doc, RICH);
  });
});

test("the browser's size measure matches the database's (code review 2026-11-17)", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    for (const d of [RICH, doc(p(t("é ü ✓ \"quoted\" back\slash")))]) {
      const n = (await sys("select octet_length($1::jsonb::text) n", [JSON.stringify(d)])).rows[0].n;
      assert.equal(docBytes(d), n);
    }
  });
});

test("B.5: a save with no document works as today (old six-argument call and a null document)", async () => {
  await as(db, "wjsLeader", async (q) => {
    const r = await saveOld(q, "  Plain answer  ");
    assert.equal(r.body, "Plain answer");
    assert.equal(r.body_doc, null);
    const r2 = await saveC(q, "Plain again", null);
    assert.equal(r2.body, "Plain again");
    assert.equal(r2.body_doc, null);
  });
});

test("an empty document is no answer", async () => {
  await as(db, "wjsLeader", async (q) => {
    const r = await saveC(q, "ignored", doc(p(), ul(li(p()))));
    assert.equal(r.body, null);
    assert.equal(r.body_doc, null);
  });
});

test("crafted documents are refused with bad_format; over 3,000 plain characters with answer_too_long", async () => {
  const l4 = ul(li(p(t("4"))));
  const l3 = ul(li(p(t("3")), l4));
  const l2 = ul(li(p(t("2")), l3));
  const deep = doc(ul(li(p(t("1")), l2)));
  const cases = [
    ["script block", doc({ type: "script", content: [t("alert(1)")] })],
    ["image", doc(p({ type: "image", attrs: { src: "https://x.org/a.png" } }))],
    ["javascript link", doc(p(t("x", [{ type: "link", attrs: { href: "javascript:alert(1)" } }])))],
    ["link extra attribute", doc(p(t("x", [{ type: "link", attrs: { href: "https://a.org", onclick: "x" } }])))],
    ["unknown mark", doc(p(t("x", [{ type: "strike" }])))],
    ["indent 4", doc({ type: "paragraph", attrs: { indent: 4 }, content: [t("x")] })],
    ["extra key", doc({ type: "paragraph", style: "color:red", content: [t("x")] })],
    ["four list levels", deep],
    ["list item first child a list", doc(ul(li(ul(li(p(t("x")))))))],
    ["text in a list", doc(ul(t("x")))],
    ["not a doc", p(t("x"))],
    ["text not a string", doc(p({ type: "text", text: 5 }))],
    ["30,001 bytes", doc(p(t("x".repeat(30001 - JSON.stringify(doc(p(t("")))).length - 2))))],
  ];
  await as(db, "wjsLeader", async (q, sys) => {
    // The size case is measured as the database stores it.
    const big = cases.at(-1)[1];
    const size = (await sys("select octet_length($1::jsonb::text) n", [JSON.stringify(big)])).rows[0].n;
    assert.ok(size > 30000, `size ${size}`);
    for (const [label, d] of cases) await refused(saveC(q, "x", d), /bad_format/, label);
    await refused(saveC(q, "x", doc(p(t("y".repeat(3001))))), /answer_too_long/, "too long");
  });
});

// Who may save is unchanged (B.8): today's rules, as in monthly-checkins.test.mjs, with a document.
test("B.8: who may save is unchanged; another AO, board readers and former members are refused", async () => {
  for (const [who, ok] of [["wjsLeader", true], ["wjsContributor", true], ["admin", true], ["staff", true],
    ["wjytLeader", false], ["board", false], ["former", false]]) {
    await as(db, who, async (q) => {
      if (ok) assert.equal((await saveC(q, "", RICH)).row_version, 1, who);
      else await refused(saveC(q, "", RICH), /42501/, who);
    });
  }
});

test("annual report: a text answer keeps its document; refusals match the check-in; no document works as today", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const key = await openYear(sys);
    const r = await saveA(q, key, { text: "ignored", doc: RICH });
    assert.equal(r.text, docToText(RICH));
    assert.deepEqual(r.doc, RICH);
    const h = (await sys("select text_value, text_doc from report_answer_history where answer_id = $1", [r.id])).rows[0];
    assert.equal(h.text_value, docToText(RICH));
    assert.deepEqual(h.text_doc, RICH);
    await refused(saveA(q, key, { doc: doc(p(t("x", [{ type: "link", attrs: { href: "javascript:x" } }]))) }, 1), /bad_format/, "js link");
    await refused(saveA(q, key, { doc: "<b>x</b>" }, 1), /bad_format/, "string doc");
    const plain = await saveA(q, key, { text: " plain " }, 1);
    assert.equal(plain.text, "plain");
    assert.equal(plain.doc, null);
  });
  // B.7: a new snapshot (made when an administrator finalizes) carries the document.
  await as(db, "admin", async (q, sys) => {
    const key = await openYear(sys);
    await saveA(q, key, { doc: RICH });
    const snap = (await sys("select app.build_snapshot($1, 2026) s", [ORG.WJS])).rows[0].s;
    assert.deepEqual(snap.answers[key].doc, RICH);
    assert.equal(snap.answers[key].text, docToText(RICH));
  });
  await as(db, "wjytLeader", async (q, sys) => {
    const key = await openYear(sys);
    await refused(saveA(q, key, { doc: RICH }, 0, ORG.WJS), /not_allowed|42501/, "other AO");
  });
});

// Step 12 fixes (Dillon's hand check, 2026-11-17; migration 20261117000001): a top-level list may carry an
// indent of 0 to 3. The plain copy ignores it, as docToText does; anything else on a list is still refused.
test("a top-level list's indent is kept; the plain copy is unchanged; other list attributes are refused", async () => {
  const ind = (type, attrs, ...items) => ({ type, attrs, content: items });
  const ok = doc(ind("bulletList", { indent: 2 }, li(p(t("Rehearsals")), ul(li(p(t("Strings")))))), ind("orderedList", { indent: 0 }, li(p(t("One")))));
  await as(db, "wjsLeader", async (q) => {
    const r = await saveC(q, "x", ok);
    assert.deepEqual(r.body_doc, ok);
    assert.equal(r.body, docToText(ok));
    assert.equal(r.body, "• Rehearsals\n  • Strings\n1. One");
    const bad = [
      ["list indent 4", doc(ind("bulletList", { indent: 4 }, li(p(t("x")))))],
      ["list indent text", doc(ind("bulletList", { indent: "1" }, li(p(t("x")))))],
      ["list start", doc(ind("orderedList", { start: 3 }, li(p(t("x")))))],
      ["nested list indent", doc(ul(li(p(t("x")), ind("bulletList", { indent: 1 }, li(p(t("y")))))))],
      ["list attrs not an object", doc(ind("bulletList", [1], li(p(t("x")))))],
    ];
    for (const [label, d] of bad) await refused(saveC(q, "x", d, 1), /bad_format/, label);
  });
});

// Migration 20261117000002: a lead item (empty first line, then a list) has no line of its own, as in docToText.
test("a lead item has no line of its own in the database's plain copy", async () => {
  const d = doc(p(t("Intro")), ul(li(p(), ul(li(p(t("A"))), li(p(t("A2"))))), li(p(t("B"))), li(p()), li(p(t("C")))));
  await as(db, "wjsLeader", async (q) => {
    const r = await saveC(q, "x", d);
    assert.equal(r.body, docToText(d));
    assert.equal(r.body, "Intro\n  • A\n  • A2\n• B\n• \n• C");
    const n = doc(p(t("Intro")), ol(li(p(), ol(li(p(t("a"))))), li(p(t("b"))), li(p(t("c")))));
    const r2 = await saveC(q, "x", n, 1);
    assert.equal(r2.body, docToText(n));
    assert.equal(r2.body, "Intro\n  1. a\n1. b\n2. c");
  });
});

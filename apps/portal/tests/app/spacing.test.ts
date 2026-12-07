// Step 17 (docs/tasks/task-17-section-spacing-criteria.md): the approved spacing tokens and SPC-01.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const noComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = noComments(read("app/tokens.css"));
const globals = noComments(read("app/globals.css"));

test("A.1: the eight approved spacing tokens, once each, in the light block only (the same in dark)", () => {
  const found = [...tokens.matchAll(/(--space-\d+)\s*:\s*([^;]+);/g)].map((m) => `${m[1]}: ${m[2].trim()}`);
  assert.deepEqual(found, [4, 8, 12, 16, 24, 32, 40, 48].map((n) => `--space-${n}: ${n}px`));
});

test("B.1/B.2: SPC-01 gives 24px from the token, leaves .cards and .score-group out, and skips boxes inside a box", () => {
  const rule = (globals.match(/:where\(:not\(\.cards[^{]*\{[^}]*\}/)?.[0] ?? "").replace(/\s+/g, " ");
  const boxes = "(.card, .section, .notice, .message, .confirm, .draft-flag, .cover, .thanks, .table-wrap)";
  assert.ok(rule.startsWith(":where(:not(.cards, .score-group)) > :where" + boxes), "grids left out; the box before");
  assert.ok(rule.includes("+ :is" + boxes + ":where(:not(:is(.card, .section, main > form.form) *))"), "the box after, not inside a box");
  assert.match(rule, /\{ margin-top: var\(--space-24\); \}$/);
});

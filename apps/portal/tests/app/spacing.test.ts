// Step 17 (docs/tasks/task-17-section-spacing-criteria.md): the approved spacing tokens and SPC-01.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const noComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = noComments(read("../../packages/portal-core/styles/tokens.css"));
const domainsDir = join(root, "../../packages/portal-core/styles/domains");
const globals = noComments(
  readdirSync(domainsDir)
    .filter((f) => f.endsWith(".css") && f !== "index.css")
    .map((f) => readFileSync(join(domainsDir, f), "utf8"))
    .join("\n"),
);

test("A.1: the eight approved spacing tokens, once each, in the light block only (the same in dark)", () => {
  const found = [...tokens.matchAll(/(--space-\d+)\s*:\s*([^;]+);/g)].map((m) => `${m[1]}: ${m[2].trim()}`);
  assert.deepEqual(found, [4, 8, 12, 16, 24, 32, 40, 48].map((n) => `--space-${n}: ${n}px`));
});

test("B.1/B.2: SPC-01 gives 24px from the token, leaves cards and .score-group out, and skips boxes inside a box", () => {
  const rule = (globals.match(/:where\(:not\(\[data-ui~="cards"\][\s\S]*?\{[\s\S]*?\}/)?.[0] ?? "").replace(/\s+/g, " ");
  assert.ok(rule.includes(':where(:not([data-ui~="cards"], .score-group))'), "grids left out");
  assert.ok(
    rule.includes(
      '> :where([data-ui~="card"], [data-ui~="section"], [data-ui~="notice"], [data-ui~="message"], [data-ui~="confirm"], [data-ui~="draft-flag"], [data-ui~="cover"], [data-ui~="thanks"], [data-ui~="table-wrap"])',
    ),
    "the box before",
  );
  assert.ok(
    rule.includes(
      '+ :is([data-ui~="card"], [data-ui~="section"], [data-ui~="notice"], [data-ui~="message"], [data-ui~="confirm"], [data-ui~="draft-flag"], [data-ui~="cover"], [data-ui~="thanks"], [data-ui~="table-wrap"])',
    ),
    "the box after",
  );
  assert.ok(rule.includes(':not(:is([data-ui~="card"], [data-ui~="section"], main > form[data-ui~="form"]) *)'), "not inside a box");
  assert.match(rule, /margin-top: var\(--space-24\);/);
});

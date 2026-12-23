// Style batch 5 (docs/tasks/task-style-batch-5-criteria.md): theme choice, tokens, focus ring, breakpoints, and no
// stray colors (A.1, A.3, B.1 to B.3, D.2, D.7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { THEMES, THEME_COOKIE, parseTheme, themeAttribute } from "@mc/portal-core/theme";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const tokens = read("../../packages/portal-core/styles/tokens.css");
const domainsDir = join(root, "../../packages/portal-core/styles/domains");
const globals = readdirSync(domainsDir)
  .filter((f) => f.endsWith(".css") && f !== "index.css")
  .map((f) => readFileSync(join(domainsDir, f), "utf8"))
  .join("\n");
const noComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

test("the cookie and the account value: only the three choices; anything else is Match my device", () => {
  assert.deepEqual([...THEMES], ["device", "light", "dark"]);
  assert.equal(THEME_COOKIE, "caswj-theme");
  for (const t of THEMES) assert.equal(parseTheme(t), t);
  for (const bad of [undefined, null, "", "Dark", "auto", "dark;x", 1]) assert.equal(parseTheme(bad), "device");
});

test("the <html> attribute: light and dark are written; Match my device writes none", () => {
  assert.equal(themeAttribute("light"), "light");
  assert.equal(themeAttribute("dark"), "dark");
  assert.equal(themeAttribute("device"), undefined);
});

// Token blocks: the light :root block and the two dark blocks (data-theme="dark", and device-dark with no data-theme).
const lightBlock = noComments(tokens.slice(tokens.indexOf(":root {"), tokens.indexOf("@media screen")));
const darkBlocks = [...tokens.matchAll(/\/\* dark-tokens:start \*\/([\s\S]*?)\/\* dark-tokens:end \*\//g)].map((m) => m[1].trim());
const decls = (block: string) =>
  Object.fromEntries([...block.matchAll(/(--[\w-]+|color-scheme)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim().replace(/\s+/g, " ")]));

test("dark applies on screen by data-theme or by the device; the two dark blocks are the same; print stays light", () => {
  assert.equal(darkBlocks.length, 2);
  assert.equal(darkBlocks[0], darkBlocks[1], "both dark blocks hold the same values");
  assert.match(tokens, /@media screen \{\s*:root\[data-theme="dark"\] \{/);
  assert.match(tokens, /@media screen and \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme\]\) \{/);
  const dark = decls(darkBlocks[0]);
  const light = decls(lightBlock);
  for (const k of Object.keys(dark)) assert.ok(k in light, `${k} has a light value too`);
  assert.equal(light["color-scheme"], "light");
  assert.equal(dark["color-scheme"], "dark");
});

function channel(hex: string, i: number) {
  return parseInt(hex.slice(i, i + 2), 16) / 255;
}
function linear(c: number) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function luminance(hex: string) {
  const n = hex.replace("#", "");
  return 0.2126 * linear(channel(n, 0)) + 0.7152 * linear(channel(n, 2)) + 0.0722 * linear(channel(n, 4));
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("B.1: the approved THM-01 dark values; light values unchanged", () => {
  const dark = decls(darkBlocks[0]);
  const light = decls(lightBlock);
  const expectDark: Record<string, string> = {
    "--caswj-navy": "#eef2f7", "--caswj-paper": "#1a3358", "--caswj-panel": "#000d1e", "--caswj-header": "#163056",
    "--caswj-footer": "#122844", "--caswj-mist": "#243e66", "--caswj-rule": "#8b97a8", "--caswj-muted": "#a3b3c6",
    "--caswj-ink-soft": "#c8d3e0", "--caswj-teal-deep": "#e8a030", "--caswj-problem-tint": "#3a1730",
    "--caswj-status-good-bg": "#10362f", "--caswj-status-warn-bg": "#3b2f12", "--caswj-status-bad-bg": "#3f1626",
    "--caswj-fill-brand": "#202848", "--caswj-fill-strong": "#eef2f7", "--caswj-on-strong": "#202848",
    "--caswj-fill-action": "#e8a030", "--caswj-on-action": "#202848", "--caswj-focus": "#eef2f7",
  };
  for (const [k, v] of Object.entries(expectDark)) assert.equal(dark[k], v, k);
  const expectLight: Record<string, string> = {
    "--caswj-navy": "#202848", "--caswj-paper": "#ffffff", "--caswj-muted": "#4a5a70", "--caswj-ink-soft": "#3d4a66",
    "--caswj-mist": "#edf1f6", "--caswj-panel": "#f4f6f9", "--caswj-header": "#ffffff", "--caswj-footer": "#ffffff",
    "--caswj-rule": "#d6dde7", "--caswj-teal-deep": "#202848",
    "--caswj-gold": "#e8a030", "--caswj-pink": "#a33b24", "--caswj-teal": "#e85838", "--caswj-focus": "#202848",
    "--caswj-on-brand": "#ffffff", "--caswj-on-accent": "#202848", "--caswj-focus-on-brand": "#ffffff",
  };
  for (const [k, v] of Object.entries(expectLight)) assert.equal(light[k], v, k);
  for (const k of ["--caswj-gold", "--caswj-pink", "--caswj-teal", "--caswj-on-brand", "--caswj-on-accent"]) {
    assert.ok(!(k in dark), `${k} keeps its brand value in dark`);
  }
});

test("B.1: dark layout surfaces stay distinct; text is 4.5:1 and borders are 3:1", () => {
  const dark = decls(darkBlocks[0]);
  const surfaces = {
    main: dark["--caswj-panel"],
    header: dark["--caswj-header"],
    footer: dark["--caswj-footer"],
    card: dark["--caswj-paper"],
    hover: dark["--caswj-mist"],
    sidebar: dark["--caswj-fill-brand"],
  };
  const unique = new Set(Object.values(surfaces));
  assert.equal(unique.size, Object.values(surfaces).length, "each layout surface has its own dark background");
  for (const [name, bg] of Object.entries(surfaces)) {
    assert.ok(contrast(dark["--caswj-navy"], bg) >= 4.5, `${name} body text`);
    assert.ok(contrast(dark["--caswj-muted"], bg) >= 4.5, `${name} muted text`);
    assert.ok(contrast(dark["--caswj-teal-deep"], bg) >= 4.5, `${name} links`);
    assert.ok(contrast(dark["--caswj-rule"], bg) >= 3, `${name} border`);
  }
  assert.ok(contrast("#ffffff", surfaces.sidebar) >= 4.5, "sidebar text");
  assert.ok(contrast(dark["--caswj-rule"], surfaces.sidebar) >= 3, "sidebar border");
});

test("A.1: one focus token; every ring is 2px on it; no 3px or deep-teal ring is left", () => {
  const css = noComments(globals);
  const outlines = [...css.matchAll(/outline(?:-color)?\s*:\s*([^;]+);/g)].map((m) => m[1].trim());
  for (const o of outlines) {
    if (o === "none" || o === "0") continue;
    assert.match(o, /^(2px solid )?var\(--caswj-(focus|focus-on-brand|on-strong)\)$/, `outline: ${o}`);
  }
  assert.doesNotMatch(css, /outline\s*:\s*3px/);
  assert.doesNotMatch(css, /outline(?:-color)?\s*:\s*[^;]*teal-deep/);
});

test("A.2: the radius tokens: buttons 6px, sidebar links 10px", () => {
  const light = decls(lightBlock);
  assert.equal(light["--caswj-radius-button"], "6px");
  assert.equal(light["--caswj-radius-nav"], "10px");
  assert.match(read("../../packages/ui/src/components/layout/side-nav.tsx"), /const itemClass =\s*"[^"]*rounded-\[10px\]/);
  const buttons = read("../../packages/ui/src/components/button-variants.ts");
  assert.match(buttons, /rounded-\[var\(--radius-button\)\]/);
});

test("A.3: only the two breakpoints, 767 (with its 768 partner) and 560", () => {
  const widths = [...noComments(globals).matchAll(/@media[^{]*?\((max|min)-width:\s*(\d+)px\)/g)].map((m) => `${m[1]}-${m[2]}`);
  assert.ok(widths.length > 0);
  for (const w of widths) assert.ok(["max-767", "min-768", "max-560"].includes(w), w);
});

// B.3: colors that stay the same in both themes and are allowed outside app/tokens.css. Listed in the checkpoint report.
const SAME_IN_BOTH = [
  // White on navy brand surfaces (sidebar hover, dividers, scroll bar, progress track, rail): navy in both themes.
  /^rgba\(255, 255, 255, 0\.\d+\)$/,
  // The annual report cover art (an illustration, not a surface).
  /^#(FF5E9F|F0703A|4D6E86|3A9E8C|B8DC4F|4F8A6E|F77AA8|B9877E|5F8C8A|7FAE6A|A9D058)$/,
  /^rgba\((255, 94, 159|240, 112, 58|77, 110, 134|58, 158, 140|184, 220, 79|79, 138, 110), 0\)$/,
  // The expand button laid over a photo (spaces or Tailwind arbitrary underscores).
  /^rgba\(0[,\s_]+24[,\s_]+54[,\s_]+0\.(45|7)\)$/,
];
const COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;

function literalColors(text: string): string[] {
  return [...text.matchAll(COLOR)].map((m) => m[0]).filter((c) => !/^rgba?\(var\(/.test(c));
}

test("B.3: no literal color in app/globals.css outside the same-in-both list", () => {
  const found = literalColors(noComments(globals)).filter((c) => !SAME_IN_BOTH.some((re) => re.test(c)));
  assert.deepEqual(found, []);
});

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(join(root, dir))) {
    const p = `${dir}/${f}`;
    if (statSync(join(root, p)).isDirectory()) walk(p, out);
    else if (p.endsWith(".tsx")) out.push(p);
  }
  return out;
}

test("B.3: no literal color in components or pages (the fishbone tool keeps its own light page)", () => {
  const files = [...walk("components"), ...walk("../../packages/portal-core/src/components"), ...walk("app")].filter((f) => !f.startsWith("app/fishbone-tool/"));
  assert.ok(files.length > 50);
  const found = files.flatMap((f) =>
    literalColors(read(f).replace(/\/\/.*$/gm, "")).filter((c) => !SAME_IN_BOTH.some((re) => re.test(c))).map((c) => `${f}: ${c}`));
  assert.deepEqual(found, []);
});

test("B.6: the page wordmark switches with the theme; the sidebar keeps the white one", () => {
  assert.match(read("../../packages/portal-core/src/components/Wordmark.tsx"), /data-tone=\{color\}/);
  assert.match(read("app/(public)/layout.tsx"), /<Wordmark color="page" \/>/);
  assert.doesNotMatch(read("app/(public)/layout.tsx") + read("app/not-found.tsx"), /color="navy"/);
});

test("D.7: the server writes data-theme from the cookie before the page is sent; sign-out clears it", () => {
  assert.match(read("app/layout.tsx"), /data-theme=\{theme\}/);
  assert.match(read("../../packages/portal-core/src/auth/sign-in.ts"), /UserProfile\.where[\s\S]*preferenceTheme/);
  assert.match(read("app/(public)/sign-in/actions.ts"), /signOut[\s\S]*delete\(\{ name: THEME_COOKIE/);
});

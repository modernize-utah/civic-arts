// Help (docs/tasks/task-help-criteria.md): which guides each person sees, and a small reader for the guide files
// (docs/guide/*.md). No database access and no package, so tests can import it.

export type GuideId = "getting-started" | "ao-members" | "ao-chairs" | "caswj-staff" | "board-reviewers" | "administrators" | "developers";

export const GUIDES: { id: GuideId; title: string; for: string }[] = [
  { id: "getting-started", title: "Getting started", for: "Everyone" },
  { id: "ao-members", title: "AO members", for: "AO leaders and contributors" },
  { id: "ao-chairs", title: "AO Chair or Vice Chair", for: "Chairs and Vice Chairs" },
  { id: "caswj-staff", title: "CASWJ staff", for: "CASWJ staff" },
  { id: "board-reviewers", title: "Board reviewers", for: "Board reviewers" },
  { id: "administrators", title: "Administrators", for: "Administrators and the Executive Director" },
  { id: "developers", title: "Developers", for: "People building the portal (administrators only)" },
];

export type HelpAccess = {
  is_admin: boolean; reads_all_orgs?: boolean; sees_annual?: boolean; sees_onboarding?: boolean; sees_board?: boolean;
};

export type ContextualHelp = {
  guideId: GuideId;
  title: string;
  sectionId: string;
  blocks: Block[];
};

// The guides a person sees, most specific first, Getting started last (criteria 2; decision 4).
export function guidesFor(a: HelpAccess): GuideId[] {
  if (a.is_admin) return ["administrators", "caswj-staff", "ao-chairs", "ao-members", "board-reviewers", "developers", "getting-started"];
  const out: GuideId[] = [];
  if (a.reads_all_orgs) out.push("caswj-staff");
  if (a.sees_onboarding) out.push("ao-chairs");
  if (a.sees_annual && !a.reads_all_orgs) out.push("ao-members");
  if (a.sees_board) out.push("board-reviewers");
  out.push("getting-started");
  return out;
}

// The guide files are plain Markdown with a page marker under each section heading.
export type Block =
  | { kind: "h1" | "h2" | "h3"; text: string; id: string; pages: string[] }
  | { kind: "p"; text: string }
  | { kind: "meta"; items: { label: string; value: string }[] }
  | { kind: "ol" | "ul"; items: { text: string; sub: string[] }[] }
  | { kind: "img"; alt: string; src: string }
  | { kind: "table"; head: string[]; rows: string[][] };

export const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const META = /^(Published|Last Revised|Version|Reviewed for portal version|Owner): (.+)$/;

export function parseGuide(text: string): Block[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = /^(#{1,3}) (.+)$/.exec(line);
    if (h) {
      const pages: string[] = [];
      let j = i + 1;
      for (; j < lines.length; j++) {
        const m = /^<!-- page: (\S+) -->$/.exec(lines[j].trim());
        if (!m) break;
        pages.push(m[1]);
      }
      const kind = (["h1", "h2", "h3"] as const)[h[1].length - 1];
      blocks.push({ kind, text: h[2], id: slug(h[2]), pages });
      i = j;
      continue;
    }
    if (META.test(line)) {
      const items: { label: string; value: string }[] = [];
      while (i < lines.length && META.test(lines[i])) {
        const m = META.exec(lines[i])!;
        items.push({ label: m[1], value: m[2] });
        i++;
      }
      blocks.push({ kind: "meta", items });
      continue;
    }
    const img = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line.trim());
    if (img) { blocks.push({ kind: "img", alt: img[1], src: img[2] }); i++; continue; }
    if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        const cells = lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^-+$/.test(c))) rows.push(cells);
        i++;
      }
      blocks.push({ kind: "table", head: rows[0] ?? [], rows: rows.slice(1) });
      continue;
    }
    const ol = /^\d+\. (.+)$/;
    const ul = /^- (.+)$/;
    if (ol.test(line) || ul.test(line)) {
      const kind = ol.test(line) ? "ol" : "ul";
      const re = kind === "ol" ? ol : ul;
      const items: { text: string; sub: string[] }[] = [];
      while (i < lines.length) {
        const m = re.exec(lines[i]);
        const sub = /^\s{2,}- (.+)$/.exec(lines[i]);
        if (m) items.push({ text: m[1], sub: [] });
        else if (sub && items.length) items[items.length - 1].sub.push(sub[1]);
        else break;
        i++;
      }
      blocks.push({ kind, items });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#|\||!\[|\d+\. |- |<!--)/.test(lines[i]) && !META.test(lines[i])) {
      para.push(lines[i].trim());
      i++;
    }
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    else i++;
  }
  return blocks;
}

// Inline formatting: **bold** and `code`.
export type Inline = { text: string; bold?: boolean; code?: boolean };
export function inline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push(m[1] !== undefined ? { text: m[1], bold: true } : { text: m[2], code: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

// Every page a guide section covers, for "Help for this page" and the coverage test.
export const pagesIn = (blocks: Block[]) =>
  blocks.flatMap((b) => (b.kind === "h1" || b.kind === "h2" || b.kind === "h3" ? b.pages.map((page) => ({ page, id: b.id })) : []));

// The page a path belongs to: the longest covered prefix ("/people/123" -> "/people").
export function pageFor(path: string, covered: string[]): string | null {
  const clean = path.split("?")[0].replace(/\/+$/, "") || "/";
  const hits = covered.filter((p) => p === clean || (p !== "/" && clean.startsWith(`${p}/`)));
  if (hits.length === 0) return covered.includes("/") && clean === "/" ? "/" : null;
  return hits.sort((a, b) => b.length - a.length)[0];
}

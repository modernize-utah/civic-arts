import "server-only";
import { readFileSync } from "node:fs";
import { brandPalette } from "@mc/brand";
import path from "node:path";
import type { ReactNode } from "react";
import { Circle, Document, Image, Link, Page, Path, Polygon, Rect, Svg, Text, View, Defs, LinearGradient, Stop, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { cleanDoc, isLeadItem, type RichDoc, type RichNode } from "@mc/portal-core/annual/rich-text";
import { BUDGET_ANSWER, BUDGET_PROMPT, CAPACITY_CHOICES, fillPrompt, photoCredit, SECTIONS, utahDate, utahDateTime, volunteersText } from "@mc/portal-core/annual/format";
import { finalFileName, scoreText } from "./review";
import type { ReportData, SnapAnswer, SnapQuestion } from "./report-data";
import { APPROVED_CHANNELS, AVOIDED_CHANNELS, CHANNEL_LABEL, NOT_APPROVED, PROFILE_QUESTIONS, docTypeText, isAvoided } from "@mc/portal-core/annual/org-profile";

// Task 4.6: the final report PDF (US Letter, portrait), made on the server from the frozen snapshot only.
// The cover follows the approved design: the gradient and the official white wordmark (drawn from the
// official SVG file's own shapes, never retyped or recolored).

const NAVY = brandPalette.navy;
const TEAL = brandPalette.accent;
const PINK = brandPalette.accentDeep;
const GOLD = brandPalette.gold;
const RULE = brandPalette.rule;
const MUTED = brandPalette.muted;
const LINK = brandPalette.navy;

type Shape = { kind: "path" | "polygon" | "rect"; attrs: Record<string, string> };
let wordmark: { viewBox: string; shapes: Shape[] } | null = null;
function loadWordmark() {
  if (wordmark) return wordmark;
  const svg = readFileSync(path.join(process.cwd(), "public", "brand", "caswj_text_white_transparent.svg"), "utf8");
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 798.26 208.38";
  const shapes: Shape[] = [];
  for (const m of svg.matchAll(/<(path|polygon|rect)\s([^>]*?)\/?>/g)) {
    const attrs: Record<string, string> = {};
    for (const a of m[2].matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) attrs[a[1]] = a[2];
    shapes.push({ kind: m[1] as Shape["kind"], attrs });
  }
  wordmark = { viewBox, shapes };
  return wordmark;
}

function Wordmark({ width }: { width: number }) {
  const w = loadWordmark();
  const [, , vw, vh] = w.viewBox.split(/\s+/).map(Number);
  return (
    <Svg viewBox={w.viewBox} style={{ width, height: (width * vh) / vw }}>
      {w.shapes.map((s, i) =>
        s.kind === "path" ? <Path key={i} d={s.attrs.d} fill={brandPalette.paper} />
        : s.kind === "polygon" ? <Polygon key={i} points={s.attrs.points} fill={brandPalette.paper} />
        : <Rect key={i} x={s.attrs.x} y={s.attrs.y} width={s.attrs.width} height={s.attrs.height} fill={brandPalette.paper} />)}
    </Svg>
  );
}

const st = StyleSheet.create({
  page: { paddingTop: 54, paddingBottom: 60, paddingHorizontal: 54, fontFamily: "Helvetica", fontSize: 10.5, color: NAVY, lineHeight: 1.45 },
  cover: { padding: 0, fontFamily: "Helvetica", color: brandPalette.paper, backgroundColor: NAVY },
  coverArt: { height: 300, position: "relative", alignItems: "center", justifyContent: "center" },
  coverInner: { paddingHorizontal: 54, paddingTop: 36 },
  kicker: { fontFamily: "Helvetica-Bold", fontSize: 10, letterSpacing: 1.5, color: GOLD, textTransform: "uppercase" },
  coverTitle: { fontFamily: "Helvetica-Bold", fontSize: 34, marginTop: 10 },
  coverOrg: { fontFamily: "Helvetica-Bold", fontSize: 18, marginTop: 8 },
  coverMeta: { fontSize: 11, marginTop: 18, color: brandPalette.onBrandSoft },
  h2: { fontFamily: "Helvetica-Bold", fontSize: 16, paddingBottom: 6, borderBottomWidth: 2, borderBottomColor: NAVY, marginBottom: 10, marginTop: 4 },
  h4: { fontFamily: "Helvetica-Bold", fontSize: 11.5, marginBottom: 3 },
  section: { marginBottom: 18 },
  q: { borderLeftWidth: 3, borderLeftColor: RULE, paddingLeft: 10, marginBottom: 12 },
  prompt: { color: MUTED, marginBottom: 4 },
  answer: { borderWidth: 1, borderColor: RULE, borderRadius: 4, padding: 7, marginTop: 3 },
  muted: { color: MUTED },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: RULE, paddingVertical: 4 },
  cellName: { width: "35%", fontFamily: "Helvetica-Bold" },
  cell: { width: "65%" },
  photos: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  photo: { width: 240, marginBottom: 8 },
  photoImg: { width: 240, height: 180, objectFit: "cover", borderRadius: 4 },
  credit: { fontSize: 9, color: MUTED, marginTop: 3 },
  scores: { flexDirection: "row", gap: 10, marginBottom: 12 },
  score: { flexGrow: 1, backgroundColor: NAVY, color: brandPalette.paper, borderRadius: 6, padding: 12, borderBottomWidth: 4 },
  scoreBig: { fontFamily: "Helvetica-Bold", fontSize: 28 },
  scoreName: { fontFamily: "Helvetica-Bold", fontSize: 8.5, letterSpacing: 1, textTransform: "uppercase", marginTop: 4 },
  // Placed from the top of the US Letter page (792 pt): a "bottom" position is misplaced for the page-number
  // line, which is drawn after the page is laid out.
  footerLeft: { position: "absolute", top: 752, left: 54, width: 300, fontSize: 8.5, lineHeight: 1, color: MUTED },
  footerRight: { position: "absolute", top: 752, left: 408, width: 150, fontSize: 8.5, lineHeight: 1, color: MUTED, textAlign: "right" },
});

function lines(q: SnapQuestion, a: SnapAnswer | undefined, venues: ReportData["venues"]): string[] {
  if (!a) return [];
  if (q.answer_type === "number") return a.number === null || a.number === undefined ? [] : [Number(a.number).toLocaleString("en-US")];
  if (q.answer_type === "entries") return Array.isArray(a.list) ? (a.list as string[]).filter(Boolean) : [];
  if (q.answer_type === "venue_capacity") {
    const v = a.list && !Array.isArray(a.list) ? (a.list as Record<string, string>) : {};
    return venues.filter((x) => v[x.id]).map((x) => `${x.name}: ${CAPACITY_CHOICES.find((c) => c.value === v[x.id])?.label ?? v[x.id]}`);
  }
  return a.text ? [a.text] : [];
}

// Step 12 (FLD-15 C.3): a formatted answer. Bold and italic use the PDF's own Helvetica faces (no font file
// needed); the bullet shapes (disc, circle, square) are drawn, since the standard PDF fonts have no circle or
// square glyph. Numbers go 1, a, i by level. Paragraph and whole-list indents are 28px steps (21pt).
const face = (b: boolean, i: boolean) => (b && i ? "Helvetica-BoldOblique" : b ? "Helvetica-Bold" : i ? "Helvetica-Oblique" : "Helvetica");
const alpha = (n: number) => { let out = ""; for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) out = String.fromCharCode(97 + ((x - 1) % 26)) + out; return out; };
const roman = (n: number) => [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]
  .reduce((acc, [v, r]) => { while (acc.n >= (v as number)) { acc.s += r; acc.n -= v as number; } return acc; }, { n, s: "" }).s;

function pdfInline(nodes: RichNode[] = []): ReactNode[] {
  return nodes.map((n, i) => {
    if (n.type === "hardBreak") return "\n";
    const has = (t: string) => (n.marks ?? []).some((m) => m.type === t);
    const link = (n.marks ?? []).find((m) => m.type === "link");
    const style = { fontFamily: face(has("bold"), has("italic")), textDecoration: has("underline") || link ? ("underline" as const) : undefined, color: link ? LINK : undefined };
    return link && link.type === "link" ? <Link key={i} src={link.attrs.href} style={style}>{n.text}</Link> : <Text key={i} style={style}>{n.text}</Text>;
  });
}

function pdfBlock(n: RichNode, key: number, depth: number): ReactNode {
  if (n.type === "paragraph") return <Text key={key} style={{ marginLeft: (n.attrs?.indent ?? 0) * 21, marginBottom: 3 }}>{n.content ? pdfInline(n.content) : " "}</Text>;
  const ordered = n.type === "orderedList";
  // A lead item (Tab on a first bullet) has no marker, no empty line and no number of its own.
  let number = 0;
  const numbers = (n.content ?? []).map((item) => (isLeadItem(item) ? 0 : ++number));
  return (
    <View key={key} style={{ marginLeft: (n.attrs?.indent ?? 0) * 21 }}>
      {(n.content ?? []).map((item, j) => (
        <View key={j} style={{ flexDirection: "row" }} wrap={false}>
          <View style={{ width: 16, paddingTop: ordered ? 0 : 5 }}>
            {!numbers[j] ? null : ordered ? <Text>{depth === 1 ? numbers[j] : depth === 2 ? alpha(numbers[j]) : roman(numbers[j])}.</Text>
              : <Svg viewBox="0 0 6 6" style={{ width: 4.5, height: 4.5 }}>
                  {depth === 1 ? <Circle cx="3" cy="3" r="3" fill={NAVY} />
                    : depth === 2 ? <Circle cx="3" cy="3" r="2.4" stroke={NAVY} strokeWidth={1.1} fill="none" />
                    : <Rect x="0" y="0" width="6" height="6" fill={NAVY} />}
                </Svg>}
          </View>
          <View style={{ flex: 1 }}>{(item.content ?? []).slice(numbers[j] ? 0 : 1).map((c, k) => pdfBlock(c, k, c.type === "paragraph" ? depth : depth + 1))}</View>
        </View>
      ))}
    </View>
  );
}

function RichPdf({ doc, text }: { doc: RichDoc | null; text: string | null }) {
  const d = cleanDoc(doc);
  if (!d) return <Text>{text}</Text>;
  return <View>{d.content.map((b, i) => pdfBlock(b, i, 1))}</View>;
}

export type PdfFinal = { snapshot: ReportData; version: number; status: string; finalized_at: string; reason: string | null };

function FinalDoc({ f, photos }: { f: PdfFinal; photos: Record<string, { data: Buffer; format: "jpg" | "png" }> }) {
  const d = f.snapshot;
  const y = d.year;
  const title = (k: string) => SECTIONS.find((x) => x.key === k)?.title ?? k;
  const approved = (k: string) => (d.sections[k]?.approved ? `Approved${d.sections[k]?.approved_by ? ` by ${d.sections[k].approved_by}` : ""}` : "Not approved");
  const t = d.tracking;
  const n = d.numbers;
  const r = d.report;
  const b = d.board;
  const label = `${d.organization.short_name} ${y} Annual Report, Final v${f.version}`;
  const footer = [
    <Text key="fl" style={st.footerLeft} fixed>{label}</Text>,
    <Text key="fr" style={st.footerRight} fixed render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />,
  ];
  const head = (k: string) => (
    <View wrap={false} minPresenceAhead={60}>
      <Text style={st.h2}>{title(k)}</Text>
      <Text style={[st.muted, { marginBottom: 6 }]}>{approved(k)}</Text>
    </View>
  );
  return (
    <Document title={finalFileName(d.organization.short_name, y, f.version).replace(/\.pdf$/, "")} author="Cultural Arts Society of West Jordan">
      <Page size="LETTER" style={st.cover}>
        <View style={st.coverArt}>
          <Svg viewBox="0 0 612 300" style={{ position: "absolute", top: 0, left: 0, width: 612, height: 300 }}>
            <Defs>
              <LinearGradient id="g" x1="0" y1="0" x2="1" y2="0.3">
                <Stop offset="0" stopColor={brandPalette.navy} />
                <Stop offset="0.35" stopColor={brandPalette.accentDeep} />
                <Stop offset="0.6" stopColor={brandPalette.accent} />
                <Stop offset="0.85" stopColor={brandPalette.gold} />
                <Stop offset="1" stopColor={brandPalette.lime} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="612" height="300" fill="url(#g)" />
          </Svg>
          <Wordmark width={330} />
        </View>
        <View style={st.coverInner}>
          <Text style={st.kicker}>Annual report</Text>
          <Text style={st.coverTitle}>{y} Annual Report</Text>
          <Text style={st.coverOrg}>{d.organization.name}</Text>
          <Text style={st.coverMeta}>
            {f.status === "final" ? "Final" : "Final: not submitted by the deadline"}, version {f.version}, finalized {utahDate(f.finalized_at)}
          </Text>
          {r?.locked && r.ack_name && <Text style={st.coverMeta}>Submitted by {r.ack_name}, {r.ack_role}{r.submitted_at ? `, ${utahDateTime(r.submitted_at)}` : ""}</Text>}
          {f.reason && <Text style={st.coverMeta}>Amended: {f.reason}</Text>}
        </View>
      </Page>

      <Page size="LETTER" style={st.page}>
        {b && (
          <View style={st.section}>
            <Text style={st.h2}>The Board&apos;s results</Text>
            {b.results && b.results.members_counted > 0 ? (
              <View style={st.scores}>
                <View style={[st.score, { borderBottomColor: GOLD }]}><Text style={[st.scoreBig, { color: GOLD }]}>{scoreText(b.results.overall)} / 10</Text><Text style={st.scoreName}>Overall (40% Wellness, 60% Impact)</Text></View>
                <View style={[st.score, { borderBottomColor: TEAL }]}><Text style={[st.scoreBig, { color: TEAL }]}>{scoreText(b.results.wellness)} / 10</Text><Text style={st.scoreName}>Wellness</Text></View>
                <View style={[st.score, { borderBottomColor: PINK }]}><Text style={[st.scoreBig, { color: PINK }]}>{scoreText(b.results.impact)} / 10</Text><Text style={st.scoreName}>Impact</Text></View>
              </View>
            ) : <Text style={st.muted}>No complete board scorecards.</Text>}
            {b.results && b.results.members_counted > 0 && <Text style={st.muted}>Average of {b.results.members_counted} board {b.results.members_counted === 1 ? "member" : "members"}.</Text>}
            <Text style={[st.h4, { marginTop: 8 }]}>Summarized feedback</Text>
            <Text>{b.feedback ?? "None recorded."}</Text>
            <Text style={{ marginTop: 6 }}><Text style={{ fontFamily: "Helvetica-Bold" }}>Recommended funding: </Text>{b.funding_percent === null || b.funding_percent === undefined ? "Not recorded" : `${Number(b.funding_percent)}%`}</Text>
          </View>
        )}

        {/* Step 13 (C.5): the Organization section first, from the copy frozen at submit. Document names only. */}
        {d.profile !== undefined && (() => {
          const p = d.profile;
          const order = [...APPROVED_CHANNELS, ...AVOIDED_CHANNELS].map((c) => c.key as string);
          const ticked = [...(p?.channels ?? [])].sort((a, c) => order.indexOf(a) - order.indexOf(c));
          return (
            <View style={st.section}>
              {head("organization")}
              {PROFILE_QUESTIONS.map((q) => {
                const a = p?.[q.key];
                return (
                  <View key={q.key} style={st.q}>
                    <View wrap={false} minPresenceAhead={40}>
                      <Text style={st.h4}>{q.title}</Text>
                      {q.key !== "mission" && <Text style={st.prompt}>{q.prompt}</Text>}
                    </View>
                    {a?.text ? <View style={st.answer}><RichPdf doc={a.doc} text={a.text} /></View> : <Text style={[st.answer, st.muted]}>No answer</Text>}
                  </View>
                );
              })}
              <View style={st.q} wrap={false}>
                <Text style={st.h4}>Communication channels</Text>
                {ticked.length === 0 && !p?.other_channel ? <Text style={st.muted}>None ticked</Text> : null}
                {ticked.map((c) => <Text key={c}>{CHANNEL_LABEL[c] ?? c}{isAvoided(c) ? ` (${NOT_APPROVED})` : ""}</Text>)}
                {p?.other_channel ? <Text>Other: {p.other_channel} ({NOT_APPROVED})</Text> : null}
              </View>
              <View style={st.q} wrap={false}>
                <Text style={st.h4}>Organizational documents</Text>
                {(p?.documents ?? []).length === 0 ? <Text style={st.muted}>None</Text>
                  : p!.documents.map((doc) => <Text key={doc.id}>{doc.name} ({docTypeText(doc.type)}, version {doc.version})</Text>)}
              </View>
            </View>
          );
        })()}

        <View style={st.section}>
          {head("data_tracking")}
          {t ? (
            <View>
              <Text>Volunteer hours: Logged in Time Track{n?.volunteer_hours !== null && n?.volunteer_hours !== undefined ? ` (${Number(n.volunteer_hours).toLocaleString("en-US")} hours${n.volunteers ? `, ${volunteersText(n.volunteers)}` : ""})` : ""}</Text>
              <Text>Event attendance: {t.events_with_attendance} of {t.events} events have attendance entered{n?.attendance !== null && n?.attendance !== undefined ? ` (${Number(n.attendance).toLocaleString("en-US")} attendance)` : ""}</Text>
              <Text>Committee roles as of January 31, {y + 1}: {t.committee_roles} positions recorded</Text>
              <Text>Event locations: {t.events_with_location} of {t.events} events have a venue</Text>
              <Text>{y + 1} events entered: {t.next_year_events}</Text>
            </View>
          ) : <Text style={st.muted}>Not available.</Text>}
        </View>

        <View style={st.section}>
          {head("compliance")}
          {d.compliance.length === 0 ? <Text>No key volunteers or committee members listed.</Text> : (
            Object.entries(d.compliance.reduce<Record<string, string[]>>((acc, c) => { (acc[c.name] ??= []).push(`${c.item}: ${c.state === "done" ? "done" : c.state === "due" ? "due" : c.state === "late" ? "late" : "not done"}`); return acc; }, {}))
              .map(([name, items]) => (
                <View key={name} style={st.row} wrap={false}><Text style={st.cellName}>{name}</Text><Text style={st.cell}>{items.join("; ")}</Text></View>
              ))
          )}
        </View>

        {(["reflection", "financial_compliance", "financial_planning"] as const).map((k) => (
          <View key={k} style={st.section}>
            {head(k)}
            {k === "financial_planning" && (
              <View style={st.q} wrap={false}>
                <Text style={st.h4}>1. Budget Completion Status</Text>
                <Text style={st.prompt}>{BUDGET_PROMPT(y)}</Text>
                <Text style={st.answer}>{BUDGET_ANSWER}</Text>
              </View>
            )}
            {d.questions.filter((q) => q.section === k).map((q) => {
              const ls = lines(q, d.answers[q.key], d.venues);
              const a = d.answers[q.key];
              if (q.answer_type === "text" && a?.doc && ls.length > 0) {
                return (
                  <View key={q.key} style={st.q}>
                    <View wrap={false} minPresenceAhead={40}>
                      {q.title && <Text style={st.h4}>{q.label ? `${q.label}. ` : ""}{fillPrompt(q.title, y)}</Text>}
                      <Text style={st.prompt}>{fillPrompt(q.prompt, y)}</Text>
                    </View>
                    <View style={st.answer}><RichPdf doc={a.doc} text={a.text} /></View>
                  </View>
                );
              }
              return (
                <View key={q.key} style={st.q}>
                  <View wrap={false}>
                    {q.title && <Text style={st.h4}>{q.label ? `${q.label}. ` : ""}{fillPrompt(q.title, y)}</Text>}
                    <Text style={st.prompt}>{fillPrompt(q.prompt, y)}</Text>
                    {ls.length === 0 ? <Text style={[st.answer, st.muted]}>No answer</Text> : <Text style={st.answer}>{ls[0]}</Text>}
                  </View>
                  {ls.slice(1).map((l, i) => <Text key={i} style={st.answer} minPresenceAhead={20}>{l}</Text>)}
                </View>
              );
            })}
          </View>
        ))}

        <View style={st.section}>
          {head("photos")}
          {d.photos.length === 0 ? <Text>No photos.</Text> : (
            <View style={st.photos}>
              {d.photos.map((p) => (
                <View key={p.path} style={st.photo} wrap={false}>
                  {/* react-pdf Image has no alt; jsx-a11y still flags it. */}
                  {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, not HTML */}
                  {photos[p.path] ? <Image style={st.photoImg} src={photos[p.path]} /> : <Text style={st.muted}>{p.type === "image/heic" ? "HEIC photo (not shown in the PDF)" : "Photo not available"}</Text>}
                  <Text style={st.credit}>{photoCredit(p.photographer)}{p.caption ? `. ${p.caption}` : ""}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={st.section} wrap={false}>
          <Text style={st.h2}>Final agreement and acknowledgment</Text>
          <Text>Authorized representative: {r?.locked ? r.ack_name : "Not submitted"}</Text>
          {r?.locked && <Text>Role or title: {r.ack_role}</Text>}
          {r?.locked && r.ack_date && <Text>Date: {utahDate(`${r.ack_date}T12:00:00Z`)}</Text>}
        </View>
        {footer}
      </Page>
    </Document>
  );
}

export async function renderFinalPdf(f: PdfFinal, photos: Record<string, { data: Buffer; format: "jpg" | "png" }>): Promise<Buffer> {
  return renderToBuffer(<FinalDoc f={f} photos={photos} />);
}

import type { jsPDF as JsPDF } from "jspdf";
import { BAND, cmdsToD, type Cmd } from "./shapes";

// Draw targets for the PNG (through SVG) and PDF exports. drawFishbone in engine.ts lays out once and calls these.

export const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export function wrap(text: string, max: number) {
  const words = String(text).split(/\s+/), lines: string[] = [];
  let cur = "";
  words.forEach((w) => {
    while (w.length > max) { if (cur) { lines.push(cur); cur = ""; } lines.push(w.slice(0, max)); w = w.slice(max); }
    if ((cur + " " + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  });
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

export type Pt = [number, number];
export interface Renderer<R> {
  begin(w: number, h: number): void;
  rect(a: { x: number; y: number; w: number; h: number; r?: number; fill?: string; stroke?: string; sw?: number; op?: number }): void;
  band(a: { x: number; y: number; w: number; h: number; round?: boolean }): void;
  line(a: { x1: number; y1: number; x2: number; y2: number; stroke: string; sw: number; cap?: boolean }): void;
  poly(a: { pts: Pt[]; fill?: string; stroke?: string; sw?: number }): void;
  circle(a: { cx: number; cy: number; r: number; fill: string }): void;
  path(a: { cmds: Cmd[]; fill?: string; op?: number; stroke?: string; sw?: number }): void;
  text(a: { x: number; y: number; s: string; size: number; bold?: boolean; fill: string; align?: "right" }): void;
  runs(a: { x: number; y: number; size: number; bold?: boolean; runs: { s: string; fill: string }[] }): void;
  measure(s: string, size: number, bold?: boolean): number;
  rtext(a: { cx: number; cy: number; ux: number; uy: number; s: string; size: number; bold?: boolean; fill: string }): void;
  end(): R;
}

export function svgRenderer(): Renderer<{ svg: string; W: number; H: number }> {
  const F = "'Helvetica Neue', Helvetica, Arial, sans-serif";
  let o = "", W = 0, H = 0;
  return {
    begin(w, h) { W = w; H = h; o = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="band" x1="0" x2="1" y1="0" y2="0">${BAND.map((c, i) => `<stop offset="${i / (BAND.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient></defs>`; },
    rect(a) { o += `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" rx="${a.r || 0}" fill="${a.fill || "none"}"${a.op != null ? ` fill-opacity="${a.op}"` : ""}${a.stroke ? ` stroke="${a.stroke}" stroke-width="${a.sw || 1}"` : ""}/>`; },
    band(a) { o += `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" rx="${a.round ? a.h / 2 : 0}" fill="url(#band)"/>`; },
    line(a) { o += `<line x1="${a.x1}" y1="${a.y1}" x2="${a.x2}" y2="${a.y2}" stroke="${a.stroke}" stroke-width="${a.sw}"${a.cap ? ' stroke-linecap="round"' : ""}/>`; },
    poly(a) { o += `<polygon points="${a.pts.map((p) => p.join(",")).join(" ")}" fill="${a.fill || "none"}"${a.stroke ? ` stroke="${a.stroke}" stroke-width="${a.sw}" stroke-linejoin="round"` : ""}/>`; },
    circle(a) { o += `<circle cx="${a.cx}" cy="${a.cy}" r="${a.r}" fill="${a.fill}"/>`; },
    path(a) {
      const op = a.op != null ? a.op : 1;
      o += `<path d="${cmdsToD(a.cmds)}" fill="${a.fill || "none"}"${a.fill ? ` fill-opacity="${op}"` : ""}${a.stroke ? ` stroke="${a.stroke}" stroke-width="${a.sw || 1}" stroke-opacity="${op}" stroke-linecap="round"` : ""}/>`;
    },
    text(a) { o += `<text x="${a.x}" y="${a.y}" font-family="${F}" font-size="${a.size}"${a.bold ? ' font-weight="700"' : ""}${a.align === "right" ? ' text-anchor="end"' : ""} fill="${a.fill}">${esc(a.s)}</text>`; },
    runs(a) { o += `<text x="${a.x}" y="${a.y}" font-family="${F}" font-size="${a.size}"${a.bold ? ' font-weight="700"' : ""} xml:space="preserve">${a.runs.map((r, i) => `<tspan fill="${r.fill}">${esc((i ? "   " : "") + r.s)}</tspan>`).join("")}</text>`; },
    measure(s, size, bold) { return String(s).length * size * (bold ? 0.6 : 0.54); },
    rtext(a) { const ang = Math.atan2(a.uy, a.ux) * 180 / Math.PI; o += `<text transform="translate(${a.cx} ${a.cy}) rotate(${ang})" x="0" y="${a.size * 0.36}" text-anchor="middle" font-family="${F}" font-size="${a.size}"${a.bold ? ' font-weight="700"' : ""} fill="${a.fill}">${esc(a.s)}</text>`; },
    end() { return { svg: o + "</svg>", W, H }; },
  };
}

// PDF text must fit the standard PDF fonts; swap common typographic characters for plain ones.
export const pdfSafe = (s: string) => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
export function pdfRenderer(mod: typeof import("jspdf")): Renderer<JsPDF> {
  let pdf!: JsPDF;
  const mix = (a: string, b: string, t: number) => { const pa = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16)); return pa.map((v, i) => Math.round(v + (pb[i] - v) * t)); };
  const bandAt = (t: number) => { const seg = Math.min(BAND.length - 2, Math.floor(t * (BAND.length - 1))); return mix(BAND[seg], BAND[seg + 1], t * (BAND.length - 1) - seg); };
  return {
    begin(w, h) { pdf = new mod.jsPDF({ orientation: w > h ? "landscape" : "portrait", unit: "pt", format: [w, h], compress: true }); pdf.setLineJoin("round"); },
    rect(a) {
      const style = a.fill && a.stroke ? "FD" : a.fill ? "F" : "S";
      const useOp = a.op != null && a.op < 1;
      if (useOp) { pdf.saveGraphicsState(); pdf.setGState(new mod.GState({ opacity: a.op })); }
      if (a.fill) pdf.setFillColor(a.fill);
      if (a.stroke) { pdf.setDrawColor(a.stroke); pdf.setLineWidth(a.sw || 1); }
      if (a.r) pdf.roundedRect(a.x, a.y, a.w, a.h, a.r, a.r, style); else pdf.rect(a.x, a.y, a.w, a.h, style);
      if (useOp) pdf.restoreGraphicsState();
    },
    band(a) {
      const n = Math.max(40, Math.round(a.w / 6)), sw = a.w / n;
      for (let i = 0; i < n; i++) { const c = bandAt((i + 0.5) / n); pdf.setFillColor(c[0], c[1], c[2]); pdf.rect(a.x + i * sw, a.y, sw + 0.6, a.h, "F"); }
    },
    line(a) { pdf.setDrawColor(a.stroke); pdf.setLineWidth(a.sw); pdf.setLineCap(a.cap ? "round" : "butt"); pdf.line(a.x1, a.y1, a.x2, a.y2); },
    poly(a) {
      const [sx, sy] = a.pts[0], d: number[][] = [];
      for (let i = 1; i < a.pts.length; i++) d.push([a.pts[i][0] - a.pts[i - 1][0], a.pts[i][1] - a.pts[i - 1][1]]);
      if (a.fill) pdf.setFillColor(a.fill);
      if (a.stroke) { pdf.setDrawColor(a.stroke); pdf.setLineWidth(a.sw || 1); }
      pdf.lines(d, sx, sy, [1, 1], a.fill ? (a.stroke ? "FD" : "F") : "S", true);
    },
    circle(a) { pdf.setFillColor(a.fill); pdf.circle(a.cx, a.cy, a.r, "F"); },
    path(a) {
      let cx = +a.cmds[0][1], cy = +a.cmds[0][2];
      const sx = cx, sy0 = cy, segs: number[][] = [];
      let closed = false;
      a.cmds.slice(1).forEach((c) => {
        const v = c.slice(1).map(Number);
        if (c[0] === "C") { segs.push([v[0] - cx, v[1] - cy, v[2] - cx, v[3] - cy, v[4] - cx, v[5] - cy]); cx = v[4]; cy = v[5]; }
        else if (c[0] === "L") { segs.push([v[0] - cx, v[1] - cy]); cx = v[0]; cy = v[1]; }
        else if (c[0] === "Z") closed = true;
      });
      const useOp = a.op != null && a.op < 1;
      if (useOp) { pdf.saveGraphicsState(); pdf.setGState(new mod.GState({ opacity: a.op, "stroke-opacity": a.op })); }
      if (a.fill) pdf.setFillColor(a.fill);
      if (a.stroke) { pdf.setDrawColor(a.stroke); pdf.setLineWidth(a.sw || 1); pdf.setLineCap("round"); }
      pdf.lines(segs, sx, sy0, [1, 1], a.fill ? (a.stroke ? "FD" : "F") : "S", closed);
      if (useOp) pdf.restoreGraphicsState();
    },
    text(a) { pdf.setFont("helvetica", a.bold ? "bold" : "normal"); pdf.setFontSize(a.size); pdf.setTextColor(a.fill); pdf.text(pdfSafe(a.s), a.x, a.y, a.align === "right" ? { align: "right" } : undefined); },
    runs(a) {
      pdf.setFont("helvetica", a.bold ? "bold" : "normal");
      pdf.setFontSize(a.size);
      let x = a.x;
      a.runs.forEach((r, i) => { const s = (i ? "   " : "") + pdfSafe(r.s); pdf.setTextColor(r.fill); pdf.text(s, x, a.y); x += pdf.getTextWidth(s); });
    },
    measure(s, size, bold) { pdf.setFont("helvetica", bold ? "bold" : "normal"); pdf.setFontSize(size); return pdf.getTextWidth(pdfSafe(s)); },
    rtext(a) {
      pdf.setFont("helvetica", a.bold ? "bold" : "normal");
      pdf.setFontSize(a.size);
      pdf.setTextColor(a.fill);
      const s = pdfSafe(a.s), w = pdf.getTextWidth(s), n = { x: -a.uy, y: a.ux }, b = a.size * 0.36;
      const x = a.cx - a.ux * w / 2 + n.x * b, y = a.cy - a.uy * w / 2 + n.y * b;
      pdf.text(s, x, y, { angle: -Math.atan2(a.uy, a.ux) * 180 / Math.PI });
    },
    end() { return pdf; },
  };
}

export function svgToCanvas(svg: string, W: number, H: number): Promise<HTMLCanvasElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const scale = 2, c = document.createElement("canvas");
      c.width = W * scale;
      c.height = H * scale;
      const ctx = c.getContext("2d");
      if (!ctx) return rej(new Error("canvas"));
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      res(c);
    };
    img.onerror = () => rej(new Error("render"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}

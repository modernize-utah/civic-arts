import { brandPalette } from "@mc/brand";

// Palettes and the vector shapes the board and its exports share.

export const ACCENTS = [brandPalette.accent, brandPalette.gold, brandPalette.lime, brandPalette.accentDeep];
export const COLORS = ["#2E86DE", "#10AC84", "#EE5253", "#F79F1F", "#8E44AD", "#00A8B5", "#E84393", "#6C5CE7", "#7F8C2D", "#B9770E"];
export const BAND = [brandPalette.navy, brandPalette.accent, brandPalette.gold];

export type Cmd = (string | number)[];

// Head (340 x 240) and tail traced from the Figma file "CASWJ Fishbone Head and Tail".
// m = [a, b, c, d] is an optional rotation/scale matrix from Figma (x' = a*x + c*y + dx, y' = b*x + d*y + dy).
export function parsePath(d: string, dx: number, dy: number, m?: number[]): Cmd[] {
  const t = d.match(/[MCLZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [], out: Cmd[] = [];
  let i = 0;
  const [ma, mb, mc, md] = m || [1, 0, 0, 1];
  while (i < t.length) {
    const c = t[i++].toUpperCase(), n = c === "M" || c === "L" ? 2 : c === "C" ? 6 : 0, a: Cmd = [c];
    for (let k = 0; k < n; k += 2) { const x = parseFloat(t[i++]), y = parseFloat(t[i++]); a.push(ma * x + mc * y + dx, mb * x + md * y + dy); }
    out.push(a);
  }
  return out;
}
export type Detail = { cmds: Cmd[]; fill: string; op: number };
export const HEAD_SHAPE = parsePath("M 21.4653 0 C 93.6667 0 188 31.3623 269.2917 98.1777 C 284.9028 114.5406 284.9028 125.4493 269.2917 141.8123 C 228.3125 179.9925 151.2014 231.5 79 231.5 C 64.3646 231.5 6.5 235 6.5 183.5 C 6.5 155.4624 21.4653 131.5 13 112 C 4.5347 92.5 0 31.3623 0 31.3623 C 0 10.9086 6.8299 0 21.4653 0 Z", 0, 1);
export const HEAD_DETAILS: Detail[] = [
  { cmds: parsePath("M 9.4518 8.3265 C 25.0409 -13.1031 46.5355 11.3108 57.3537 31.1842 C 73.581 61.8975 86.3314 95.4776 103.6405 111.7376 C 78.7587 95.4776 31.8863 78.4672 15.3271 61.4465 C -1.232 44.4259 -6.1373 29.7561 9.4518 8.3265 Z", 2.96, 179.83, [0.809, -0.588, 0.588, 0.809]), fill: "#FFFFFF", op: 0.13 },
];
export const TAIL_SHAPE = parsePath("M 172.0753 121.7607 C 133.2753 101.8873 105.0571 63.9473 75.0753 27.814 C 55.6753 4.3273 25.6935 -8.3193 9.8208 6.134 C -7.8156 22.394 1.0026 54.914 15.1117 78.4007 C 25.6935 96.4673 41.5662 109.114 48.6208 121.7607 C 41.5662 134.4073 25.6935 147.054 15.1117 165.1207 C 1.0026 188.6073 -7.8156 221.1273 9.8208 237.3873 C 25.6935 251.8407 55.6753 239.194 75.0753 215.7073 C 105.0571 179.574 133.2753 141.634 172.0753 121.7607 Z", 11.34, 13.74);
export const TAIL_DETAILS: Detail[] = [
  { cmds: parsePath("M 0 2.9695 C 14.1091 -6.0638 37.0364 6.5828 54.6727 26.4562 C 81.1273 57.1695 109.3454 87.8828 137.5636 104.1428 C 97 87.8828 63.4909 58.9762 38.8 35.4895 C 22.9273 21.0362 10.5818 12.0028 0 2.9695 Z", 26.45, 24.13), fill: "#FFFFFF", op: 0.13 },
  { cmds: parsePath("M 0 95.7533 C 21.1636 97.56 44.0909 74.0733 65.2545 50.5867 C 89.9455 25.2933 111.1091 9.0333 139.3273 0 C 104.0545 21.68 88.1818 52.3933 58.2 83.1067 C 37.0364 104.7867 14.1091 112.0133 0 95.7533 Z", 24.69, 142.73), fill: "#FFFFFF", op: 0.12 },
];
export const cmdsToD = (cmds: Cmd[]) => cmds.map((c) => c[0] + (c.length > 1 ? " " + c.slice(1).map((v) => +(+v).toFixed(2)).join(" ") : "")).join(" ");
export const detailsSVG = (list: Detail[]) => list.map((d) => `<path d="${cmdsToD(d.cmds)}" fill="${d.fill}" fill-opacity="${d.op}"/>`).join("");
export const placeCmds = (cmds: Cmd[], ox: number, oy: number, sx: number, sy: number): Cmd[] =>
  cmds.map((c) => (c[0] === "Z" ? ["Z"] : [c[0], ...c.slice(1).map((v, i) => (i % 2 === 0 ? ox + +v * sx : oy + +v * sy))]));
export function ribSVG(top: boolean) {
  return `<svg class="rib" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <line x1="${top ? 20 : 99}" y1="${top ? 2 : 0}" x2="${top ? 99 : 20}" y2="${top ? 100 : 98}" vector-effect="non-scaling-stroke"/></svg>`;
}

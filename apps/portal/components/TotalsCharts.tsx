"use client";

import { Badge } from "@mc/portal-core/components/Notice";
import { cardClass, hintClass, tableWrapClass, tableClass, cellSubClass } from "@mc/portal-core/ui-classes";
import {
  changeBarNegClass,
  changeBarPosClass,
  changeDotMidClass,
  changeDotNoneClass,
  changeNameClass,
  changeRowClass,
  changeRowsClass,
  changeStrongClass,
  changeTrackClass,
  changeValueClass,
  chartCardClass,
  chartClass,
  chartDotS1Class,
  chartDotS2Class,
  chartGridCardsClass,
  chartGridClass,
  chartHeadClass,
  chartLineS1Class,
  chartLineS2Class,
  chartMarkClass,
  chartTextInkClass,
  chartTipClass,
  keyS1Class,
  keyS2Class,
  legendClass,
  meterClass,
  meterFillClass,
  meterMissingClass,
  meterTopClass,
  meterTrackClass,
} from "@mc/portal-core/ui-charts";
import { buttonVariants } from "@mc/ui";
import { useState } from "react";
import { numberText, pctText, type Unit } from "@/lib/reporting/compare-format";

// Task 2.5 criterion 22: three charts in the approved chart styles (docs/chart-styles-proposal.html).
// Each has a title that says what it shows, a "Show table" view with the same numbers, keyboard-reachable
// marks with a tooltip, text in navy or gray, and missing data in hatched gray (never drawn as zero).
// Drawn as plain SVG, like the proposal, so there is no chart library to install or keep up.

export type ChartData = {
  title: string;
  goals: { name: string; unit: Unit; value: number | null; target: number; atMost: boolean; status: string; tone: "good" | "warn" | "muted" | "bad"; progress: string }[];
  attendance: {
    labels: string[];
    current: (number | null)[];
    earlier: (number | null)[] | null;
    currentName: string;
    earlierName: string | null;
    earlierMissing: boolean;
    incomplete: boolean;
  } | null;
  changes: { name: string; unit: Unit; kind: string; value: number | null; points: boolean; text: string }[];
  earlierName: string | null;
};

function Card({ id, title, sub, table, children }: { id: string; title: string; sub: string; table: React.ReactNode; children: React.ReactNode }) {
  const [showTable, setShowTable] = useState(false);
  return (
    <section data-ui="card" className={`${cardClass} ${chartCardClass}`} aria-labelledby={`${id}-h`}>
      <div className={chartHeadClass}>
        <h3 id={`${id}-h`}>{title}</h3>
        <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} aria-expanded={showTable} onClick={() => setShowTable((v) => !v)}>
          {showTable ? "Show chart" : "Show table"}
        </button>
      </div>
      <p data-ui="hint" className={hintClass}>{sub}</p>
      {showTable ? <div data-ui="table-wrap" className={tableWrapClass}>{table}</div> : children}
    </section>
  );
}

// A focusable mark: the tooltip shows on hover and on keyboard focus.
function useTip() {
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const bind = (text: string, x: number, y: number, cls: string) => ({
    tabIndex: 0,
    role: "img",
    "aria-label": text,
    className: `${chartMarkClass} ${cls}`,
    "data-ui": "chart-dot",
    onMouseEnter: () => setTip({ text, x, y }),
    onMouseLeave: () => setTip(null),
    onFocus: () => setTip({ text, x, y }),
    onBlur: () => setTip(null),
  });
  return { tip, bind };
}

function Tip({ tip, width, height }: { tip: { text: string; x: number; y: number } | null; width: number; height: number }) {
  if (!tip) return null;
  return (
    <div className={chartTipClass} role="presentation" style={{ left: `${(tip.x / width) * 100}%`, top: `${(tip.y / height) * 100}%` }}>
      {tip.text}
    </div>
  );
}

function GoalsChart({ goals }: { goals: ChartData["goals"] }) {
  return (
    <Card
      id="chart-goals"
      title="Progress toward this period's goals"
      sub="Each bar is the number so far against its goal. Status words are facts only: reached or not, within or over."
      table={
        <table className={tableClass} data-ui="table">
          <thead>
            <tr>
              <th scope="col">Number</th>
              <th scope="col">Goal</th>
              <th scope="col" className="num">
                Now
              </th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {goals.map((g) => (
              <tr key={g.name}>
                <td>{g.name}</td>
                <td>
                  {g.atMost ? "At most" : "At least"} {numberText(g.unit, g.target)}
                </td>
                <td className="num">{g.progress}</td>
                <td>{g.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      {goals.map((g) => {
        const share = g.value === null || g.target === 0 ? null : Math.min(g.value / g.target, 1);
        return (
          <div className={meterClass} key={g.name}>
            <div className={meterTopClass}>
              <b>{g.name}</b>
              <Badge tone={g.tone}>{g.status}</Badge>
            </div>
            <div
              className={g.value === null ? `${meterTrackClass} ${meterMissingClass}` : meterTrackClass}
              role="img"
              tabIndex={0}
              aria-label={`${g.name}: ${g.progress}. ${g.status}.`}
              title={`${g.progress}. ${g.status}.`}
            >
              {share !== null && <span className={meterFillClass} style={{ width: `${share * 100}%` }} />}
            </div>
            <p className={cellSubClass}>
              {g.atMost ? "At most" : "At least"} {numberText(g.unit, g.target)}: {g.progress}
            </p>
          </div>
        );
      })}
    </Card>
  );
}

function AttendanceChart({ a }: { a: NonNullable<ChartData["attendance"]> }) {
  const W = 520;
  const H = 240;
  const L = 44;
  const R = 76;
  const T = 16;
  const B = 32;
  const all = [...a.current, ...(a.earlier ?? [])].filter((v): v is number => v !== null);
  const max = Math.max(10, ...all);
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, a.labels.length - 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const { tip, bind } = useTip();
  const path = (vals: (number | null)[]) =>
    vals
      .map((v, i) => (v === null ? null : `${x(i)},${y(v)}`))
      .filter(Boolean)
      .join(" ");
  const last = (vals: (number | null)[]) => {
    let i = vals.length - 1;
    while (i >= 0 && vals[i] === null) i--;
    return i;
  };
  const series = [
    { name: a.currentName, vals: a.current, cls: "s1" as const },
    ...(a.earlier && a.earlierName ? [{ name: a.earlierName, vals: a.earlier, cls: "s2" as const }] : []),
  ];
  // Lines actually drawn (a series with no values draws nothing), for the end label rule.
  const drawn = series.filter((s) => last(s.vals) >= 0).length;
  return (
    <Card
      id="chart-attendance"
      title={a.earlierName ? `Attendance so far, ${a.currentName} compared with ${a.earlierName}` : `Attendance so far, ${a.currentName}`}
      sub={`Running total of people at activities, by month of the period.${a.incomplete ? " Some events have no attendance entered, so these totals are incomplete." : ""}${a.earlierMissing ? " The earlier period has no attendance entered, so it is not drawn." : ""}`}
      table={
        <table className={tableClass} data-ui="table">
          <thead>
            <tr>
              <th scope="col">Month</th>
              {series.map((s) => (
                <th key={s.name} scope="col" className="num">
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {a.labels.map((l, i) => (
              <tr key={l + i}>
                <td>{l}</td>
                {series.map((s) => (
                  <td key={s.name} className="num">
                    {s.vals[i] === null ? "Not yet" : numberText("count", s.vals[i])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <ul className={legendClass}>
        {series.map((s) => (
          <li key={s.name}>
            <span className={s.cls === "s1" ? keyS1Class : keyS2Class} aria-hidden="true" />
            {s.name}
          </li>
        ))}
      </ul>
      <div className={chartClass} data-ui="chart">
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Attendance running total by month">
          {[0, 1, 2, 3, 4].map((k) => {
            const v = (top / 4) * k;
            if (v > top) return null;
            return (
              <g key={k}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className={chartGridClass} />
                <text x={L - 8} y={y(v) + 4} textAnchor="end">
                  {v.toLocaleString("en-US")}
                </text>
              </g>
            );
          })}
          {a.labels.map((l, i) =>
            i % (a.labels.length > 8 ? 2 : 1) === 0 ? (
              <text key={l + i} x={x(i)} y={H - 10} textAnchor="middle">
                {l}
              </text>
            ) : null,
          )}
          {[...series].reverse().map((s) => (
            <g key={s.name}>
              <polyline points={path(s.vals)} className={s.cls === "s1" ? chartLineS1Class : chartLineS2Class} fill="none" />
              {s.vals.map((v, i) => {
                if (v === null) return null;
                const mark = bind(`${s.name}, ${a.labels[i]}: ${numberText("count", v)}`, x(i), y(v), s.cls === "s1" ? chartDotS1Class : chartDotS2Class);
                // CHT-01: the second series has square points, 8px wide like the round dots.
                return s.cls === "s2" ? (
                  <rect key={i} x={x(i) - 4} y={y(v) - 4} width={8} height={8} {...mark} />
                ) : (
                  <circle key={i} cx={x(i)} cy={y(v)} r={4} {...mark} />
                );
              })}
              {/* A single line is named by the chart title, so it gets no end label. */}
              {drawn > 1 && last(s.vals) >= 0 && (
                <text x={x(last(s.vals)) + 8} y={y(s.vals[last(s.vals)]!) + 4} className={chartTextInkClass}>
                  {s.name}
                </text>
              )}
            </g>
          ))}
        </svg>
        <Tip tip={tip} width={W} height={H} />
      </div>
    </Card>
  );
}

function ChangeChart({ rows, earlierName }: { rows: ChartData["changes"]; earlierName: string }) {
  const max = Math.max(10, ...rows.map((r) => (r.kind === "change" && r.value !== null ? Math.abs(r.value) : 0)));
  const short = (r: ChartData["changes"][number]) =>
    r.kind === "change" && r.value !== null
      ? r.points
        ? `${r.value > 0 ? "+" : ""}${r.value.toFixed(1)} points`
        : `${r.value > 0 ? "+" : ""}${pctText(r.value)}`
      : r.text;
  return (
    <Card
      id="chart-change"
      title={`Change from ${earlierName}`}
      sub="Teal is above the earlier number, pink below. Percents of counts and dollars; percentage points for numbers that are already percents. Rows that are not compared say why."
      table={
        <table className={tableClass} data-ui="table">
          <thead>
            <tr>
              <th scope="col">Number</th>
              <th scope="col">Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <td>{r.name}</td>
                <td>{r.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <ul className={changeRowsClass}>
        {rows.map((r) => {
          const drawn = r.kind === "change" && r.value !== null;
          const w = drawn ? (Math.abs(r.value!) / max) * 50 : 0;
          const pos = drawn && r.value! > 0;
          return (
            <li key={r.name} className={changeRowClass} tabIndex={0} aria-label={`${r.name}: ${r.text}`} title={`${r.name}: ${r.text}`}>
              <span className={changeNameClass}>{r.name}</span>
              <span className={changeTrackClass} aria-hidden="true">
                {drawn ? (
                  <span
                    className={pos ? changeBarPosClass : changeBarNegClass}
                    style={pos ? { left: "50%", width: `${Math.max(w, 0.5)}%` } : { right: "50%", width: `${Math.max(w, 0.5)}%` }}
                  />
                ) : (
                  <span className={r.kind === "no-change" || r.kind === "new" ? changeDotMidClass : changeDotNoneClass} />
                )}
              </span>
              <span className={drawn || r.kind === "new" ? `${changeValueClass} ${changeStrongClass}` : changeValueClass}>{short(r)}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function niceStep(max: number) {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

export function TotalsCharts({ data }: { data: ChartData }) {
  const any = data.goals.length > 0 || data.attendance || data.changes.length > 0;
  if (!any) return null;
  return (
    <div className={chartGridCardsClass}>
      {data.goals.length > 0 && <GoalsChart goals={data.goals} />}
      {data.attendance && <AttendanceChart a={data.attendance} />}
      {data.changes.length > 0 && data.earlierName && <ChangeChart rows={data.changes} earlierName={data.earlierName} />}
    </div>
  );
}

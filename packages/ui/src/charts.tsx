"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const series = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const months = [
  { name: "Aug", thisYear: 320, lastYear: 280 },
  { name: "Sep", thisYear: 410, lastYear: 360 },
  { name: "Oct", thisYear: 465, lastYear: 400 },
  { name: "Nov", thisYear: 390, lastYear: 420 },
];

export const chartColors = series;

export function ChartFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="grid gap-2">
      <figcaption className="font-heading font-semibold">{title}</figcaption>
      <div className="h-56 w-full">{children}</div>
    </figure>
  );
}

export function LineWithDots() {
  return (
    <ChartFrame title="Change over time">
      <ResponsiveContainer>
        <LineChart data={months}>
          <CartesianGrid stroke="var(--border)" />
          <XAxis dataKey="name" stroke="var(--muted-foreground)" />
          <YAxis stroke="var(--muted-foreground)" />
          <Tooltip />
          <Line dataKey="thisYear" stroke={series[0]} strokeWidth={2} dot={{ r: 4 }} />
          <Line dataKey="lastYear" stroke={series[1]} strokeWidth={2} strokeDasharray="4 4" dot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function AreaTotal() {
  return (
    <ChartFrame title="One total over time">
      <ResponsiveContainer>
        <AreaChart data={months}>
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Area dataKey="thisYear" stroke={series[0]} fill={series[0]} fillOpacity={0.25} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function Columns() {
  return (
    <ChartFrame title="Amounts side by side">
      <ResponsiveContainer>
        <BarChart data={months}>
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="thisYear" fill={series[0]} radius={[4, 4, 0, 0]} />
          <Bar dataKey="lastYear" fill={series[1]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function HorizontalBars() {
  const rows = [
    { name: "Symphony", value: 1204 },
    { name: "Youth theatre", value: 860 },
    { name: "Other", value: 120 },
  ];
  return (
    <ChartFrame title="Ranking">
      <ResponsiveContainer>
        <BarChart data={rows} layout="vertical">
          <XAxis type="number" />
          <YAxis type="category" dataKey="name" width={110} />
          <Tooltip />
          <Bar dataKey="value" fill={series[0]} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function Donut() {
  const parts = [
    { name: "Symphony", value: 50 },
    { name: "Theatre", value: 30 },
    { name: "Other", value: 20 },
  ];
  return (
    <ChartFrame title="Parts of a whole">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={parts} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80}>
            {parts.map((part, index) => (
              <Cell key={part.name} fill={series[index]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function PieParts() {
  const parts = [
    { name: "Attended", value: 70 },
    { name: "Declined", value: 10 },
    { name: "Unknown", value: 20 },
  ];
  return (
    <ChartFrame title="Three or four parts">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={parts} dataKey="value" nameKey="name" outerRadius={80}>
            {parts.map((part, index) => (
              <Cell key={part.name} fill={series[index]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function GoalMeter({ value = 72 }: { value?: number }) {
  return (
    <div className="grid gap-2">
      <div className="h-3 overflow-hidden rounded-full bg-chart-track">
        <div className="h-full w-[72%] rounded-full bg-teal" data-value={value} />
      </div>
      <p className="text-sm text-muted-foreground">On track · {value}% of the goal</p>
    </div>
  );
}

export function ChangeRows() {
  return (
    <ul className="divide-y divide-border">
      <li className="flex items-center gap-3 py-3">
        <strong className="font-heading">Attendance</strong> Up 12% from last year
      </li>
      <li className="flex items-center gap-3 py-3">
        <strong className="font-heading">New events</strong>
        <BadgeLike>New</BadgeLike>
      </li>
    </ul>
  );
}

function BadgeLike({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-gold/20 px-2 py-0.5 text-xs font-semibold">{children}</span>;
}

export function BigNumber() {
  return (
    <div>
      <p className="font-heading text-6xl leading-none font-bold">1,204</p>
      <p className="mt-2 text-sm text-muted-foreground">Up 8% from last year</p>
    </div>
  );
}

export function ProgressRing() {
  return (
    <svg width="96" height="96" viewBox="0 0 36 36" aria-label="72 percent of the goal" className="size-24">
      <circle cx="18" cy="18" r="15" fill="none" stroke="var(--chart-track)" strokeWidth="3" />
      <circle cx="18" cy="18" r="15" fill="none" stroke="var(--teal)" strokeWidth="3" strokeDasharray="68 100" strokeLinecap="round" />
    </svg>
  );
}

export function Waffle() {
  return (
    <div className="grid w-fit grid-cols-10 gap-0.5" aria-label="64 percent">
      {Array.from({ length: 100 }, (_, index) => (
        <span key={index} className={index < 64 ? "size-3 bg-teal" : "size-3 bg-mist"} />
      ))}
    </div>
  );
}

export function BulletChart() {
  return (
    <div className="grid gap-2">
      <p className="text-sm">Actual 8,400 against a budget of 7,500. Over budget.</p>
      <div className="h-4 bg-chart-track">
        <div className="h-full w-full bg-pink" />
      </div>
    </div>
  );
}

export function HeatMap() {
  return (
    <div className="grid w-fit grid-cols-7 gap-1" aria-label="Calendar heat map, Sunday through Saturday">
      {Array.from({ length: 28 }, (_, index) => (
        <span key={index} className={index % 5 === 0 ? "size-5 bg-mist" : "size-5 bg-teal/70"} />
      ))}
    </div>
  );
}

export function StackedShare() {
  return (
    <div className="flex h-6 w-full overflow-hidden rounded" aria-label="Answered 70, declined 10, unknown 20">
      <span className="w-[70%] bg-teal" />
      <span className="w-[10%] bg-gold" />
      <span className="w-[20%] bg-[repeating-linear-gradient(45deg,var(--muted-foreground),var(--muted-foreground)_4px,var(--border)_4px,var(--border)_8px)]" />
    </div>
  );
}

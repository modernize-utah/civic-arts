"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { addDays, eventsOnDay, monthGrid, MONTH_NAMES, STATUS_LABEL, WEEKDAYS, type Status } from "@/lib/calendar/format";
import { calClass, calDateClass, calDayClass, calEventClass, calEventsClass, calStatusClass, calWeekClass, calWeekHeadClass, calWrapClass } from "@mc/portal-core/ui-classes";

export type GridEvent = { id: string; name: string; owner: string; ownerName: string; start_date: string; end_date: string; status: Status };

// CAL-01 month grid (Step 14 Part A.5; approved style, docs/design-system.md). Sunday to Saturday with the portal
// week number at the start of each row. Each event shows its organization's short name and its name in text, with
// the status as a word for Tentative and Cancelled, so color is never the only signal. A run of several days shows on
// each of its days. One day at a time is in the tab order: arrow keys move between days (Home and End to the week's
// ends), Tab moves into that day's events, and Enter on an event opens it.
export function MonthGrid({ year, month, events }: { year: number; month: number; events: GridEvent[] }) {
  const weeks = monthGrid(year, month);
  // Today in Utah, not UTC.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Denver" });
  const firstInMonth = `${year}-${String(month).padStart(2, "0")}-01`;
  const firstEvent = events.map((e) => (e.start_date < firstInMonth ? firstInMonth : e.start_date)).find((d) => d.slice(0, 7) === firstInMonth.slice(0, 7));
  const [active, setActive] = useState(firstEvent ?? firstInMonth);
  const cells = useRef(new Map<string, HTMLTableCellElement>());
  const days = weeks.flatMap((w) => w.days.map((d) => d.date));

  const move = (to: string) => {
    if (!days.includes(to)) return;
    setActive(to);
    cells.current.get(to)?.focus();
  };

  const onKey = (e: React.KeyboardEvent<HTMLTableCellElement>, date: string) => {
    if (e.target !== e.currentTarget) return; // keys inside an event link act on the link
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -dow, End: 6 - dow };
    if (e.key in step) {
      e.preventDefault();
      move(addDays(date, step[e.key]));
    } else if (e.key === "Enter") {
      const link = e.currentTarget.querySelector("a");
      if (link) {
        e.preventDefault();
        link.click();
      }
    }
  };

  return (
    <div className={calWrapClass}>
      <table className={calClass} role="grid" aria-label={`${MONTH_NAMES[month - 1]} ${year}`}>
        <thead>
          <tr>
            <th scope="col" className={calWeekHeadClass}>
              <abbr title="Week number">Wk</abbr>
            </th>
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col">
                <abbr title={d}>{d.slice(0, 3)}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.days[0].date}>
              <th scope="row" className={calWeekClass}>
                <span className="sr-only">Week </span>
                {w.week}
              </th>
              {w.days.map((d) => {
                const list = eventsOnDay(events, d.date);
                const isActive = d.date === active;
                const dayNo = Number(d.date.slice(8, 10));
                const label = `${WEEKDAYS[new Date(`${d.date}T00:00:00Z`).getUTCDay()]}, ${MONTH_NAMES[Number(d.date.slice(5, 7)) - 1]} ${dayNo}, ${list.length} ${list.length === 1 ? "event" : "events"}`;
                return (
                  <td
                    key={d.date}
                    ref={(el) => {
                      if (el) cells.current.set(d.date, el);
                      else cells.current.delete(d.date);
                    }}
                    role="gridcell"
                    tabIndex={isActive ? 0 : -1}
                    aria-label={label}
                    aria-current={d.date === today ? "date" : undefined}
                    data-out={!d.inMonth || undefined}
                    className={calDayClass}
                    onKeyDown={(e) => onKey(e, d.date)}
                    onFocus={() => setActive(d.date)}
                  >
                    <span className={calDateClass} aria-hidden="true">
                      {dayNo}
                    </span>
                    <ul className={calEventsClass}>
                      {list.map((ev) => (
                        <li key={ev.id} className={calEventClass} data-status={ev.status}>
                          <Link href={`/calendar/${ev.id}`} tabIndex={isActive ? 0 : -1} title={`${ev.ownerName}: ${ev.name}`}>
                            <strong>{ev.owner}</strong> {ev.name}
                            {ev.status !== "confirmed" && <span className={calStatusClass}> ({STATUS_LABEL[ev.status]})</span>}
                            {ev.start_date !== ev.end_date && (
                              <span className="sr-only">
                                , runs {ev.start_date} to {ev.end_date}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

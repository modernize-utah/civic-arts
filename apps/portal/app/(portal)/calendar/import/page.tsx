import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { hintClass } from "@mc/portal-core/ui-classes";
import { Notice } from "@mc/portal-core/components/Notice";
import { getAccess } from "@/lib/data/client";
import { calendarLists } from "@/lib/calendar/data";
import { ImportForm } from "./ImportForm";

export const metadata = { title: "Import events" };

// Step 14 Part C: administrators import the YoY sheet's Event Calendar Schedule tab, saved as CSV.
export default async function ImportEventsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await searchParams;
  const crumbs = [{ label: "Calendar", href: "/calendar" }, { label: "Import events" }];
  const access = await getAccess();
  if (!access?.is_admin) {
    return (
      <>
        <Breadcrumb items={crumbs} />
        <h1>Import events</h1>
        <Notice msg="admin-only" />
      </>
    );
  }
  const { venues } = await calendarLists();
  return (
    <>
      <Breadcrumb items={crumbs} />
      <h1>Import events</h1>
      <p data-ui="hint" className={hintClass}>
        In the YoY CASWJ Event Calendar sheet, open the Event Calendar Schedule tab, then File, Download, Comma-separated values
        (.csv). Only the chosen year&apos;s rows come in. A row with a question or option in its notes, a backup date, or no event name
        comes in as Tentative, with its note kept; the others come in as Confirmed. The same organization, event name and start date is
        never added twice. Week numbers are worked out by the portal, not taken from the sheet.
      </p>
      <Notice msg={s.msg} />
      <ImportForm venues={venues.filter((v) => !v.retired_at).map((v) => ({ id: v.id, name: v.name }))} />
    </>
  );
}

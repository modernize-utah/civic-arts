import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { filtersClass, tableWrapClass } from "@mc/portal-core/ui-classes";
import { Skeleton } from "@mc/ui";

// LDG-04 (Style batch 2, issue #1 F1): shown only while the server prepares People. No minimum time.
// The heading is real text, so it does not move when the page arrives. Every shape is hidden from screen readers.
const ROWS = [62, 48, 70, 55, 66, 44];

export default function PeopleLoading() {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        Loading people
      </p>
      <Breadcrumb items={[{ label: "People" }]} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1>People</h1>
      </div>
      <div data-ui="filters" className={filtersClass} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div className="grid min-w-[180px] flex-[0_1_240px] gap-1" key={i}>
            <Skeleton className="mb-2 h-3" style={{ width: "40%" }} />
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
        <Skeleton className="h-11" style={{ width: 120 }} />
      </div>
      <div data-ui="table-wrap" className={tableWrapClass} aria-hidden="true">
        <table className="w-full border-collapse text-left text-sm">
          <tbody>
            {ROWS.map((w, i) => (
              <tr key={i} className="border-b border-border">
                <td className="px-3 py-2 align-top">
                  <Skeleton className="h-4" style={{ width: `${w}%` }} />
                  <Skeleton className="mt-2 h-3" style={{ width: `${w - 18}%` }} />
                </td>
                <td className="px-3 py-2 align-top">
                  <Skeleton className="h-4" style={{ width: "70%" }} />
                </td>
                <td className="px-3 py-2 align-top">
                  <Skeleton className="h-4" style={{ width: 72 }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

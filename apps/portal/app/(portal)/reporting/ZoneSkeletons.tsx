import { SkeletonLines, SkeletonSection } from "@mc/portal-core/components/Skeletons";
import { sectionClass } from "@mc/portal-core/ui-classes";
import { Skeleton } from "@mc/ui";

// LDG-04 (Step 9, criterion 4): one skeleton for each Reporting zone, shown while that zone loads after Open or a
// reload, through the page's Suspense boundaries. Each zone is marked busy; only the numbers zone has a status line
// ("Loading the report"), so a screen reader hears it once, not four times.

export function NumbersSkeleton() {
  return (
    <section data-ui="section" className={sectionClass} aria-busy="true">
      <p role="status" className="sr-only">
        Loading the report
      </p>
      <Skeleton className="mb-2 h-6" aria-hidden="true" style={{ width: 220 }} />
      <SkeletonLines widths={[40]} />
      <Skeleton className="mt-3 h-[120px] w-full" aria-hidden="true" />
      <Skeleton className="mt-3 h-[120px] w-full" aria-hidden="true" />
    </section>
  );
}

export function ItemsSkeleton() {
  return <SkeletonSection heading="Events and rehearsals" table={{ rows: 4, cols: 3 }} busy />;
}

export function EnrollmentSkeleton() {
  return <SkeletonSection heading="Enrollment" lines={[70]} table={{ rows: 3, cols: 2 }} busy />;
}

export function TotalsSkeleton() {
  return <SkeletonSection heading="Totals, goals, and comparisons" table={{ rows: 4, cols: 4 }} block busy />;
}

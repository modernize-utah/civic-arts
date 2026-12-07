import { SkeletonLines, SkeletonSection } from "@/components/Skeletons";

// LDG-04 (Step 9, criterion 4): one skeleton for each Reporting zone, shown while that zone loads after Open or a
// reload, through the page's Suspense boundaries. Each zone is marked busy; only the numbers zone has a status line
// ("Loading the report"), so a screen reader hears it once, not four times.

export function NumbersSkeleton() {
  return (
    <section className="section" aria-busy="true">
      <p role="status" className="visually-hidden">
        Loading the report
      </p>
      <span className="skeleton skeleton-h2" aria-hidden="true" style={{ width: 220 }} />
      <SkeletonLines widths={[40]} />
      <span className="skeleton skeleton-block" aria-hidden="true" />
      <span className="skeleton skeleton-block" aria-hidden="true" />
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

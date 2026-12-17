import { SkeletonFilters, SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares the Annual summary. No minimum time.
export default function SummaryLoading() {
  return (
    <SkeletonPage status="Loading the annual summary" crumbs={[{ label: "Annual summary" }]} title="Annual summary">
      <SkeletonLines widths={[85]} />
      <SkeletonFilters fields={2} button={100} />
      <SkeletonSection table={{ rows: 6, cols: 4 }} />
      <SkeletonSection block />
    </SkeletonPage>
  );
}

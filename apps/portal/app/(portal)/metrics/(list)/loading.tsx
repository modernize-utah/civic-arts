import { SkeletonFilters, SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Metrics. No minimum time.
export default function MetricsLoading() {
  return (
    <SkeletonPage status="Loading metrics" crumbs={[{ label: "Metrics" }]} title="Metrics">
      <SkeletonLines widths={[90, 50]} />
      <SkeletonFilters fields={2} button={110} />
      <SkeletonSection table={{ rows: 8, cols: 3 }} />
    </SkeletonPage>
  );
}

import { SkeletonFilters, SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Budgets. No minimum time.
export default function BudgetsLoading() {
  return (
    <SkeletonPage status="Loading budgets" crumbs={[{ label: "Budgets" }]} title="Budgets">
      <SkeletonLines widths={[95, 70]} />
      <SkeletonFilters fields={2} button={100} />
      <SkeletonSection table={{ rows: 6, cols: 4 }} />
      <SkeletonSection table={{ rows: 4, cols: 4 }} />
    </SkeletonPage>
  );
}

import { SkeletonFilters, SkeletonLines, SkeletonPage, SkeletonTable } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Staff review. No minimum time.
export default function ReviewLoading() {
  return (
    <SkeletonPage status="Loading staff review" crumbs={[{ label: "Staff review" }]} title="Staff review">
      <SkeletonLines widths={[95, 60]} />
      <SkeletonFilters fields={1} button={100} />
      <SkeletonTable rows={5} cols={4} />
    </SkeletonPage>
  );
}

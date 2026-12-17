import { SkeletonFilters, SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares a Monthly check-in. No minimum time.
export default function CheckinsLoading() {
  return (
    <SkeletonPage status="Loading check-ins" crumbs={[{ label: "Monthly check-in" }]} title="Monthly check-in">
      <SkeletonLines widths={[95, 70]} />
      <SkeletonFilters fields={2} button={100} />
      <SkeletonSection card table={{ rows: 6, cols: 3 }} />
    </SkeletonPage>
  );
}

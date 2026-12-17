import { SkeletonFilters, SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Volunteer hours. No minimum time.
export default function VolunteersLoading() {
  return (
    <SkeletonPage status="Loading volunteer hours" crumbs={[{ label: "Volunteer hours" }]} title="Volunteer hours">
      <SkeletonLines widths={[95, 70]} />
      <SkeletonFilters fields={2} button={100} />
      <SkeletonSection table={{ rows: 5, cols: 3 }} />
      <SkeletonSection table={{ rows: 4, cols: 3 }} />
    </SkeletonPage>
  );
}

import { SkeletonFilters, SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Board review. No minimum time.
export default function BoardLoading() {
  return (
    <SkeletonPage status="Loading board review" crumbs={[{ label: "Board review" }]} title="Board review">
      <SkeletonLines widths={[95, 60]} />
      <SkeletonFilters fields={1} button={100} />
      <SkeletonSection card block headingWidth={240} />
      <SkeletonSection card lines={[90, 75, 82]} />
    </SkeletonPage>
  );
}

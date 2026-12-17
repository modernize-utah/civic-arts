import { SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Board meetings. No minimum time.
export default function MeetingsLoading() {
  return (
    <SkeletonPage status="Loading board meetings" crumbs={[{ label: "Board meetings" }]} title="Board meetings">
      <SkeletonLines widths={[95, 60]} />
      <SkeletonSection table={{ rows: 3, cols: 3 }} />
      <SkeletonSection table={{ rows: 4, cols: 3 }} />
    </SkeletonPage>
  );
}

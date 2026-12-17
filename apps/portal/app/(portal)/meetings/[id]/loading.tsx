import { SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares a board meeting (and its agenda and minutes pages). The
// meeting's name is the heading, so a bar shows in its place (criterion 2.3).
export default function MeetingLoading() {
  return (
    <SkeletonPage status="Loading this meeting" crumbs={[{ label: "Board meetings", href: "/meetings" }]}>
      <SkeletonLines widths={[50]} />
      <SkeletonSection lines={[80, 65, 72]} />
      <SkeletonSection block />
    </SkeletonPage>
  );
}

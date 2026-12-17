import { SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares an event or rehearsal. Its name is the heading, so a bar
// shows in its place (criterion 2.3).
export default function ItemLoading() {
  return (
    <SkeletonPage status="Loading this event or rehearsal" crumbs={[{ label: "Reporting", href: "/reporting" }]}>
      <SkeletonLines widths={[60]} />
      <SkeletonSection heading="Details" lines={[70, 55, 62, 48]} />
      <SkeletonSection heading="Counts" table={{ rows: 4, cols: 2 }} />
      <SkeletonSection heading="History" lines={[80, 65]} />
    </SkeletonPage>
  );
}

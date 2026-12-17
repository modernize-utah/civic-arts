import { SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Feedback. No minimum time.
export default function FeedbackLoading() {
  return (
    <SkeletonPage status="Loading feedback" crumbs={[{ label: "Feedback" }]} title="Feedback">
      <SkeletonLines widths={[95, 70]} />
      <SkeletonSection heading="Send feedback" block />
      <SkeletonSection heading="What you have sent" table={{ rows: 4, cols: 3 }} />
    </SkeletonPage>
  );
}

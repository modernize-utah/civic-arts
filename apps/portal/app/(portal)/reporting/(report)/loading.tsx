import { SkeletonFilters, SkeletonLines, SkeletonPage } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Reporting. No minimum time. It cannot know whether a report
// is chosen, so it shows only the heading, hint and drop-downs; each report zone then shows its own skeleton
// (ZoneSkeletons.tsx) while it loads.
export default function ReportingLoading() {
  return (
    <SkeletonPage status="Loading reporting" crumbs={[{ label: "Reporting" }]} title="Reporting">
      <SkeletonLines widths={[95, 70]} />
      <SkeletonFilters fields={2} button={100} />
    </SkeletonPage>
  );
}

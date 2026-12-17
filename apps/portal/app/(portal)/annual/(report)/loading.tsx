import { SkeletonFilters, SkeletonLines, SkeletonPage, SkeletonSection } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares the Annual report. No minimum time.
export default function AnnualLoading() {
  return (
    <SkeletonPage status="Loading the annual report" crumbs={[{ label: "Annual report" }]} title="Annual report">
      <SkeletonLines widths={[95, 60]} />
      <SkeletonFilters fields={2} button={100} />
      <SkeletonSection card block headingWidth={240} />
      <SkeletonSection card lines={[90, 75, 82]} />
      <SkeletonSection card block />
    </SkeletonPage>
  );
}

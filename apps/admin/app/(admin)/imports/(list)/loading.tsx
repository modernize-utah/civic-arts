import { SkeletonFilters, SkeletonPage, SkeletonSection, SkeletonTable } from "@/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Imports. No minimum time.
export default function ImportsLoading() {
  return (
    <SkeletonPage status="Loading imports" crumbs={[{ label: "Imports" }]} title="Imports" pageHead>
      <SkeletonSection block headingWidth={220} />
      <section className="section">
        <span className="skeleton skeleton-h2" aria-hidden="true" style={{ width: 160 }} />
        <SkeletonFilters fields={1} button={110} />
        <SkeletonTable rows={5} cols={4} />
      </section>
    </SkeletonPage>
  );
}

import { SkeletonFilters, SkeletonPage, SkeletonSection, SkeletonTable } from "@mc/portal-core/components/Skeletons";
import { sectionClass } from "@mc/portal-core/ui-classes";
import { Skeleton } from "@mc/ui";

// LDG-04 (Step 9): shown only while the server prepares Imports. No minimum time.
export default function ImportsLoading() {
  return (
    <SkeletonPage status="Loading imports" crumbs={[{ label: "Imports" }]} title="Imports" pageHead>
      <SkeletonSection block headingWidth={220} />
      <section data-ui="section" className={sectionClass}>
        <Skeleton className="mb-2 h-6" aria-hidden="true" style={{ width: 160 }} />
        <SkeletonFilters fields={1} button={110} />
        <SkeletonTable rows={5} cols={4} />
      </section>
    </SkeletonPage>
  );
}

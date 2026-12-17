import { SkeletonFilters, SkeletonLines, SkeletonPage, SkeletonTable } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Board results. No minimum time.
export default function BoardResultsLoading() {
  return (
    <SkeletonPage
      status="Loading board results"
      crumbs={[{ label: "Board review", href: "/board" }, { label: "Board results" }]}
      title="Board results"
    >
      <SkeletonLines widths={[95, 70]} />
      <SkeletonFilters fields={2} button={100} />
      <SkeletonTable rows={6} cols={4} />
    </SkeletonPage>
  );
}

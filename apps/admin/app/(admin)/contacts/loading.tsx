import { SkeletonFilters, SkeletonPage, SkeletonTable } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9): shown only while the server prepares Contacts. No minimum time.
export default function ContactsLoading() {
  return (
    <SkeletonPage status="Loading contacts" crumbs={[{ label: "Contacts" }]} title="Contacts" pageHead>
      <SkeletonFilters fields={1} button={110} />
      <SkeletonTable rows={8} cols={3} />
    </SkeletonPage>
  );
}

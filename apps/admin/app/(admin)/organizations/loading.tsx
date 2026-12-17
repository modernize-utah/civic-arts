import { GeneralPageSkeleton } from "@mc/portal-core/components/Skeletons";

// LDG-04 (Step 9, criterion 3): the general skeleton for this page. Each page has its own loading.tsx, so a parent
// skeleton never shows in place of a page's own shapes on a reload (Dillon 2026-11-16).
export default GeneralPageSkeleton;

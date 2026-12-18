import Link from "next/link";
import { sectionClass } from "@mc/portal-core/ui-classes";
import { Skeleton } from "@mc/ui";

// LDG-04 (Style batch 2, issue #1 F1): shown only while the server prepares a person's record. No minimum time.
// Sections that depend on the person (contact details, portal access, onboarding) are not guessed.
export default function PersonLoading() {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        Loading this person&apos;s record
      </p>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
        <Link href="/">Portal</Link> / <Link href="/people">People</Link>
      </nav>
      <div className="mb-6" aria-hidden="true">
        <Skeleton className="h-11 max-w-full" style={{ width: "min(360px, 70%)" }} />
      </div>
      <div data-ui="section" className={sectionClass} aria-hidden="true">
        <Skeleton className="mb-2 h-6" style={{ width: 120 }} />
        {[80, 65, 72, 50].map((w) => (
          <Skeleton key={w} className="mt-3 h-4" style={{ width: `${w}%` }} />
        ))}
      </div>
      <div data-ui="section" className={sectionClass} aria-hidden="true">
        <Skeleton className="mb-2 h-6" style={{ width: 160 }} />
        <Skeleton className="mt-3 h-[120px] w-full" />
      </div>
    </div>
  );
}

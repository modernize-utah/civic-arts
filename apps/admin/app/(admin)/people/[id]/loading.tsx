import Link from "next/link";

// LDG-04 (Style batch 2, issue #1 F1): shown only while the server prepares a person's record. No minimum time.
// Sections that depend on the person (contact details, portal access, onboarding) are not guessed.
export default function PersonLoading() {
  return (
    <div aria-busy="true">
      <p role="status" className="visually-hidden">
        Loading this person&apos;s record
      </p>
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link href="/">Portal</Link> / <Link href="/people">People</Link>
      </nav>
      <div className="page-head" aria-hidden="true">
        <span className="skeleton skeleton-heading" style={{ width: "min(360px, 70%)" }} />
      </div>
      <div className="section" aria-hidden="true">
        <span className="skeleton skeleton-h2" style={{ width: 120 }} />
        {[80, 65, 72, 50].map((w) => (
          <span key={w} className="skeleton skeleton-text skeleton-line" style={{ width: `${w}%` }} />
        ))}
      </div>
      <div className="section" aria-hidden="true">
        <span className="skeleton skeleton-h2" style={{ width: 160 }} />
        <span className="skeleton skeleton-block" />
      </div>
    </div>
  );
}

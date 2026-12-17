import Link from "next/link";
import { releaseLabel } from "@/lib/release";

// band: the gradient band above the footer. The signed-in portal shows it at the top of the page instead.
export function Footer({ band = true, landmark = true }: { band?: boolean; landmark?: boolean }) {
  const Tag = landmark ? "footer" : "div";
  return (
    <Tag>
      {band && (
        <div
          aria-hidden
          className="h-1.5 w-full bg-[linear-gradient(90deg,var(--band-navy),var(--band-accent),var(--band-gold))]"
        />
      )}
      <div className="flex flex-wrap items-start justify-between gap-4 border-t border-border px-4 py-6 text-sm text-muted-foreground sm:px-12">
        <p className="m-0">
          Cultural Arts Society of West Jordan
          <br />
          7879 S 1530 W, Suite 600, West Jordan, UT 84088
        </p>
        <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-1 p-0">
          {!band && (
            <li>
              <a href="#main" className="inline-flex min-h-11 items-center">
                Back to top
              </a>
            </li>
          )}
          <li>
            <Link href="/privacy" className="inline-flex min-h-11 items-center">
              Privacy Policy
            </Link>
          </li>
          <li>
            <Link href="/terms" className="inline-flex min-h-11 items-center">
              Terms of Use
            </Link>
          </li>
          <li>
            <Link href="/releases" className="inline-flex min-h-11 items-center">
              {releaseLabel()}
            </Link>
          </li>
        </ul>
      </div>
    </Tag>
  );
}

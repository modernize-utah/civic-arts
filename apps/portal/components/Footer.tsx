import Link from "next/link";
import { releaseLabel } from "@/lib/release";

// band: the gradient band above the footer. The signed-in portal shows it at the top of the page instead.
export function Footer({ band = true, landmark = true }: { band?: boolean; landmark?: boolean }) {
  const Tag = landmark ? "footer" : "div";
  return (
    <Tag className="site-footer">
      {band && <div className="gradient-band" aria-hidden="true" />}
      <div className="footer-inner">
        <p>
          Cultural Arts Society of West Jordan
          <br />
          7879 S 1530 W, Suite 600, West Jordan, UT 84088
        </p>
        <ul className="footer-links">
          {!band && (
            <li>
              <a href="#main" className="back-to-top">
                Back to top
              </a>
            </li>
          )}
          <li>
            <Link href="/privacy">Privacy Policy</Link>
          </li>
          <li>
            <Link href="/terms">Terms of Use</Link>
          </li>
          <li>
            <Link href="/releases">{releaseLabel()}</Link>
          </li>
        </ul>
      </div>
    </Tag>
  );
}

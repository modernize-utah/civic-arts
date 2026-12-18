import Link from "next/link";
import { hintClass, policyClass, policyBackClass } from "@mc/portal-core/ui-classes";

export const metadata = { title: "Terms of Use" };

// Approved by Dillon 2026-11-06 (docs/privacy-terms-draft.md). Bracketed items in that draft (liability
// wording, governing law) stay Open and are left out here; the effective date is set when the portal goes live.
export default function Page() {
  return (
    <article className={policyClass}>
      <p>
        <Link href="/" className={policyBackClass}>
          Back to the portal
        </Link>
      </p>
      <h1>Terms of Use</h1>
      <p data-ui="hint" className={hintClass}>Effective when the portal goes live. Last updated November 6, 2026.</p>
      <ol>
        <li>
          <strong>The portal.</strong> The CASWJ Portal is provided by the Cultural Arts Society of West Jordan (&quot;CASWJ&quot;) for CASWJ and its
          artistic organizations. By signing in you agree to these terms.
        </li>
        <li>
          <strong>Your account.</strong> Your account is for you only. Do not share sign-in codes or let anyone else use your account. Tell CASWJ at{" "}
          <a href="mailto:portal@wjarts.org">portal@wjarts.org</a> if you think someone else has used it.
        </li>
        <li>
          <strong>Accurate information.</strong> Enter information that is accurate to the best of your knowledge, and mark estimates as estimates.
        </li>
        <li>
          <strong>Confidentiality.</strong> What you see in the portal is for CASWJ business. Do not copy or share another person&apos;s personal
          information, or an organization&apos;s figures, outside what your role requires.
        </li>
        <li>
          <strong>No youth personal information.</strong> Do not enter names or other personal details of anyone under 18. Youth programs report
          counts only.
        </li>
        <li>
          <strong>Acceptable use.</strong> Do not try to see information your role does not allow, interfere with the portal, or upload anything
          harmful.
        </li>
        <li>
          <strong>Access can end.</strong> CASWJ may change or end your access at any time, for example when your role ends.
        </li>
        <li>
          <strong>The portal is provided as is.</strong> Reports in the portal are working drafts unless marked otherwise. QuickBooks remains
          CASWJ&apos;s official financial record.
        </li>
        <li>
          <strong>Changes.</strong> CASWJ may update these terms; continuing to use the portal means you accept the updated terms.
        </li>
        <li>
          <strong>Questions.</strong> <a href="mailto:portal@wjarts.org">portal@wjarts.org</a>.
        </li>
      </ol>
    </article>
  );
}

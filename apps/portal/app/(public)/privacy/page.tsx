import Link from "next/link";
import { hintClass, policyClass, policyBackClass } from "@mc/portal-core/ui-classes";

export const metadata = { title: "Privacy Policy" };

// Approved by Dillon 2026-11-06 (docs/privacy-terms-draft.md); Google calendars sentence approved 2026-11-17 (Step 14 Part D7). Bracketed items in that draft stay Open and
// are left out here; the effective date is set when the portal goes live.
export default function Page() {
  return (
    <article className={policyClass}>
      <p>
        <Link href="/" className={policyBackClass}>
          Back to the portal
        </Link>
      </p>
      <h1>Privacy Policy</h1>
      <p data-ui="hint" className={hintClass}>Effective when the portal goes live. Last updated November 17, 2026.</p>

      <h2>Who we are</h2>
      <p>
        The CASWJ Portal (portal.wjarts.org) is run by the Cultural Arts Society of West Jordan (&quot;CASWJ&quot;) for CASWJ and its artistic
        organizations. It is used for operations, reporting, and information. Questions about this policy:{" "}
        <a href="mailto:portal@wjarts.org">portal@wjarts.org</a>.
      </p>

      <h2>Who can use the portal</h2>
      <p>
        Only people CASWJ invites. There is no public sign-up. You sign in with a one-time code sent to your email; the portal has no
        passwords. The portal is for adults (18 and over).
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          About you, as a portal user: your name, email, and (if given) phone number; the organizations, roles, and positions you hold, with
          their dates; your onboarding checklist items (for example that you completed a conflict of interest form or consented to a
          background check), with dates.
        </li>
        <li>What you enter or import: reporting numbers, events and attendance counts, enrollment counts, goals, budget figures, volunteer hours, and season calendar events.</li>
        <li>
          Volunteer hours: for adult volunteers, name and email with each entry. Youth volunteers are never recorded by name; they appear only
          as &quot;Youth 1&quot;, &quot;Youth 2&quot;, and so on.
        </li>
        <li>Youth: the portal never stores youth names or individual youth records. Youth programs report counts only.</li>
        <li>Activity: a record of who changed what and when, so numbers can be traced and corrected.</li>
        <li>Feedback and comments you send through the portal.</li>
      </ul>

      <h2>What we do not collect</h2>
      <p>No passwords. No payment details. No advertising or tracking cookies, and no analytics service. We do not sell or rent personal information.</p>

      <h2>Cookies and your device</h2>
      <p>
        The portal uses only cookies it needs to work: one that remembers your email while you enter your sign-in code, and the sign-in session
        cookies. While you type, the portal may keep unsaved entries in your browser so they are not lost if your connection drops; these are
        cleared when you sign out.
      </p>

      <h2>How we use it</h2>
      <p>
        To run the portal: signing you in, showing each person only what their role allows, reporting for CASWJ and its organizations, annual
        reports and summaries, and contacting you about the portal.
      </p>

      <h2>Who can see it</h2>
      <p>
        People see only what their role allows, enforced by the portal&apos;s database: for example, an artistic organization&apos;s members see
        their own organization; finance figures are limited to administrators, organization leaders, CASWJ staff, and the organization&apos;s
        treasurer; volunteer names are limited to administrators, CASWJ staff, and organization leaders. The CASWJ Board sees combined totals only.
      </p>

      <h2>Service providers</h2>
      <p>
        The portal is hosted by Vercel (website) and PostgreSQL (database). Sign-in is handled by the shared auth service, and sign-in codes are sent by Resend from Auth &lt;noreply@artsis.org&gt;.
        These providers store or process data on CASWJ&apos;s behalf under their own terms. Confirmed season calendar events (the organization, event
        name, venue, and dates) are copied to CASWJ&apos;s Google calendars, so they show on the venue&apos;s calendar and CASWJ Events. Notes and
        people&apos;s details are not sent.
      </p>

      <h2>How long we keep it</h2>
      <p>
        As set in CASWJ&apos;s retention rules: in short, reporting numbers and budgets are kept; a person&apos;s email and phone are removed 7 years
        after their last role ends (their name stays in the history); compliance records are kept 7 years after a person&apos;s last term;
        volunteer names and emails are removed 7 years after the year of service; contact details are removed 7 years after the last activity; closed
        feedback is deleted after 7 years. Removal is done once a year, in August.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask to see the personal information the portal holds about you, to correct it, or to have it removed. Removal requests are
        handled within 30 days, except records CASWJ must keep. Contact <a href="mailto:portal@wjarts.org">portal@wjarts.org</a>.
      </p>

      <h2>Security</h2>
      <p>
        Individual accounts only, sign-in by emailed code, permissions enforced in the database, and access that stops when a role ends. No method
        is perfectly secure; tell us at <a href="mailto:portal@wjarts.org">portal@wjarts.org</a> if you think something is wrong.
      </p>

      <h2>Changes</h2>
      <p>We will post changes here with a new &quot;Last updated&quot; date.</p>
    </article>
  );
}

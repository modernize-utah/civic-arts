import Form from "next/form";
import Link from "next/link";
import { getAccess } from "@/lib/data/client";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { photoUrls, photosWaiting, profileCards } from "@/lib/profiles";
import { initials } from "@/lib/profiles-format";
import { reviewProfilePhoto, removeDepartedProfiles } from "./actions";

export const metadata = { title: "Profiles" };

// Everyone signed in sees everyone with portal access and a current membership (Part D, criterion 16).
// Rows with dividers, not cards (docs/ui-ux-principles.md, Part 6).
export default async function ProfilesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; org?: string; msg?: string }>;
}) {
  const s = await searchParams;
  const access = await getAccess();
  const isAdmin = Boolean(access?.is_admin);
  const [all, waiting] = await Promise.all([profileCards(), isAdmin ? photosWaiting() : Promise.resolve([])]);

  const orgs = [...new Map(all.flatMap((p) => p.organizations).map((o) => [o.id, o])).values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const q = (s.q ?? "").trim().toLowerCase();
  const shown = all.filter(
    (p) => (!q || p.display_name.toLowerCase().includes(q)) && (!s.org || p.organizations.some((o) => o.id === s.org)),
  );
  const urls = await photoUrls([...shown.map((p) => p.photo_path), ...waiting.map((w) => w.pending_photo_path)]);

  return (
    <>
      <h1>Profiles</h1>
      <Notice msg={s.msg} />
      <p>Get to know the people of CASWJ and its artistic organizations. Everyone signed in can see these profiles.</p>
      {access?.person_id && (
        <p>
          <Link href={`/profiles/${access.person_id}`}>Edit your profile</Link>
        </p>
      )}

      {isAdmin && waiting.length > 0 && (
        <section aria-labelledby="waiting-h" className="section" id="waiting">
          <h2 id="waiting-h">Photos waiting for approval ({waiting.length})</h2>
          <p className="hint">A photo shows to others only after you approve it. Declining keeps their current photo.</p>
          <ul className="row-list">
            {waiting.map((w) => (
              <li key={w.person_id}>
                {urls[w.pending_photo_path] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="avatar avatar-md" src={urls[w.pending_photo_path]} alt={`Waiting photo of ${w.display_name}`} />
                ) : (
                  <span className="avatar avatar-md" aria-hidden="true">{initials(w.display_name)}</span>
                )}
                <div className="profile-row-body">
                  <Link href={`/profiles/${w.person_id}`}>{w.display_name}</Link>
                  <div className="row-actions">
                    <form action={reviewProfilePhoto} className="inline-form">
                      <input type="hidden" name="person_id" value={w.person_id} />
                      <input type="hidden" name="decision" value="approve" />
                      <SubmitButton label="Approve" pendingLabel="Approving…" />
                    </form>
                    <form action={reviewProfilePhoto} className="inline-form">
                      <input type="hidden" name="person_id" value={w.person_id} />
                      <input type="hidden" name="decision" value="decline" />
                      <label className="visually-hidden" htmlFor={`reason-${w.person_id}`}>
                        Reason for declining {w.display_name}&apos;s photo (optional, they see it)
                      </label>
                      <input id={`reason-${w.person_id}`} name="reason" maxLength={300} placeholder="Reason (optional, they see it)" />
                      <SubmitButton label="Decline" pendingLabel="Declining…" className="btn btn-secondary" />
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Form prefetch={false} action="/profiles" key={JSON.stringify(s)} className="filters" role="search">
        <div className="field">
          <label htmlFor="q">Search name</label>
          <input id="q" name="q" type="search" defaultValue={s.q ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="org">Organization</label>
          <select id="org" name="org" defaultValue={s.org ?? ""}>
            <option value="">All</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton label="Show" pendingLabel="Opening…" className="btn btn-secondary" />
      </Form>

      <p className="hint" aria-live="polite">
        {shown.length === 1 ? "1 person" : `${shown.length} people`}
      </p>
      {shown.length === 0 ? (
        <p>No profiles match.</p>
      ) : (
        <ul className="row-list">
          {shown.map((p) => (
            <li key={p.person_id}>
              {p.photo_path && urls[p.photo_path] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="avatar avatar-md" src={urls[p.photo_path]} alt="" />
              ) : (
                <span className="avatar avatar-md" aria-hidden="true">{initials(p.display_name)}</span>
              )}
              <div className="profile-row-body">
                <Link href={`/profiles/${p.person_id}`} className="profile-name">
                  {p.display_name}
                </Link>
                <div className="cell-sub">
                  {p.organizations.map((o) => `${o.role}, ${o.name}`).join(" · ") || "No current organization"}
                </div>
                {p.day_job && <div className="cell-sub">{p.day_job}</div>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {isAdmin && (
        <section aria-labelledby="departed-h" className="section">
          <h2 id="departed-h">People who left</h2>
          <p className="hint">
            Profiles of people with no current membership are already hidden. This clears the photo and answers of everyone
            whose last membership ended more than 30 days ago. Their name and history stay.
          </p>
          <form action={removeDepartedProfiles}>
            <SubmitButton label="Clear profiles of people who left" pendingLabel="Clearing…" className="btn btn-secondary" />
          </form>
        </section>
      )}
    </>
  );
}

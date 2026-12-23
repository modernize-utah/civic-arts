import Form from "next/form";
import { fieldClass, filtersClass, hintClass, inlineFormClass, sectionClass, inputClass, selectClass, cellSubClass, rowActionsClass } from "@mc/portal-core/ui-classes";
import { profileNameClass, profileRowBodyClass } from "@mc/portal-core/ui-misc";
import Link from "next/link";
import { getAccess } from "@/lib/data/client";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { photoUrls, photosWaiting, profileCards } from "@mc/portal-core/profiles";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { initials } from "@mc/portal-core/profiles-format";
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
  const chosen = findOrgByRoute(orgs, s.org);
  const shown = all.filter(
    (p) => (!q || p.display_name.toLowerCase().includes(q)) && (!chosen || p.organizations.some((o) => o.id === chosen.id)),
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
        <section aria-labelledby="waiting-h" data-ui="section" className={sectionClass} id="waiting">
          <h2 id="waiting-h">Photos waiting for approval ({waiting.length})</h2>
          <p data-ui="hint" className={hintClass}>A photo shows to others only after you approve it. Declining keeps their current photo.</p>
          <ul className="m-0 w-full list-none p-0 [&_>li]:flex [&_>li]:items-center [&_>li]:justify-between [&_>li]:gap-3 [&_>li]:border-b [&_>li]:border-border [&_>li]:px-2 [&_>li]:py-3 hover:[&_>li]:bg-panel">
            {waiting.map((w) => (
              <li key={w.person_id}>
                {urls[w.pending_photo_path] ? (
                   
                  <img className="inline-grid aspect-square w-14 shrink-0 place-items-center rounded-full bg-brand object-cover font-heading text-lg font-bold text-on-brand" src={urls[w.pending_photo_path]} alt={`Waiting photo of ${w.display_name}`} />
                ) : (
                  <span className="inline-grid aspect-square w-14 shrink-0 place-items-center rounded-full bg-brand object-cover font-heading text-lg font-bold text-on-brand" aria-hidden="true">{initials(w.display_name)}</span>
                )}
                <div className={profileRowBodyClass}>
                  <Link href={`/profiles/${w.person_id}`}>{w.display_name}</Link>
                  <div className={rowActionsClass}>
                    <form action={reviewProfilePhoto} data-ui="inline-form" className={inlineFormClass}>
                      <input type="hidden" name="person_id" value={w.person_id} />
                      <input type="hidden" name="decision" value="approve" />
                      <SubmitButton label="Approve" pendingLabel="Approving…" />
                    </form>
                    <form action={reviewProfilePhoto} data-ui="inline-form" className={inlineFormClass}>
                      <input type="hidden" name="person_id" value={w.person_id} />
                      <input type="hidden" name="decision" value="decline" />
                      <label className="sr-only" htmlFor={`reason-${w.person_id}`}>
                        Reason for declining {w.display_name}&apos;s photo (optional, they see it)
                      </label>
                      <input id={`reason-${w.person_id}`} name="reason" maxLength={300} placeholder="Reason (optional, they see it)" className={inputClass} />
                      <SubmitButton label="Decline" pendingLabel="Declining…" variant="outline" />
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Form prefetch={false} action="/profiles" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} role="search">
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="q">Search name</label>
          <input id="q" name="q" type="search" defaultValue={s.q ?? ""} className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="org">Organization</label>
          <select id="org" name="org" defaultValue={chosen ? orgRouteKey(chosen) : ""} className={selectClass}>
            <option value="">All</option>
            {orgs.map((o) => (
              <option key={o.id} value={orgRouteKey(o)}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton label="Show" pendingLabel="Opening…" variant="outline" />
      </Form>

      <p data-ui="hint" className={hintClass} aria-live="polite">
        {shown.length === 1 ? "1 person" : `${shown.length} people`}
      </p>
      {shown.length === 0 ? (
        <p>No profiles match.</p>
      ) : (
        <ul className="m-0 w-full list-none p-0 [&_>li]:flex [&_>li]:items-center [&_>li]:justify-between [&_>li]:gap-3 [&_>li]:border-b [&_>li]:border-border [&_>li]:px-2 [&_>li]:py-3 hover:[&_>li]:bg-panel">
          {shown.map((p) => (
            <li key={p.person_id}>
              {p.photo_path && urls[p.photo_path] ? (
                 
                <img className="inline-grid aspect-square w-14 shrink-0 place-items-center rounded-full bg-brand object-cover font-heading text-lg font-bold text-on-brand" src={urls[p.photo_path]} alt="" />
              ) : (
                <span className="inline-grid aspect-square w-14 shrink-0 place-items-center rounded-full bg-brand object-cover font-heading text-lg font-bold text-on-brand" aria-hidden="true">{initials(p.display_name)}</span>
              )}
              <div className={profileRowBodyClass}>
                <Link href={`/profiles/${p.person_id}`} className={profileNameClass}>
                  {p.display_name}
                </Link>
                <div className={cellSubClass}>
                  {p.organizations.map((o) => `${o.role}, ${o.name}`).join(" · ") || "No current organization"}
                </div>
                {p.day_job && <div className={cellSubClass}>{p.day_job}</div>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {isAdmin && (
        <section aria-labelledby="departed-h" data-ui="section" className={sectionClass}>
          <h2 id="departed-h">People who left</h2>
          <p data-ui="hint" className={hintClass}>
            Profiles of people with no current membership are already hidden. This clears the photo and answers of everyone
            whose last membership ended more than 30 days ago. Their name and history stay.
          </p>
          <form action={removeDepartedProfiles}>
            <SubmitButton label="Clear profiles of people who left" pendingLabel="Clearing…" variant="outline" />
          </form>
        </section>
      )}
    </>
  );
}

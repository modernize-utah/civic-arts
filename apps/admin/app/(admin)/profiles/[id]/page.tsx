import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { ProfilePhotoUpload } from "@/components/ProfilePhotoUpload";
import { AppearanceSetting } from "@/components/AppearanceSetting";
import { createClient, getAccess } from "@/lib/data/client";
import { parseTheme } from "@/lib/theme";
import { photoUrls, profileCards } from "@/lib/profiles";
import { PROFILE_FIELDS, initials } from "@/lib/profiles-format";
import { removeProfilePhoto, saveProfile } from "../actions";

export const metadata = { title: "Profile" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// One profile: one surface with sections and dividers (docs/ui-ux-principles.md, Part 6).
export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const { id } = await params;
  const { msg } = await searchParams;
  if (!UUID.test(id)) notFound();
  const [access, cards] = await Promise.all([getAccess(), profileCards(id)]);
  const p = cards[0];
  if (!p) notFound();

  const isSelf = access?.person_id === p.person_id;
  const canEdit = isSelf || Boolean(access?.is_admin);
  const urls = await photoUrls([p.photo_path, canEdit ? p.pending_photo_path : null]);
  const photo = p.photo_path ? urls[p.photo_path] : undefined;
  const pending = p.pending_photo_path ? urls[p.pending_photo_path] : undefined;
  const answered = PROFILE_FIELDS.filter((f) => p[f.key]);
  // THM-01 Appearance (D.3): your own profile only, and not during View as. No saved row means Match my device.
  const showAppearance = isSelf && !access?.viewing;
  const theme = showAppearance
    ? parseTheme((await (await createClient()).from("person_preferences").select("theme").maybeSingle()).data?.theme)
    : "device";

  return (
    <>
      <Breadcrumb items={[{ href: "/profiles", label: "Profiles" }, { label: p.display_name }]} />
      <Notice msg={msg} />
      <div className="profile-head">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="avatar avatar-lg" src={photo} alt={`Photo of ${p.display_name}`} />
        ) : (
          <span className="avatar avatar-lg" aria-hidden="true">{initials(p.display_name)}</span>
        )}
        <div>
          <h1>{p.display_name}</h1>
          <ul className="plain-list">
            {p.organizations.map((o) => (
              <li key={`${o.id}-${o.role}`}>
                {o.role}, {o.name}
              </li>
            ))}
          </ul>
          {isSelf && (
            <p>
              <Link href={`/people/${p.person_id}#contact`}>Your contact details</Link>
            </p>
          )}
        </div>
      </div>

      {!canEdit && (
        <section className="section" aria-label="About">
          {answered.length === 0 ? (
            <p>{p.display_name} has not added anything yet.</p>
          ) : (
            <dl className="profile-answers">
              {answered.map((f) => (
                <div key={f.key}>
                  <dt>{f.label}</dt>
                  <dd>{p[f.key]}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}

      {canEdit && (
        <>
          <section aria-labelledby="photo-h" className="section">
            <h2 id="photo-h">Photo</h2>
            {p.pending_status === "waiting" && (
              <div className="profile-pending">
                {pending && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="avatar avatar-md" src={pending} alt="New photo waiting for approval" />
                )}
                <p>
                  <Badge tone="warn">Waiting for approval</Badge>{" "}
                  {access?.is_admin
                    ? "Approve or decline it on the Profiles page."
                    : "An administrator checks new photos before others see them. Until then, others see your current photo or your initials."}
                </p>
              </div>
            )}
            {p.pending_status === "declined" && (
              <div className="profile-pending">
                {pending && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="avatar avatar-md" src={pending} alt="Declined photo" />
                )}
                <p>
                  <Badge tone="bad">Not approved</Badge> {p.decline_reason ?? "Please choose a different photo."}
                </p>
              </div>
            )}
            <ProfilePhotoUpload
              person={p.person_id}
              label={p.photo_path || p.pending_photo_path ? "Choose a new photo" : "Add a photo"}
            />
            {(p.photo_path || p.pending_photo_path) && (
              <form action={removeProfilePhoto}>
                <input type="hidden" name="person_id" value={p.person_id} />
                <SubmitButton label="Remove photo" pendingLabel="Removing…" className="btn btn-secondary" />
              </form>
            )}
          </section>

          <section aria-labelledby="about-h" className="section">
            <h2 id="about-h">About {isSelf ? "you" : p.display_name}</h2>
            <p className="hint">All optional. Everyone signed in to the portal can read these.</p>
            <form action={saveProfile} className="form form-grid">
              <input type="hidden" name="person_id" value={p.person_id} />
              <input type="hidden" name="expected" value={p.updated_at ?? ""} />
              {PROFILE_FIELDS.map((f) => (
                <div className="field" key={f.key}>
                  <label htmlFor={f.key}>{f.label}</label>
                  {f.long ? (
                    <textarea id={f.key} name={f.key} rows={4} maxLength={f.max} defaultValue={p[f.key] ?? ""} aria-describedby={`${f.key}-hint`} />
                  ) : (
                    <input id={f.key} name={f.key} maxLength={f.max} defaultValue={p[f.key] ?? ""} aria-describedby={`${f.key}-hint`} />
                  )}
                  <p id={`${f.key}-hint`} className="hint">
                    Up to {f.max.toLocaleString("en-US")} characters.
                  </p>
                </div>
              ))}
              <div className="form-actions">
                <SubmitButton label="Save profile" pendingLabel="Saving…" />
              </div>
            </form>
          </section>
        </>
      )}

      {showAppearance && (
        <section className="section" aria-label="Appearance">
          <AppearanceSetting initial={theme} />
        </section>
      )}
    </>
  );
}

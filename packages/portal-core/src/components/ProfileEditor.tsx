import type { ReactNode } from "react";
import { cn } from "@mc/ui";
import type { ProfileCard } from "../profiles";
import { PROFILE_FIELDS, initials } from "../profiles-format";
import { plainListClass } from "../ui-classes";
import {
  profileAnswersClass,
  profileHeadClass,
  profilePendingClass,
  profilePortraitClass,
  profileSectionClass,
  profileThumbClass,
} from "../ui-misc";
import { Badge } from "./Notice";
import { ContactDetailsForm } from "./ContactDetailsForm";
import { ProfileForm } from "./ProfileForm";
import { SubmitButton } from "./SubmitButton";

// The signed-in profile: identity and photo in the header, saved answers, then the form, then settings.
export function ProfileEditor({
  profile,
  isSelf,
  canEdit,
  photoUrl,
  pendingUrl,
  pendingWaitingText,
  saveAction,
  removeAction,
  photoControl,
  appearance,
  contact,
}: {
  profile: ProfileCard;
  isSelf: boolean;
  canEdit: boolean;
  photoUrl?: string;
  pendingUrl?: string;
  pendingWaitingText: string;
  saveAction: (formData: FormData) => void | Promise<void>;
  removeAction: (formData: FormData) => void | Promise<void>;
  photoControl: ReactNode;
  appearance: ReactNode;
  contact?: ReactNode;
}) {
  const answered = PROFILE_FIELDS.filter((field) => profile[field.key]);
  const subject = isSelf ? "you" : profile.display_name;
  const hasPhoto = Boolean(profile.photo_path || profile.pending_photo_path);
  const values = Object.fromEntries(PROFILE_FIELDS.map((field) => [field.key, profile[field.key] ?? ""])) as Record<
    (typeof PROFILE_FIELDS)[number]["key"],
    string
  >;

  return (
    <>
      <div className={profileHeadClass}>
        {canEdit ? (
          <label htmlFor="profile-photo" className={cn(profilePortraitClass, "cursor-pointer")}>
            {photoUrl ? (
              <img src={photoUrl} alt="" className="size-full object-cover" />
            ) : (
              <span aria-hidden="true">{initials(profile.display_name)}</span>
            )}
            <span className="sr-only">{photoUrl ? `Change photo of ${profile.display_name}` : "No photo yet. Add a photo."}</span>
          </label>
        ) : photoUrl ? (
          <img src={photoUrl} alt={`Photo of ${profile.display_name}`} className={cn(profilePortraitClass, "object-cover")} />
        ) : (
          <span className={profilePortraitClass} aria-hidden="true">{initials(profile.display_name)}</span>
        )}
        <div className="min-w-0 flex-1">
          <h1>{profile.display_name}</h1>
          {profile.organizations.length > 0 ? (
            <ul className={plainListClass}>
              {profile.organizations.map((org) => (
                <li key={`${org.id}-${org.role}`}>
                  {org.role}, {org.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-muted-foreground">No organization role listed</p>
          )}
        </div>
      </div>

      {canEdit && profile.pending_status === "waiting" && (
        <div className={profilePendingClass}>
          {pendingUrl && <img src={pendingUrl} alt="New photo waiting for approval" className={profileThumbClass} />}
          <p>
            <Badge tone="warn">Waiting for approval</Badge> {pendingWaitingText}
          </p>
        </div>
      )}
      {canEdit && profile.pending_status === "declined" && (
        <div className={profilePendingClass}>
          {pendingUrl && <img src={pendingUrl} alt="Declined photo" className={profileThumbClass} />}
          <p>
            <Badge tone="bad">Not approved</Badge> {profile.decline_reason ?? "Please choose a different photo."}
          </p>
        </div>
      )}

      {canEdit && (
        <div className="mb-2 flex flex-wrap items-start gap-x-6 gap-y-3">
          {photoControl}
          {hasPhoto && (
            <form action={removeAction}>
              <input type="hidden" name="person_id" value={profile.person_id} />
              <SubmitButton label="Remove photo" pendingLabel="Removing…" variant="outline" />
            </form>
          )}
        </div>
      )}

      {!canEdit && (
        <section className={profileSectionClass} aria-label="About">
          {answered.length === 0 ? (
            <p className="m-0">{profile.display_name} has not added anything yet.</p>
          ) : (
            <AnswerList profile={profile} answered={answered} />
          )}
        </section>
      )}

      {canEdit && (
        <>
          <section className={profileSectionClass} aria-labelledby="preview-h">
            <h2 id="preview-h">How others see {subject}</h2>
            {answered.length === 0 ? (
              <p className="m-0">Nothing here yet. Add a short bio in the form below.</p>
            ) : (
              <AnswerList profile={profile} answered={answered} />
            )}
          </section>

          <section className={profileSectionClass} aria-labelledby="about-h">
            <h2 id="about-h">About {subject}</h2>
            <p className="m-0">All optional. Everyone signed in to the portal can read these.</p>
            <ProfileForm
              personId={profile.person_id}
              expected={profile.updated_at ?? ""}
              values={values}
              saveAction={saveAction}
            />
          </section>
        </>
      )}

      {(contact || appearance) && (
        <section className={profileSectionClass} aria-labelledby="settings-h" id="contact">
          <h2 id="settings-h">Settings</h2>
          {contact}
          {appearance ? <div className="mt-4">{appearance}</div> : null}
        </section>
      )}
    </>
  );
}

function AnswerList({
  profile,
  answered,
}: {
  profile: ProfileCard;
  answered: (typeof PROFILE_FIELDS)[number][];
}) {
  return (
    <dl className={profileAnswersClass}>
      {answered.map((field) => (
        <div key={field.key}>
          <dt>{field.label}</dt>
          <dd>{profile[field.key]}</dd>
        </div>
      ))}
    </dl>
  );
}

export { ContactDetailsForm };

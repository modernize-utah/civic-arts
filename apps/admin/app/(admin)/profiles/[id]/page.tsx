import { ContactDetailsForm } from "@mc/portal-core/components/ContactDetailsForm";
import { ProfileEditor } from "@mc/portal-core/components/ProfileEditor";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { ProfilePhotoUpload } from "@/components/ProfilePhotoUpload";
import { AppearanceSetting } from "@/components/AppearanceSetting";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { parseTheme } from "@mc/portal-core/theme";
import { photoUrls, profileCards } from "@mc/portal-core/profiles";
import { getContactDetails } from "@mc/portal-core/admin/data";
import { removeProfilePhoto, saveContactDetails, saveProfile } from "../actions";
import { UUID } from "@mc/portal-core/validation";

export const metadata = { title: "Profile" };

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
  const profile = cards[0];
  if (!profile) notFound();

  const isSelf = access?.person_id === profile.person_id;
  const canEdit = isSelf || Boolean(access?.is_admin);
  const urls = await photoUrls([profile.photo_path, canEdit ? profile.pending_photo_path : null]);
  const photo = profile.photo_path ? urls[profile.photo_path] : undefined;
  const pending = profile.pending_photo_path ? urls[profile.pending_photo_path] : undefined;
  // THM-01 Appearance (D.3): your own profile only, and not during View as. No saved row means Match my device.
  const showAppearance = isSelf && !access?.viewing;
  const theme = showAppearance
    ? parseTheme((await getDb().orm.platform.UserProfile.where((row) => row.userId.eq(id)).first())?.preferenceTheme)
    : "device";
  const contact = isSelf || access?.is_admin ? await getContactDetails(profile.person_id) : null;
  const person = await getDb().orm.auth.User.where((row) => row.id.eq(profile.person_id)).first();

  return (
    <>
      <Breadcrumb items={[{ href: "/profiles", label: "Profiles" }, { label: profile.display_name }]} />
      <Notice msg={msg} />
      <ProfileEditor
        profile={profile}
        isSelf={isSelf}
        canEdit={canEdit}
        photoUrl={photo}
        pendingUrl={pending}
        pendingWaitingText={
          access?.is_admin
            ? "Approve or decline it on the Profiles page."
            : "An administrator checks new photos before others see them. Until then, others see your current photo or your initials."
        }
        saveAction={saveProfile}
        removeAction={removeProfilePhoto}
        photoControl={
          <ProfilePhotoUpload
            person={profile.person_id}
            label={profile.photo_path || profile.pending_photo_path ? "Choose a new photo" : "Add a photo"}
          />
        }
        appearance={showAppearance ? <AppearanceSetting initial={theme} /> : null}
        contact={
          contact || isSelf || access?.is_admin ? (
            <div className="grid gap-3">
              <h3 className="m-0 text-lg">Contact details</h3>
              <ContactDetailsForm
                personId={profile.person_id}
                expected={contact?.updated_at ?? ""}
                email={person?.email ?? ""}
                phone={contact?.phone ?? ""}
                mailingAddress={contact?.mailing_address ?? ""}
                otherEmail={contact?.other_email ?? ""}
                saveAction={isSelf || access?.is_admin ? saveContactDetails : undefined}
                readOnly={!(isSelf || access?.is_admin)}
              />
            </div>
          ) : null
        }
      />
    </>
  );
}

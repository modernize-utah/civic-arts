"use client";

import { useRouter } from "next/navigation";
import { uploadToSignedUrl } from "@/lib/data/browser-client";
import { recordProfilePhoto, startProfilePhotoUpload } from "@/app/(portal)/profiles/actions";
import { ProfilePhotoChooser } from "@mc/portal-core/components/ProfilePhotoChooser";
import { PROFILE_PHOTO_PROBLEMS } from "@mc/portal-core/profiles-format";

// One profile photo. The file is shown first, then sent to the private bucket after confirm.
export function ProfilePhotoUpload({ person, label }: { person: string; label: string }) {
  const router = useRouter();

  async function upload(file: File): Promise<string | null> {
    const type = (file.type || "").toLowerCase();
    const start = await startProfilePhotoUpload({ person, type, size: file.size });
    if (!start.ok) return PROFILE_PHOTO_PROBLEMS[start.problem] ?? PROFILE_PHOTO_PROBLEMS.failed;
    const up = await uploadToSignedUrl({
      bucket: "profile-photos",
      path: start.path,
      token: start.token,
      file,
      contentType: type,
    });
    if (!up.ok) return PROFILE_PHOTO_PROBLEMS.failed;
    const rec = await recordProfilePhoto({ person, path: start.path });
    if (!rec.ok) return PROFILE_PHOTO_PROBLEMS[rec.problem] ?? PROFILE_PHOTO_PROBLEMS.failed;
    router.refresh();
    return null;
  }

  return <ProfilePhotoChooser label={label} onUpload={upload} />;
}

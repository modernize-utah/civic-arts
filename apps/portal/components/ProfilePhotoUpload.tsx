"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/data/browser-client";
import { recordProfilePhoto, startProfilePhotoUpload } from "@/app/(portal)/profiles/actions";
import { PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_PROBLEMS, PROFILE_PHOTO_TYPES } from "@/lib/profiles-format";
import { ProblemMessage } from "@/components/Notice";

// One profile photo. The file goes straight to the private bucket with a one-time link, then the database
// checks it and records it (waiting for approval, or approved at once when an administrator adds it).
export function ProfilePhotoUpload({ person, label }: { person: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function upload(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    const type = (file.type || "").toLowerCase();
    if (!PROFILE_PHOTO_TYPES[type]) return setProblem(PROFILE_PHOTO_PROBLEMS.photo_type);
    if (file.size > PROFILE_PHOTO_MAX_BYTES) return setProblem(PROFILE_PHOTO_PROBLEMS.photo_size);
    setBusy(true);
    try {
      const start = await startProfilePhotoUpload({ person, type, size: file.size });
      if (!start.ok) return setProblem(PROFILE_PHOTO_PROBLEMS[start.problem] ?? PROFILE_PHOTO_PROBLEMS.failed);
      const storage = createClient().storage.from("profile-photos");
      const up = await storage.uploadToSignedUrl(start.path, start.token, file, { contentType: type });
      if (up.error) return setProblem(PROFILE_PHOTO_PROBLEMS.failed);
      const rec = await recordProfilePhoto({ person, path: start.path });
      if (!rec.ok) return setProblem(PROFILE_PHOTO_PROBLEMS[rec.problem] ?? PROFILE_PHOTO_PROBLEMS.failed);
      router.refresh();
    } catch {
      setProblem(PROFILE_PHOTO_PROBLEMS.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="field">
      <label htmlFor="profile-photo">{label}</label>
      <input
        id="profile-photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={busy}
        aria-describedby="profile-photo-hint"
        onChange={(e) => {
          void upload(e.currentTarget.files?.[0]);
          e.currentTarget.value = "";
        }}
      />
      <p id="profile-photo-hint" className="hint" aria-live="polite">
        {busy ? "Uploading…" : "A photo of you only, no one else. JPEG, PNG, or WebP, up to 5 MB."}
      </p>
      {problem && (
        <ProblemMessage>
          <p>{problem}</p>
        </ProblemMessage>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants, cn } from "@mc/ui";
import { fieldClass, hintClass } from "../ui-classes";
import { PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_PROBLEMS, PROFILE_PHOTO_TYPES } from "../profiles-format";
import { ProblemMessage } from "./Notice";

const HINT = "A photo of you only, no one else. A clear photo of your face. JPEG, PNG, or WebP, up to 5 MB.";

// Pick a photo, look at it, then confirm. Nothing is uploaded until "Use this photo".
export function ProfilePhotoChooser({
  label,
  onUpload,
}: {
  label: string;
  onUpload: (file: File) => Promise<string | null>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const pickedRef = useRef(picked);
  pickedRef.current = picked;

  useEffect(() => {
    return () => {
      if (pickedRef.current) URL.revokeObjectURL(pickedRef.current.url);
    };
  }, []);

  function clearPick() {
    setPicked((current) => {
      if (current) URL.revokeObjectURL(current.url);
      return null;
    });
    if (inputRef.current) inputRef.current.value = "";
  }

  function choose(file: File | undefined) {
    if (!file) return;
    const type = (file.type || "").toLowerCase();
    if (!PROFILE_PHOTO_TYPES[type]) {
      setProblem(PROFILE_PHOTO_PROBLEMS.photo_type);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > PROFILE_PHOTO_MAX_BYTES) {
      setProblem(PROFILE_PHOTO_PROBLEMS.photo_size);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setProblem(null);
    setPicked((current) => {
      if (current) URL.revokeObjectURL(current.url);
      return { file, url: URL.createObjectURL(file) };
    });
  }

  async function confirm() {
    if (!picked) return;
    setBusy(true);
    setProblem(null);
    try {
      const error = await onUpload(picked.file);
      if (error) {
        setProblem(error);
        return;
      }
      clearPick();
    } catch {
      setProblem(PROFILE_PHOTO_PROBLEMS.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-ui="field" className={cn(fieldClass, "relative")}>
      <div
        className={cn(
          "relative w-fit rounded-[var(--radius-button)]",
          picked
            ? "absolute h-px w-px overflow-hidden"
            : "focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--caswj-focus)]",
          busy && "pointer-events-none opacity-55",
        )}
      >
        <span className={cn(buttonVariants({ variant: "outline" }), "pointer-events-none")}>{label}</span>
        <input
          ref={inputRef}
          id="profile-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          tabIndex={picked ? -1 : 0}
          aria-describedby="profile-photo-hint"
          className="absolute inset-0 z-10 cursor-pointer opacity-0"
          onChange={(event) => choose(event.currentTarget.files?.[0])}
        />
      </div>
      {picked && (
        <div className="grid justify-items-start gap-3">
          <img src={picked.url} alt="Chosen photo, not saved yet" className="aspect-square w-40 rounded-xl object-cover max-[560px]:w-28" />
          <p className="m-0">{picked.file.name}</p>
          <div className="flex flex-wrap gap-3">
            <Button type="button" disabled={busy} onClick={() => void confirm()}>
              {busy ? "Uploading…" : "Use this photo"}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={clearPick}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      <p id="profile-photo-hint" data-ui="hint" className={hintClass} aria-live="polite">
        {busy ? "Uploading…" : HINT}
      </p>
      {problem && (
        <ProblemMessage>
          <p>{problem}</p>
        </ProblemMessage>
      )}
    </div>
  );
}

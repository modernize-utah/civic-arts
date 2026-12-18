"use client";

import { useEffect, useRef, useState } from "react";
import { formActionsClass, hintClass, fileInputClass, inputClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { Maximize2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { uploadToSignedUrl } from "@/lib/data/browser-client";
import { recordPhoto, removePhoto, savePhotoDetails, startPhotoUpload, type PhotoTarget } from "@/app/(portal)/checkins/actions";
import { PHOTO_MAX_BYTES, PHOTO_PROBLEMS, PHOTO_TYPES, photoCredit } from "@mc/portal-core/annual/format";
import { ProblemMessage, Badge } from "@mc/portal-core/components/Notice";
import {
  besideClass,
  flagClass,
  flagLineClass,
  mutedClass,
  photoClass,
  photoDialogBodyClass,
  photoDialogClass,
  photoDimsClass,
  photoDropClass,
  photoDropOverClass,
  photoExpandClass,
  photoLargeClass,
  photoMetaActionsClass,
  photoMetaClass,
  photoPreviewButtonClass,
  photoReqClass,
  photosClass,
  photoTagsClass,
} from "@mc/portal-core/ui-annual";

// Phase 4 plan decisions 16 and 17: photos in the check-in and the annual report. Each photo saves as soon
// as it uploads; more can be added any time while the report is open. Each needs the photographer's name
// (required before submitting or approving); the caption is optional. A photo opens in a larger preview
// with previous, next, close, and Remove. Files go straight to the private bucket with a one-time link.

export type PanelPhoto = {
  id: string;
  url: string | null;
  photographer: string | null;
  caption: string | null;
  row_version: number;
  content_type: string;
  added_by: string;
};

const typeOf = (f: File) => {
  const t = (f.type || "").toLowerCase();
  if (PHOTO_TYPES[t]) return t;
  if (/\.(heic|heif)$/i.test(f.name)) return "image/heic";
  if (/\.jpe?g$/i.test(f.name)) return "image/jpeg";
  if (/\.png$/i.test(f.name)) return "image/png";
  return t;
};

export function PhotoPanel({ target, photos, canEdit }: { target: PhotoTarget; photos: PanelPhoto[]; canEdit: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  async function add(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    const found: string[] = [];
    for (const [i, f] of list.entries()) {
      setBusy(`Adding photo ${i + 1} of ${list.length}…`);
      const type = typeOf(f);
      if (!PHOTO_TYPES[type]) { found.push(`${f.name}: ${PHOTO_PROBLEMS.photo_type}`); continue; }
      if (f.size > PHOTO_MAX_BYTES) { found.push(`${f.name}: ${PHOTO_PROBLEMS.photo_size}`); continue; }
      try {
        const start = await startPhotoUpload({ ...target, type, size: f.size });
        if (!start.ok) { found.push(`${f.name}: ${PHOTO_PROBLEMS[start.problem] ?? PHOTO_PROBLEMS.failed}`); continue; }
        const up = await uploadToSignedUrl({
          bucket: "report-photos",
          path: start.path,
          token: start.token,
          file: f,
          contentType: type,
        });
        if (!up.ok) { found.push(`${f.name}: ${PHOTO_PROBLEMS.failed}`); continue; }
        const rec = await recordPhoto({ ...target, path: start.path, photographer: "", caption: "" });
        if (!rec.ok) found.push(`${f.name}: ${PHOTO_PROBLEMS[rec.problem] ?? PHOTO_PROBLEMS.failed}`);
      } catch {
        found.push(`${f.name}: ${PHOTO_PROBLEMS.failed}`);
      }
    }
    setBusy(null);
    setProblems(found);
    router.refresh();
  }

  const needs = photos.filter((p) => !p.photographer).length;

  return (
    <div>
      {canEdit && (
        <div
          className={over ? `${photoDropClass} ${photoDropOverClass}` : photoDropClass}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); void add(e.dataTransfer.files); }}
        >
          <p>Drag photos here, or</p>
          <label className={buttonVariants({ variant: "outline" })}>
            Choose photos
            <input
              type="file"
              className={fileInputClass + " sr-only"}
              accept="image/jpeg,image/png,image/heic,.heic,.heif,.jpg,.jpeg,.png"
              multiple
              disabled={busy !== null}
              onChange={(e) => { void add(e.target.files ?? []); e.target.value = ""; }}
            />
          </label>
          <p data-ui="hint" className={hintClass}>JPG, PNG, or HEIC, up to 10 MB each. Each photo saves as soon as it uploads. Do not include names of youth in captions.</p>
        </div>
      )}
      <p role="status" aria-live="polite" data-ui="hint" className={hintClass}>{busy ?? ""}</p>
      {problems.length > 0 && (
        <ProblemMessage>
          {problems.map((p) => <p key={p}>{p}</p>)}
        </ProblemMessage>
      )}
      {needs > 0 && canEdit && (
        <p className={flagLineClass}>
          <span className={flagClass}>{needs === 1 ? "1 photo needs" : `${needs} photos need`} the photographer&apos;s name</span>
        </p>
      )}
      {photos.length === 0 ? (
        <p data-ui="hint" className={hintClass}>No photos yet.</p>
      ) : (
        <ul className={photosClass}>
          {photos.map((p, i) => (
            <PhotoCard key={p.id} photo={p} index={i} canEdit={canEdit} onOpen={() => setOpen(i)} onDone={() => router.refresh()} />
          ))}
        </ul>
      )}
      <dialog ref={dialog} className={photoDialogClass} onClose={() => { setConfirmRemove(false); setOpen(null); }} aria-label="Photo preview">
        {open !== null && photos[open] && (
          <div className={photoDialogBodyClass}>
            {photos[open].url ? <PhotoImg url={photos[open].url!} alt={photos[open].caption ?? `Photo ${open + 1}`} large /> : null}
            <p>{photos[open].caption ?? <span className={mutedClass}>No caption</span>}</p>
            <p data-ui="hint" className={hintClass}>{photoCredit(photos[open].photographer)}. Added by {photos[open].added_by}.</p>
            <div data-ui="form-actions" className={formActionsClass}>
              <button type="button" className={buttonVariants({ variant: "outline" })} disabled={open === 0} onClick={() => { setConfirmRemove(false); setOpen(open - 1); }}>Previous</button>
              <button type="button" className={buttonVariants({ variant: "outline" })} disabled={open === photos.length - 1} onClick={() => { setConfirmRemove(false); setOpen(open + 1); }}>Next</button>
              {/* The viewer is a native modal dialog (top layer), so the confirmation stays inside it. */}
              {canEdit && !confirmRemove && (
                <button type="button" className={buttonVariants({ variant: "outline" })} onClick={() => setConfirmRemove(true)}>
                  Remove
                </button>
              )}
              {canEdit && confirmRemove && (
                <span role="group" aria-label="Remove this photo from the report?" className={besideClass}>
                  <span>Remove this photo from the report?</span>
                  <button
                    type="button"
                    className={buttonVariants({ variant: "outline" })}
                    onClick={async () => {
                      setConfirmRemove(false);
                      const r = await removePhoto(photos[open].id);
                      if (!r.ok) setProblems([PHOTO_PROBLEMS[r.problem] ?? PHOTO_PROBLEMS.failed]);
                      setOpen(null);
                      router.refresh();
                    }}
                  >
                    Yes, remove
                  </button>
                  <button type="button" className={buttonVariants({ variant: "outline" })} onClick={() => setConfirmRemove(false)}>
                    Cancel
                  </button>
                </span>
              )}
              <button type="button" className={buttonVariants({ variant: "default" })} onClick={() => setOpen(null)}>Close</button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

// CRD-08 photo card (design fixes 1): 16:9 preview, a faint expand icon, the original size read from the image in
// the browser (nothing is stored), and a "Needs credit" label when the photographer's name is missing.
function PhotoCard({ photo, index, canEdit, onOpen, onDone }: { photo: PanelPhoto; index: number; canEdit: boolean; onOpen: () => void; onDone: () => void }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <li className={photoClass}>
      <button type="button" className={photoPreviewButtonClass} onClick={onOpen} aria-label={`Open photo ${index + 1}${photo.caption ? `: ${photo.caption}` : ""}`}>
        {photo.url ? <PhotoImg url={photo.url} alt={photo.caption ?? `Photo ${index + 1}`} onSize={setSize} /> : <span data-ui="hint" className={hintClass}>Preview not available</span>}
        <span className={photoExpandClass} aria-hidden="true">
          <Maximize2 />
        </span>
      </button>
      {(!photo.photographer || size) && (
        <p className={photoTagsClass}>
          {!photo.photographer && <Badge tone="bad">Needs credit</Badge>}
          {size && <span className={photoDimsClass}>Original {size.w} × {size.h}</span>}
        </p>
      )}
      <PhotoDetails photo={photo} canEdit={canEdit} onDone={onDone} />
    </li>
  );
}

function PhotoImg({ url, alt, large = false, onSize }: { url: string; alt: string; large?: boolean; onSize?: (s: { w: number; h: number }) => void }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // A photo already in the browser's cache can finish loading before React listens, so read its size once here too.
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth) onSize?.({ w: el.naturalWidth, h: el.naturalHeight });
  }, [url, onSize]);
  if (failed) return <span data-ui="hint" className={hintClass}>This browser cannot show this photo (HEIC photos show in Safari). It is saved.</span>;
  return (
     
    <img
      ref={img}
      src={url}
      alt={alt}
      className={large ? photoLargeClass : undefined}
      onError={() => setFailed(true)}
      onLoad={(e) => onSize?.({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
    />
  );
}

function PhotoDetails({ photo, canEdit, onDone }: { photo: PanelPhoto; canEdit: boolean; onDone: () => void }) {
  const [photographer, setPhotographer] = useState(photo.photographer ?? "");
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [version, setVersion] = useState(photo.row_version);
  const [state, setState] = useState<string>("");
  const changed = photographer.trim() !== (photo.photographer ?? "") || caption.trim() !== (photo.caption ?? "");

  if (!canEdit) {
    return (
      <div className={photoMetaClass}>
        <p>{photo.caption ?? <span className={mutedClass}>No caption</span>}</p>
        <p data-ui="hint" className={hintClass}>{photoCredit(photo.photographer)}</p>
      </div>
    );
  }
  return (
    <form
      className={photoMetaClass}
      onSubmit={async (e) => {
        e.preventDefault();
        setState("Saving…");
        const r = await savePhotoDetails({ id: photo.id, photographer, caption, expected: version });
        if (r.ok) {
          setVersion(r.row_version);
          setState("Saved");
          onDone();
        } else setState(PHOTO_PROBLEMS[r.problem] ?? PHOTO_PROBLEMS.failed);
      }}
    >
      <label htmlFor={`pg-${photo.id}`}>Photographer <span className={photoReqClass}>Required</span></label>
      <input id={`pg-${photo.id}`} value={photographer} maxLength={120} onChange={(e) => setPhotographer(e.target.value)} className={inputClass} />
      <label htmlFor={`pc-${photo.id}`}>Caption <span className={photoReqClass}>Optional. Do not include names.</span></label>
      <input id={`pc-${photo.id}`} value={caption} maxLength={300} onChange={(e) => setCaption(e.target.value)} className={inputClass} />
      <div className={photoMetaActionsClass}>
        <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })} disabled={!changed}>Save details</button>
        <span data-ui="hint" className={hintClass} role="status">{state}</span>
      </div>
    </form>
  );
}

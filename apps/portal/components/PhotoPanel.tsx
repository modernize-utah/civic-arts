"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/data/browser-client";
import { recordPhoto, removePhoto, savePhotoDetails, startPhotoUpload, type PhotoTarget } from "@/app/(portal)/checkins/actions";
import { PHOTO_MAX_BYTES, PHOTO_PROBLEMS, PHOTO_TYPES, photoCredit } from "@/lib/annual/format";
import { ProblemMessage, Badge } from "@/components/Notice";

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
    const storage = createClient().storage.from("report-photos");
    const found: string[] = [];
    for (const [i, f] of list.entries()) {
      setBusy(`Adding photo ${i + 1} of ${list.length}…`);
      const type = typeOf(f);
      if (!PHOTO_TYPES[type]) { found.push(`${f.name}: ${PHOTO_PROBLEMS.photo_type}`); continue; }
      if (f.size > PHOTO_MAX_BYTES) { found.push(`${f.name}: ${PHOTO_PROBLEMS.photo_size}`); continue; }
      try {
        const start = await startPhotoUpload({ ...target, type, size: f.size });
        if (!start.ok) { found.push(`${f.name}: ${PHOTO_PROBLEMS[start.problem] ?? PHOTO_PROBLEMS.failed}`); continue; }
        const up = await storage.uploadToSignedUrl(start.path, start.token, f, { contentType: type });
        if (up.error) { found.push(`${f.name}: ${PHOTO_PROBLEMS.failed}`); continue; }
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
    <div className="photo-panel">
      {canEdit && (
        <div
          className={over ? "photo-drop photo-drop-over" : "photo-drop"}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); void add(e.dataTransfer.files); }}
        >
          <p>Drag photos here, or</p>
          <label className="btn btn-secondary">
            Choose photos
            <input
              type="file"
              className="visually-hidden"
              accept="image/jpeg,image/png,image/heic,.heic,.heif,.jpg,.jpeg,.png"
              multiple
              disabled={busy !== null}
              onChange={(e) => { void add(e.target.files ?? []); e.target.value = ""; }}
            />
          </label>
          <p className="hint">JPG, PNG, or HEIC, up to 10 MB each. Each photo saves as soon as it uploads. Do not include names of youth in captions.</p>
        </div>
      )}
      <p role="status" aria-live="polite" className="hint">{busy ?? ""}</p>
      {problems.length > 0 && (
        <ProblemMessage>
          {problems.map((p) => <p key={p}>{p}</p>)}
        </ProblemMessage>
      )}
      {needs > 0 && canEdit && (
        <p className="flag-line">
          <span className="flag">{needs === 1 ? "1 photo needs" : `${needs} photos need`} the photographer&apos;s name</span>
        </p>
      )}
      {photos.length === 0 ? (
        <p className="hint">No photos yet.</p>
      ) : (
        <ul className="photos">
          {photos.map((p, i) => (
            <PhotoCard key={p.id} photo={p} index={i} canEdit={canEdit} onOpen={() => setOpen(i)} onDone={() => router.refresh()} />
          ))}
        </ul>
      )}
      <dialog ref={dialog} className="photo-dialog" onClose={() => setOpen(null)} aria-label="Photo preview">
        {open !== null && photos[open] && (
          <div className="photo-dialog-body">
            {photos[open].url ? <PhotoImg url={photos[open].url!} alt={photos[open].caption ?? `Photo ${open + 1}`} large /> : null}
            <p>{photos[open].caption ?? <span className="muted">No caption</span>}</p>
            <p className="hint">{photoCredit(photos[open].photographer)}. Added by {photos[open].added_by}.</p>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" disabled={open === 0} onClick={() => setOpen(open - 1)}>Previous</button>
              <button type="button" className="btn btn-secondary" disabled={open === photos.length - 1} onClick={() => setOpen(open + 1)}>Next</button>
              {canEdit && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    if (!window.confirm("Remove this photo from the report?")) return;
                    const r = await removePhoto(photos[open].id);
                    if (!r.ok) setProblems([PHOTO_PROBLEMS[r.problem] ?? PHOTO_PROBLEMS.failed]);
                    setOpen(null);
                    router.refresh();
                  }}
                >
                  Remove
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => setOpen(null)}>Close</button>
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
    <li className="photo">
      <button type="button" className="ph" onClick={onOpen} aria-label={`Open photo ${index + 1}${photo.caption ? `: ${photo.caption}` : ""}`}>
        {photo.url ? <PhotoImg url={photo.url} alt={photo.caption ?? `Photo ${index + 1}`} onSize={setSize} /> : <span className="hint">Preview not available</span>}
        <span className="ph-expand" aria-hidden="true">
          <Maximize2 />
        </span>
      </button>
      {(!photo.photographer || size) && (
        <p className="photo-tags">
          {!photo.photographer && <Badge tone="bad">Needs credit</Badge>}
          {size && <span className="photo-dims">Original {size.w} × {size.h}</span>}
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
  if (failed) return <span className="hint">This browser cannot show this photo (HEIC photos show in Safari). It is saved.</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={img}
      src={url}
      alt={alt}
      className={large ? "photo-large" : undefined}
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
      <div className="photo-meta">
        <p>{photo.caption ?? <span className="muted">No caption</span>}</p>
        <p className="hint">{photoCredit(photo.photographer)}</p>
      </div>
    );
  }
  return (
    <form
      className="photo-meta"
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
      <label htmlFor={`pg-${photo.id}`}>Photographer <span className="req">Required</span></label>
      <input id={`pg-${photo.id}`} value={photographer} maxLength={120} onChange={(e) => setPhotographer(e.target.value)} />
      <label htmlFor={`pc-${photo.id}`}>Caption <span className="req">Optional. Do not include names.</span></label>
      <input id={`pc-${photo.id}`} value={caption} maxLength={300} onChange={(e) => setCaption(e.target.value)} />
      <div className="photo-meta-actions">
        <button type="submit" className="btn btn-secondary btn-small" disabled={!changed}>Save details</button>
        <span className="hint" role="status">{state}</span>
      </div>
    </form>
  );
}

"use client";

import { useState } from "react";
import { fieldClass, formActionsClass, hintClass, inputClass, fileInputClass, historyClass, reportExtraClass, reqClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { docActionClass, docActionsClass, docIconClass, docLinkClass, docLinksClass, docListClass } from "@mc/portal-core/ui-misc";
import { useRouter } from "next/navigation";
import { uploadToSignedUrl } from "@/lib/data/browser-client";
import { ExternalLink, FileText } from "lucide-react";
import { recordDocument, removeDocument, startDocumentUpload } from "@/app/(portal)/organizations/actions";
import { ConfirmDialog, buttonVariants } from "@mc/ui";
import { ProblemMessage } from "@mc/portal-core/components/Notice";
import { DOC_MAX_BYTES, DOC_NAME_LIMIT, DOC_PROBLEMS, DOC_TYPES, docTypeOf, docTypeText, sizeText } from "@mc/portal-core/annual/org-profile";
import { stackFormClass } from "@mc/portal-core/ui-annual";

// Step 13, criteria A.4: organizational documents (optional). PDF or Word (DOCX) up to 10 MB, each with a short
// name. Listed as CRD-10 document links with who uploaded it and when. Replace adds a version; Remove hides it
// (kept in history). Files go straight to the private bucket with a one-time link, then the server checks the
// file's first bytes and records it.

export type PanelDocument = {
  id: string; name: string; version: number; type: string; size: number; url: string | null; by: string; at: string;
  older: { version: number; by: string; at: string; removed: boolean }[];
};
const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Denver" });

export function DocumentsPanel({ org, documents, canEdit }: { org: string; documents: PanelDocument[]; canEdit: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [removing, setRemoving] = useState<PanelDocument | null>(null);

  async function remove(doc: PanelDocument) {
    setProblem(null);
    const r = await removeDocument({ org, id: doc.id });
    if (!r.ok) setProblem(DOC_PROBLEMS[r.problem] ?? DOC_PROBLEMS.failed);
    router.refresh();
  }

  async function upload(file: File | undefined, name: string, replaces: string | null): Promise<boolean> {
    setProblem(null);
    if (!file) { setProblem("Choose a file."); return false; }
    const n = name.trim();
    if (!n || n.length > DOC_NAME_LIMIT) { setProblem(DOC_PROBLEMS.document_name); return false; }
    const type = docTypeOf(file);
    if (!DOC_TYPES[type]) { setProblem(DOC_PROBLEMS.document_type); return false; }
    if (file.size > DOC_MAX_BYTES) { setProblem(DOC_PROBLEMS.document_size); return false; }
    setBusy(`Uploading ${n}…`);
    try {
      const start = await startDocumentUpload({ org, type, size: file.size });
      if (!start.ok) { setProblem(DOC_PROBLEMS[start.problem] ?? DOC_PROBLEMS.failed); return false; }
      const up = await uploadToSignedUrl({
        bucket: "org-documents",
        path: start.path,
        token: start.token,
        file,
        contentType: type,
      });
      if (!up.ok) { setProblem(DOC_PROBLEMS.failed); return false; }
      const rec = await recordDocument({ org, path: start.path, name: n, replaces });
      if (!rec.ok) { setProblem(DOC_PROBLEMS[rec.problem] ?? DOC_PROBLEMS.failed); return false; }
      router.refresh();
      return true;
    } catch {
      setProblem(DOC_PROBLEMS.failed);
      return false;
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      {documents.length === 0 ? <p data-ui="hint" className={hintClass}>No documents yet.</p> : (
        <ul className={`${docLinksClass} ${docListClass}`}>
          {documents.map((d) => (
            <li key={d.id}>
              {d.url ? (
                <a href={d.url} target="_blank" rel="noopener noreferrer" className={docLinkClass}>
                  <FileText className={docIconClass} aria-hidden="true" />
                  <span>
                    <b>{d.name}</b>
                    <small>{docTypeText(d.type)}, {sizeText(d.size)}, version {d.version}. Uploaded by {d.by}, {dateText(d.at)}. Opens in a new tab</small>
                  </span>
                  <span className={docActionClass}>Open<ExternalLink aria-hidden="true" /></span>
                </a>
              ) : (
                <span className={docLinkClass}>
                  <FileText className={docIconClass} aria-hidden="true" />
                  <span><b>{d.name}</b><small>Version {d.version}. Uploaded by {d.by}, {dateText(d.at)}</small></span>
                </span>
              )}
              {d.older.length > 0 && (
                <details className={reportExtraClass}>
                  <summary className={detailsSummaryClass}>History ({d.older.length})</summary>
                  <ol className={historyClass}>
                    {d.older.map((o) => <li key={o.version}>Version {o.version} by {o.by}, {dateText(o.at)}{o.removed ? " (removed)" : ""}</li>)}
                  </ol>
                </details>
              )}
              {canEdit && <DocumentActions doc={d} busy={busy !== null} onReplace={(f) => upload(f, d.name, d.id)} onRemove={() => setRemoving(d)} />}
            </li>
          ))}
        </ul>
      )}
      {canEdit && <AddDocument busy={busy !== null} onAdd={upload} />}
      <p role="status" aria-live="polite" data-ui="hint" className={hintClass}>{busy ?? ""}</p>
      {problem && <ProblemMessage as="p">{problem}</ProblemMessage>}
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => { if (!open) setRemoving(null); }}
        title={`Remove ${removing?.name ?? "this document"} from the list?`}
        description="It is kept in history."
        confirmLabel="Remove"
        onConfirm={() => { if (removing) void remove(removing); }}
      />
    </div>
  );
}

function AddDocument({ busy, onAdd }: { busy: boolean; onAdd: (f: File | undefined, name: string, replaces: null) => Promise<boolean> }) {
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | undefined>();
  const [key, setKey] = useState(0);
  return (
    <form
      className={stackFormClass}
      onSubmit={async (e) => {
        e.preventDefault();
        if (await onAdd(file, name, null)) { setName(""); setFile(undefined); setKey((k) => k + 1); }
      }}
    >
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="doc-name">Document name <span className={reqClass}>Required</span></label>
        <input id="doc-name" value={name} maxLength={DOC_NAME_LIMIT} placeholder="For example, Bylaws" onChange={(e) => setName(e.target.value)} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="doc-file">File</label>
        <input key={key} id="doc-file" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          aria-describedby="doc-help" onChange={(e) => setFile(e.target.files?.[0])} className={fileInputClass} />
        <p data-ui="hint" className={hintClass} id="doc-help">PDF or Word (DOCX), up to 10 MB. Documents may name adult committee members; never youth.</p>
      </div>
      <div data-ui="form-actions" className={formActionsClass}>
        <button type="submit" className={buttonVariants({ variant: "default" })} disabled={busy} aria-busy={busy || undefined}>Add document</button>
      </div>
    </form>
  );
}

function DocumentActions({ doc, busy, onReplace, onRemove }: { doc: PanelDocument; busy: boolean; onReplace: (f: File | undefined) => Promise<boolean>; onRemove: () => void }) {
  const id = `doc-replace-${doc.id}`;
  return (
    <div className={docActionsClass}>
      <label className={buttonVariants({ variant: "outline", size: "sm" })} htmlFor={id}>Replace</label>
      <input id={id} type="file" className={fileInputClass + " sr-only"} disabled={busy} aria-label={`Replace ${doc.name} with a new version`}
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={(e) => { void onReplace(e.target.files?.[0]); e.target.value = ""; }} />
      <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} disabled={busy} onClick={onRemove}>Remove</button>
    </div>
  );
}

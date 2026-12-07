import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { AnswerField, type AnswerHistory } from "@/components/AnswerField";
import { ChannelsField } from "@/components/ChannelsField";
import { DocumentsPanel, type PanelDocument } from "@/components/DocumentsPanel";
import { createClient, getAccess } from "@/lib/data/client";
import { PROFILE_QUESTIONS } from "@/lib/annual/org-profile";
import { documentLinks, loadProfileRows } from "@/lib/annual/profile-data";
import type { RichDoc } from "@/lib/annual/rich-text";
import { DRAFT_PREFIX } from "@/lib/reporting/reporting-format";

export const metadata = { title: "Organization profile" };

// Step 13, Part A: each AO's Organization profile. It carries over year to year and feeds the annual report's first
// section. Readers: administrators, CASWJ staff and the AO's own members; editors: the AO's Chair or Vice Chair and
// administrators (the database enforces both). Another AO's address shows "not found".
export default async function ProfilePage({ params }: { params: Promise<{ short_name: string }> }) {
  const { short_name } = await params;
  const db = await createClient();
  const access = await getAccess();
  const { data: org } = await db.from("organizations").select("id, name, short_name, kind, active")
    .eq("short_name", decodeURIComponent(short_name)).eq("kind", "ao").maybeSingle();
  if (!org || !access) notFound();
  const { data: rights } = await db.rpc("org_profile_access", { p_org: org.id });
  const r = (rights ?? {}) as { can_open?: boolean; can_edit?: boolean; locked?: boolean };
  if (!r.can_open) notFound();

  const [{ profile, docs, current }, hRes, pRes] = await Promise.all([
    loadProfileRows(org.id),
    db.from("org_profile_history").select("field, version, text_value, text_doc, channels, other_channel, changed_by, changed_at")
      .eq("organization_id", org.id).order("version", { ascending: false }),
    db.rpc("org_profile_people", { p_org: org.id }),
  ]);
  const names = Object.fromEntries(((pRes.data ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  const history = (hRes.data ?? []) as { field: string; version: number; text_value: string | null; text_doc: RichDoc | null; changed_by: string; changed_at: string }[];
  const locked = !r.can_edit || Boolean(r.locked);
  const urls = await documentLinks(current.map((d) => d.storage_path), 3600);
  const panelDocs: PanelDocument[] = current.map((d) => ({
    id: d.id, name: d.name, version: d.version, type: d.content_type, size: d.byte_size, url: urls[d.storage_path] ?? null,
    by: names[d.uploaded_by] ?? "someone", at: d.uploaded_at,
    older: docs.filter((x) => x.document_key === d.document_key && x.id !== d.id)
      .map((x) => ({ version: x.version, by: names[x.uploaded_by] ?? "someone", at: x.uploaded_at, removed: Boolean(x.removed_at) })),
  }));
  const field = (k: "mission" | "privacy" | "ai") => ({
    value: profile?.[k] ? { text: profile[k], doc: profile[`${k}_doc`] } : null,
    version: profile?.[`${k}_version`] ?? 0,
  });
  const lastBy = (k: string) => {
    const h = history.find((x) => x.field === k);
    return h ? { at: h.changed_at, by: names[h.changed_by] ?? null } : { at: null, by: null };
  };

  return (
    <>
      <Breadcrumb items={[...(access.is_admin ? [{ href: "/organizations", label: "Organizations" }] : []), { label: `${org.short_name} profile` }]} />
      <h1>{org.name} profile</h1>
      <p className="hint">
        The organization&apos;s mission, communication and documents. It carries over from year to year and is the first section of each
        annual report, frozen when the report is submitted. {r.can_edit ? "Answers save on their own as you type." : "Only the Chair or Vice Chair and CASWJ administrators can change it."}
      </p>
      {r.can_edit && r.locked && (
        <div className="message message-info" role="status">
          <p>The Organization section of an open <Link href={`/annual?org=${org.id}`}>annual report</Link> is approved and locked, so the profile is read-only until the report is submitted or the section is unlocked.</p>
        </div>
      )}

      {PROFILE_QUESTIONS.map((q) => {
        const f = field(q.key);
        const h: AnswerHistory[] = history.filter((x) => x.field === q.key)
          .map((x) => ({ row_version: x.version, value: { text: x.text_value }, by: names[x.changed_by] ?? "someone", at: x.changed_at }));
        const last = lastBy(q.key);
        return (
          <section key={q.key} className="card q" aria-labelledby={`pf-${q.key}-h`}>
            <h2 id={`pf-${q.key}-h`}>{q.title} <span className="req">Required</span></h2>
            {q.key !== "mission" && <p>{q.prompt}</p>}
            <AnswerField
              kind="profile"
              org={org.id}
              year={0}
              qkey={q.key}
              label={q.title}
              prompt={q.prompt}
              hint={q.hint || undefined}
              saved={{ value: f.value, row_version: f.version, at: last.at, by: last.by }}
              history={h}
              locked={locked}
              personName={access.display_name}
              storeKey={`${DRAFT_PREFIX}profile:${org.id}`}
            />
          </section>
        );
      })}

      <section className="card q" aria-labelledby="pf-ch-h">
        <h2 id="pf-ch-h">Communication channels</h2>
        <p>Tick every channel your organization uses to talk with members.</p>
        <ChannelsField
          org={org.id}
          locked={locked}
          saved={{ channels: profile?.channels ?? [], other: profile?.other_channel ?? null, version: profile?.channels_version ?? 0, ...lastBy("channels") }}
        />
      </section>

      <section className="card" aria-labelledby="pf-doc-h">
        <h2 id="pf-doc-h">Organizational documents <span className="req">Optional</span></h2>
        <p>Bylaws and other documents your committee keeps. Kept permanently; replacing a document keeps the old version in history.</p>
        <DocumentsPanel org={org.id} documents={panelDocs} canEdit={!locked} />
      </section>
    </>
  );
}

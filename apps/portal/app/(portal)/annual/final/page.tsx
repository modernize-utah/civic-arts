import { Badge } from "@/components/Notice";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ReportView } from "@/components/ReportView";
import { createClient } from "@/lib/data/client";
import { fillPrompt, utahDate } from "@/lib/annual/format";
import { changedKeys, finalFileName } from "@/lib/annual/review";
import { photoLinks, type ReportData } from "@/lib/annual/report-data";

export const metadata = { title: "Final annual report" };

type Final = { id: string; version: number; status: string; snapshot: ReportData; reason: string | null; pdf_path: string | null; finalized_at: string };

// Task 4.6: a finalized report, drawn from its frozen snapshot (never live data), with every version and its
// PDF. The AO sees the Board's averages, feedback, and funding percentage, never individual scores.
export default async function FinalPage({ searchParams }: { searchParams: Promise<{ org?: string; year?: string; v?: string }> }) {
  const s = await searchParams;
  const year = Number(s.year);
  const db = await createClient();
  const { data } = s.org && year
    ? await db.from("annual_finals").select("id, version, status, snapshot, reason, pdf_path, finalized_at").eq("organization_id", s.org).eq("year", year).order("version", { ascending: false })
    : { data: [] };
  const finals = (data ?? []) as Final[];
  const f = finals.find((x) => String(x.version) === s.v) ?? finals[0];
  if (!f) {
    return (
      <>
        <Breadcrumb items={[{ label: "Annual report", href: "/annual" }, { label: "Final report" }]} />
        <h1>Final annual report</h1>
        <p>No final report here, or you do not have access to it.</p>
      </>
    );
  }
  const snap = f.snapshot;
  const name = finalFileName(snap.organization.short_name, snap.year, f.version);
  const pdf = f.pdf_path ? (await db.storage.from("final-reports").createSignedUrl(f.pdf_path, 3600, { download: name })).data?.signedUrl : null;
  const urls = await photoLinks(snap.photos.map((p) => p.path));
  const prev = finals.find((x) => x.version === f.version - 1);
  const changed = prev ? changedKeys(prev.snapshot.answers, snap.answers) : [];
  const qTitle = (k: string) => {
    const q = snap.questions.find((x) => x.key === k);
    return q ? `${q.label ? `${q.label}. ` : ""}${fillPrompt(q.title ?? q.prompt, snap.year).slice(0, 80)}` : k;
  };
  const boardChanged = prev && (JSON.stringify(prev.snapshot.board) !== JSON.stringify(snap.board));

  return (
    <>
      <Breadcrumb items={[{ label: "Annual report", href: `/annual?org=${snap.organization.id}&year=${snap.year}` }, { label: "Final report" }]} />
      <h1>{snap.organization.short_name} {snap.year} final report</h1>
      <div className="final-head">
        <Badge tone="good">{f.status === "final" ? "Final" : "Final: not submitted"}</Badge>
        <span>Version {f.version}, finalized {utahDate(f.finalized_at)}</span>
        {pdf ? <a className="btn btn-primary" href={pdf}>Download the PDF ({name})</a> : <span className="hint">The PDF is not ready yet.</span>}
      </div>
      {f.reason && <p><strong>Why this version:</strong> {f.reason}</p>}
      {prev && (
        <p>
          <strong>Changed from version {prev.version}:</strong>{" "}
          {changed.length === 0 && !boardChanged ? "no answers changed." : [...changed.map(qTitle), ...(boardChanged ? ["the Board's results"] : [])].join("; ")}
        </p>
      )}
      {finals.length > 1 && (
        <nav aria-label="Versions" className="versions">
          <p>Versions:{" "}
            {finals.map((x, i) => (
              <span key={x.id}>
                {i > 0 && ", "}
                {x.version === f.version ? <strong>v{x.version}</strong> : <Link href={`/annual/final?org=${snap.organization.id}&year=${snap.year}&v=${x.version}`}>v{x.version}</Link>}
              </span>
            ))}
          </p>
        </nav>
      )}
      <ReportView data={snap} photoUrls={urls} showBoard />
    </>
  );
}

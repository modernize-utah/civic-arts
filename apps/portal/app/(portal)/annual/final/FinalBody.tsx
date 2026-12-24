import { Badge } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import Link from "next/link";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { ReportView } from "@/components/ReportView";
import { organizationByRoute, serverStorage } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { fillPrompt, utahDate } from "@mc/portal-core/annual/format";
import { changedKeys, finalFileName } from "@/lib/annual/review";
import { photoLinks, type ReportData } from "@/lib/annual/report-data";
import { finalHeadClass } from "@mc/portal-core/ui-board";
import { annualFinalPath, annualPath } from "@/lib/org-routes";
import { tenantReportYear } from "@/lib/annual/years";

export const metadata = { title: "Final annual report" };

type Final = { id: string; version: number; status: string; snapshot: ReportData; reason: string | null; pdf_path: string | null; finalized_at: string };

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

// Task 4.6: a finalized report, drawn from its frozen snapshot (never live data), with every version and its
// PDF. The AO sees the Board's averages, feedback, and funding percentage, never individual scores.
export async function FinalReport({ orgKey, year: yearParam, version }: { orgKey?: string; year?: string; version?: string }) {
  const year = Number(yearParam);
  const org = orgKey ? await organizationByRoute(orgKey) : null;
  const yearRow = org && year
    ? await tenantReportYear(year)
    : null;
  const finalRows = org && yearRow
    ? await getDb().orm.portal.AnnualFinal.where((row) => and(row.organizationId.eq(org.id), row.yearId.eq(yearRow.id))).all()
    : [];
  const finals: Final[] = [...finalRows]
    .sort((a, b) => b.version - a.version)
    .map((f) => ({
      id: f.id,
      version: f.version,
      status: f.status,
      snapshot: f.snapshot as ReportData,
      reason: f.reason,
      pdf_path: f.pdfPath,
      finalized_at: asIso(f.finalizedAt),
    }));
  const f = finals.find((x) => String(x.version) === version) ?? finals[0];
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
  const pdf = f.pdf_path ? (await serverStorage("final-reports").createSignedUrl(f.pdf_path, 3600, { download: name })).data?.signedUrl : null;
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
      <Breadcrumb items={[{ label: "Annual report", href: annualPath(org ? String(org.slug) : snap.organization.id, snap.year) }, { label: "Final report" }]} />
      <h1>{snap.organization.short_name} {snap.year} final report</h1>
      <div className={finalHeadClass}>
        <Badge tone="good">{f.status === "final" ? "Final" : "Final: not submitted"}</Badge>
        <span>Version {f.version}, finalized {utahDate(f.finalized_at)}</span>
        {pdf ? <a className={buttonVariants({ variant: "default" })} href={pdf}>Download the PDF ({name})</a> : <span data-ui="hint" className={hintClass}>The PDF is not ready yet.</span>}
      </div>
      {f.reason && <p><strong>Why this version:</strong> {f.reason}</p>}
      {prev && (
        <p>
          <strong>Changed from version {prev.version}:</strong>{" "}
          {changed.length === 0 && !boardChanged ? "no answers changed." : [...changed.map(qTitle), ...(boardChanged ? ["the Board's results"] : [])].join("; ")}
        </p>
      )}
      {finals.length > 1 && (
        <nav aria-label="Versions">
          <p>Versions:{" "}
            {finals.map((x, i) => (
              <span key={x.id}>
                {i > 0 && ", "}
                {x.version === f.version ? <strong>v{x.version}</strong> : <Link href={annualFinalPath(org ? String(org.slug) : snap.organization.id, snap.year, x.version)}>v{x.version}</Link>}
              </span>
            ))}
          </p>
        </nav>
      )}
      <ReportView data={snap} photoUrls={urls} showBoard />
    </>
  );
}

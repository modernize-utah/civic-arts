import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { labelClass, noticeClass, sectionClass, tableWrapClass, tableClass, cellSubClass } from "@mc/portal-core/ui-classes";
import { getDb } from "@mc/db";
import { formatDay } from "@mc/portal-core/admin/history";
import { release } from "@/lib/release";

export const metadata = { title: "Releases" };

// Task 7 prototype. Release rows are added by an administrator as a deliberate release step
// (draft criteria 8), never automatically from a page visit.
type ReleaseRow = { version: string; git_sha: string | null; released_at: string; notes: string | null };

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

export default async function ReleasesPage() {
  const releaseRows = await getDb().orm.portal.Release.all();
  const rows: ReleaseRow[] = [...releaseRows]
    .sort((a, b) => asIso(b.releasedAt).localeCompare(asIso(a.releasedAt)))
    .map((r) => ({
      version: r.version,
      git_sha: r.gitSha,
      released_at: asIso(r.releasedAt),
      notes: r.notes,
    }));
  const listed = rows.some((r) => r.version === release.version);

  return (
    <>
      <Breadcrumb items={[{ label: "Releases" }]} />
      <h1>Releases</h1>
      <div data-ui="notice" className={noticeClass}>
        <p data-ui="label" className={labelClass}>You are using</p>
        <p>
          Version {release.version}, build {release.commit}, {release.environment}.
          {!listed && " This version is not in the release history yet."}
        </p>
      </div>

      <section aria-labelledby="history-h" data-ui="section" className={sectionClass}>
        <h2 id="history-h">Release history</h2>
        {rows.length === 0 ? (
          <p>No releases recorded yet.</p>
        ) : (
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <thead>
                <tr>
                  <th scope="col">Version</th>
                  <th scope="col">Date</th>
                  <th scope="col">Build</th>
                  <th scope="col">What changed</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.version} aria-current={r.version === release.version ? "true" : undefined}>
                    <td>
                      {r.version}
                      {r.version === release.version && <div className={cellSubClass}>Current</div>}
                    </td>
                    <td>{formatDay(r.released_at)}</td>
                    <td>{r.git_sha ? r.git_sha.slice(0, 7) : "–"}</td>
                    <td>{r.notes ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

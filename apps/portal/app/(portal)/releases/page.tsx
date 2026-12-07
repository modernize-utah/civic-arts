import { Breadcrumb } from "@/components/Breadcrumb";
import { createClient } from "@/lib/data/client";
import { formatDay } from "@/lib/admin/history";
import { release } from "@/lib/release";

export const metadata = { title: "Releases" };

// Task 7 prototype. Release rows are added by an administrator as a deliberate release step
// (draft criteria 8), never automatically from a page visit.
type ReleaseRow = { version: string; git_sha: string | null; released_at: string; notes: string | null };

export default async function ReleasesPage() {
  const db = await createClient();
  const { data } = await db
    .from("releases")
    .select("version, git_sha, released_at, notes")
    .order("released_at", { ascending: false });
  const rows = (data ?? []) as ReleaseRow[];
  const listed = rows.some((r) => r.version === release.version);

  return (
    <>
      <Breadcrumb items={[{ label: "Releases" }]} />
      <h1>Releases</h1>
      <div className="notice">
        <p className="label">You are using</p>
        <p>
          Version {release.version}, build {release.commit}, {release.environment}.
          {!listed && " This version is not in the release history yet."}
        </p>
      </div>

      <section aria-labelledby="history-h" className="section">
        <h2 id="history-h">Release history</h2>
        {rows.length === 0 ? (
          <p>No releases recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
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
                      {r.version === release.version && <div className="cell-sub">Current</div>}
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

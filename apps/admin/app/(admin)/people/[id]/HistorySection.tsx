import { byWhom, when } from "@mc/portal-core/admin/history";
import { type PersonPageData } from "./person-data";
import { historyClass, cellSubClass } from "@mc/portal-core/ui-classes";

// Changes to this person that the viewer may see.
export function HistorySection({ data }: { data: PersonPageData }) {
  const { entries } = data;
  return (
    <>
      <section aria-labelledby="history-h" className="my-6">
        <h2 id="history-h">History</h2>
        {entries.length === 0 ? (
          <p>No changes you can see yet.</p>
        ) : (
          <ol className={historyClass}>
            {entries.map(({ key, text, e }) => (
              <li key={key}>
                <span>{text}</span>{" "}
                <span className={cellSubClass}>
                  {byWhom(e)}, {when(e.occurred_at)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

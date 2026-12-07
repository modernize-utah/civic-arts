import { Breadcrumb } from "@/components/Breadcrumb";

// LDG-04 (Style batch 2, issue #1 F1): shown only while the server prepares People. No minimum time.
// The heading is real text, so it does not move when the page arrives. Every shape is hidden from screen readers.
const ROWS = [62, 48, 70, 55, 66, 44];

export default function PeopleLoading() {
  return (
    <div aria-busy="true">
      <p role="status" className="visually-hidden">
        Loading people
      </p>
      <Breadcrumb items={[{ label: "People" }]} />
      <div className="page-head">
        <h1>People</h1>
      </div>
      <div className="filters" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div className="field" key={i}>
            <span className="skeleton skeleton-text" style={{ width: "40%" }} />
            <span className="skeleton skeleton-control" />
          </div>
        ))}
        <span className="skeleton skeleton-control" style={{ width: 120 }} />
      </div>
      <div className="table-wrap" aria-hidden="true">
        <table className="table">
          <tbody>
            {ROWS.map((w, i) => (
              <tr key={i}>
                <td>
                  <span className="skeleton skeleton-text" style={{ width: `${w}%` }} />
                  <span className="skeleton skeleton-text skeleton-sub" style={{ width: `${w - 18}%` }} />
                </td>
                <td>
                  <span className="skeleton skeleton-text" style={{ width: "70%" }} />
                </td>
                <td>
                  <span className="skeleton skeleton-text" style={{ width: 72 }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

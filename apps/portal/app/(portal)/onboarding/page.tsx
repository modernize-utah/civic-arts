import Form from "next/form";
import { SubmitButton } from "@/components/SubmitButton";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@/components/Notice";
import { getAccess } from "@/lib/data/client";
import { adminPath } from "@/lib/origins";
import { listOrgs } from "@/lib/admin/data";
import { formatDay } from "@/lib/admin/history";
import {
  columnOrder,
  listChecklists,
  listGroups,
  statusLabel,
  statusTone,
  utahToday,
  type Checklist,
} from "@/lib/admin/onboarding";

export const metadata = { title: "Onboarding" };

type Search = { group?: string; org?: string; left?: string; msg?: string };

function matches(c: Checklist, s: Search) {
  if (s.group && !c.groups.some((g) => g.group_id === s.group)) return false;
  if (s.org && !c.groups.some((g) => g.organization_id === s.org)) return false;
  if (s.left === "1" && c.items.every((i) => i.status === "done")) return false;
  return true;
}

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const access = await getAccess();
  // Home has no message area; the sidebar already hides this page from people who cannot use it.
  if (!access?.sees_onboarding) redirect("/");
  const isAdmin = access.is_admin;
  const [checklists, groups, orgs] = await Promise.all([listChecklists(), listGroups(), listOrgs()]);
  const today = utahToday();
  const shown = checklists.filter((c) => matches(c, s));
  const group = groups.find((g) => g.id === s.group);
  const columns = columnOrder(shown, group);

  return (
    <>
      <Breadcrumb items={[{ label: "Onboarding" }]} />
      <div className="page-head">
        <h1>Onboarding</h1>
        {isAdmin && (
          <Link href="/onboarding/setup" className="btn btn-secondary">
            Items and groups
          </Link>
        )}
      </div>
      <Notice msg={s.msg} />
      {!isAdmin && (
        <p className="hint">
          You can see the checklists of committee members and volunteers in the organizations where you are Chair or Vice
          Chair. Only administrators can check items off.
        </p>
      )}

      <Form prefetch={false} action="/onboarding" key={JSON.stringify(s)} className="filters" role="search">
        <div className="field">
          <label htmlFor="group">Group</label>
          <select id="group" name="group" defaultValue={s.group ?? ""}>
            <option value="">All</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="org">Organization</label>
          <select id="org" name="org" defaultValue={s.org ?? ""}>
            <option value="">All</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.short_name}
              </option>
            ))}
          </select>
        </div>
        <label className="check">
          <input type="checkbox" name="left" value="1" defaultChecked={s.left === "1"} />
          Has items left
        </label>
        <SubmitButton label="Filter" pendingLabel="Filtering…" className="btn btn-secondary" />
      </Form>

      {shown.length === 0 ? (
        <p>
          {checklists.length === 0
            ? isAdmin
              ? "No one has an onboarding checklist yet. Give someone a group on their Person page."
              : "No checklists to show yet."
            : "No checklists match."}
        </p>
      ) : (
        <div className="table-wrap">
          <table className="table onboarding-table">
            <caption className="visually-hidden">Onboarding checklists, {shown.length} shown</caption>
            <thead>
              <tr>
                <th scope="col">Person</th>
                <th scope="col">Done</th>
                {columns.map((c) => (
                  <th scope="col" key={c.item_id}>
                    {c.name}
                    {c.every_year && <span className="cell-sub">Every year</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => {
                const done = c.items.filter((i) => i.status === "done").length;
                return (
                  <tr key={c.person_id}>
                    <th scope="row">
                      {isAdmin ? <Link href={adminPath(`/people/${c.person_id}#onboarding`)}>{c.display_name}</Link> : c.display_name}
                      <div className="cell-sub">{c.groups.map((g) => `${g.group}, ${g.organization}`).join("; ")}</div>
                    </th>
                    <td>
                      {done} of {c.items.length}
                    </td>
                    {columns.map((col) => {
                      const i = c.items.find((x) => x.item_id === col.item_id);
                      if (!i)
                        return (
                          <td key={col.item_id}>
                            <span className="cell-missing" aria-hidden="true">
                              –
                            </span>
                            <span className="visually-hidden">Not on their list</span>
                          </td>
                        );
                      return (
                        <td key={col.item_id}>
                          {i.status === "done" ? (
                            <span className="done-cell">
                              <span aria-hidden="true">✓ </span>
                              <span className="visually-hidden">Done </span>
                              {formatDay(i.done_on)}
                            </span>
                          ) : i.status === "not_done" ? (
                            <span className="cell-sub">Not done</span>
                          ) : (
                            <Badge tone={statusTone[i.status]}>{statusLabel(i, today)}</Badge>
                          )}
                          {/* Email reminders Part 1 (criterion 11): to the ticked Chair and Vice Chair positions of the AO where this person is on a Chair-visible checklist (the database finds it). */}
                          {isAdmin && i.status !== "done" && !i.automatic && c.groups.length > 0 && (
                            <div className="cell-sub">
                              <Link href={`/reminders/send?type=onboarding&ref=${encodeURIComponent(JSON.stringify({ person: c.person_id, item: i.item_id }))}`}>
                                Remind<span className="visually-hidden"> about {col.name} for {c.display_name}</span>
                              </Link>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

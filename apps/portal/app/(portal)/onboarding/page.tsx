import Form from "next/form";
import { checkClass, fieldClass, filtersClass, hintClass, tableWrapClass, selectClass, checkInputClass, tableClass, cellSubClass, cellMissingClass, onboardingTableClass, doneCellClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { getAccess } from "@/lib/data/client";
import { listOrgs } from "@mc/portal-core/admin/data";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { formatDay } from "@mc/portal-core/admin/history";
import {
  columnOrder,
  listChecklists,
  listGroups,
  statusLabel,
  statusTone,
  utahToday,
  type Checklist,
} from "@mc/portal-core/admin/onboarding";

export const metadata = { title: "Onboarding" };

type Search = { group?: string; org?: string; left?: string; msg?: string };

function matches(c: Checklist, s: Search, orgId?: string) {
  if (s.group && !c.groups.some((g) => g.group_id === s.group)) return false;
  if (orgId && !c.groups.some((g) => g.organization_id === orgId)) return false;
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
  const chosen = findOrgByRoute(orgs, s.org);
  const shown = checklists.filter((c) => matches(c, s, chosen?.id));
  const group = groups.find((g) => g.id === s.group);
  const columns = columnOrder(shown, group);

  return (
    <>
      <Breadcrumb items={[{ label: "Onboarding" }]} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1>Onboarding</h1>
        {isAdmin && (
          <Link href="/onboarding/setup" className={buttonVariants({ variant: "outline" })}>
            Items and groups
          </Link>
        )}
      </div>
      <Notice msg={s.msg} />
      {!isAdmin && (
        <p data-ui="hint" className={hintClass}>
          You can see the checklists of committee members and volunteers in the organizations where you are Chair or Vice
          Chair. Only administrators can check items off.
        </p>
      )}

      <Form prefetch={false} action="/onboarding" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} role="search">
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="group">Group</label>
          <select id="group" name="group" defaultValue={s.group ?? ""} className={selectClass}>
            <option value="">All</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="org">Organization</label>
          <select id="org" name="org" defaultValue={chosen ? orgRouteKey(chosen) : ""} className={selectClass}>
            <option value="">All</option>
            {orgs.map((o) => (
              <option key={o.id} value={orgRouteKey(o)}>
                {o.short_name}
              </option>
            ))}
          </select>
        </div>
        <label data-ui="check" className={checkClass}>
          <input type="checkbox" name="left" value="1" defaultChecked={s.left === "1"} className={checkInputClass} />
          Has items left
        </label>
        <SubmitButton label="Filter" pendingLabel="Filtering…" variant="outline" />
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
        <div data-ui="table-wrap" className={tableWrapClass}>
          <table className={`${tableClass} ${onboardingTableClass}`} data-ui="table">
            <caption className="sr-only">Onboarding checklists, {shown.length} shown</caption>
            <thead>
              <tr>
                <th scope="col">Person</th>
                <th scope="col">Done</th>
                {columns.map((c) => (
                  <th scope="col" key={c.item_id}>
                    {c.name}
                    {c.every_year && <span className={cellSubClass}>Every year</span>}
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
                      <Link href={`/profiles/${c.person_id}`}>{c.display_name}</Link>
                      <div className={cellSubClass}>{c.groups.map((g) => `${g.group}, ${g.organization}`).join("; ")}</div>
                    </th>
                    <td>
                      {done} of {c.items.length}
                    </td>
                    {columns.map((col) => {
                      const i = c.items.find((x) => x.item_id === col.item_id);
                      if (!i)
                        return (
                          <td key={col.item_id}>
                            <span className={cellMissingClass} aria-hidden="true">
                              –
                            </span>
                            <span className="sr-only">Not on their list</span>
                          </td>
                        );
                      return (
                        <td key={col.item_id}>
                          {i.status === "done" ? (
                            <span className={doneCellClass}>
                              <span aria-hidden="true">✓ </span>
                              <span className="sr-only">Done </span>
                              {formatDay(i.done_on)}
                            </span>
                          ) : i.status === "not_done" ? (
                            <span className={cellSubClass}>Not done</span>
                          ) : (
                            <Badge tone={statusTone[i.status]}>{statusLabel(i, today)}</Badge>
                          )}
                          {/* Email reminders Part 1 (criterion 11): to the ticked Chair and Vice Chair positions of the AO where this person is on a Chair-visible checklist (the database finds it). */}
                          {isAdmin && i.status !== "done" && !i.automatic && c.groups.length > 0 && (
                            <div className={cellSubClass}>
                              <Link href={`/reminders/send?type=onboarding&ref=${encodeURIComponent(JSON.stringify({ person: c.person_id, item: i.item_id }))}`}>
                                Remind<span className="sr-only"> about {col.name} for {c.display_name}</span>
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

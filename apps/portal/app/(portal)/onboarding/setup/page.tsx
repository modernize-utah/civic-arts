import { redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { GroupItemsEditor } from "@/components/GroupItemsEditor";
import { getAccess } from "@/lib/data/client";
import { listGroups, listItems, listPositions } from "@/lib/admin/onboarding";
import { saveGroup, saveItem, savePosition } from "../actions";

export const metadata = { title: "Items and groups" };

export default async function OnboardingSetupPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/onboarding?msg=admin-only");
  const [items, groups, positions] = await Promise.all([listItems(), listGroups(), listPositions()]);
  const activeItems = items.filter((i) => i.active);
  const editorItems = activeItems.map((i) => ({ id: i.id, name: i.name, every_year: i.every_year }));

  return (
    <>
      <Breadcrumb items={[{ href: "/onboarding", label: "Onboarding" }, { label: "Items and groups" }]} />
      <h1>Items and groups</h1>
      <Notice msg={msg} />

      <section aria-labelledby="groups-h" className="section" id="groups">
        <h2 id="groups-h">Groups</h2>
        <p className="hint">
          A group sets which items start on a person&apos;s checklist, and in what order. Changing a group does not change
          checklists already given; it applies the next time someone gets the group.
        </p>
        {groups.map((g) => (
          <form action={saveGroup} className="form group-form" key={g.id}>
            <input type="hidden" name="id" value={g.id} />
            <input type="hidden" name="expected" value={g.updated_at} />
            <h3>{g.name}</h3>
            <div className="form-grid">
              <div className="field">
                <label htmlFor={`gname-${g.id}`}>Name</label>
                <input id={`gname-${g.id}`} name="name" defaultValue={g.name} required />
              </div>
              <label className="check">
                <input type="checkbox" name="chair_visible" defaultChecked={g.chair_visible} />
                The AO&apos;s Chair and Vice Chair can see these checklists
              </label>
              <label className="check">
                <input type="checkbox" name="active" defaultChecked={g.active} />
                In use
              </label>
            </div>
            <GroupItemsEditor groupName={g.name} items={editorItems} initial={g.items} />
            <div className="form-actions">
              <SubmitButton label={`Save ${g.name}`} pendingLabel="Saving…" />
            </div>
          </form>
        ))}
        <form action={saveGroup} className="form form-grid">
          <h3>Add a group</h3>
          <div className="field">
            <label htmlFor="new-group">Name</label>
            <input id="new-group" name="name" required />
          </div>
          <label className="check">
            <input type="checkbox" name="chair_visible" />
            The AO&apos;s Chair and Vice Chair can see these checklists
          </label>
          <p className="hint">Choose its items after it is added.</p>
          <div className="form-actions">
            <SubmitButton label="Add group" pendingLabel="Adding…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="items-h" className="section" id="items">
        <h2 id="items-h">Items</h2>
        <p className="hint">
          Each item records only that it is done and the date. Every-year items are signed at first onboarding, then again
          in January or February each year. An item no longer in use stays on past records.
        </p>
        <ul className="setup-list">
          {items.map((i) => (
            <li key={i.id}>
              <form action={saveItem} className="inline-form">
                <input type="hidden" name="id" value={i.id} />
                <input type="hidden" name="expected" value={i.updated_at} />
                <label className="visually-hidden" htmlFor={`iname-${i.id}`}>
                  Item name
                </label>
                <input id={`iname-${i.id}`} name="name" defaultValue={i.name} required className="setup-name" />
                {i.automatic ? (
                  <span className="hint">Checked automatically from portal access</span>
                ) : (
                  <label className="check">
                    <input type="checkbox" name="every_year" defaultChecked={i.every_year} />
                    Every year
                  </label>
                )}
                <label className="check">
                  <input type="checkbox" name="active" defaultChecked={i.active} />
                  In use
                </label>
                <SubmitButton label="Save" pendingLabel="Saving…" className="btn btn-secondary" />
              </form>
            </li>
          ))}
        </ul>
        <form action={saveItem} className="form form-grid">
          <h3>Add an item</h3>
          <div className="field">
            <label htmlFor="new-item">Name</label>
            <input id="new-item" name="name" required />
          </div>
          <label className="check">
            <input type="checkbox" name="every_year" />
            Every year
          </label>
          <div className="form-actions">
            <SubmitButton label="Add item" pendingLabel="Adding…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="positions-h" className="section" id="positions">
        <h2 id="positions-h">Positions</h2>
        <p className="hint">
          Positions are the jobs people hold in CASWJ or an AO. They are separate from portal access roles. Two kinds give
          access: a current AO Chair or Vice Chair can see that AO&apos;s onboarding checklists, and a board seat position held at
          CASWJ gives access to Board meetings (President, Vice President, Secretary, and Treasurer also manage them). Which
          positions do this is set by a reviewed change, not on this page.
        </p>
        <ul className="setup-list">
          {positions.map((p) => (
            <li key={p.id}>
              <form action={savePosition} className="inline-form">
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="expected" value={p.updated_at} />
                <label className="visually-hidden" htmlFor={`pname-${p.id}`}>
                  Position name
                </label>
                <input id={`pname-${p.id}`} name="name" defaultValue={p.name} required className="setup-name" />
                {p.sees_onboarding && <span className="hint">Sees the AO&apos;s onboarding</span>}
                {p.board_seat && <span className="hint">Board seat</span>}
                <label className="check">
                  <input type="checkbox" name="active" defaultChecked={p.active} />
                  In use
                </label>
                <SubmitButton label="Save" pendingLabel="Saving…" className="btn btn-secondary" />
              </form>
            </li>
          ))}
        </ul>
        <form action={savePosition} className="form form-grid">
          <h3>Add a position</h3>
          <div className="field">
            <label htmlFor="new-position">Name</label>
            <input id="new-position" name="name" required />
          </div>
          <div className="form-actions">
            <SubmitButton label="Add position" pendingLabel="Adding…" />
          </div>
        </form>
      </section>
    </>
  );
}

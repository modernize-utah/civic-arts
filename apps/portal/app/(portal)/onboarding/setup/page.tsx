import { redirect } from "next/navigation";
import { checkClass, fieldClass, formActionsClass, formClass, formGridClass, hintClass, inlineFormClass, sectionClass, inputClass, checkInputClass, groupFormClass, setupListClass, setupNameClass } from "@mc/portal-core/ui-classes";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { GroupItemsEditor } from "@/components/GroupItemsEditor";
import { getAccess } from "@/lib/data/client";
import { listGroups, listItems, listPositions } from "@mc/portal-core/admin/onboarding";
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

      <section aria-labelledby="groups-h" data-ui="section" className={sectionClass} id="groups">
        <h2 id="groups-h">Groups</h2>
        <p data-ui="hint" className={hintClass}>
          A group sets which items start on a person&apos;s checklist, and in what order. Changing a group does not change
          checklists already given; it applies the next time someone gets the group.
        </p>
        {groups.map((g) => (
          <form action={saveGroup} data-ui="form" className={formClass + " " + groupFormClass} key={g.id}>
            <input type="hidden" name="id" value={g.id} />
            <input type="hidden" name="expected" value={g.updated_at} />
            <h3>{g.name}</h3>
            <div className="my-4 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] items-start gap-4">
              <div data-ui="field" className={fieldClass}>
                <label htmlFor={`gname-${g.id}`}>Name</label>
                <input id={`gname-${g.id}`} name="name" defaultValue={g.name} required className={inputClass} />
              </div>
              <label data-ui="check" className={checkClass}>
                <input type="checkbox" name="chair_visible" defaultChecked={g.chair_visible} className={checkInputClass} />
                The AO&apos;s Chair and Vice Chair can see these checklists
              </label>
              <label data-ui="check" className={checkClass}>
                <input type="checkbox" name="active" defaultChecked={g.active} className={checkInputClass} />
                In use
              </label>
            </div>
            <GroupItemsEditor groupName={g.name} items={editorItems} initial={g.items} />
            <div data-ui="form-actions" className={formActionsClass}>
              <SubmitButton label={`Save ${g.name}`} pendingLabel="Saving…" />
            </div>
          </form>
        ))}
        <form action={saveGroup} data-ui="form form-grid" className={formGridClass}>
          <h3>Add a group</h3>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="new-group">Name</label>
            <input id="new-group" name="name" required className={inputClass} />
          </div>
          <label data-ui="check" className={checkClass}>
            <input type="checkbox" name="chair_visible" className={checkInputClass} />
            The AO&apos;s Chair and Vice Chair can see these checklists
          </label>
          <p data-ui="hint" className={hintClass}>Choose its items after it is added.</p>
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Add group" pendingLabel="Adding…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="items-h" data-ui="section" className={sectionClass} id="items">
        <h2 id="items-h">Items</h2>
        <p data-ui="hint" className={hintClass}>
          Each item records only that it is done and the date. Every-year items are signed at first onboarding, then again
          in January or February each year. An item no longer in use stays on past records.
        </p>
        <ul className={setupListClass}>
          {items.map((i) => (
            <li key={i.id}>
              <form action={saveItem} data-ui="inline-form" className={inlineFormClass}>
                <input type="hidden" name="id" value={i.id} />
                <input type="hidden" name="expected" value={i.updated_at} />
                <label className="sr-only" htmlFor={`iname-${i.id}`}>
                  Item name
                </label>
                <input id={`iname-${i.id}`} name="name" defaultValue={i.name} required className={inputClass + " " + setupNameClass} />
                {i.automatic ? (
                  <span data-ui="hint" className={hintClass}>Checked automatically from portal access</span>
                ) : (
                  <label data-ui="check" className={checkClass}>
                    <input type="checkbox" name="every_year" defaultChecked={i.every_year} className={checkInputClass} />
                    Every year
                  </label>
                )}
                <label data-ui="check" className={checkClass}>
                  <input type="checkbox" name="active" defaultChecked={i.active} className={checkInputClass} />
                  In use
                </label>
                <SubmitButton label="Save" pendingLabel="Saving…" variant="outline" />
              </form>
            </li>
          ))}
        </ul>
        <form action={saveItem} data-ui="form form-grid" className={formGridClass}>
          <h3>Add an item</h3>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="new-item">Name</label>
            <input id="new-item" name="name" required className={inputClass} />
          </div>
          <label data-ui="check" className={checkClass}>
            <input type="checkbox" name="every_year" className={checkInputClass} />
            Every year
          </label>
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Add item" pendingLabel="Adding…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="positions-h" data-ui="section" className={sectionClass} id="positions">
        <h2 id="positions-h">Positions</h2>
        <p data-ui="hint" className={hintClass}>
          Positions are the jobs people hold in CASWJ or an AO. They are separate from portal access roles. Two kinds give
          access: a current AO Chair or Vice Chair can see that AO&apos;s onboarding checklists, and a board seat position held at
          CASWJ gives access to Board meetings (President, Vice President, Secretary, and Treasurer also manage them). Which
          positions do this is set by a reviewed change, not on this page.
        </p>
        <ul className={setupListClass}>
          {positions.map((p) => (
            <li key={p.id}>
              <form action={savePosition} data-ui="inline-form" className={inlineFormClass}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="expected" value={p.updated_at} />
                <label className="sr-only" htmlFor={`pname-${p.id}`}>
                  Position name
                </label>
                <input id={`pname-${p.id}`} name="name" defaultValue={p.name} required className={inputClass + " " + setupNameClass} />
                {p.sees_onboarding && <span data-ui="hint" className={hintClass}>Sees the AO&apos;s onboarding</span>}
                {p.board_seat && <span data-ui="hint" className={hintClass}>Board seat</span>}
                <label data-ui="check" className={checkClass}>
                  <input type="checkbox" name="active" defaultChecked={p.active} className={checkInputClass} />
                  In use
                </label>
                <SubmitButton label="Save" pendingLabel="Saving…" variant="outline" />
              </form>
            </li>
          ))}
        </ul>
        <form action={savePosition} data-ui="form form-grid" className={formGridClass}>
          <h3>Add a position</h3>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="new-position">Name</label>
            <input id="new-position" name="name" required className={inputClass} />
          </div>
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Add position" pendingLabel="Adding…" />
          </div>
        </form>
      </section>
    </>
  );
}

import { formatDay } from "@mc/portal-core/admin/history";
import { fieldClass, formGridClass, inputClass, selectClass, tableClass, plainListClass, cellSubClass, rowActionsInlineClass, formRowPairClass } from "@mc/portal-core/ui-classes";
import { Badge } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { positionStatus, statusLabel, statusTone as itemTone } from "@mc/portal-core/admin/onboarding";
import { addGroup, addItem, addPosition, endPosition, markDone, removeGroup, removeItem, undoDone } from "../../onboarding/actions";
import { type PersonPageData } from "./person-data";

// Positions held and the onboarding checklist.
export function PositionsSection({ data }: { data: PersonPageData }) {
  const { person, orgs, positions, held, groups, isAdmin, today, checklist, orgName, positionName, notOnList } = data;
  return (
    <>
      <section aria-labelledby="positions-h" className="my-6" id="positions">
        <h2 id="positions-h">Positions</h2>
        <p className="m-0 text-[0.9375rem] text-muted-foreground">The jobs this person holds. Separate from portal access and memberships.</p>
        {held.length === 0 ? (
          <p>No positions.</p>
        ) : (
          <div className="my-4 overflow-x-auto">
            <table className={tableClass} data-ui="table">
              <thead>
                <tr>
                  <th scope="col">Position</th>
                  <th scope="col">Organization</th>
                  <th scope="col">Dates</th>
                  <th scope="col">Status</th>
                  {isAdmin && <th scope="col">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {held.map((p) => {
                  const st = positionStatus(p, today);
                  return (
                    <tr key={p.id}>
                      <td>{positionName[p.position_id] ?? "Position"}</td>
                      <td>{orgName[p.organization_id] ?? ""}</td>
                      <td>
                        From {formatDay(p.starts_on)}
                        {p.ends_on ? ` to ${formatDay(p.ends_on)}` : ""}
                      </td>
                      <td>
                        <Badge tone={st === "current" ? "good" : "muted"}>
                          {st === "current" ? "Current" : st === "ended" ? "Ended" : "Starts later"}
                        </Badge>
                      </td>
                      {isAdmin && (
                        <td>
                          {st !== "ended" && (
                            <form action={endPosition} className="flex flex-wrap items-end gap-3">
                              <input type="hidden" name="person_id" value={person.id} />
                              <input type="hidden" name="id" value={p.id} />
                              <input type="hidden" name="expected" value={p.updated_at} />
                              <label className="sr-only" htmlFor={`pend-${p.id}`}>
                                Last day as {positionName[p.position_id]}, {orgName[p.organization_id]}
                              </label>
                              <input id={`pend-${p.id}`} type="date" name="ends_on" required defaultValue={p.ends_on ?? ""} className={inputClass} />
                              <SubmitButton label="Set end date" pendingLabel="Saving…" variant="outline" />
                            </form>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {isAdmin && (
          <form action={addPosition} data-ui="form form-grid" className={formGridClass}>
            <h3>Add a position</h3>
            <input type="hidden" name="person_id" value={person.id} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="pos-position">Position</label>
              <select id="pos-position" name="position_id" required defaultValue="" className={selectClass}>
                <option value="" disabled>
                  Choose
                </option>
                {positions.filter((p) => p.active).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="pos-org">Organization</label>
              <select id="pos-org" name="organization_id" required defaultValue="" className={selectClass}>
                <option value="" disabled>
                  Choose
                </option>
                {orgs.filter((o) => o.active).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="pos-start">Start date</label>
              <input id="pos-start" type="date" name="starts_on" aria-describedby="pos-start-hint" className={inputClass} />
              <p id="pos-start-hint" className="m-0 text-[0.9375rem] text-muted-foreground">
                Leave blank for today.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <SubmitButton label="Add position" pendingLabel="Adding…" />
            </div>
          </form>
        )}
      </section>

      {(isAdmin || checklist) && (
        <section aria-labelledby="onboarding-h" className="my-6" id="onboarding">
          <h2 id="onboarding-h">Onboarding</h2>
          {checklist && checklist.groups.length > 0 ? (
            <ul className={plainListClass}>
              {checklist.groups.map((g) => (
                <li key={g.id}>
                  {g.group}, {g.organization}
                  {isAdmin && (
                    <form action={removeGroup} className="flex flex-wrap items-end gap-3">
                      <input type="hidden" name="person_id" value={person.id} />
                      <input type="hidden" name="id" value={g.id} />
                      <SubmitButton
                        label={`Remove group`}
                        pendingLabel="Removing…"
                        variant="outline" size="sm"
                      />
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>No onboarding group.</p>
          )}

          {checklist && checklist.items.length > 0 && (
            <div className="my-4 overflow-x-auto">
              <table className={tableClass} data-ui="table">
                <caption className="sr-only">Onboarding checklist</caption>
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Status</th>
                    {isAdmin && <th scope="col">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {checklist.items.map((i) => (
                    <tr key={i.item_id}>
                      <td>
                        {i.name}
                        {i.every_year && <div className={cellSubClass}>Every year</div>}
                        {i.automatic && <div className={cellSubClass}>Checked automatically</div>}
                      </td>
                      <td>
                        <Badge tone={itemTone[i.status]}>{statusLabel(i, today)}</Badge>
                        {i.done_on && (
                          <div className={cellSubClass}>
                            {i.status === "done" ? "" : "Last signed "}
                            {formatDay(i.done_on)}
                            {i.recorded_by && `, by ${i.recorded_by}`}
                          </div>
                        )}
                      </td>
                      {isAdmin && (
                        <td>
                          {!i.automatic && (
                            <div className={rowActionsInlineClass}>
                              {i.status !== "done" && (
                                <form action={markDone} className="flex flex-wrap items-end gap-3">
                                  <input type="hidden" name="person_id" value={person.id} />
                                  <input type="hidden" name="item_id" value={i.item_id} />
                                  <label className="sr-only" htmlFor={`done-${i.item_id}`}>
                                    Date done for {i.name} (blank for today)
                                  </label>
                                  <input id={`done-${i.item_id}`} type="date" name="done_on" max={today} className={inputClass} />
                                  <SubmitButton label="Mark done" pendingLabel="Saving…" variant="outline" />
                                </form>
                              )}
                              {i.completion_id && i.status === "done" && (
                                <form action={undoDone} className="flex flex-wrap items-end gap-3">
                                  <input type="hidden" name="person_id" value={person.id} />
                                  <input type="hidden" name="completion_id" value={i.completion_id} />
                                  <SubmitButton label="Undo" pendingLabel="Saving…" variant="outline" />
                                </form>
                              )}
                              {!i.completion_id && (
                                <form action={removeItem} className="flex flex-wrap items-end gap-3">
                                  <input type="hidden" name="person_id" value={person.id} />
                                  <input type="hidden" name="item_id" value={i.item_id} />
                                  <SubmitButton label="Not needed" pendingLabel="Saving…" variant="outline" />
                                </form>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {isAdmin && checklist && (
            <p className="m-0 text-[0.9375rem] text-muted-foreground">
              Leave the date blank for today. &ldquo;Not needed&rdquo; takes an item off this person&apos;s checklist. Undo keeps
              the original check in the history.
            </p>
          )}

          {isAdmin && (
            <div className={formRowPairClass}>
              <form action={addGroup} data-ui="form form-grid" className={formGridClass}>
                <h3>Add a group</h3>
                <input type="hidden" name="person_id" value={person.id} />
                <div data-ui="field" className={fieldClass}>
                  <label htmlFor="ob-group">Group</label>
                  <select id="ob-group" name="group_id" required defaultValue="" className={selectClass}>
                    <option value="" disabled>
                      Choose
                    </option>
                    {groups.filter((g) => g.active).map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div data-ui="field" className={fieldClass}>
                  <label htmlFor="ob-org">For organization</label>
                  <select id="ob-org" name="organization_id" required defaultValue="" className={selectClass}>
                    <option value="" disabled>
                      Choose
                    </option>
                    {orgs.filter((o) => o.active).map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap gap-3">
                  <SubmitButton label="Add group" pendingLabel="Adding…" />
                </div>
              </form>
              {notOnList.length > 0 && (
                <form action={addItem} data-ui="form form-grid" className={formGridClass}>
                  <h3>Add one item</h3>
                  <input type="hidden" name="person_id" value={person.id} />
                  <div data-ui="field" className={fieldClass}>
                    <label htmlFor="ob-item">Item</label>
                    <select id="ob-item" name="item_id" required defaultValue="" className={selectClass}>
                      <option value="" disabled>
                        Choose
                      </option>
                      {notOnList.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <SubmitButton label="Add item" pendingLabel="Adding…" />
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      )}
    </>
  );
}

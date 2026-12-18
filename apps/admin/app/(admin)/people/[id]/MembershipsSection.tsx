import { MEMBERSHIP_STATUS_LABEL } from "@mc/portal-core/admin/data";
import { fieldClass, formGridClass, inputClass, selectClass, tableClass, cellSubClass, rowActionsClass } from "@mc/portal-core/ui-classes";
import { formatDay } from "@mc/portal-core/admin/history";
import { Badge } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { addMembership, endMembership, reactivateMembership, suspendMembership } from "../actions";
import { statusTone, type PersonPageData } from "./person-data";

// Organization memberships: add, suspend, reactivate, end.
export function MembershipsSection({ data }: { data: PersonPageData }) {
  const { person, orgs, roles, isAdmin } = data;
  return (
    <>
      <section aria-labelledby="memberships-h" className="my-6">
        <h2 id="memberships-h">Memberships</h2>
        {person.memberships.length === 0 ? (
          <p>No memberships.</p>
        ) : (
          <div className="my-4 overflow-x-auto">
            <table className={tableClass} data-ui="table">
              <thead>
                <tr>
                  <th scope="col">Role</th>
                  <th scope="col">Organization</th>
                  <th scope="col">Dates</th>
                  <th scope="col">Status</th>
                  {isAdmin && <th scope="col">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {person.memberships.map((m) => (
                  <tr key={m.membership_id}>
                    <td>{m.role}</td>
                    <td>{m.organization}</td>
                    <td>
                      From {formatDay(m.starts_on)}
                      {m.ends_on ? ` to ${formatDay(m.ends_on)}` : ""}
                    </td>
                    <td>
                      <Badge tone={statusTone[m.status]}>{MEMBERSHIP_STATUS_LABEL[m.status]}</Badge>
                      {m.suspension_reason && <div className={cellSubClass}>{m.suspension_reason}</div>}
                    </td>
                    {isAdmin && (
                      <td>
                        {m.status !== "ended" && (
                          <div className={rowActionsClass}>
                            <form action={endMembership} className="flex flex-wrap items-end gap-3">
                              <input type="hidden" name="person_id" value={person.id} />
                              <input type="hidden" name="membership_id" value={m.membership_id} />
                              <input type="hidden" name="expected" value={m.updated_at} />
                              <label className="sr-only" htmlFor={`end-${m.membership_id}`}>
                                Last day for {m.role}, {m.organization}
                              </label>
                              <input id={`end-${m.membership_id}`} type="date" name="ends_on" required defaultValue={m.ends_on ?? ""} className={inputClass} />
                              <SubmitButton label="Set end date" pendingLabel="Saving…" variant="outline" />
                            </form>
                            {m.status === "suspended" ? (
                              <form action={reactivateMembership} className="flex flex-wrap items-end gap-3">
                                <input type="hidden" name="person_id" value={person.id} />
                                <input type="hidden" name="membership_id" value={m.membership_id} />
                                <input type="hidden" name="expected" value={m.updated_at} />
                                <SubmitButton label="Reactivate" pendingLabel="Saving…" variant="outline" />
                              </form>
                            ) : (
                              <form action={suspendMembership} className="flex flex-wrap items-end gap-3">
                                <input type="hidden" name="person_id" value={person.id} />
                                <input type="hidden" name="membership_id" value={m.membership_id} />
                                <input type="hidden" name="expected" value={m.updated_at} />
                                <label className="sr-only" htmlFor={`reason-${m.membership_id}`}>
                                  Reason for suspending (optional)
                                </label>
                                <input id={`reason-${m.membership_id}`} name="reason" placeholder="Reason (optional)" className={inputClass} />
                                <SubmitButton label="Suspend" pendingLabel="Saving…" variant="outline" />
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

        {isAdmin && (
          <form action={addMembership} data-ui="form form-grid" className={formGridClass}>
            <h3>Add a membership</h3>
            <input type="hidden" name="person_id" value={person.id} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="add-org">Organization</label>
              <select id="add-org" name="organization_id" required defaultValue="" className={selectClass}>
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
              <label htmlFor="add-role">Role</label>
              <select id="add-role" name="role_id" required defaultValue="" className={selectClass}>
                <option value="" disabled>
                  Choose
                </option>
                {roles.filter((r) => r.active).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="add-start">Start date</label>
              <input id="add-start" type="date" name="starts_on" aria-describedby="add-start-hint" className={inputClass} />
              <p id="add-start-hint" className="m-0 text-[0.9375rem] text-muted-foreground">
                Leave blank for today.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <SubmitButton label="Add membership" pendingLabel="Adding…" />
            </div>
          </form>
        )}
      </section>
    </>
  );
}

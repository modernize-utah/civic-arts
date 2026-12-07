import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { notFound } from "next/navigation";
import { getAccess } from "@/lib/data/client";
import {
  getContactDetails,
  getPerson,
  listOrgs,
  listRoles,
  namesFrom,
  personHistory,
  MEMBERSHIP_STATUS_LABEL,
  PORTAL_ACCESS_LABEL,
} from "@/lib/admin/data";
import { byWhom, formatDay, historyEntries, when } from "@/lib/admin/history";
import { Badge, Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { startViewAsPerson } from "../../view-as/actions";
import {
  addMembership,
  endMembership,
  grantAccess,
  reactivateMembership,
  saveContactDetails,
  suspendMembership,
  updateDetails,
} from "../actions";
import {
  listChecklists,
  listGroups,
  listItems,
  listPositions,
  personPositions,
  positionStatus,
  statusLabel,
  statusTone as itemTone,
  utahToday,
} from "@/lib/admin/onboarding";
import { addGroup, addItem, addPosition, endPosition, markDone, removeGroup, removeItem, undoDone } from "../../onboarding/actions";

export const metadata = { title: "Person" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const statusTone = { active: "good", suspended: "warn", upcoming: "muted", ended: "muted" } as const;
const accessTone = { active: "good", not_signed_in: "muted", none: "muted", revoked: "bad" } as const;

export default async function PersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const { id } = await params;
  const { msg } = await searchParams;
  if (!UUID.test(id)) notFound();

  const [access, person, orgs, roles, history, positions, held, checklists, groups, items, contact] = await Promise.all([
    getAccess(),
    getPerson(id),
    listOrgs(),
    listRoles(),
    personHistory(id),
    listPositions(),
    personPositions(id),
    listChecklists(id),
    listGroups(),
    listItems(),
    getContactDetails(id),
  ]);
  if (!person) notFound();
  const isAdmin = Boolean(access?.is_admin);
  // Contact details: the person and administrators change them; AO leaders and CASWJ staff only read them.
  const isSelf = Boolean(access?.person_id) && access?.person_id === person.id;
  const editsContact = isAdmin || isSelf;
  const today = utahToday();
  const checklist = checklists[0];
  const orgName = Object.fromEntries(orgs.map((o) => [o.id, o.short_name]));
  const positionName = Object.fromEntries(positions.map((p) => [p.id, p.name]));
  const names = {
    ...namesFrom(orgs, roles),
    positions: positionName,
    groups: Object.fromEntries(groups.map((g) => [g.id, g.name])),
    items: Object.fromEntries(items.map((i) => [i.id, i.name])),
  };
  const notOnList = items.filter((i) => i.active && !i.automatic && !checklist?.items.some((x) => x.item_id === i.id));
  const entries = historyEntries(history, names);

  return (
    <>
      <Breadcrumb items={[{ href: "/people", label: "People" }, { label: person.display_name }]} />
      <div className="page-head">
        <h1>{person.display_name}</h1>
        {isAdmin && (
          <Badge tone={accessTone[person.portal_access]}>{PORTAL_ACCESS_LABEL[person.portal_access]}</Badge>
        )}
      </div>
      <Notice msg={msg} />
      {isAdmin && person.id !== access?.person_id && (person.portal_access === "active" || person.portal_access === "not_signed_in") && (
        <form action={startViewAsPerson} className="inline-form">
          <input type="hidden" name="person" value={person.id} />
          <SubmitButton label={`View as ${person.display_name}`} pendingLabel="Starting…" className="btn btn-secondary" />
          <span className="hint">Read only. Ends after 60 minutes or with Stop viewing.</span>
        </form>
      )}

      <section aria-labelledby="details-h" className="section">
        <h2 id="details-h">Details</h2>
        {isAdmin ? (
          <form action={updateDetails} className="form form-grid">
            <input type="hidden" name="id" value={person.id} />
            <input type="hidden" name="expected" value={person.updated_at} />
            <div className="field">
              <label htmlFor="display_name">Name</label>
              <input id="display_name" name="display_name" defaultValue={person.display_name} required />
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" value={person.email} readOnly aria-describedby="email-note" />
              <p id="email-note" className="hint">
                Email cannot be changed here yet.
              </p>
            </div>
            <div className="field">
              <label htmlFor="city">City of residence</label>
              <input id="city" name="city_of_residence" defaultValue={person.city_of_residence ?? ""} />
            </div>
            <div className="form-actions">
              <SubmitButton label="Save details" pendingLabel="Saving…" />
            </div>
          </form>
        ) : (
          <dl className="details">
            <dt>Email</dt>
            <dd>{person.email}</dd>
            <dt>City of residence</dt>
            <dd>{person.city_of_residence ?? "Not given"}</dd>
          </dl>
        )}
        {person.is_sample && <p className="hint">Sample record.</p>}
      </section>

      {(editsContact || contact) && (
        <section aria-labelledby="contact-h" className="section" id="contact">
          <h2 id="contact-h">Contact details</h2>
          <p className="hint">
            Seen by administrators, CASWJ staff, the leaders of {isSelf ? "your" : "this person's"} artistic organizations, and{" "}
            {isSelf ? "you" : "the person"}. Not used for sign-in.
          </p>
          {editsContact ? (
            <form action={saveContactDetails} className="form form-grid">
              <input type="hidden" name="person_id" value={person.id} />
              <input type="hidden" name="expected" value={contact?.updated_at ?? ""} />
              <div className="field">
                <label htmlFor="phone">Phone</label>
                <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={40} defaultValue={contact?.phone ?? ""} />
              </div>
              <div className="field">
                <label htmlFor="mailing_address">Mailing address</label>
                <textarea
                  id="mailing_address"
                  name="mailing_address"
                  rows={3}
                  autoComplete="street-address"
                  maxLength={300}
                  defaultValue={contact?.mailing_address ?? ""}
                />
              </div>
              <div className="field">
                <label htmlFor="other_email">Other email</label>
                <input
                  id="other_email"
                  name="other_email"
                  type="email"
                  autoComplete="email"
                  aria-describedby="other-email-hint"
                  defaultValue={contact?.other_email ?? ""}
                />
                <p id="other-email-hint" className="hint">
                  A second address, for example a personal one. Sign-in codes still go to {person.email}.
                </p>
              </div>
              <div className="form-actions">
                <SubmitButton label="Save contact details" pendingLabel="Saving…" />
              </div>
            </form>
          ) : (
            <dl className="details">
              <dt>Phone</dt>
              <dd>{contact?.phone ?? "Not given"}</dd>
              <dt>Mailing address</dt>
              <dd style={{ whiteSpace: "pre-line" }}>{contact?.mailing_address ?? "Not given"}</dd>
              <dt>Other email</dt>
              <dd>{contact?.other_email ?? "Not given"}</dd>
            </dl>
          )}
        </section>
      )}

      {isAdmin && (
        <section aria-labelledby="access-h" className="section">
          <h2 id="access-h">Portal access</h2>
          {person.portal_access === "none" && (
            <form action={grantAccess}>
              <p>This person cannot sign in to the portal.</p>
              <input type="hidden" name="person_id" value={person.id} />
              <SubmitButton label="Grant portal access" pendingLabel="Granting…" />
            </form>
          )}
          {(person.portal_access === "active" || person.portal_access === "not_signed_in") && (
            <p>
              {person.portal_access === "active"
                ? "This person can sign in and has signed in before."
                : "This person can sign in but has not yet."}{" "}
              <Link href={`/people/${person.id}/access?action=revoke`} className="btn btn-secondary">
                Revoke access
              </Link>
            </p>
          )}
          {person.portal_access === "revoked" && (
            <p>
              Access is revoked. This person cannot sign in or get a code.{" "}
              <Link href={`/people/${person.id}/access?action=restore`} className="btn btn-secondary">
                Restore access
              </Link>
            </p>
          )}
        </section>
      )}

      <section aria-labelledby="memberships-h" className="section">
        <h2 id="memberships-h">Memberships</h2>
        {person.memberships.length === 0 ? (
          <p>No memberships.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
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
                      {m.suspension_reason && <div className="cell-sub">{m.suspension_reason}</div>}
                    </td>
                    {isAdmin && (
                      <td>
                        {m.status !== "ended" && (
                          <div className="row-actions">
                            <form action={endMembership} className="inline-form">
                              <input type="hidden" name="person_id" value={person.id} />
                              <input type="hidden" name="membership_id" value={m.membership_id} />
                              <input type="hidden" name="expected" value={m.updated_at} />
                              <label className="visually-hidden" htmlFor={`end-${m.membership_id}`}>
                                Last day for {m.role}, {m.organization}
                              </label>
                              <input id={`end-${m.membership_id}`} type="date" name="ends_on" required defaultValue={m.ends_on ?? ""} />
                              <SubmitButton label="Set end date" pendingLabel="Saving…" className="btn btn-secondary" />
                            </form>
                            {m.status === "suspended" ? (
                              <form action={reactivateMembership} className="inline-form">
                                <input type="hidden" name="person_id" value={person.id} />
                                <input type="hidden" name="membership_id" value={m.membership_id} />
                                <input type="hidden" name="expected" value={m.updated_at} />
                                <SubmitButton label="Reactivate" pendingLabel="Saving…" className="btn btn-secondary" />
                              </form>
                            ) : (
                              <form action={suspendMembership} className="inline-form">
                                <input type="hidden" name="person_id" value={person.id} />
                                <input type="hidden" name="membership_id" value={m.membership_id} />
                                <input type="hidden" name="expected" value={m.updated_at} />
                                <label className="visually-hidden" htmlFor={`reason-${m.membership_id}`}>
                                  Reason for suspending (optional)
                                </label>
                                <input id={`reason-${m.membership_id}`} name="reason" placeholder="Reason (optional)" />
                                <SubmitButton label="Suspend" pendingLabel="Saving…" className="btn btn-secondary" />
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
          <form action={addMembership} className="form form-grid">
            <h3>Add a membership</h3>
            <input type="hidden" name="person_id" value={person.id} />
            <div className="field">
              <label htmlFor="add-org">Organization</label>
              <select id="add-org" name="organization_id" required defaultValue="">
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
            <div className="field">
              <label htmlFor="add-role">Role</label>
              <select id="add-role" name="role_id" required defaultValue="">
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
            <div className="field">
              <label htmlFor="add-start">Start date</label>
              <input id="add-start" type="date" name="starts_on" aria-describedby="add-start-hint" />
              <p id="add-start-hint" className="hint">
                Leave blank for today.
              </p>
            </div>
            <div className="form-actions">
              <SubmitButton label="Add membership" pendingLabel="Adding…" />
            </div>
          </form>
        )}
      </section>

      <section aria-labelledby="positions-h" className="section" id="positions">
        <h2 id="positions-h">Positions</h2>
        <p className="hint">The jobs this person holds. Separate from portal access and memberships.</p>
        {held.length === 0 ? (
          <p>No positions.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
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
                            <form action={endPosition} className="inline-form">
                              <input type="hidden" name="person_id" value={person.id} />
                              <input type="hidden" name="id" value={p.id} />
                              <input type="hidden" name="expected" value={p.updated_at} />
                              <label className="visually-hidden" htmlFor={`pend-${p.id}`}>
                                Last day as {positionName[p.position_id]}, {orgName[p.organization_id]}
                              </label>
                              <input id={`pend-${p.id}`} type="date" name="ends_on" required defaultValue={p.ends_on ?? ""} />
                              <SubmitButton label="Set end date" pendingLabel="Saving…" className="btn btn-secondary" />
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
          <form action={addPosition} className="form form-grid">
            <h3>Add a position</h3>
            <input type="hidden" name="person_id" value={person.id} />
            <div className="field">
              <label htmlFor="pos-position">Position</label>
              <select id="pos-position" name="position_id" required defaultValue="">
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
            <div className="field">
              <label htmlFor="pos-org">Organization</label>
              <select id="pos-org" name="organization_id" required defaultValue="">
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
            <div className="field">
              <label htmlFor="pos-start">Start date</label>
              <input id="pos-start" type="date" name="starts_on" aria-describedby="pos-start-hint" />
              <p id="pos-start-hint" className="hint">
                Leave blank for today.
              </p>
            </div>
            <div className="form-actions">
              <SubmitButton label="Add position" pendingLabel="Adding…" />
            </div>
          </form>
        )}
      </section>

      {(isAdmin || checklist) && (
        <section aria-labelledby="onboarding-h" className="section" id="onboarding">
          <h2 id="onboarding-h">Onboarding</h2>
          {checklist && checklist.groups.length > 0 ? (
            <ul className="plain-list">
              {checklist.groups.map((g) => (
                <li key={g.id}>
                  {g.group}, {g.organization}
                  {isAdmin && (
                    <form action={removeGroup} className="inline-form">
                      <input type="hidden" name="person_id" value={person.id} />
                      <input type="hidden" name="id" value={g.id} />
                      <SubmitButton
                        label={`Remove group`}
                        pendingLabel="Removing…"
                        className="btn btn-secondary btn-small"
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
            <div className="table-wrap">
              <table className="table">
                <caption className="visually-hidden">Onboarding checklist</caption>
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
                        {i.every_year && <div className="cell-sub">Every year</div>}
                        {i.automatic && <div className="cell-sub">Checked automatically</div>}
                      </td>
                      <td>
                        <Badge tone={itemTone[i.status]}>{statusLabel(i, today)}</Badge>
                        {i.done_on && (
                          <div className="cell-sub">
                            {i.status === "done" ? "" : "Last signed "}
                            {formatDay(i.done_on)}
                            {i.recorded_by && `, by ${i.recorded_by}`}
                          </div>
                        )}
                      </td>
                      {isAdmin && (
                        <td>
                          {!i.automatic && (
                            <div className="row-actions-inline">
                              {i.status !== "done" && (
                                <form action={markDone} className="inline-form">
                                  <input type="hidden" name="person_id" value={person.id} />
                                  <input type="hidden" name="item_id" value={i.item_id} />
                                  <label className="visually-hidden" htmlFor={`done-${i.item_id}`}>
                                    Date done for {i.name} (blank for today)
                                  </label>
                                  <input id={`done-${i.item_id}`} type="date" name="done_on" max={today} />
                                  <SubmitButton label="Mark done" pendingLabel="Saving…" className="btn btn-secondary" />
                                </form>
                              )}
                              {i.completion_id && i.status === "done" && (
                                <form action={undoDone} className="inline-form">
                                  <input type="hidden" name="person_id" value={person.id} />
                                  <input type="hidden" name="completion_id" value={i.completion_id} />
                                  <SubmitButton label="Undo" pendingLabel="Saving…" className="btn btn-secondary" />
                                </form>
                              )}
                              {!i.completion_id && (
                                <form action={removeItem} className="inline-form">
                                  <input type="hidden" name="person_id" value={person.id} />
                                  <input type="hidden" name="item_id" value={i.item_id} />
                                  <SubmitButton label="Not needed" pendingLabel="Saving…" className="btn btn-secondary" />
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
            <p className="hint">
              Leave the date blank for today. &ldquo;Not needed&rdquo; takes an item off this person&apos;s checklist. Undo keeps
              the original check in the history.
            </p>
          )}

          {isAdmin && (
            <div className="form-row-pair">
              <form action={addGroup} className="form form-grid">
                <h3>Add a group</h3>
                <input type="hidden" name="person_id" value={person.id} />
                <div className="field">
                  <label htmlFor="ob-group">Group</label>
                  <select id="ob-group" name="group_id" required defaultValue="">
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
                <div className="field">
                  <label htmlFor="ob-org">For organization</label>
                  <select id="ob-org" name="organization_id" required defaultValue="">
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
                <div className="form-actions">
                  <SubmitButton label="Add group" pendingLabel="Adding…" />
                </div>
              </form>
              {notOnList.length > 0 && (
                <form action={addItem} className="form form-grid">
                  <h3>Add one item</h3>
                  <input type="hidden" name="person_id" value={person.id} />
                  <div className="field">
                    <label htmlFor="ob-item">Item</label>
                    <select id="ob-item" name="item_id" required defaultValue="">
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
                  <div className="form-actions">
                    <SubmitButton label="Add item" pendingLabel="Adding…" />
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="history-h" className="section">
        <h2 id="history-h">History</h2>
        {entries.length === 0 ? (
          <p>No changes you can see yet.</p>
        ) : (
          <ol className="history">
            {entries.map(({ key, text, e }) => (
              <li key={key}>
                <span>{text}</span>{" "}
                <span className="cell-sub">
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

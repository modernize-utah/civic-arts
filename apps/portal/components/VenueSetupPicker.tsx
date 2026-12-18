"use client";

import { useState } from "react";
import { fieldClass, hintClass, selectClass } from "@mc/portal-core/ui-classes";

// Task 2.4c (docs/tasks/task-2-4c-criteria.md, criterion 4): the venue choice on the Add event and Add rehearsal forms.
// After a listed venue with setups is picked on an event, a Setup choice appears. The database checks the
// setup belongs to the venue and is not retired.

type Option = { id: string; label: string };

export function VenueSetupPicker({
  kind,
  venues,
  setups,
}: {
  kind: "event" | "rehearsal";
  venues: Option[];
  setups: Record<string, Option[]>;
}) {
  const [venue, setVenue] = useState("");
  const choices = kind === "event" ? (setups[venue] ?? []) : [];
  return (
    <>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${kind}-venue`}>Venue</label>
        <select id={`${kind}-venue`} name="venue" value={venue} onChange={(e) => setVenue(e.target.value)} className={selectClass}>
          <option value="">{kind === "event" ? "Choose later" : "None"}</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
          <option value="other">Not listed</option>
        </select>
      </div>
      {choices.length > 0 && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor={`${kind}-setup`}>Setup</label>
          <select id={`${kind}-setup`} name="setup" defaultValue="" aria-describedby={`${kind}-setup-hint`} className={selectClass}>
            <option value="">None (usual capacity)</option>
            {choices.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <p id={`${kind}-setup-hint`} data-ui="hint" className={hintClass}>
            The capacity starts from the setup chosen. It can be changed on the event.
          </p>
        </div>
      )}
    </>
  );
}

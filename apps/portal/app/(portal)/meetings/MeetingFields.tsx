import type { Meeting } from "@/lib/meetings/data";
import { fieldClass, inputClass, textareaClass } from "@mc/portal-core/ui-classes";
import { MAX_TITLE } from "@mc/portal-core/meetings/format";

// The meeting's details (criterion 1), for adding and changing a meeting.
export function MeetingFields({ prefix, m }: { prefix: string; m?: Meeting }) {
  return (
    <>
      {m && <input type="hidden" name="meeting_id" value={m.id} />}
      {m && <input type="hidden" name="row_version" value={m.row_version} />}
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-title`}>Title</label>
        <input id={`${prefix}-title`} name="title" required maxLength={MAX_TITLE} defaultValue={m?.title ?? "CASWJ Board meeting"} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-date`}>Date</label>
        <input id={`${prefix}-date`} name="meeting_on" type="date" required defaultValue={m?.meeting_on} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-start`}>Start time, Utah time (optional)</label>
        <input id={`${prefix}-start`} name="start_time" type="time" defaultValue={m?.start_time?.slice(0, 5) ?? ""} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-location`}>Location (optional)</label>
        <input id={`${prefix}-location`} name="location" maxLength={200} defaultValue={m?.location ?? ""} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass + " field-wide"}>
        <label htmlFor={`${prefix}-notes`}>Notes (optional)</label>
        <textarea id={`${prefix}-notes`} name="notes" rows={2} maxLength={2000} defaultValue={m?.notes ?? ""} className={textareaClass} />
      </div>
    </>
  );
}

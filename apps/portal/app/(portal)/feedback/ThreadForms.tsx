"use client";

import { useActionState, useState } from "react";
import { fieldClass, formClass, hintClass, textareaClass, selectClass, replyFormClass } from "@mc/portal-core/ui-classes";
import { Notice } from "@mc/portal-core/components/Notice";
import { useProblemToast } from "@mc/portal-core/components/useProblemToast";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { FEEDBACK_STATUS, MAX_REPLY_LENGTH, type FeedbackStatus } from "@mc/portal-core/feedback";
import { sendReply, setFeedbackStatus, type ReplyState } from "./actions";

function Counter({ id, n }: { id: string; n: number }) {
  return (
    <p id={id} data-ui="hint" className={hintClass} aria-live="polite">
      {n.toLocaleString("en-US")} of {MAX_REPLY_LENGTH.toLocaleString("en-US")} characters
    </p>
  );
}

// R1, R2, R6: add a reply. After a refusal the typed text comes back in the box.
export function ReplyForm({ feedbackId, label }: { feedbackId: string; label: string }) {
  const [state, action] = useActionState<ReplyState, FormData>(sendReply, {});
  const [length, setLength] = useState(state.body?.length ?? 0);
  const box = `reply-${feedbackId}`;
  useProblemToast(state.msg);
  return (
    <form action={action} data-ui="form" className={formClass + " " + replyFormClass} key={state.msg ? JSON.stringify(state) : "fresh"}>
      <Notice msg={state.msg} />
      <input type="hidden" name="id" value={feedbackId} />
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={box}>{label}</label>
        <textarea
          id={box}
          name="body"
          rows={3}
          required
          maxLength={MAX_REPLY_LENGTH}
          defaultValue={state.body ?? ""}
          aria-describedby={`${box}-count`}
          onChange={(e) => setLength(e.target.value.length)} className={textareaClass} />
        <Counter id={`${box}-count`} n={length} />
      </div>
      <SubmitButton label="Send reply" pendingLabel="Sending…" variant="outline" />
    </form>
  );
}

// R3: administrators change the status and can add a note in the same step.
export function StatusForm({ feedbackId, status }: { feedbackId: string; status: FeedbackStatus }) {
  const [state, action] = useActionState<ReplyState, FormData>(setFeedbackStatus, {});
  const [length, setLength] = useState(state.body?.length ?? 0);
  const id = `st-${feedbackId}`;
  useProblemToast(state.msg);
  return (
    <form action={action} data-ui="form" className={formClass + " " + replyFormClass} key={state.msg ? JSON.stringify(state) : "fresh"}>
      <Notice msg={state.msg} />
      <input type="hidden" name="id" value={feedbackId} />
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={id}>Status</label>
        <select id={id} name="status" defaultValue={state.status ?? status} className={selectClass}>
          {(Object.keys(FEEDBACK_STATUS) as FeedbackStatus[]).map((k) => (
            <option key={k} value={k}>
              {FEEDBACK_STATUS[k]}
            </option>
          ))}
        </select>
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${id}-note`}>Note to the sender (optional)</label>
        <textarea
          id={`${id}-note`}
          name="note"
          rows={2}
          maxLength={MAX_REPLY_LENGTH}
          defaultValue={state.body ?? ""}
          aria-describedby={`${id}-note-hint ${id}-note-count`}
          onChange={(e) => setLength(e.target.value.length)} className={textareaClass} />
        <p id={`${id}-note-hint`} data-ui="hint" className={hintClass}>
          The sender sees this note in the thread. With the same status, the note is added as a reply.
        </p>
        <Counter id={`${id}-note-count`} n={length} />
      </div>
      <SubmitButton label="Save status" pendingLabel="Saving…" variant="outline" />
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { checkClass, fieldClass, fieldsetFieldClass, formActionsClass, formGridClass, hintClass, checkInputClass, textareaClass, detailsClass } from "@mc/portal-core/ui-classes";
import { Notice } from "@mc/portal-core/components/Notice";
import { useProblemToast } from "@mc/portal-core/components/useProblemToast";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { DIRECTED_TO, MAX_FEEDBACK_LENGTH } from "@mc/portal-core/feedback";
import { sendFeedback, type FeedbackState } from "./actions";

export function FeedbackForm({ pagePath, releaseLabel }: { pagePath: string | null; releaseLabel: string }) {
  const [state, action] = useActionState<FeedbackState, FormData>(sendFeedback, {});
  const v = state.values;
  const [length, setLength] = useState(v?.body.length ?? 0);
  const path = v?.page_path || pagePath;
  useProblemToast(state.msg);

  return (
    <form action={action} data-ui="form form-grid" className={formGridClass} key={state.msg ? JSON.stringify(state) : "fresh"}>
      {state.msg && (
        <div style={{ gridColumn: "1 / -1" }}>
          <Notice msg={state.msg} />
        </div>
      )}
      <input type="hidden" name="page_path" value={path ?? ""} />
      <fieldset data-ui="field" className={fieldsetFieldClass}>
        <legend>Who is this for?</legend>
        {(Object.keys(DIRECTED_TO) as (keyof typeof DIRECTED_TO)[]).map((k) => (
          <div data-ui="check" className={checkClass} key={k}>
            <input
              id={`to-${k}`}
              type="radio"
              name="directed_to"
              value={k}
              defaultChecked={(v?.directed_to || "admin") === k}
              required className={checkInputClass} />
            <label htmlFor={`to-${k}`}>{DIRECTED_TO[k]}</label>
          </div>
        ))}
      </fieldset>
      <div data-ui="field" className={fieldClass} style={{ gridColumn: "1 / -1" }}>
        <label htmlFor="body">Your message</label>
        <textarea
          id="body"
          name="body"
          rows={7}
          required
          maxLength={MAX_FEEDBACK_LENGTH}
          defaultValue={v?.body ?? ""}
          aria-describedby="body-hint body-count"
          onChange={(e) => setLength(e.target.value.length)} className={textareaClass} />
        <p id="body-hint" data-ui="hint" className={hintClass}>
          Please do not include personal details about participants, and never anything about individual youth.
        </p>
        <p id="body-count" data-ui="hint" className={hintClass} aria-live="polite">
          {length.toLocaleString("en-US")} of {MAX_FEEDBACK_LENGTH.toLocaleString("en-US")} characters
        </p>
      </div>
      <dl className={detailsClass} style={{ gridColumn: "1 / -1" }}>
        <dt>Page</dt>
        <dd>{path ?? "Not attached (sent from the Feedback page)"}</dd>
        <dt>Release</dt>
        <dd>{releaseLabel}</dd>
      </dl>
      <div data-ui="form-actions" className={formActionsClass}>
        <SubmitButton label="Send feedback" pendingLabel="Sending…" />
      </div>
    </form>
  );
}

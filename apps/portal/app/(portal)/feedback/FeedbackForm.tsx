"use client";

import { useActionState, useState } from "react";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { DIRECTED_TO, MAX_FEEDBACK_LENGTH } from "@/lib/feedback";
import { sendFeedback, type FeedbackState } from "./actions";

export function FeedbackForm({ pagePath, releaseLabel }: { pagePath: string | null; releaseLabel: string }) {
  const [state, action] = useActionState<FeedbackState, FormData>(sendFeedback, {});
  const v = state.values;
  const [length, setLength] = useState(v?.body.length ?? 0);
  const path = v?.page_path || pagePath;

  return (
    <form action={action} className="form form-grid" key={state.msg ? JSON.stringify(state) : "fresh"}>
      {state.msg && (
        <div style={{ gridColumn: "1 / -1" }}>
          <Notice msg={state.msg} />
        </div>
      )}
      <input type="hidden" name="page_path" value={path ?? ""} />
      <fieldset className="field">
        <legend>Who is this for?</legend>
        {(Object.keys(DIRECTED_TO) as (keyof typeof DIRECTED_TO)[]).map((k) => (
          <div className="check" key={k}>
            <input
              id={`to-${k}`}
              type="radio"
              name="directed_to"
              value={k}
              defaultChecked={(v?.directed_to || "admin") === k}
              required
            />
            <label htmlFor={`to-${k}`}>{DIRECTED_TO[k]}</label>
          </div>
        ))}
      </fieldset>
      <div className="field" style={{ gridColumn: "1 / -1" }}>
        <label htmlFor="body">Your message</label>
        <textarea
          id="body"
          name="body"
          rows={7}
          required
          maxLength={MAX_FEEDBACK_LENGTH}
          defaultValue={v?.body ?? ""}
          aria-describedby="body-hint body-count"
          onChange={(e) => setLength(e.target.value.length)}
        />
        <p id="body-hint" className="hint">
          Please do not include personal details about participants, and never anything about individual youth.
        </p>
        <p id="body-count" className="hint" aria-live="polite">
          {length.toLocaleString("en-US")} of {MAX_FEEDBACK_LENGTH.toLocaleString("en-US")} characters
        </p>
      </div>
      <dl className="details" style={{ gridColumn: "1 / -1" }}>
        <dt>Page</dt>
        <dd>{path ?? "Not attached (sent from the Feedback page)"}</dd>
        <dt>Release</dt>
        <dd>{releaseLabel}</dd>
      </dl>
      <div className="form-actions">
        <SubmitButton label="Send feedback" pendingLabel="Sending…" />
      </div>
    </form>
  );
}

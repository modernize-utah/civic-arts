"use client";

// Task 7b (docs/tasks/task-7b-criteria.md): copy a feedback item for a development session, and record
// the GitHub issue that tracks it. Administrators only; the page shows these only to them.

import { useActionState, useRef, useState } from "react";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { setFeedbackIssue, type IssueState } from "./actions";

// Criterion 1: copies the prepared text and says "Copied". If the browser refuses the clipboard,
// the text is shown in a box, already selected, to copy by hand.
export function CopyForDeveloper({ text, refLabel }: { text: string; refLabel: string }) {
  const [state, setState] = useState<"idle" | "busy" | "copied" | "manual">("idle");
  const box = useRef<HTMLTextAreaElement>(null);

  async function copy() {
    setState("busy");
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("manual");
      requestAnimationFrame(() => box.current?.select());
    }
  }

  return (
    <div className="handoff">
      <button
        type="button"
        className="btn btn-secondary"
        onClick={copy}
        disabled={state === "busy"}
        aria-disabled={state === "busy"}
        aria-describedby={`${refLabel}-copy-result`}
      >
        {state === "busy" ? "Copying…" : "Copy for developer"}
      </button>
      <p id={`${refLabel}-copy-result`} className="hint" aria-live="polite">
        {state === "copied" ? `Copied ${refLabel}. Paste it into a Claude Code session.` : ""}
      </p>
      {state === "manual" && (
        <Notice>
          <p>The browser did not allow copying. Select the text below and copy it yourself.</p>
          <label className="visually-hidden" htmlFor={`${refLabel}-text`}>
            Handoff text for {refLabel}
          </label>
          <textarea id={`${refLabel}-text`} ref={box} className="handoff-text" readOnly rows={10} value={text} />
        </Notice>
      )}
    </div>
  );
}

// Criterion 4: record, change, or clear the issue number. An empty box clears it.
export function IssueForm({ feedbackId, issue }: { feedbackId: string; issue: number | null }) {
  const [state, action] = useActionState<IssueState, FormData>(setFeedbackIssue, {});
  const id = `iss-${feedbackId}`;
  return (
    <form action={action} className="form reply-form" key={state.msg ? JSON.stringify(state) : "fresh"}>
      <Notice msg={state.msg} />
      <input type="hidden" name="id" value={feedbackId} />
      <div className="field">
        <label htmlFor={id}>GitHub issue number</label>
        <input
          id={id}
          name="issue"
          inputMode="numeric"
          autoComplete="off"
          defaultValue={state.issue ?? (issue ? String(issue) : "")}
          aria-describedby={`${id}-hint`}
          className="issue-input"
        />
        <p id={`${id}-hint`} className="hint">
          Only administrators see this. Leave it empty to clear it.
        </p>
      </div>
      <SubmitButton label="Save issue" pendingLabel="Saving…" className="btn btn-secondary" />
    </form>
  );
}

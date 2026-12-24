"use client";

// Task 7b (docs/tasks/task-7b-criteria.md): copy a feedback item for a development session, and record
// the GitHub issue that tracks it. Administrators only; the page shows these only to them.

import { useActionState, useRef, useState } from "react";
import { fieldClass, formClass, hintClass, textareaClass, inputClass, replyFormClass } from "@mc/portal-core/ui-classes";
import { handoffClass, handoffTextClass, issueInputClass } from "@mc/portal-core/ui-misc";
import { buttonVariants } from "@mc/ui";
import { Notice } from "@mc/portal-core/components/Notice";
import { useProblemToast } from "@mc/portal-core/components/useProblemToast";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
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
    <div className={handoffClass}>
      <button
        type="button"
        className={buttonVariants({ variant: "outline" })}
        onClick={copy}
        disabled={state === "busy"}
        aria-disabled={state === "busy"}
        aria-describedby={`${refLabel}-copy-result`}
      >
        {state === "busy" ? "Copying…" : "Copy for developer"}
      </button>
      <p id={`${refLabel}-copy-result`} data-ui="hint" className={hintClass} aria-live="polite">
        {state === "copied" ? `Copied ${refLabel}. Paste it into a Claude Code session.` : ""}
      </p>
      {state === "manual" && (
        <Notice>
          <p>The browser did not allow copying. Select the text below and copy it yourself.</p>
          <label className="sr-only" htmlFor={`${refLabel}-text`}>
            Handoff text for {refLabel}
          </label>
          <textarea id={`${refLabel}-text`} ref={box} className={`${textareaClass} ${handoffTextClass}`} readOnly rows={10} value={text} />
        </Notice>
      )}
    </div>
  );
}

// Criterion 4: record, change, or clear the issue number. An empty box clears it.
export function IssueForm({ feedbackId, issue }: { feedbackId: string; issue: number | null }) {
  const [state, action] = useActionState<IssueState, FormData>(setFeedbackIssue, {});
  const id = `iss-${feedbackId}`;
  useProblemToast(state.msg);
  return (
    <form action={action} data-ui="form" className={formClass + " " + replyFormClass} key={state.msg ? JSON.stringify(state) : "fresh"}>
      <Notice msg={state.msg} />
      <input type="hidden" name="id" value={feedbackId} />
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={id}>GitHub issue number</label>
        <input
          id={id}
          name="issue"
          inputMode="numeric"
          autoComplete="off"
          defaultValue={state.issue ?? (issue ? String(issue) : "")}
          aria-describedby={`${id}-hint`}
          className={`${inputClass} ${issueInputClass}`}
        />
        <p id={`${id}-hint`} data-ui="hint" className={hintClass}>
          Only administrators see this. Leave it empty to clear it.
        </p>
      </div>
      <SubmitButton label="Save issue" pendingLabel="Saving…" variant="outline" />
    </form>
  );
}

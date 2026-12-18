"use client";

import { useEffect, useRef, useState } from "react";
import { formActionsClass, hintClass, confirmClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { ProblemMessage } from "@mc/portal-core/components/Notice";

// Tasks 4.1 and 4.3: a submit step with a confirmation. It waits until every answer on the page is saved
// (each answer box reports through "report-unsaved"), lists what is missing, and asks once more.
export function ConfirmSubmit({
  action,
  fields,
  label,
  question,
  items = [],
  confirmEmptyName,
  disabledReason,
}: {
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  label: string;
  question: string;
  // Answers to check before submitting; each answer box reports whether it is filled ("answer-filled").
  items?: { key: string; label: string; filled: boolean }[];
  // When set, missing items can be confirmed (a hidden "yes" is sent under this name).
  confirmEmptyName?: string;
  disabledReason?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [unsaved, setUnsaved] = useState(0);
  const [filled, setFilled] = useState<Record<string, boolean>>(() => Object.fromEntries(items.map((i) => [i.key, i.filled])));
  const missing = items.filter((i) => !filled[i.key]).map((i) => i.label);
  // Step 18 (problem 2): keyboard focus follows the confirm step, as in ApproveSection: the question when it
  // opens (the list of unanswered items first, when there is one), the submit button again after Cancel.
  const promptRef = useRef<HTMLParagraphElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const back = useRef(false);
  useEffect(() => {
    if (confirming) promptRef.current?.focus();
    else if (back.current) {
      back.current = false;
      opener.current?.focus();
    }
  }, [confirming]);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ key: string; filled: boolean }>).detail;
      setFilled((f) => (d.key in f && f[d.key] !== d.filled ? { ...f, [d.key]: d.filled } : f));
    };
    window.addEventListener("answer-filled", on);
    return () => window.removeEventListener("answer-filled", on);
  }, []);

  useEffect(() => {
    const bySource: Record<string, number> = {};
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ source: string; n: number }>).detail;
      bySource[d.source] = d.n;
      setUnsaved(Object.values(bySource).reduce((a, b) => a + b, 0));
    };
    window.addEventListener("report-unsaved", on);
    return () => window.removeEventListener("report-unsaved", on);
  }, []);

  if (!confirming) {
    return (
      <>
        {disabledReason && <p data-ui="hint" className={hintClass}>{disabledReason}</p>}
        {unsaved > 0 && <p data-ui="hint" className={hintClass}>Wait until every change is saved.</p>}
        <button ref={opener} type="button" className={buttonVariants({ variant: "default" })} disabled={unsaved > 0 || Boolean(disabledReason)} onClick={() => setConfirming(true)}>
          {label}
        </button>
      </>
    );
  }
  return (
    <form action={action} className={confirmClass} data-ui="confirm">
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {missing.length > 0 && (
        <ProblemMessage>
          <p ref={promptRef} tabIndex={-1}>{missing.length === 1 ? "1 item has no answer:" : `${missing.length} items have no answer:`}</p>
          <ul>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        </ProblemMessage>
      )}
      {missing.length > 0 && confirmEmptyName && <input type="hidden" name={confirmEmptyName} value="yes" />}
      <p ref={missing.length > 0 ? undefined : promptRef} tabIndex={-1}>{missing.length > 0 && confirmEmptyName ? `Submit anyway? ${question}` : question}</p>
      <div data-ui="form-actions" className={formActionsClass}>
        <SubmitButton label={missing.length > 0 && confirmEmptyName ? "Yes, submit anyway" : "Yes, submit"} pendingLabel="Submitting…" />
        <button type="button" className={buttonVariants({ variant: "outline" })} onClick={() => { back.current = true; setConfirming(false); }}>Cancel</button>
      </div>
    </form>
  );
}

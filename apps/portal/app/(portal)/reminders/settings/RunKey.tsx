"use client";

import { useState, useTransition } from "react";
import { fieldClass, inputClass } from "@mc/portal-core/ui-classes";
import { ConfirmDialog, buttonVariants } from "@mc/ui";
import { ProblemMessage } from "@mc/portal-core/components/Notice";
import { MESSAGES } from "@mc/portal-core/admin/messages";
import { newRunKey } from "../actions";
import { stackFormClass } from "@mc/portal-core/ui-annual";

// Makes a new scheduled run key and shows it once (criterion 19: only its hash is kept in the database).
export function RunKey() {
  const [key, setKey] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);

  const make = () => {
    start(async () => {
      const r = await newRunKey();
      setCopied(false);
      if (r.key) { setKey(r.key); setProblem(null); }
      else setProblem(MESSAGES[r.error ?? "failed"]?.text ?? MESSAGES.failed.text);
    });
  };

  return (
    <div className={stackFormClass}>
      {problem && <ProblemMessage as="p">{problem}</ProblemMessage>}
      {key && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="run-key">New key (shown once)</label>
          <input id="run-key" readOnly value={key} onFocus={(e) => e.currentTarget.select()} className={inputClass} />
          <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })}
            onClick={() => navigator.clipboard.writeText(key).then(() => setCopied(true), () => setCopied(false))}>
            {copied ? "Copied" : "Copy key"}
          </button>
        </div>
      )}
      <button type="button" className={buttonVariants({ variant: "outline" })} onClick={() => setAsking(true)} disabled={pending} aria-busy={pending}>
        {pending ? "Making a key…" : "Make a new key"}
      </button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Make a new key?"
        description="The daily run stops working until the new key is in Vercel."
        confirmLabel="Make a new key"
        onConfirm={make}
      />
    </div>
  );
}

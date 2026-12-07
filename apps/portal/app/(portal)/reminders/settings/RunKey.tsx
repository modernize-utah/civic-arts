"use client";

import { useState, useTransition } from "react";
import { ProblemMessage } from "@/components/Notice";
import { MESSAGES } from "@/lib/admin/messages";
import { newRunKey } from "../actions";

// Makes a new scheduled run key and shows it once (criterion 19: only its hash is kept in the database).
export function RunKey() {
  const [key, setKey] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const make = () => {
    if (!window.confirm("Make a new key? The daily run stops working until the new key is in Vercel.")) return;
    start(async () => {
      const r = await newRunKey();
      setCopied(false);
      if (r.key) { setKey(r.key); setProblem(null); }
      else setProblem(MESSAGES[r.error ?? "failed"]?.text ?? MESSAGES.failed.text);
    });
  };

  return (
    <div className="stack-form">
      {problem && <ProblemMessage as="p">{problem}</ProblemMessage>}
      {key && (
        <div className="field">
          <label htmlFor="run-key">New key (shown once)</label>
          <input id="run-key" readOnly value={key} onFocus={(e) => e.currentTarget.select()} />
          <button type="button" className="btn btn-secondary btn-small"
            onClick={() => navigator.clipboard.writeText(key).then(() => setCopied(true), () => setCopied(false))}>
            {copied ? "Copied" : "Copy key"}
          </button>
        </div>
      )}
      <button type="button" className="btn btn-secondary" onClick={make} disabled={pending} aria-busy={pending}>
        {pending ? "Making a key…" : "Make a new key"}
      </button>
    </div>
  );
}

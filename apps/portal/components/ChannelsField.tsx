"use client";

import { useEffect, useRef, useState } from "react";
import { checkClass, fieldClass, fieldsetFieldClass, saveStateClass, saveStateProblemClass, checkInputClass, inputClass, reqClass } from "@mc/portal-core/ui-classes";
import { channelGroupClass } from "@mc/portal-core/ui-misc";
import { saveChannels } from "@/app/(portal)/organizations/actions";
import { ProblemMessage } from "@mc/portal-core/components/Notice";
import { ANSWER_PROBLEMS } from "@mc/portal-core/annual/format";
import { APPROVED_CHANNELS, AVOIDED_CHANNELS, FOLLOW_UP, OTHER_LIMIT, needsFollowUp } from "@mc/portal-core/annual/org-profile";
import { answerFieldClass, answerLockedClass, mutedClass } from "@mc/portal-core/ui-annual";

// Step 13, criteria A.4 and A.5: the communication channels checklist (FLD-09 group of FLD-04 checkboxes) and the
// Other box (FLD-01). A tick saves at once; the Other box saves a moment after typing stops and when the person
// leaves it, with a warning before leaving the page while its typing is not saved. Ticking a channel to
// avoid, or filling in Other, shows the pink-bar note and never blocks saving.

type Saved = { channels: string[]; other: string | null; version: number; at: string | null; by: string | null };
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });

export function ChannelsField({ org, saved, locked }: { org: string; saved: Saved; locked: boolean }) {
  const [channels, setChannels] = useState<string[]>(saved.channels);
  const [other, setOther] = useState(saved.other ?? "");
  const [state, setState] = useState<string>(saved.at ? `Saved by ${saved.by ?? "someone"}` : "Nothing ticked yet");
  const [bad, setBad] = useState(false);
  const version = useRef(saved.version);
  const base = useRef({ channels: saved.channels, other: saved.other ?? "" });
  const busy = useRef<Promise<void>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [savedOther, setSavedOther] = useState(saved.other ?? "");
  const unsaved = other.trim() !== savedOther.trim();
  // The latest ticks, so a save from the typing pause never sends ticks from before it.
  const latest = useRef(channels);
  useEffect(() => {
    latest.current = channels;
  });
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Saves run one after another, each with the version the last one returned.
  const save = (nextChannels: string[], nextOther: string) => {
    busy.current = busy.current.then(async () => {
      setState("Saving…");
      setBad(false);
      let r: Awaited<ReturnType<typeof saveChannels>>;
      try {
        r = await saveChannels({ org, channels: nextChannels, other: nextOther, expected: version.current });
      } catch {
        r = { status: "problem", problem: "failed" };
      }
      if (r.status === "saved") {
        version.current = r.version;
        base.current = { channels: r.channels, other: r.other ?? "" };
        setSavedOther(r.other ?? "");
        setState(`Saved at ${time(r.updated_at)}`);
      } else if (r.status === "conflict") {
        // Someone else changed the list first: show theirs, so nothing is overwritten without seeing it.
        version.current = r.version;
        base.current = { channels: r.channels, other: r.other ?? "" };
        setChannels(r.channels);
        setOther(r.other ?? "");
        setSavedOther(r.other ?? "");
        setBad(true);
        setState(`Not saved. ${r.by} changed the channels first; their choices are shown. Tick again to change them.`);
      } else {
        setBad(true);
        setState(ANSWER_PROBLEMS[r.problem] ?? ANSWER_PROBLEMS.failed);
      }
    });
  };

  const toggle = (key: string, on: boolean) => {
    const next = on ? [...channels, key] : channels.filter((c) => c !== key);
    setChannels(next);
    save(next, other);
  };
  const box = (c: { key: string; label: string }) => (
    <label key={c.key} data-ui="check" className={checkClass}>
      <input type="checkbox" checked={channels.includes(c.key)} disabled={locked} onChange={(e) => toggle(c.key, e.target.checked)} className={checkInputClass} />
      {c.label}
    </label>
  );

  return (
    <div className={answerFieldClass}>
      <fieldset data-ui="field" className={`${fieldsetFieldClass} ${channelGroupClass}`}>
        <legend>Approved channels</legend>
        {APPROVED_CHANNELS.map(box)}
      </fieldset>
      <fieldset data-ui="field" className={`${fieldsetFieldClass} ${channelGroupClass}`}>
        <legend>Other channels in use</legend>
        {AVOIDED_CHANNELS.map(box)}
      </fieldset>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="ch-other">Other <span className={reqClass}>Optional</span></label>
        {locked ? (
          <p className={answerLockedClass} id="ch-other">{other || <span className={mutedClass}>None</span>}</p>
        ) : (
          <input
            id="ch-other"
            value={other}
            maxLength={OTHER_LIMIT}
            aria-describedby="ch-state"
            onChange={(e) => {
              const v = e.target.value;
              setOther(v);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => { if (v.trim() !== base.current.other.trim()) save(latest.current, v); }, 1200);
            }}
            onBlur={() => { clearTimeout(timer.current); if (other.trim() !== base.current.other.trim()) save(channels, other); }} className={inputClass} />
        )}
      </div>
      {needsFollowUp(channels, other) && <ProblemMessage as="p">{FOLLOW_UP}</ProblemMessage>}
      {!locked && <p id="ch-state" data-ui="save-state" className={bad ? saveStateProblemClass : saveStateClass} role="status" aria-live="polite">{state}</p>}
    </div>
  );
}

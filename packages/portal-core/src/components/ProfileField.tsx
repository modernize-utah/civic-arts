"use client";

import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { fieldClass, hintClass, inputClass, textareaClass } from "../ui-classes";
import { PROFILE_FIELDS } from "../profiles-format";

type ProfileFieldDef = (typeof PROFILE_FIELDS)[number];

// One profile answer. The count follows what is typed, and a form reset (Discard changes)
// restores the last saved text and the count together.
export function ProfileField({ field, defaultValue }: { field: ProfileFieldDef; defaultValue: string }) {
  const control = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const [length, setLength] = useState(defaultValue.length);
  const hintId = `${field.key}-hint`;
  const promptId = `${field.key}-prompt`;
  const left = Math.max(field.max - length, 0);

  useEffect(() => {
    const form = control.current?.form;
    if (!form) return;
    const onReset = () => {
      window.setTimeout(() => setLength(control.current?.value.length ?? defaultValue.length), 0);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [defaultValue.length]);

  const describedBy = `${promptId} ${hintId}`;
  const shared = {
    id: field.key,
    name: field.key,
    maxLength: field.max,
    defaultValue,
    "aria-describedby": describedBy,
    onInput: (event: FormEvent<HTMLInputElement | HTMLTextAreaElement>) => setLength(event.currentTarget.value.length),
  };

  return (
    <div data-ui="field" className={fieldClass}>
      <label htmlFor={field.key}>{field.label}</label>
      <p id={promptId} className="m-0">{field.prompt}</p>
      {field.long ? (
        <textarea {...shared} ref={control as Ref<HTMLTextAreaElement>} rows={field.rows} className={textareaClass} />
      ) : (
        <input {...shared} ref={control as Ref<HTMLInputElement>} className={inputClass} />
      )}
      <p id={hintId} data-ui="hint" className={hintClass} aria-live="polite">
        {left.toLocaleString("en-US")} characters left.
      </p>
    </div>
  );
}

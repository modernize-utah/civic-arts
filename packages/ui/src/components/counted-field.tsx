"use client";

import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { Field } from "./field";
import { Input } from "./input";
import { Textarea } from "./textarea";

export function CountedField({
  id,
  name,
  label,
  prompt,
  defaultValue,
  max,
  long = false,
  rows = 3,
}: {
  id: string;
  name: string;
  label: string;
  prompt?: string;
  defaultValue: string;
  max: number;
  long?: boolean;
  rows?: number;
}) {
  const control = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const [length, setLength] = useState(defaultValue.length);
  const left = Math.max(max - length, 0);
  const hint = `${left.toLocaleString("en-US")} characters left.`;

  useEffect(() => {
    const form = control.current?.form;
    if (!form) return;
    const onReset = () => {
      window.setTimeout(() => setLength(control.current?.value.length ?? defaultValue.length), 0);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [defaultValue.length]);

  const shared = {
    id,
    name,
    maxLength: max,
    defaultValue,
    onInput: (event: FormEvent<HTMLInputElement | HTMLTextAreaElement>) => setLength(event.currentTarget.value.length),
  };

  return (
    <Field label={label} htmlFor={id} hint={prompt ? `${prompt} ${hint}` : hint}>
      {long ? (
        <Textarea {...shared} ref={control as Ref<HTMLTextAreaElement>} rows={rows} />
      ) : (
        <Input {...shared} ref={control as Ref<HTMLInputElement>} />
      )}
    </Field>
  );
}

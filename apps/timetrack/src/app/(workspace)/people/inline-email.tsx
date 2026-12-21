"use client";

import { PencilIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@mc/ui";
import { Input } from "@mc/ui";
import { emailPattern } from "./member-shared";

export function InlineEmail({
  email,
  name,
  pending,
  onSave,
}: {
  email: string;
  name: string;
  pending?: boolean;
  onSave: (email: string) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(email);
  const skipSave = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [previousEmail, setPreviousEmail] = useState(email);
  if (email !== previousEmail) {
    setPreviousEmail(email);
    if (!editing) setValue(email);
  }

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
  }, [editing]);

  function stopEditing(next = email) {
    skipSave.current = false;
    setValue(next);
    setEditing(false);
  }

  function commit(input: HTMLInputElement) {
    if (skipSave.current) {
      stopEditing();
      return;
    }

    const next = input.value.trim();
    if (next.toLowerCase() === email.trim().toLowerCase()) {
      stopEditing();
      return;
    }

    if (next.length > 254 || !emailPattern.test(next)) {
      toast.error("email must be an email address.");
      window.setTimeout(() => input.focus(), 0);
      return;
    }

    setValue(next);
    setEditing(false);
    void onSave(next).catch(() => setValue(email));
  }

  if (editing) {
    return (
      <Input
        ref={inputRef}
        autoFocus
        type="email"
        inputMode="email"
        autoComplete="off"
        spellCheck={false}
        aria-label={`Email for ${name}`}
        value={value}
        disabled={pending}
        onChange={(event) => setValue(event.target.value)}
        onBlur={(event) => commit(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            skipSave.current = true;
            event.currentTarget.blur();
          }
        }}
        className="h-8"
      />
    );
  }

  return (
    <div className="flex w-full min-w-0 items-center gap-1.5">
      <span className="min-w-0 break-all text-sm text-muted-foreground">{value}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="ml-auto shrink-0 text-muted-foreground"
        aria-label={`Edit email for ${name}`}
        disabled={pending}
        onClick={() => {
          setValue(email);
          setEditing(true);
        }}
      >
        <PencilIcon />
      </Button>
    </div>
  );
}

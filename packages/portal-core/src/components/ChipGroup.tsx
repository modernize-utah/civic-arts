"use client";

import Form from "next/form";
import { createContext, useContext, useRef, useState, useSyncExternalStore, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@mc/ui";

// The chip (name:value) that sent the form, so it, not the form's Filter button (SubmitButton), shows the spinner.
export const ChipBusy = createContext<{ chip: string | null; setChip: (chip: string | null) => void }>({
  chip: null,
  setChip: () => {},
});

// A filters row (FLD-10) that holds chip groups: the existing next/form GET form plus the busy-chip state.
export function FilterForm(props: ComponentProps<typeof Form>) {
  const [chip, setChip] = useState<string | null>(null);
  return (
    <ChipBusy.Provider value={{ chip, setChip }}>
      <Form {...props} />
    </ChipBusy.Provider>
  );
}

const chipClass =
  "inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-3 font-heading text-sm font-bold text-foreground no-underline aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-[current=true]:border-transparent aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground disabled:opacity-55";

// BTN-11 filter chips (Style batch 4, Part C): a short fixed list of choices in a filters row, grouped in a fieldset
// with a legend (FLD-09). Exactly one chip is pressed. Pressing a chip sets the group's one hidden input and submits
// the surrounding FilterForm, so the other filters are kept and no parameter is sent twice. The pressed chip shows
// the LDG-01 spinner until the next page arrives, like SubmitButton.
// Before JavaScript runs, each chip is a link to the same page with that one filter changed and the others as they
// are (`action` and `query`, the current filters), so an early press never drops another filter.
export function ChipGroup({
  legend,
  name,
  value,
  options,
  action,
  query,
}: {
  legend: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
  action: string;
  query: Record<string, string>;
}) {
  const { pending } = useFormStatus();
  const { chip, setChip } = useContext(ChipBusy);
  const hidden = useRef<HTMLInputElement>(null);
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  // Controlled: a hidden input's value and defaultValue are one attribute, so with defaultValue React's re-render on
  // click would write the old value back before the form is sent.
  const [choice, setChoice] = useState(value);
  const [prev, setPrev] = useState({ pending, value });
  if (pending !== prev.pending || value !== prev.value) {
    setPrev({ pending, value });
    if (!pending) {
      setChoice(value);
    }
  }
  // Stale chip is ignored when !pending (busyValue below); clear on the next press.

  const busyValue = pending && chip?.startsWith(`${name}:`) ? chip.slice(name.length + 1) : null;
  const pressed = busyValue ?? value;

  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1 font-heading text-[0.9375rem] font-bold text-foreground">{legend}</legend>
      <input ref={hidden} type="hidden" name={name} value={choice} readOnly />
      <div className="flex flex-wrap gap-2">
        {options.map((o) =>
          ready ? (
            <button
              key={o.value}
              type="submit"
              className={chipClass}
              aria-pressed={pressed === o.value}
              aria-busy={busyValue === o.value || undefined}
              disabled={pending}
              onClick={() => {
                // Runs before the browser collects the form data; the state keeps React's render in step.
                if (hidden.current) hidden.current.value = o.value;
                setChoice(o.value);
                setChip(`${name}:${o.value}`);
              }}
            >
              {busyValue === o.value && (
                <span
                  className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                  aria-hidden="true"
                />
              )}
              {o.label}
            </button>
          ) : (
            <a
              key={o.value}
              className={cn(chipClass, pressed === o.value && "border-transparent bg-primary text-primary-foreground")}
              href={`${action}?${new URLSearchParams({ ...query, [name]: o.value })}`}
              aria-current={pressed === o.value || undefined}
            >
              {o.label}
            </a>
          ),
        )}
      </div>
    </fieldset>
  );
}

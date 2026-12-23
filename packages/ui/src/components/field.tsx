import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { cn } from "../cn";
import { Label } from "./label";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  action,
  className,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | null;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const messageId = htmlFor && (error || hint) ? `${htmlFor}-message` : undefined;
  const control =
    messageId && isValidElement(children)
      ? cloneElement(children as ReactElement<{ "aria-describedby"?: string; "aria-invalid"?: boolean }>, {
          "aria-describedby": messageId,
          "aria-invalid": error ? true : undefined,
        })
      : children;
  return (
    <div data-slot="field" className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex min-h-5 items-center justify-between gap-2">
        <Label htmlFor={htmlFor}>{label}</Label>
        {action}
      </div>
      {control}
      {error ? (
        <p id={messageId} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

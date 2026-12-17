import { cloneElement, isValidElement } from "react";
import { cn } from "cn";
import { Alert, AlertDescription, Label } from "@mc/ui";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  action,
  className,
  children,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: string | null;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const messageId = htmlFor && (error || hint) ? `${htmlFor}-message` : undefined;
  const control =
    messageId && isValidElement<{ "aria-describedby"?: string; "aria-invalid"?: boolean }>(children)
      ? cloneElement(children, { "aria-describedby": messageId, "aria-invalid": error ? true : undefined })
      : children;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex min-h-5 items-center justify-between gap-2">
        <Label htmlFor={htmlFor}>
          {label}
        </Label>
        {action}
      </div>
      {control}
      {error ? (
        <p id={messageId} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FormMessage({ result }: { result: { ok: boolean; error?: string; message?: string } | null }) {
  if (!result) return null;
  if (!result.ok) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    );
  }

  return result.message ? (
    <Alert role="status">
      <AlertDescription>{result.message}</AlertDescription>
    </Alert>
  ) : null;
}

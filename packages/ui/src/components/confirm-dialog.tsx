"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog";
import { Button } from "./button";

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** A submit button for a server-action form that asks first and submits the form only once confirmed. */
export function ConfirmSubmit({
  label,
  pendingLabel,
  title,
  description,
  confirmLabel,
  variant = "outline",
  size,
  className,
}: {
  label: string;
  pendingLabel?: string;
  title: string;
  description?: string;
  confirmLabel?: string;
  className?: string;
} & Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  const [open, setOpen] = React.useState(false);
  const button = React.useRef<HTMLButtonElement>(null);
  const { pending } = useFormStatus();
  return (
    <>
      <Button
        ref={button}
        type="button"
        variant={variant}
        size={size}
        className={className}
        disabled={pending}
        aria-busy={pending || undefined}
        onClick={() => setOpen(true)}
      >
        {pending && pendingLabel ? pendingLabel : label}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        confirmLabel={confirmLabel ?? label}
        onConfirm={() => button.current?.form?.requestSubmit()}
      />
    </>
  );
}

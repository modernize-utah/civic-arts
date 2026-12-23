"use client";

import { MessageSquarePlusIcon } from "lucide-react";
import { useState } from "react";
import { FeedbackDialog } from "@/components/entity-forms/feedback-form";
import { Button } from "@mc/ui";

export function FeedbackButton({
  open,
  onOpenChange,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const dialogOpen = open ?? uncontrolledOpen;
  const setDialogOpen = onOpenChange ?? setUncontrolledOpen;
  return (
    <>
      <Button variant="ghost" className="h-9 gap-2" onClick={() => setDialogOpen(true)}>
        <MessageSquarePlusIcon className="text-primary" />
        <span className="hidden sm:inline">Feedback</span>
      </Button>
      <FeedbackDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}

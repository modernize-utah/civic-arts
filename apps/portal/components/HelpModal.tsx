"use client";

import { FullPageModal, Skeleton } from "@mc/ui";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GuideView } from "@/components/GuideView";
import type { ContextualHelp } from "@/lib/help";

export function HelpModal({
  open,
  onOpenChange,
  page,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  page: string;
}) {
  const [help, setHelp] = useState<ContextualHelp | null | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setHelp(undefined);
    fetch(`/help/context?page=${encodeURIComponent(page)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Help failed to load");
        return (await response.json()) as ContextualHelp | null;
      })
      .then((result) => {
        if (!cancelled) setHelp(result);
      })
      .catch(() => {
        if (!cancelled) setHelp(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, page]);

  useEffect(() => {
    if (!open || !help?.sectionId) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(help.sectionId)?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, help]);

  return (
    <FullPageModal
      open={open}
      onOpenChange={onOpenChange}
      title="Help on this page"
      description={help?.title ? `${help.title} guide` : "Guidance for the page you are on."}
    >
      {help === undefined ? (
        <div className="grid max-w-[72ch] gap-3" aria-busy="true" aria-live="polite">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
        </div>
      ) : help ? (
        <div className="grid gap-6">
          <GuideView blocks={help.blocks} />
          <p>
            <Link href={`/help/${help.guideId}#${help.sectionId}`} className="font-medium underline underline-offset-2">
              Open the full {help.title} guide
            </Link>
          </p>
        </div>
      ) : (
        <p>
          No guide section covers this page.{" "}
          <Link href="/help" className="font-medium underline underline-offset-2">
            Open Help
          </Link>
        </p>
      )}
    </FullPageModal>
  );
}

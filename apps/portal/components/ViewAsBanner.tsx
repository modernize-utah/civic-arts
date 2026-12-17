"use client";

import { usePathname } from "next/navigation";
import { stopViewAs } from "@/app/(portal)/view-as/actions";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";

// View as (issue #22): on every page while an administrator views the portal as a role or a person.
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });

export function ViewAsBanner({ view }: { view: { mode: "role" | "person"; label: string; writable: boolean; expires_at: string } }) {
  const pathname = usePathname();
  // Back to the same page (without its query, which may hold a one-time message).
  const back = pathname;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p>
        <strong>Viewing as {view.mode === "role" ? `the role ${view.label}` : view.label}</strong>
        {" "}
        <span>{view.writable ? "Changes allowed (dev sample)" : "Read only"}</span>
        {" "}
        <span>Ends at {time(view.expires_at)}</span>
      </p>
      <form action={stopViewAs}>
        <input type="hidden" name="back" value={back} />
        <SubmitButton label="Stop viewing" pendingLabel="Stopping…" />
      </form>
    </div>
  );
}

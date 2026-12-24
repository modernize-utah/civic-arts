"use client";

import { toast } from "@mc/ui";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { MESSAGES } from "../admin/messages";

const FLASH_KEYS = ["msg", "saved", "error"] as const;

// Standing page-state banners stay inline and do not toast on load.
const STANDING_MSGS = new Set(["admin-only", "calendar-no-access", "calendar-removed"]);

function bulkSummary(added: string | null) {
  const count = added ?? "0";
  return `Added ${count} ${count === "1" ? "membership" : "memberships"}.`;
}

export function FlashToast() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const seen = useRef<string | null>(null);

  useEffect(() => {
    const msg = params.get("msg");
    const saved = params.get("saved");
    const error = params.get("error");
    if (!msg && !saved && !error) return;

    const key = `${pathname}?${params.toString()}`;
    if (seen.current === key) return;
    seen.current = key;

    let keepProblem = Boolean(error);
    if (saved) toast.success("Saved.");
    if (error) toast.error(error);

    if (msg === "bulk") {
      toast.success(bulkSummary(params.get("added")));
    } else if (msg && STANDING_MSGS.has(msg)) {
      keepProblem = true;
    } else if (msg) {
      const message = MESSAGES[msg];
      if (message?.tone === "problem") {
        toast.error(message.text);
        keepProblem = true;
      } else if (message) {
        toast.success(message.text);
      }
    }

    // Keep problem query params so the inline banner stays on the page.
    if (keepProblem) return;

    const next = new URLSearchParams(params.toString());
    for (const flashKey of FLASH_KEYS) next.delete(flashKey);
    const query = next.toString();
    const hash = window.location.hash;
    router.replace(`${pathname}${query ? `?${query}` : ""}${hash}`, { scroll: false });
  }, [params, pathname, router]);

  return null;
}

"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useOptionalPageChrome } from "./page-chrome";

/** Scroll region that lifts the in-page heading into the shell header. */
export function PageBody({ children }: { children: ReactNode }) {
  const chrome = useOptionalPageChrome();
  const setObservedTitle = chrome?.setObservedTitle;
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !setObservedTitle) return;

    const syncTitle = () => {
      const heading = root.querySelector("h1");
      const text = heading?.textContent?.replace(/\s+/g, " ").trim() ?? "";
      setObservedTitle(text || null);
    };

    syncTitle();
    const observer = new MutationObserver(syncTitle);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      setObservedTitle(null);
    };
  }, [setObservedTitle]);

  return (
    <div ref={ref} data-page-body="" className="contents">
      {children}
    </div>
  );
}

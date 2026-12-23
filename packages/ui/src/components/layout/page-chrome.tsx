"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Crumb } from "../breadcrumb";

export type PageChrome = {
  title: string;
  breadcrumbs: Crumb[];
};

type PageChromeContextValue = {
  chrome: PageChrome;
  setChrome: (next: PageChrome | null) => void;
  setObservedTitle: (title: string | null) => void;
};

const PageChromeContext = createContext<PageChromeContextValue | null>(null);

export function PageChromeProvider({
  fallback,
  children,
}: {
  fallback: PageChrome;
  children: ReactNode;
}) {
  const [override, setOverride] = useState<PageChrome | null>(null);
  const [observedTitle, setObservedTitleState] = useState<string | null>(null);

  const setChrome = useCallback((next: PageChrome | null) => {
    setOverride(next);
  }, []);

  const setObservedTitle = useCallback((title: string | null) => {
    setObservedTitleState((current) => (current === title ? current : title));
  }, []);

  const chrome = useMemo<PageChrome>(() => {
    const title = observedTitle || override?.title || fallback.title;
    const breadcrumbs = override?.breadcrumbs?.length ? override.breadcrumbs : fallback.breadcrumbs;
    return { title, breadcrumbs };
  }, [fallback.breadcrumbs, fallback.title, observedTitle, override]);

  const value = useMemo(
    () => ({ chrome, setChrome, setObservedTitle }),
    [chrome, setChrome, setObservedTitle],
  );

  return <PageChromeContext.Provider value={value}>{children}</PageChromeContext.Provider>;
}

export function usePageChrome() {
  const value = useContext(PageChromeContext);
  if (!value) throw new Error("usePageChrome must be used inside PageChromeProvider.");
  return value;
}

export function useOptionalPageChrome() {
  return useContext(PageChromeContext);
}

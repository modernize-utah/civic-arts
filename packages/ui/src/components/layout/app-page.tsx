"use client";

import { useEffect, type ReactNode } from "react";
import type { Crumb } from "../breadcrumb";
import { useOptionalPageChrome } from "./page-chrome";

/** Fills the signed-in page header with this page's title and breadcrumbs. */
export function AppPage({
  title,
  breadcrumbs,
  children,
}: {
  title: string;
  breadcrumbs?: Crumb[];
  children: ReactNode;
}) {
  const chrome = useOptionalPageChrome();
  const setChrome = chrome?.setChrome;
  const trailKey = (breadcrumbs ?? []).map((crumb) => `${crumb.href ?? ""}:${crumb.label}`).join("|");

  useEffect(() => {
    if (!setChrome) return;
    setChrome({ title, breadcrumbs: breadcrumbs ?? [] });
    return () => setChrome(null);
  }, [breadcrumbs, setChrome, title, trailKey]);

  return children;
}

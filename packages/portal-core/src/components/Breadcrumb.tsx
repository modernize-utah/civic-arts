"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Breadcrumbs, useOptionalPageChrome, type Crumb } from "@mc/ui";

// The last item is the current page. The host app name is the first crumb.
export function Breadcrumb({
  items,
  home = { href: "/", label: "Portal" },
}: {
  items: Crumb[];
  home?: Crumb;
}) {
  const chrome = useOptionalPageChrome();
  const setChrome = chrome?.setChrome;
  const trail = [home, ...items];
  const title = items[items.length - 1]?.label;
  const trailKey = trail.map((crumb) => `${crumb.href ?? ""}:${crumb.label}`).join("|");

  useEffect(() => {
    if (!setChrome || !title) return;
    setChrome({ title, breadcrumbs: trail });
    return () => setChrome(null);
  }, [setChrome, title, trailKey]);

  if (chrome) return null;

  return (
    <Breadcrumbs
      items={trail}
      renderLink={({ href, className, children }) => (
        <Link href={href} className={className}>
          {children}
        </Link>
      )}
    />
  );
}

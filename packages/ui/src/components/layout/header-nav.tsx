"use client";

import { Menu } from "lucide-react";
import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "../breadcrumb";
import { cn } from "../../cn";
import { useOptionalPageChrome } from "./page-chrome";
import type { NavLinkRender } from "./types";

export function HeaderNav({
  title,
  breadcrumbs,
  children,
  start,
  menuExpanded = false,
  menuControls,
  menuLabel = "Open menu",
  closeLabel = "Close menu",
  onMenuClick,
  renderLink,
  className,
}: {
  title?: ReactNode;
  breadcrumbs?: Crumb[];
  children?: ReactNode;
  start?: ReactNode;
  menuExpanded?: boolean;
  menuControls?: string;
  menuLabel?: string;
  closeLabel?: string;
  onMenuClick?: () => void;
  renderLink?: NavLinkRender;
  className?: string;
}) {
  const chrome = useOptionalPageChrome();
  const heading = title ?? chrome?.chrome.title;
  const crumbs = breadcrumbs ?? chrome?.chrome.breadcrumbs ?? [];

  return (
    <header
      data-page-header=""
      className={cn(
        "z-20 flex shrink-0 items-start gap-2 border-b border-border bg-header px-3 py-3 shadow-[0_1px_0_rgb(32_40_72/0.04)] sm:items-center sm:px-4 md:px-6 print:hidden",
        className,
      )}
    >
      {onMenuClick ? (
        <button
          type="button"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:hidden"
          aria-expanded={menuExpanded}
          aria-controls={menuControls}
          aria-label={menuExpanded ? closeLabel : menuLabel}
          onClick={onMenuClick}
        >
          <Menu className="size-5" aria-hidden />
        </button>
      ) : null}
      {start ? <div className="min-w-0 shrink">{start}</div> : null}
      <div className="min-w-0 flex-1">
        {heading ? (
          <h1 className="truncate font-heading text-lg leading-tight font-bold tracking-tight text-foreground sm:text-xl">
            {heading}
          </h1>
        ) : (
          <div className="h-7" />
        )}
        {crumbs.length > 0 ? (
          <Breadcrumbs
            className="mt-1"
            items={crumbs}
            renderLink={
              renderLink
                ? ({ href, className: linkClass, children: label }) =>
                    renderLink({ href, className: linkClass, children: label })
                : undefined
            }
          />
        ) : null}
      </div>
      {children ? <div className="ml-auto flex shrink-0 items-center gap-1 self-center sm:gap-2">{children}</div> : null}
    </header>
  );
}

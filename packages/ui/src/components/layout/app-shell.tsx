"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "../../cn";
import { AppBanner } from "./app-banner";
import { AppFooter } from "./app-footer";
import { HeaderNav } from "./header-nav";
import { MainContent } from "./main-content";
import { SideNav } from "./side-nav";
import { SkipLink } from "./skip-link";
import type { NavLinkRender, SideNavEntry } from "./types";

export function AppShell({
  brand,
  mark,
  items,
  title,
  actions,
  banner,
  bannerTone = "info",
  footer,
  sideFooter,
  navLabel = "Main",
  wide = false,
  scroll = true,
  contentClassName,
  renderLink,
  skipLink = true,
  fill = false,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  children,
  className,
}: {
  brand?: ReactNode;
  mark?: ReactNode;
  items: SideNavEntry[];
  title?: ReactNode;
  actions?: ReactNode;
  banner?: ReactNode;
  bannerTone?: "info" | "alert";
  footer?: ReactNode;
  sideFooter?: ReactNode;
  navLabel?: string;
  wide?: boolean;
  scroll?: boolean;
  contentClassName?: string;
  renderLink?: NavLinkRender;
  skipLink?: boolean;
  /** Fill the parent instead of the viewport. Use under a band or other chrome. */
  fill?: boolean;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [collapsedState, setCollapsedState] = useState(defaultCollapsed);
  const collapsed = collapsedProp ?? collapsedState;
  const navId = `nav-${useId().replace(/:/g, "")}`;

  function setCollapsed(next: boolean) {
    if (collapsedProp === undefined) setCollapsedState(next);
    onCollapsedChange?.(next);
  }

  return (
    <div className={cn("flex min-h-0 bg-background text-foreground", fill ? "h-full" : "h-svh", className)}>
      {skipLink ? <SkipLink /> : null}
      <SideNav
        id={navId}
        label={navLabel}
        brand={brand}
        mark={mark}
        items={items}
        footer={sideFooter}
        collapsed={collapsed}
        onCollapsedChange={onCollapsedChange || collapsedProp === undefined ? setCollapsed : undefined}
        open={open}
        onOpenChange={setOpen}
        renderLink={renderLink}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <HeaderNav title={title} menuExpanded={open} menuControls={navId} onMenuClick={() => setOpen((value) => !value)}>
          {actions}
        </HeaderNav>
        {banner ? <AppBanner tone={bannerTone}>{banner}</AppBanner> : null}
        <MainContent wide={wide} scroll={scroll} className={contentClassName}>
          {children}
          {footer ? <AppFooter>{footer}</AppFooter> : null}
        </MainContent>
      </div>
    </div>
  );
}

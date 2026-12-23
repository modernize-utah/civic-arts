"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "../../cn";
import type { Crumb } from "../breadcrumb";
import { AppBanner } from "./app-banner";
import { PageFrameFooter } from "./app-footer";
import { AppSwitcher, type AppChoice } from "./app-switcher";
import { HeaderNav } from "./header-nav";
import { MainContent } from "./main-content";
import { PageChromeProvider, type PageChrome } from "./page-chrome";
import { SideNav } from "./side-nav";
import { SkipLink } from "./skip-link";
import type { NavLinkRender, SideNavEntry } from "./types";

export function AppShell({
  brand,
  mark,
  items,
  title,
  breadcrumbs,
  page,
  apps,
  actions,
  banner,
  bannerTone = "info",
  footer,
  frameFooter,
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
  breadcrumbs?: Crumb[];
  page?: PageChrome;
  apps?: AppChoice[];
  actions?: ReactNode;
  banner?: ReactNode;
  bannerTone?: "info" | "alert";
  footer?: ReactNode;
  frameFooter?: {
    copyright: string;
    parentWebsiteLink?: string | null;
    parentWebsiteLabel?: string;
    helpHref?: string;
    onHelp?: () => void;
    onComment?: () => void;
    commentHref?: string;
  };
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
  const fallback: PageChrome = page ?? {
    title: typeof title === "string" ? title : "",
    breadcrumbs: breadcrumbs ?? [],
  };

  function setCollapsed(next: boolean) {
    if (collapsedProp === undefined) setCollapsedState(next);
    onCollapsedChange?.(next);
  }

  return (
    <PageChromeProvider fallback={fallback}>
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
          <HeaderNav
            title={title}
            breadcrumbs={breadcrumbs}
            menuExpanded={open}
            menuControls={navId}
            onMenuClick={() => setOpen((value) => !value)}
            renderLink={renderLink}
          >
            {apps?.length ? <AppSwitcher apps={apps} renderLink={renderLink} /> : null}
            {actions}
          </HeaderNav>
          {banner ? <AppBanner tone={bannerTone}>{banner}</AppBanner> : null}
          <MainContent wide={wide} scroll={scroll} className={contentClassName}>
            {children}
          </MainContent>
          {frameFooter ? (
            <PageFrameFooter {...frameFooter} />
          ) : footer ? (
            <PageFrameFooter copyright={typeof footer === "string" ? footer : ""} />
          ) : null}
        </div>
      </div>
    </PageChromeProvider>
  );
}

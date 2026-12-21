"use client";

import {
  BarChart3Icon,
  BookOpenIcon,
  Building2Icon,
  Code2Icon,
  HandHeartIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  MessageSquarePlusIcon,
  SettingsIcon,
  TimerIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppShell as Shell, GradientBand, type NavLinkProps, type SideNavEntry } from "@mc/ui";
import { PageLoader } from "@/components/skeletons";
import { FeedbackButton } from "@/components/shell/feedback-button";
import { OrgFavicon } from "@/components/shell/org-favicon";
import { OrgSwitcher } from "@/components/shell/org-switcher";
import { TimerChip } from "@/components/shell/timer-chip";
import { UserMenu } from "@/components/shell/user-menu";
import { adminTenantHref } from "@/lib/admin-origin";
import { brandCss } from "@/lib/brand";
import { orgMarkIcon } from "@/lib/favicon";
import type { Tenant } from "@/lib/types";

const SIDEBAR_COOKIE = "sidebar_state";
const SIDEBAR_MAX_AGE = 60 * 60 * 24 * 7;

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  admin?: boolean;
  coordinator?: boolean;
  superAdmin?: boolean;
  reports?: boolean;
};

const sections: { id: string; label: string; pin?: "end"; links: NavItem[] }[] = [
  {
    id: "workspace",
    label: "Workspace",
    links: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
      { href: "/log", label: "Log time", icon: TimerIcon },
      { href: "/entries", label: "Entries", icon: ListChecksIcon },
      { href: "/reports", label: "Reports", icon: BarChart3Icon, reports: true },
    ],
  },
  {
    id: "manage",
    label: "Manage",
    links: [
      { href: "/needs", label: "Needs", icon: HandHeartIcon, admin: true, coordinator: true },
      { href: "/people", label: "People", icon: UsersIcon, admin: true, coordinator: true },
      { href: "/settings", label: "Settings", icon: SettingsIcon, admin: true, coordinator: true },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    pin: "end",
    links: [
      { href: "/about-prototype", label: "Guide", icon: BookOpenIcon, admin: true },
      { href: "/developer", label: "Developer", icon: Code2Icon, admin: true },
      { href: "/feedback", label: "Feedback", icon: MessageSquarePlusIcon, superAdmin: true },
    ],
  },
];

function renderLink({ href, className, children, ...props }: NavLinkProps) {
  if (href.startsWith("http")) {
    return (
      <a href={href} className={className} {...props}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} {...props}>
      {children}
    </Link>
  );
}

function isDesigner(pathname: string) {
  return (
    pathname === "/reports/new" ||
    pathname === "/dashboard/design" ||
    /^\/reports\/[^/]+\/design$/.test(pathname) ||
    /^\/reports\/templates\/[^/]+\/design$/.test(pathname)
  );
}

export function AppShell({
  tenant,
  isAdmin,
  isCoordinator = false,
  isSuperAdmin,
  showReports,
  sidebarOpen,
  children,
}: {
  tenant: Tenant | null;
  isAdmin: boolean;
  isCoordinator?: boolean;
  isSuperAdmin: boolean;
  showReports: boolean;
  sidebarOpen: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const wide = isDesigner(pathname);
  const locked = !wide && (pathname === "/log" || pathname.startsWith("/log/"));
  const css = brandCss(tenant?.theme ?? null);
  const icon = tenant ? (orgMarkIcon(tenant.markUrl)?.url ?? null) : null;
  const items: SideNavEntry[] = sections
    .map((section) => ({
      ...section,
      links: section.links.filter(
        (link) =>
          (!link.admin || isAdmin || (link.coordinator && isCoordinator)) &&
          (!link.superAdmin || isSuperAdmin) &&
          (!link.reports || showReports),
      ),
    }))
    .filter((section) => section.links.length > 0)
    .map((section) => ({
      id: section.id,
      label: section.label,
      pin: section.pin,
      collapsible: false as const,
      items: [
        ...section.links.map((link) => ({
          id: link.href,
          href: link.href,
          label: link.label,
          current: pathname === link.href || pathname.startsWith(`${link.href}/`),
          icon: <link.icon className="size-5" aria-hidden />,
        })),
        ...(section.id === "manage" && isAdmin
          ? [
              {
                id: "admin",
                href: tenant ? adminTenantHref(tenant.id) : adminTenantHref().replace(/\/new$/, ""),
                label: "Admin",
                current: false,
                icon: <Building2Icon className="size-5" aria-hidden />,
              },
            ]
          : []),
      ],
    }));

  // Wide/locked views opt out of the shared 1140px MainContent frame.
  const frame = wide || locked ? "max-w-none gap-4 overflow-hidden p-4 sm:p-6" : undefined;

  return (
    <>
      {css ? <style>{css}</style> : null}
      <OrgFavicon href={icon} />
      <div className="flex h-svh min-h-0 flex-col bg-background">
        <GradientBand />
        <Shell
          fill
          navLabel="Main"
          brand={<OrgSwitcher />}
          items={items}
          actions={
            <>
              <TimerChip />
              <FeedbackButton />
              <UserMenu />
            </>
          }
          defaultCollapsed={!sidebarOpen}
          onCollapsedChange={(collapsed) => {
            document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? "false" : "true"}; path=/; max-age=${SIDEBAR_MAX_AGE}`;
          }}
          renderLink={renderLink}
          wide={wide}
          scroll={!wide && !locked}
          contentClassName={frame}
        >
          {children}
        </Shell>
      </div>
    </>
  );
}

export function ShellSkeleton() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-muted/40">
      <PageLoader className="min-h-svh" />
    </div>
  );
}

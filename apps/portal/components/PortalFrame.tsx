"use client";

import {
  AppShell,
  FlameBadge,
  GradientBand,
  TenantBrand,
  UserMenu,
  UserMenuSignOut,
  type AppChoice,
  type NavLinkProps,
  type SideNavEntry,
  type TenantChoice,
} from "@mc/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  BarChart3, CalendarCheck, CalendarDays, CircleHelp, ClipboardCheck,
  ClipboardList, Clock, FileText, Gauge, Gavel, HandCoins, History, Home, Landmark, LayoutDashboard, ListChecks,
  MessageSquare, Receipt, Scale,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/app/(public)/sign-in/actions";
import { selectTenantAction } from "@/app/(portal)/select-tenant";
import { Wordmark } from "@mc/portal-core/components/Wordmark";
import { START_COMMENT_EVENT } from "@/components/CommentTool";
import { HelpModal } from "@/components/HelpModal";
import { attentionText, countText, feedbackLabel, totalCount, type FeedbackCounts } from "@/lib/feedback-count";
import { isCurrent, isGroup, navItems, SIDEBAR_COOKIE, type NavItem } from "@/lib/nav";
import { adminPath, timetrackPath } from "@/lib/origins";
import { portalPageChrome } from "@/lib/page-chrome";
import { DRAFT_PREFIX } from "@mc/portal-core/reporting/reporting-format";
import { ViewAsBanner } from "./ViewAsBanner";

const ICONS: Record<string, LucideIcon> = {
  "/": Home, "/reporting": ClipboardList,
  "/budgets": HandCoins, "/volunteers": Clock, "/checkins": CalendarCheck, "/annual": FileText, "/review": ClipboardCheck, "/board": Scale, "/summary": BarChart3,
  "/metrics": Gauge, "/onboarding": ListChecks, "/feedback": MessageSquare, "/help": CircleHelp, "/releases": History,
  "/meetings": Gavel, "/calendar": CalendarDays, "/finance-forms": Receipt,
};

function clearReportDrafts() {
  try {
    for (const key of Object.keys(window.localStorage)) if (key.startsWith(DRAFT_PREFIX)) window.localStorage.removeItem(key);
  } catch {
    // Storage blocked: nothing was kept.
  }
}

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

export function PortalFrame({
  wordmarkUrl,
  markUrl,
  tenants = [],
  selectedId = null,
  personName,
  personId,
  photoUrl,
  tenantName,
  parentWebsiteLink,
  initialCollapsed,
  feedbackCounts,
  viewing,
  showOnboarding = false,
  showAdmin = false,
  showReports = false,
  showFinance = false,
  showSummary = false,
  showCheckins = false,
  showAnnual = false,
  showStaffReview = false,
  showBoard = false,
  showMeetings = false,
  showCalendar = false,
  showFinanceForms = false,
  showTimetrack = true,
  children,
}: {
  wordmarkUrl?: string | null;
  markUrl?: string | null;
  tenants?: TenantChoice[];
  selectedId?: string | null;
  personName: string;
  personId: string;
  photoUrl?: string | null;
  tenantName?: string;
  parentWebsiteLink?: string | null;
  initialCollapsed: boolean;
  feedbackCounts: FeedbackCounts;
  viewing: { mode: "role" | "person"; label: string; writable: boolean; expires_at: string } | null;
  showOnboarding?: boolean;
  showAdmin?: boolean;
  showReports?: boolean;
  showFinance?: boolean;
  showSummary?: boolean;
  showCheckins?: boolean;
  showAnnual?: boolean;
  showStaffReview?: boolean;
  showBoard?: boolean;
  showMeetings?: boolean;
  showCalendar?: boolean;
  showFinanceForms?: boolean;
  showTimetrack?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const autoCollapsed = useSyncExternalStore(
    () => () => {},
    () =>
      !document.cookie.includes(`${SIDEBAR_COOKIE}=`) &&
      window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches
        ? true
        : initialCollapsed,
    () => initialCollapsed,
  );
  const [override, setOverride] = useState<boolean | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  useEffect(() => {
    setHelpOpen(false);
  }, [pathname]);
  const collapsed = override ?? autoCollapsed;
  const pathOf = (href: string) => (href.startsWith("http") ? new URL(href).pathname : href);
  const shows: Record<NonNullable<NavItem["onlyIf"]>, boolean> = {
    onboarding: showOnboarding, admin: showAdmin, reports: showReports, finance: showFinance, finance_forms: showFinanceForms,
    summary: showSummary, checkins: showCheckins, annual: showAnnual, staff_review: showStaffReview, board: showBoard,
    meetings: showMeetings, calendar: showCalendar,
  };
  const firstName = personName.split(" ")[0] || personName;
  const homeTitle = viewing?.mode === "role" ? `Welcome, ${viewing.label}` : `Welcome, ${firstName}`;
  const apps: AppChoice[] = [
    { id: "portal", label: "Portal", href: "/", current: true },
    ...(showTimetrack ? [{ id: "timetrack", label: "Time Track", href: timetrackPath("/dashboard") }] : []),
    ...(showAdmin ? [{ id: "admin", label: "Admin", href: adminPath("/") }] : []),
    ...(showAdmin ? [{ id: "tenants", label: "Tenants", href: adminPath("/tenants") }] : []),
  ];

  function changeCollapsed(next: boolean) {
    setOverride(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
  }

  const allowed = (item: NavItem) => (item.onlyIf ? shows[item.onlyIf] : true);
  const toItem = (item: NavItem) => {
    const itemPath = pathOf(item.href);
    const current = item.href.startsWith("http") ? false : isCurrent(pathname, itemPath);
    const Icon = item.label === "Admin" ? LayoutDashboard : ICONS[itemPath] ?? FileText;
    const count = item.href === "/feedback" ? totalCount(feedbackCounts) : 0;
    return {
      id: item.href,
      href: item.href,
      label: item.label,
      name: count > 0 ? feedbackLabel(feedbackCounts) : undefined,
      current,
      icon: <Icon className="size-5" aria-hidden />,
      badge: count > 0 ? (
        <span title={attentionText(feedbackCounts)} className="rounded-full bg-gold px-1.5 text-xs font-bold text-brand">
          {countText(count)}
        </span>
      ) : undefined,
    };
  };

  const items: SideNavEntry[] = navItems.flatMap((entry): SideNavEntry[] => {
    if (!isGroup(entry)) return allowed(entry) ? [toItem(entry)] : [];
    const groupItems = entry.items.filter(allowed).map(toItem);
    return groupItems.length > 0 ? [{ id: entry.id, label: entry.label, icon: <Landmark className="size-5" aria-hidden />, items: groupItems }] : [];
  });

  return (
    <div className="flex h-svh min-h-0 flex-col bg-background">
      <GradientBand />
      <AppShell
        fill
        skipLink={false}
        navLabel="Main"
        collapsed={collapsed}
        onCollapsedChange={changeCollapsed}
        renderLink={renderLink}
        page={portalPageChrome(pathname, homeTitle)}
        apps={apps}
        brand={
          tenants.length > 1 ? (
            <TenantBrand tenants={tenants} selectedId={selectedId} onSelect={selectTenantAction} />
          ) : (
            <Link href="/" className="inline-flex items-center text-sidebar-foreground no-underline">
              {wordmarkUrl ? <img src={wordmarkUrl} alt="" className="h-8 w-auto" /> : <Wordmark color="white" width={148} />}
            </Link>
          )
        }
        mark={
          tenants.length > 1 ? (
            <TenantBrand tenants={tenants} selectedId={selectedId} compact onSelect={selectTenantAction} />
          ) : (
            <Link href="/" aria-label="Home" className="inline-flex text-sidebar-foreground">
              {markUrl ? <img src={markUrl} alt="" className="size-8 rounded-md object-contain" /> : <FlameBadge />}
            </Link>
          )
        }
        items={items}
        banner={viewing ? <ViewAsBanner view={viewing} /> : undefined}
        bannerTone="alert"
        frameFooter={{
          copyright: tenantName || "Arts IS",
          parentWebsiteLink,
          onHelp: pathname.startsWith("/help") ? undefined : () => setHelpOpen(true),
          onComment: pathname.startsWith("/feedback")
            ? undefined
            : () => window.dispatchEvent(new Event(START_COMMENT_EVENT)),
        }}
        sideFooter={
          <UserMenu
            name={personName}
            imageUrl={photoUrl}
            profileHref={`/profiles/${personId}`}
            renderLink={renderLink}
            signOut={<UserMenuSignOut action={signOut} onSignOut={clearReportDrafts} />}
          />
        }
      >
        {children}
      </AppShell>
      <HelpModal open={helpOpen} onOpenChange={setHelpOpen} page={pathname} />
    </div>
  );
}

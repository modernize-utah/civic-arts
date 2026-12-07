"use client";

import { AppShell, Button, FlameBadge, type NavLinkProps, type SideNavEntry } from "@mc/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3, Building2, CalendarCheck, CalendarDays, CalendarRange, CircleHelp, CircleUserRound, ClipboardCheck,
  ClipboardList, Clock, Contact, FileText, Gauge, Gavel, HandCoins, History, Home, Landmark, ListChecks, LogOut,
  MapPin, MessageSquare, MessageSquarePlus, Plug, Receipt, Rocket, Scale, Shield, Upload, UserRound, Users,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/app/(public)/sign-in/actions";
import { Wordmark } from "@/components/Wordmark";
import { START_COMMENT_EVENT } from "@/components/CommentTool";
import { attentionText, countText, feedbackLabel, totalCount, type FeedbackCounts } from "@/lib/feedback-count";
import { isCurrent, isGroup, navItems, SIDEBAR_COOKIE, type NavItem } from "@/lib/nav";
import { adminPath } from "@/lib/origins";
import { DRAFT_PREFIX } from "@/lib/reporting/reporting-format";
import { Footer } from "./Footer";
import { ViewAsBanner } from "./ViewAsBanner";

const ICONS: Record<string, LucideIcon> = {
  "/": Home, "/organizations": Building2, "/people": Users, "/profiles": UserRound, "/contacts": Contact, "/reporting": ClipboardList,
  "/budgets": HandCoins, "/volunteers": Clock, "/checkins": CalendarCheck, "/annual": FileText, "/review": ClipboardCheck, "/board": Scale, "/summary": BarChart3,
  "/metrics": Gauge, "/onboarding": ListChecks, "/roles": Shield, "/imports": Upload, "/periods": CalendarRange,
  "/venues": MapPin, "/launch": Rocket, "/services": Plug, "/feedback": MessageSquare, "/help": CircleHelp, "/releases": History,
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
  return (
    <Link href={href} className={className} {...props}>
      {children}
    </Link>
  );
}

export function PortalFrame({
  wordmarkUrl,
  markUrl,
  personName,
  personId,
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
  children,
}: {
  wordmarkUrl?: string | null;
  markUrl?: string | null;
  personName: string;
  personId: string;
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
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const myProfile = adminPath(`/profiles/${personId}`);
  const pathOf = (href: string) => (href.startsWith("http") ? new URL(href).pathname : href);
  const shows: Record<NonNullable<NavItem["onlyIf"]>, boolean> = {
    onboarding: showOnboarding, admin: showAdmin, reports: showReports, finance: showFinance, finance_forms: showFinanceForms,
    summary: showSummary, checkins: showCheckins, annual: showAnnual, staff_review: showStaffReview, board: showBoard,
    meetings: showMeetings, calendar: showCalendar,
  };

  useEffect(() => {
    if (!document.cookie.includes(`${SIDEBAR_COOKIE}=`) && window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches) {
      setCollapsed(true);
    }
  }, []);

  function changeCollapsed(next: boolean) {
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
  }

  const allowed = (item: NavItem) => (item.onlyIf ? shows[item.onlyIf] : true);
  const toItem = (item: NavItem) => {
    const itemPath = pathOf(item.href);
    const current = isCurrent(pathname, itemPath) && !(itemPath === "/profiles" && isCurrent(pathname, pathOf(myProfile)));
    const Icon = item.href === myProfile ? CircleUserRound : ICONS[itemPath] ?? FileText;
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
    if (!isGroup(entry)) {
      const links = allowed(entry) ? [toItem(entry)] : [];
      if (pathOf(entry.href) === "/profiles") links.push(toItem({ href: myProfile, label: "My profile" }));
      return links;
    }
    const groupItems = entry.items.filter(allowed).map(toItem);
    return groupItems.length > 0 ? [{ id: entry.id, label: entry.label, icon: <Landmark className="size-5" aria-hidden />, items: groupItems }] : [];
  });

  return (
    <AppShell
      skipLink={false}
      navLabel="Main"
      collapsed={collapsed}
      onCollapsedChange={changeCollapsed}
      renderLink={renderLink}
      brand={
        <Link href="/" className="inline-flex items-center text-sidebar-foreground no-underline">
          {wordmarkUrl ? <img src={wordmarkUrl} alt="" className="h-8 w-auto" /> : <Wordmark color="white" width={148} />}
        </Link>
      }
      mark={
        <Link href="/" aria-label="Home" className="inline-flex text-sidebar-foreground">
          {markUrl ? <img src={markUrl} alt="" className="size-8 rounded-md object-contain" /> : <FlameBadge />}
        </Link>
      }
      items={items}
      banner={viewing ? <ViewAsBanner view={viewing} /> : undefined}
      bannerTone="alert"
      footer={<Footer band={false} landmark={false} />}
      sideFooter={
        <div className="grid gap-2">
          <p className="truncate text-sm group-data-[collapsed=true]/nav:md:sr-only">Signed in as {personName}</p>
          <form action={signOut} onSubmit={clearReportDrafts}>
            <Button type="submit" variant="gold" className="w-full group-data-[collapsed=true]/nav:md:size-11 group-data-[collapsed=true]/nav:md:px-0" aria-label="Sign out">
              <LogOut className="size-4" aria-hidden />
              <span className="group-data-[collapsed=true]/nav:md:sr-only">Sign out</span>
            </Button>
          </form>
          <Button
            type="button"
            variant="gold"
            className="w-full group-data-[collapsed=true]/nav:md:size-11 group-data-[collapsed=true]/nav:md:px-0"
            aria-label="Comment on this page"
            onClick={() => window.dispatchEvent(new Event(START_COMMENT_EVENT))}
          >
            <MessageSquarePlus className="size-4" aria-hidden />
            <span className="group-data-[collapsed=true]/nav:md:sr-only">Comment on this page</span>
          </Button>
          <div className="grid gap-2 text-sm group-data-[collapsed=true]/nav:md:hidden">
            {!pathname.startsWith("/feedback") ? (
              <Link href={`/feedback?from=${encodeURIComponent(pathname)}`} className="text-sidebar-foreground underline-offset-2 hover:underline">
                Send feedback about this page
              </Link>
            ) : null}
            {!pathname.startsWith("/help") ? (
              <Link href={`/help/for?page=${encodeURIComponent(pathname)}`} className="text-sidebar-foreground underline-offset-2 hover:underline">
                Help for this page
              </Link>
            ) : null}
            <a href="https://wjarts.org" className="text-sidebar-foreground underline-offset-2 hover:underline">
              Back to wjarts.org
            </a>
          </div>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}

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
import { Building2, Contact, MapPin, Palette, Plug, Rocket, Shield, Upload, UserRound, Users, Eye, CalendarRange, LayoutDashboard, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/(public)/sign-in/actions";
import { selectTenantAction } from "@/app/(admin)/select-tenant";
import { Wordmark } from "@mc/portal-core/components/Wordmark";
import { isCurrent, isGroup, navItems, type NavItem } from "@/lib/nav";
import { portalPath, timetrackPath } from "@/lib/origins";
import { adminPageChrome } from "@/lib/page-chrome";

const ICONS: Record<string, LucideIcon> = {
  "/tenants": Palette,
  "/organizations": Building2,
  "/people": Users,
  "/profiles": UserRound,
  "/contacts": Contact,
  "/roles": Shield,
  "/imports": Upload,
  "/services": Plug,
  "/periods": CalendarRange,
  "/venues": MapPin,
  "/launch": Rocket,
  "/view-as": Eye,
  "/": LayoutDashboard,
};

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

function toItem(item: NavItem, pathname: string) {
  const path = item.href.startsWith("http") ? new URL(item.href).pathname : item.href;
  const Icon = ICONS[path] ?? Building2;
  return {
    id: item.href,
    href: item.href,
    label: item.label,
    current: item.href.startsWith("http") ? false : isCurrent(pathname, item.href) || (item.href === "/tenants" && pathname.startsWith("/tenants")),
    icon: <Icon className="size-5" aria-hidden />,
  };
}

export function AdminFrame({
  personName,
  personId,
  photoUrl,
  wordmarkUrl,
  markUrl,
  tenants = [],
  selectedId = null,
  tenantName,
  parentWebsiteLink,
  currentApp = "admin",
  children,
}: {
  personName: string;
  personId?: string;
  photoUrl?: string | null;
  wordmarkUrl?: string | null;
  markUrl?: string | null;
  tenants?: TenantChoice[];
  selectedId?: string | null;
  tenantName?: string;
  parentWebsiteLink?: string | null;
  currentApp?: "admin" | "tenants";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const items: SideNavEntry[] = navItems.map((entry) => {
    if (!isGroup(entry)) return toItem(entry, pathname);
    const Icon = entry.id === "directory" ? Users : Rocket;
    return {
      id: entry.id,
      label: entry.label,
      icon: <Icon className="size-5" aria-hidden />,
      items: entry.items.map((item) => toItem(item, pathname)),
    };
  });
  const apps: AppChoice[] = [
    { id: "portal", label: "Portal", href: portalPath("/") },
    { id: "timetrack", label: "Time Track", href: timetrackPath("/dashboard") },
    { id: "admin", label: "Admin", href: "/", current: currentApp === "admin" },
    { id: "tenants", label: "Tenants", href: "/tenants", current: currentApp === "tenants" },
  ];

  return (
    <div className="flex h-svh min-h-0 flex-col bg-background">
      <GradientBand />
      <AppShell
        fill
        skipLink={false}
        navLabel="Admin"
        renderLink={renderLink}
        items={items}
        page={adminPageChrome(pathname)}
        apps={apps}
        brand={
          tenants.length > 1 ? (
            <TenantBrand tenants={tenants} selectedId={selectedId} onSelect={selectTenantAction} />
          ) : wordmarkUrl ? (
            <img src={wordmarkUrl} alt="" className="h-8 w-auto" />
          ) : (
            <Wordmark color="white" width={148} />
          )
        }
        mark={
          tenants.length > 1 ? (
            <TenantBrand tenants={tenants} selectedId={selectedId} compact onSelect={selectTenantAction} />
          ) : markUrl ? (
            <img src={markUrl} alt="" className="size-8 object-contain" />
          ) : (
            <FlameBadge />
          )
        }
        frameFooter={{
          copyright: tenantName || "Arts IS",
          parentWebsiteLink,
          helpHref: portalPath("/help"),
          commentHref: portalPath("/feedback"),
        }}
        sideFooter={
          <UserMenu
            name={personName}
            imageUrl={photoUrl}
            profileHref={personId ? portalPath(`/profiles/${personId}`) : portalPath("/")}
            renderLink={renderLink}
            signOut={<UserMenuSignOut action={signOut} />}
          />
        }
      >
        {children}
      </AppShell>
    </div>
  );
}

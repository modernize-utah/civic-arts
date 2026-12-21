"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Breadcrumbs, type Crumb } from "@mc/ui";
import { cn } from "cn";
import { ReportSwitcher } from "@/app/(workspace)/reports/report-switcher";
import { useWorkspace } from "@/hooks/use-workspace";
import { isReportViewerPath } from "@/lib/report-slug";
import { viewTitle } from "@/lib/view-title";

export function PageHeader({
  title: titleOverride,
  crumbs,
  description,
  actions,
  className,
  inline = false,
}: {
  /** Replaces the section title taken from the address, for detail pages. */
  title?: React.ReactNode;
  /** The trail above the title; the last item is this page. Time Track is added first. */
  crumbs?: Crumb[];
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  /** Keep the title and actions on one row, including narrow screens. */
  inline?: boolean;
}) {
  const pathname = usePathname();
  const { viewer, tenant } = useWorkspace();
  const title = viewTitle(pathname ?? "", viewer.name, tenant?.name);
  const showSwitcher = isReportViewerPath(pathname ?? "");

  return (
    <div
      className={cn(
        inline
          ? "flex flex-row items-center justify-between gap-3"
          : "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className={cn("min-w-0", inline && "flex-1")}>
        {crumbs?.length ? (
          <Breadcrumbs
            className="mb-2"
            items={[{ href: "/dashboard", label: "Time Track" }, ...crumbs]}
            renderLink={({ href, className, children }) => (
              <Link href={href} className={className}>
                {children}
              </Link>
            )}
          />
        ) : null}
        <h1 className="mb-0 flex min-w-0 items-center truncate font-heading text-h1-sm font-bold tracking-tight md:text-h1">
          {titleOverride ?? (showSwitcher ? <ReportSwitcher /> : title)}
        </h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground lg:mt-0">{description}</p> : null}
      </div>
      {actions ? <div className={cn("flex flex-wrap items-center gap-2", inline && "shrink-0")}>{actions}</div> : null}
    </div>
  );
}

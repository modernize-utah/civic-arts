import Link from "next/link";
import { Fragment } from "react";
import { Breadcrumb as Crumbs, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@mc/ui";

type Crumb = { href?: string; label: string };

const linkClass = "text-muted-foreground underline-offset-2 hover:underline";

// The last item is the current page. The product name is the first crumb.
export function Breadcrumb({ items }: { items: Crumb[] }) {
  const all: Crumb[] = [{ href: "/", label: "Portal" }, ...items];
  return (
    <Crumbs>
      <BreadcrumbList>
        {all.map((crumb, index) => {
          const last = index === all.length - 1;
          return (
            <Fragment key={`${crumb.label}-${index}`}>
              <BreadcrumbItem>
                {last ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : crumb.href ? (
                  <Link href={crumb.href} className={linkClass}>
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={linkClass}>{crumb.label}</span>
                )}
              </BreadcrumbItem>
              {last ? null : <BreadcrumbSeparator />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Crumbs>
  );
}

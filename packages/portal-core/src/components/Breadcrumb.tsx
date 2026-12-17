import Link from "next/link";
import { Breadcrumbs, type Crumb } from "@mc/ui";

// The last item is the current page. The product name is the first crumb.
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <Breadcrumbs
      items={[{ href: "/", label: "Portal" }, ...items]}
      renderLink={({ href, className, children }) => (
        <Link href={href} className={className}>
          {children}
        </Link>
      )}
    />
  );
}

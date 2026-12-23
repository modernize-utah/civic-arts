import Link from "next/link";
import { Breadcrumbs, type Crumb } from "@mc/ui";

// The last item is the current page. The host app name is the first crumb.
export function Breadcrumb({
  items,
  home = { href: "/", label: "Portal" },
}: {
  items: Crumb[];
  home?: Crumb;
}) {
  return (
    <Breadcrumbs
      items={[home, ...items]}
      renderLink={({ href, className, children }) => (
        <Link href={href} className={className}>
          {children}
        </Link>
      )}
    />
  );
}

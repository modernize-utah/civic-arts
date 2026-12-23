import { Breadcrumb as SharedBreadcrumb } from "@mc/portal-core/components/Breadcrumb";
import type { Crumb } from "@mc/ui";

export function Breadcrumb({ items }: { items: Crumb[] }) {
  return <SharedBreadcrumb items={items} home={{ href: "/", label: "Admin" }} />;
}

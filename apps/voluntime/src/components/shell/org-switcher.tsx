"use client";

import { CheckIcon, ChevronDownIcon, PlusIcon } from "lucide-react";
import { useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { switchTenantAction } from "@/app/actions/tenants";
import { adminTenantHref } from "@/lib/admin-origin";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mc/ui";
import { useWorkspace } from "@/hooks/use-workspace";
import { brandAssetSrc, wordmarkSrc } from "@/lib/brand";
import type { Tenant } from "@/lib/types";
import { portalName } from "@/lib/portal";

export function OrgSwitcher() {
  const { tenants, tenant, isTenantHost, pinnedTenantName } = useWorkspace();
  const [pending, startTransition] = useTransition();
  const label = tenant?.name ?? pinnedTenantName ?? portalName();
  const many = !isTenantHost && tenants.length > 1;

  if (!many) {
    return (
      <Link href="/" className="flex min-w-0 items-center text-inherit no-underline hover:text-inherit">
        <OrgMark tenant={tenant} label={label} />
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={pending}
        aria-label={label}
        className="flex min-w-0 cursor-pointer items-center gap-2 text-left outline-hidden ring-sidebar-ring transition-opacity focus-visible:ring-2 disabled:opacity-50"
      >
        <OrgMark tenant={tenant} label={label} />
        <ChevronDownIcon className="size-3.5 shrink-0 text-sidebar-foreground/70" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Tenants</DropdownMenuLabel>
          {tenants.map((item) => (
            <DropdownMenuItem
              key={item.id}
              onClick={() => {
                if (item.id === tenant?.id) return;
                startTransition(async () => {
                  const result = await switchTenantAction(item.id);
                  if (!result.ok) toast.error(result.error);
                });
              }}
            >
              <OrgLogo tenant={item} />
              <span className="truncate">{item.name}</span>
              {item.id === tenant?.id ? <CheckIcon className="ml-auto" /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<a href={adminTenantHref()} />}>
          <PlusIcon />
          New tenant
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function OrgMark({ tenant, label }: { tenant: Tenant | null; label: string }) {
  const markUrl = brandAssetSrc("mark", tenant?.markUrl ?? null);
  const wordmarkUrl = wordmarkSrc(tenant, "dark");
  const src = wordmarkUrl || markUrl || "/brand/ca-logo.png";
  return <img src={src} alt={src.endsWith("ca-logo.png") ? portalName() : label} height={32} className="h-8 max-w-36 object-contain" />;
}

function OrgLogo({ tenant }: { tenant: Pick<Tenant, "markUrl"> | null }) {
  const src = brandAssetSrc("mark", tenant?.markUrl ?? null) || "/brand/ca-logo.png";
  return <img src={src} alt="" width={20} height={20} className="size-5 shrink-0 object-contain" />;
}

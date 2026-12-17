"use client";

import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useTransition } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";

export type TenantChoice = {
  id: string;
  name: string;
  mark: string | null;
  wordmark: string | null;
};

const civicLogo = "/brand/ca-logo.png";

export function TenantBrand({
  tenants,
  selectedId,
  compact = false,
  onSelect,
}: {
  tenants: TenantChoice[];
  selectedId: string | null;
  compact?: boolean;
  onSelect: (tenantId: string) => void | Promise<void>;
}) {
  const [pending, startTransition] = useTransition();
  const selected = tenants.find((tenant) => tenant.id === selectedId) ?? tenants[0];
  const src = compact ? selected?.mark || selected?.wordmark || civicLogo : selected?.wordmark || selected?.mark || civicLogo;
  const img = (
    <img
      src={src}
      alt={src === civicLogo ? "Arts IS" : (selected?.name ?? "Arts IS")}
      className={compact ? "size-8 object-contain" : "h-10 max-w-40 object-contain"}
    />
  );

  if (tenants.length < 2) return img;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={pending}
        aria-label={selected?.name ?? "Choose organization"}
        className="flex min-w-0 cursor-pointer items-center gap-1 text-sidebar-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:opacity-50"
      >
        {img}
        <ChevronDownIcon className="size-3.5 shrink-0" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        {tenants.map((tenant) => (
          <DropdownMenuItem
            key={tenant.id}
            onClick={() => {
              if (tenant.id === selected?.id) return;
              startTransition(() => {
                void onSelect(tenant.id);
              });
            }}
          >
            <img src={tenant.mark || tenant.wordmark || civicLogo} alt="" width={20} height={20} className="size-5 object-contain" />
            <span className="truncate">{tenant.name}</span>
            {tenant.id === selected?.id ? <CheckIcon className="ml-auto size-4" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

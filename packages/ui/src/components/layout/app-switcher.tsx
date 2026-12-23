"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import type { ReactElement } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu";
import type { NavLinkRender } from "./types";

export type AppChoice = {
  id: string;
  label: string;
  href: string;
  current?: boolean;
};

export function AppSwitcher({
  apps,
  renderLink,
}: {
  apps: AppChoice[];
  renderLink?: NavLinkRender;
}) {
  const current = apps.find((app) => app.current) ?? apps[0];
  if (!current) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex min-h-11 max-w-[9.5rem] items-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-semibold text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:max-w-none"
        aria-label={`Current app: ${current.label}. Switch app`}
      >
        <span className="truncate">{current.label}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        {apps.map((app) => {
          if (app.current) {
            return (
              <DropdownMenuItem key={app.id} disabled className="opacity-100">
                <span className="min-w-0 flex-1 truncate">{app.label}</span>
                <Check className="size-4" aria-hidden />
                <span className="sr-only">Current app</span>
              </DropdownMenuItem>
            );
          }
          const link = (
            renderLink
              ? renderLink({
                  href: app.href,
                  className: "no-underline",
                  children: app.label,
                })
              : (
                  <a href={app.href} className="no-underline">
                    {app.label}
                  </a>
                )
          ) as ReactElement;
          return <DropdownMenuItem key={app.id} render={link} />;
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

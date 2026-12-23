"use client";

import { LogOut, UserRound } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "../avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../dropdown-menu";
import type { NavLinkRender } from "./types";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter((word) => /^\p{L}/u.test(word));
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

export function UserMenu({
  name,
  imageUrl,
  profileHref,
  signOut,
  renderLink,
}: {
  name: string;
  imageUrl?: string | null;
  profileHref: string;
  signOut: ReactNode;
  renderLink?: NavLinkRender;
}) {
  const profileLabel = (
    <>
      <UserRound aria-hidden />
      Profile
    </>
  );
  const profile = (
    renderLink
      ? renderLink({
          href: profileHref,
          className: "no-underline",
          children: profileLabel,
        })
      : (
          <a href={profileHref} className="no-underline">
            {profileLabel}
          </a>
        )
  ) as ReactElement;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex size-11 items-center justify-center rounded-full outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        aria-label={`Account menu for ${name}`}
      >
        <Avatar className="size-9 after:border-sidebar-foreground/40">
          {imageUrl ? <AvatarImage src={imageUrl} alt="" /> : null}
          <AvatarFallback className="bg-gold text-xs font-bold text-brand">{initials(name)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="min-w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate text-sm font-medium text-foreground">{name}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={profile} />
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" className="p-0">
          {signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserMenuSignOut({
  action,
  onSignOut,
}: {
  action?: (formData: FormData) => void | Promise<void>;
  onSignOut?: () => void;
}) {
  const content = (
    <>
      <LogOut className="size-4" aria-hidden />
      Sign out
    </>
  );
  const className =
    "flex min-h-9 w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-sm text-destructive outline-hidden hover:bg-destructive/10 focus-visible:bg-destructive/10";
  if (action) {
    return (
      <form action={action} onSubmit={onSignOut} className="w-full">
        <button type="submit" className={className}>
          {content}
        </button>
      </form>
    );
  }
  return (
    <button type="button" className={className} onClick={onSignOut}>
      {content}
    </button>
  );
}

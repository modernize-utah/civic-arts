"use client";

import { CircleHelp, MessageSquare } from "lucide-react";
import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../tooltip";
import { cn } from "../../cn";

export function AppFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <footer className={cn("mt-auto border-t border-border pt-6 text-sm text-muted-foreground", className)}>{children}</footer>
  );
}

function FooterIcon({
  label,
  href,
  onClick,
}: {
  label: string;
  href?: string;
  onClick?: () => void;
}) {
  const className =
    "inline-flex size-11 items-center justify-center rounded-md text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";
  const icon = href ? (
    <a href={href} className={className} aria-label={label}>
      {label.startsWith("Help") ? <CircleHelp className="size-5" aria-hidden /> : <MessageSquare className="size-5" aria-hidden />}
    </a>
  ) : (
    <button type="button" className={className} aria-label={label} onClick={onClick}>
      {label.startsWith("Help") ? <CircleHelp className="size-5" aria-hidden /> : <MessageSquare className="size-5" aria-hidden />}
    </button>
  );

  return (
    <Tooltip>
      <TooltipTrigger render={icon} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function PageFrameFooter({
  copyright,
  parentWebsiteLink,
  parentWebsiteLabel,
  helpHref,
  onHelp,
  onComment,
  commentHref,
  className,
}: {
  copyright: string;
  parentWebsiteLink?: string | null;
  parentWebsiteLabel?: string;
  helpHref?: string;
  onHelp?: () => void;
  onComment?: () => void;
  commentHref?: string;
  className?: string;
}) {
  const year = new Date().getFullYear();
  const text = copyright.includes("©") ? copyright : `© ${year} ${copyright}`;
  const websiteLabel = parentWebsiteLabel ?? parentHost(parentWebsiteLink);

  return (
    <TooltipProvider>
      <footer
        data-page-footer=""
        className={cn(
          "z-20 flex shrink-0 items-center justify-between gap-3 border-t border-border bg-footer px-3 py-2 text-sm text-foreground shadow-[0_-1px_0_rgb(32_40_72/0.04)] sm:px-4 md:px-6 print:border-t",
          className,
        )}
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <p className="m-0 truncate text-muted-foreground">{text}</p>
          {parentWebsiteLink ? (
            <a
              href={parentWebsiteLink}
              className="truncate font-medium text-foreground underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              target="_blank"
              rel="noreferrer"
            >
              {websiteLabel}
            </a>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {helpHref || onHelp ? <FooterIcon label="Help on this page" href={helpHref} onClick={onHelp} /> : null}
          {commentHref || onComment ? (
            <FooterIcon label="Comment on this page" href={commentHref} onClick={onComment} />
          ) : null}
        </div>
      </footer>
    </TooltipProvider>
  );
}

function parentHost(link?: string | null) {
  if (!link) return "";
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return link;
  }
}

import { Menu } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../cn";

export function HeaderNav({
  title,
  children,
  start,
  menuExpanded = false,
  menuControls,
  menuLabel = "Open menu",
  closeLabel = "Close menu",
  onMenuClick,
  className,
}: {
  title?: ReactNode;
  children?: ReactNode;
  start?: ReactNode;
  menuExpanded?: boolean;
  menuControls?: string;
  menuLabel?: string;
  closeLabel?: string;
  onMenuClick?: () => void;
  className?: string;
}) {
  // With no title or actions the bar only holds the phone menu button, so it hides on wider screens.
  const empty = !title && !children && !start;
  return (
    <header className={cn("sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-card px-3 sm:px-4 md:px-6 print:hidden", empty && "md:hidden", className)}>
      {onMenuClick ? (
        <button
          type="button"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:hidden"
          aria-expanded={menuExpanded}
          aria-controls={menuControls}
          aria-label={menuExpanded ? closeLabel : menuLabel}
          onClick={onMenuClick}
        >
          <Menu className="size-5" aria-hidden />
        </button>
      ) : null}
      {start ? <div className="min-w-0 shrink">{start}</div> : null}
      {title ? <div className="min-w-0 flex-1 truncate font-heading text-lg font-semibold">{title}</div> : <div className="flex-1" />}
      {children ? <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">{children}</div> : null}
    </header>
  );
}

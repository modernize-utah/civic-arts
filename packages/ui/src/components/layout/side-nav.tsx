"use client";

import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "../../cn";
import { isSideNavGroup, type NavLinkRender, type SideNavEntry, type SideNavItem } from "./types";

const itemClass =
  "flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-sidebar-foreground no-underline outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring";

function NavAnchor({
  item,
  className,
  collapsed,
  renderLink,
  onNavigate,
}: {
  item: SideNavItem;
  className: string;
  collapsed: boolean;
  renderLink?: NavLinkRender;
  onNavigate?: () => void;
}) {
  const props = {
    href: item.href,
    className,
    "aria-current": item.current ? ("page" as const) : undefined,
    "aria-label": item.name ?? (collapsed ? item.label : undefined),
    onClick: onNavigate,
    children: (
      <>
        {item.icon ? <span className="inline-flex size-5 shrink-0 items-center justify-center">{item.icon}</span> : null}
        <span className={cn("min-w-0 flex-1 truncate", collapsed && "md:sr-only")}>{item.label}</span>
        {item.badge ? <span className={cn("shrink-0", collapsed && "md:sr-only")}>{item.badge}</span> : null}
      </>
    ),
  };
  if (renderLink) return renderLink(props);
  return <a {...props} />;
}

export function SideNav({
  id,
  label = "Main",
  brand,
  items,
  footer,
  collapsed = false,
  onCollapsedChange,
  open = false,
  onOpenChange,
  renderLink,
  mark,
  className,
}: {
  id?: string;
  label?: string;
  brand?: ReactNode;
  /** Shown in place of the brand when the panel is collapsed to icons. */
  mark?: ReactNode;
  items: SideNavEntry[];
  footer?: ReactNode;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  renderLink?: NavLinkRender;
  className?: string;
}) {
  const reactId = useId();
  const navId = id ?? `nav-${reactId.replace(/:/g, "")}`;
  const navRef = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia("(min-width: 768px)");
    if (media.matches) return;
    const nav = navRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    nav?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChange?.(false);
        return;
      }
      if (event.key !== "Tab" || !nav) return;
      const focusable = [...nav.querySelectorAll<HTMLElement>("a, button, [tabindex]:not([tabindex='-1'])")].filter(
        (element) => !element.hasAttribute("disabled"),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, [open, onOpenChange]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const close = () => {
      if (media.matches) onOpenChange?.(false);
    };
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, [onOpenChange]);

  function navigate() {
    onOpenChange?.(false);
  }

  return (
    <>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-foreground/40 md:hidden"
          aria-label="Close menu"
          onClick={() => onOpenChange?.(false)}
        />
      ) : null}
      <nav
        ref={navRef}
        id={navId}
        aria-label={label}
        tabIndex={-1}
        inert={!desktop && !open ? true : undefined}
        data-collapsed={collapsed ? "true" : "false"}
        className={cn(
          "group/nav fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground outline-none transition-transform duration-200 motion-reduce:transition-none print:hidden md:relative md:z-30 md:max-w-none md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
          collapsed ? "md:w-16" : "md:w-72",
          className,
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border px-3",
            collapsed ? "md:justify-center md:px-2" : onCollapsedChange && "md:pr-8",
          )}
        >
          <div className={cn("min-w-0 flex-1", collapsed && mark && "md:hidden", collapsed && !mark && "md:sr-only")}>{brand}</div>
          {mark ? <div className={cn("hidden min-w-0 justify-center", collapsed && "md:flex md:flex-1 md:justify-center")}>{mark}</div> : null}
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-md hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none md:hidden"
            aria-label="Close menu"
            onClick={() => onOpenChange?.(false)}
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {onCollapsedChange ? (
          <button
            type="button"
            className="absolute top-2 -right-6 z-10 hidden size-12 items-center justify-center md:inline-flex"
            aria-pressed={collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => onCollapsedChange(!collapsed)}
          >
            <span className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-[0_2px_6px_rgb(0_24_54/0.25)] transition-transform hover:bg-muted active:scale-95">
              {collapsed ? <PanelLeftOpen className="size-[18px]" aria-hidden /> : <PanelLeftClose className="size-[18px]" aria-hidden />}
            </span>
          </button>
        ) : null}
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2">
          {items.map((entry) => {
            if (!isSideNavGroup(entry)) {
              return (
                <NavAnchor
                  key={entry.id}
                  item={entry}
                  collapsed={collapsed}
                  renderLink={renderLink}
                  onNavigate={navigate}
                  className={cn(itemClass, collapsed && "md:justify-center md:px-0", entry.current && "bg-sidebar-accent font-semibold")}
                />
              );
            }
            const panelId = `${navId}-${entry.id}`;
            const isOpen = expanded === entry.id;
            const childCurrent = entry.items.some((item) => item.current);
            const links = (iconOnly: boolean) =>
              entry.items.map((item) => (
                <NavAnchor
                  key={item.id}
                  item={item}
                  collapsed={iconOnly}
                  renderLink={renderLink}
                  onNavigate={navigate}
                  className={cn(itemClass, iconOnly && "md:justify-center md:px-0", item.current && "bg-sidebar-accent font-semibold")}
                />
              ));
            if (collapsed) {
              return (
                <div key={entry.id} className={cn("grid gap-1", entry.pin === "end" && "mt-auto")}>
                  {links(true)}
                </div>
              );
            }
            if (entry.collapsible === false) {
              return (
                <div key={entry.id} className={cn("grid gap-1", entry.pin === "end" && "mt-auto")}>
                  <p className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wide text-sidebar-foreground/70 uppercase">{entry.label}</p>
                  {links(false)}
                </div>
              );
            }
            return (
              <div key={entry.id} className={cn(entry.pin === "end" && "mt-auto")}>
                <button
                  type="button"
                  className={cn(itemClass, "w-full text-left font-semibold", !isOpen && childCurrent && "bg-sidebar-accent")}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  aria-current={!isOpen && childCurrent ? "true" : undefined}
                  onClick={() => setExpanded(isOpen ? null : entry.id)}
                >
                  {entry.icon ? <span className="inline-flex size-5 shrink-0 items-center justify-center">{entry.icon}</span> : null}
                  <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                </button>
                <div id={panelId} role="group" aria-label={entry.label} hidden={!isOpen} className="grid gap-1 py-1 pl-3">
                  {links(false)}
                </div>
              </div>
            );
          })}
        </div>
        {footer ? <div className={cn("shrink-0 border-t border-sidebar-border p-3", collapsed && "md:flex md:justify-center md:px-2")}>{footer}</div> : null}
      </nav>
    </>
  );
}

import type { ReactNode } from "react";
import Link from "next/link";
import { Skeleton } from "@mc/ui";
import { Breadcrumb } from "./Breadcrumb";

// LDG-04 shapes shared by the loading.tsx files (Step 9, issue #48; People and Person keep their own).
// Shown only while the server prepares a page; no minimum time. The breadcrumb and a heading that does not depend on
// the data are real text, so the heading does not move when the page arrives. Every shape is hidden from screen
// readers; one hidden status line is read out.

type Crumb = { href?: string; label: string };

export function SkeletonPage({
  status,
  crumbs,
  title,
  pageHead = false,
  children,
}: {
  status: string;
  /** Leave out for the general skeleton, which cannot know the page it stands for. */
  crumbs?: Crumb[];
  /** Real heading text. Leave out when the heading depends on the data: a skeleton bar shows instead. */
  title?: string;
  /** The page puts its heading beside actions. */
  pageHead?: boolean;
  children?: ReactNode;
}) {
  const heading = title ? (
    <h1>{title}</h1>
  ) : (
    <Skeleton className="h-10 max-w-full" aria-hidden="true" style={{ width: "min(360px, 70%)" }} />
  );
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        {status}
      </p>
      {!crumbs ? null : title ? (
        <Breadcrumb items={crumbs} />
      ) : (
        // The last item is the page's own name, which depends on the data: only its parents show, as links.
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
          {[{ href: "/", label: "Portal" }, ...crumbs].map((c) => (
            <span key={c.label}>
              <Link href={c.href ?? "/"}>{c.label}</Link> /{" "}
            </span>
          ))}
        </nav>
      )}
      {pageHead || !title ? (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">{heading}</div>
      ) : (
        heading
      )}
      {children}
    </div>
  );
}

/** Lines of text, such as the hint under a heading. Widths in percent. */
export function SkeletonLines({ widths = [90, 60] }: { widths?: number[] }) {
  return (
    <div aria-hidden="true">
      {widths.map((w, i) => (
        <Skeleton key={i} className="mb-2 h-4" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

/** A row of choose or filter fields with their button. */
export function SkeletonFilters({ fields = 2, button = 120 }: { fields?: number; button?: number }) {
  return (
    <div className="mb-4 flex flex-wrap items-end gap-3" aria-hidden="true">
      {Array.from({ length: fields }, (_, i) => (
        <div className="grid min-w-0 gap-1" key={i}>
          <Skeleton className="mb-2 h-3" style={{ width: "40%" }} />
          <Skeleton className="h-11 w-full" />
        </div>
      ))}
      <Skeleton className="h-11" style={{ width: button }} />
    </div>
  );
}

const ROW_WIDTHS = [62, 48, 70, 55, 66, 44, 58, 50];

/** A table of rows, as on People. */
export function SkeletonTable({ rows = 6, cols = 3 }: { rows?: number; cols?: number }) {
  return (
    <div className="my-4 overflow-x-auto" aria-hidden="true">
      <table className="w-full border-collapse text-left text-sm">
        <tbody>
          {Array.from({ length: rows }, (_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }, (_, c) => (
                <td key={c} className="border-b border-border px-3 py-2">
                  <Skeleton className="h-4" style={{ width: c === 0 ? `${ROW_WIDTHS[r % ROW_WIDTHS.length]}%` : "60%" }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * A page section: a heading (real text when it does not depend on the data, otherwise a bar), then lines, a table or a
 * block. `card` matches pages whose sections are cards.
 */
export function SkeletonSection({
  heading,
  headingWidth = 200,
  lines,
  table,
  block = false,
  card = false,
  busy = false,
}: {
  heading?: string;
  headingWidth?: number;
  lines?: number[];
  table?: { rows?: number; cols?: number };
  block?: boolean;
  card?: boolean;
  /** Marks the section busy, for a zone that loads on its own (Reporting). */
  busy?: boolean;
}) {
  return (
    <section
      className={
        card
          ? "rounded-xl border border-border bg-card p-6"
          : "my-6 rounded-xl border border-border bg-card p-6"
      }
      aria-busy={busy || undefined}
    >
      {heading ? (
        <h2 className="mb-3 font-heading text-h2 font-bold tracking-tight">{heading}</h2>
      ) : (
        <Skeleton className="h-6" aria-hidden="true" style={{ width: headingWidth }} />
      )}
      {lines && <SkeletonLines widths={lines} />}
      {table && <SkeletonTable {...table} />}
      {block && <Skeleton className="h-24 w-full" aria-hidden="true" />}
    </section>
  );
}

/** The general skeleton for every signed-in page without its own shapes (criterion 3.1). */
export function GeneralPageSkeleton() {
  return (
    <SkeletonPage status="Loading page">
      <SkeletonLines widths={[80]} />
      <Skeleton className="h-24 w-full" aria-hidden="true" />
      <Skeleton className="h-24 w-full" aria-hidden="true" />
    </SkeletonPage>
  );
}

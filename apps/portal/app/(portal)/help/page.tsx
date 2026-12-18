import Link from "next/link";
import { cardClass, hintClass } from "@mc/portal-core/ui-classes";
import { cardLinkClass, cardLinkGoClass, guideListClass } from "@mc/portal-core/ui-misc";
import { ArrowRight } from "lucide-react";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { getAccess } from "@/lib/data/client";
import { GUIDES, guidesFor } from "@/lib/help";
import { loadGuide } from "@/lib/help-files";

export const metadata = { title: "Help" };

// Help (docs/tasks/task-help-criteria.md): the guides for the roles this person holds, Getting started first.
// While View as is on, the viewed role's guides show (my_access answers as the viewed identity).
export default async function HelpPage() {
  const access = await getAccess();
  const mine = access ? guidesFor(access) : ["getting-started" as const];
  const ordered = ["getting-started" as const, ...mine.filter((g) => g !== "getting-started")];
  const meta = (id: (typeof ordered)[number]) => {
    const m = loadGuide(id)?.find((b) => b.kind === "meta");
    return m && m.kind === "meta" ? Object.fromEntries(m.items.map((x) => [x.label, x.value])) : {};
  };
  return (
    <>
      <Breadcrumb items={[{ label: "Help" }]} />
      <h1>Help</h1>
      <p data-ui="hint" className={hintClass}>
        Step-by-step guides for what you can do in the portal. Each page also has a <strong>Help for this page</strong> link at the bottom of
        the menu. Each guide shows the portal version it was last revised for.
      </p>
      <ul className={guideListClass}>
        {ordered.map((id) => {
          const g = GUIDES.find((x) => x.id === id)!;
          const m = meta(id);
          return (
            <li key={id}>
              {/* Linked card (CRD-03): the whole card is one link, so one Tab stop opens the guide. */}
              {/* The link's name is the guide title; "For …" is its description (review fix, Dillon 2026-11-15). */}
              <Link href={`/help/${id}`} data-ui="card" className={`${cardClass} ${cardLinkClass}`} aria-labelledby={`guide-${id}`} aria-describedby={`guide-${id}-for`}>
                <h2 id={`guide-${id}`}>{g.title}</h2>
                <p id={`guide-${id}-for`}>For {g.for}.</p>
                {m["Last Revised"] && <p data-ui="hint" className={hintClass}>Last revised {m["Last Revised"]}, reviewed for portal version {m["Reviewed for portal version"]}.</p>}
                <span className={cardLinkGoClass} aria-hidden="true">
                  <ArrowRight focusable="false" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

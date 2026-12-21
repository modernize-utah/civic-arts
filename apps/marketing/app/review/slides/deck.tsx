"use client";

import { Button, cn } from "@mc/ui";
import {
  ArrowLeftRight,
  ArrowRight,
  Copy,
  Database,
  Handshake,
  IdCard,
  KeyRound,
  Layers,
  Lightbulb,
  LogIn,
  Palette,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

const notes = [
  "Open with the decision, not the repository. Two questions: how the software is shaped, and who runs it.",
  "Ask them to settle the shape before ownership. Option 1 is a different product. Options 2 and 3 share the foundation.",
  "Confirm that separate apps still feel right. The cost was two logins and typing people twice.",
  "Name the sync and set it aside. It could copy records, and it still drifted.",
  "Stay with outcomes. One account, one directory, two focused apps, one look, one database.",
  "Point at the shared row. Each app writes its own work. Nobody keeps a second people list.",
  "If Dillon asks how it is built, use the right-hand column. Otherwise stay on the left.",
  "Read the tradeoff on every card, including option 3. Hosting is covered. Ownership stays with Modernize Utah.",
  "Walk the rows Dillon will live with: what CASWJ uses, who pays, and what Dillon does day to day.",
  "One question at a time. Shape first, then the operating model. Leave the one-page comparison.",
  "Stop on the question. Do not fill the silence with a recommendation unless he asks.",
];

function Marks({ large = false }: { large?: boolean }) {
  const size = large ? "size-14" : "size-9";
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <img src="/brand/caswj-flame.png" alt="" className={cn(size, "rounded-full bg-paper object-contain p-1")} />
      <span className="font-heading text-sm text-primary-foreground/70">×</span>
      <img src="/brand/ca-logo.png" alt="" className={cn(size, "rounded-xl bg-paper object-contain p-1.5")} />
    </div>
  );
}

function Kicker({ children, tone = "teal" }: { children: string; tone?: "teal" | "warm" }) {
  return <p className={cn("font-heading text-xs font-bold tracking-[0.14em] uppercase", tone === "warm" ? "text-[var(--caswj-pink)]" : "text-primary")}>{children}</p>;
}

function SlideHeading({ kicker, title, tone = "teal", marks = true }: { kicker: string; title: string; tone?: "teal" | "warm"; marks?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <Kicker tone={tone}>{kicker}</Kicker>
        <h1 className="mt-2 font-heading text-3xl leading-tight font-bold tracking-tight text-foreground md:text-4xl">{title}</h1>
      </div>
      {marks ? (
        <div className="hidden items-center gap-2 sm:flex" aria-hidden>
          <img src="/brand/caswj-flame.png" alt="" className="size-9 rounded-full object-contain" />
          <img src="/brand/ca-logo.png" alt="" className="size-9 rounded-full object-contain" />
        </div>
      ) : null}
    </div>
  );
}

function Cover() {
  return (
    <div className="flex flex-1 flex-col justify-center bg-primary px-8 py-16 text-primary-foreground md:px-16">
      <Marks large />
      <p className="mt-10 font-heading text-xs font-bold tracking-[0.16em] text-gold uppercase">Executive decision story · CASWJ and Modernize Utah</p>
      <h1 className="mt-4 max-w-3xl font-heading text-5xl leading-[1.05] font-bold tracking-tight text-primary-foreground md:text-6xl">One Foundation, Three Paths Forward</h1>
      <p className="mt-5 max-w-xl text-lg text-primary-foreground/75">Aligning on how Portal and Time Track work together, and who owns, hosts, and maintains the system.</p>
      <span className="mt-8 h-1 w-12 rounded-full bg-gold" />
    </div>
  );
}

function Decisions() {
  return (
    <div className="flex flex-1 flex-col">
      <SlideHeading kicker="Decision framework" title="Two separate decisions" />
      <div className="mt-10 grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
        <article className="rounded-2xl border border-border bg-card p-6">
          <span className="grid size-11 place-items-center rounded-xl bg-muted text-primary">
            <Layers className="size-5" aria-hidden />
          </span>
          <h2 className="mt-4 font-heading text-xl font-bold">1. Software shape</h2>
          <p className="mt-2 text-ink-soft">One combined portal, or separate apps on shared foundations.</p>
        </article>
        <ArrowRight className="mx-auto size-5 text-muted-foreground" aria-hidden />
        <article className="rounded-2xl border border-border bg-card p-6">
          <span className="grid size-11 place-items-center rounded-xl bg-status-warn text-primary">
            <Handshake className="size-5" aria-hidden />
          </span>
          <h2 className="mt-4 font-heading text-xl font-bold">2. Operating model</h2>
          <p className="mt-2 text-ink-soft">Who owns, hosts, pays for, and maintains the system.</p>
        </article>
      </div>
      <p className="mt-auto flex items-center gap-3 rounded-2xl bg-primary px-5 py-4 text-primary-foreground">
        <Lightbulb className="size-5 shrink-0 text-gold" aria-hidden />
        First agree the software shape. Then agree ownership and upkeep.
      </p>
    </div>
  );
}

function History() {
  return (
    <div className="flex flex-1 flex-col">
      <SlideHeading kicker="Step 1 · History" title="Where we started" tone="warm" />
      <div className="mt-10 grid items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <article className="rounded-2xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <img src="/brand/caswj-flame.png" alt="" className="size-7 rounded-full" /> Portal
          </h2>
          <p className="mt-2 text-ink-soft">Operations, reporting, and board work.</p>
        </article>
        <p className="text-center font-heading text-xs font-bold tracking-[0.12em] text-muted-foreground">AND</p>
        <article className="rounded-2xl border border-border bg-muted p-5">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <img src="/brand/ca-logo.png" alt="" className="size-7" /> Time Track
          </h2>
          <p className="mt-2 text-ink-soft">Volunteer time, projects, and hours.</p>
        </article>
      </div>
      <div className="mt-auto grid gap-3 md:grid-cols-2">
        <article className="rounded-2xl bg-status-good p-5">
          <h2 className="font-heading font-bold text-primary">What we agreed</h2>
          <p className="mt-1 text-ink-soft">Separate apps kept each workflow focused.</p>
        </article>
        <article className="rounded-2xl bg-status-warn p-5">
          <h2 className="font-heading font-bold text-[var(--caswj-pink)]">What broke</h2>
          <p className="mt-1 text-ink-soft">Two logins and double data entry.</p>
        </article>
      </div>
    </div>
  );
}

function Learned() {
  const problems = [
    { icon: KeyRound, title: "Two logins", body: "Separate sign-in per app." },
    { icon: Copy, title: "Double entry", body: "People typed in twice." },
    { icon: Palette, title: "Two looks", body: "Inconsistent design and behavior." },
  ];
  return (
    <div className="flex flex-1 flex-col">
      <SlideHeading kicker="Step 2 · What we learned" title="Two apps drifted apart" tone="warm" />
      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {problems.map((item) => (
          <article key={item.title} className="rounded-2xl border border-border bg-card p-5">
            <item.icon className="size-5 text-pink" aria-hidden />
            <h2 className="mt-4 font-heading text-lg font-bold">{item.title}</h2>
            <p className="mt-1 text-ink-soft">{item.body}</p>
          </article>
        ))}
      </div>
      <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-primary p-5 text-primary-foreground md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-heading text-lg font-bold text-gold">Why we rejected syncing</h2>
          <p className="mt-1 text-primary-foreground/80">Portal-as-master sync still risked drift and cost too much upkeep.</p>
        </div>
        <p className="flex items-center gap-2 text-sm">
          <span className="rounded-lg bg-primary-foreground/10 px-3 py-2">Portal copy</span>
          <ArrowLeftRight className="size-4 text-pink" aria-hidden />
          <span className="rounded-lg bg-primary-foreground/10 px-3 py-2">Time Track copy</span>
        </p>
      </div>
    </div>
  );
}

function Design() {
  const gains = [
    { icon: LogIn, title: "One sign-in", body: "Single account access." },
    { icon: IdCard, title: "One directory", body: "Entered once only." },
    { icon: Copy, title: "Two apps", body: "Portal and Time Track." },
    { icon: Palette, title: "One look", body: "Shared design system." },
    { icon: Database, title: "One database", body: "Zero syncing needed." },
  ];
  return (
    <div className="flex flex-1 flex-col">
      <SlideHeading kicker="Step 3 · The design" title="One foundation, two focused apps" />
      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {gains.map((item) => (
          <article key={item.title} className="rounded-2xl bg-status-good px-4 py-5 text-center">
            <item.icon className="mx-auto size-5 text-primary" aria-hidden />
            <h2 className="mt-3 font-heading font-bold">{item.title}</h2>
            <p className="mt-1 text-sm text-ink-soft">{item.body}</p>
          </article>
        ))}
      </div>
      <p className="mt-6 flex items-start gap-3 rounded-2xl border border-border bg-card px-5 py-4 text-ink-soft">
        <img src="/brand/ca-logo.png" alt="" className="mt-0.5 size-6 shrink-0" />
        <span>
          <span className="font-heading font-bold text-foreground">What this means for CASWJ: </span>
          Focused tools without double work. Ready for other arts organizations later if chosen.
        </span>
      </p>
    </div>
  );
}

function Stack() {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <SlideHeading kicker="Step 4 · Architecture stack" title="People, apps, then shared foundations" />
      <Row label="People">
        <div className="rounded-xl bg-primary px-4 py-3 text-center font-heading font-bold text-primary-foreground">CASWJ staff, board, AO leaders, and volunteers</div>
      </Row>
      <Row label="Apps">
        <div className="grid gap-2 md:grid-cols-3">
          <App name="Portal" detail="Operations and reporting" className="border-primary" />
          <App name="Time Track" detail="Volunteer time and projects" className="border-pink" />
          <App name="Admin" detail="People and access" className="border-status-good-line" />
        </div>
      </Row>
      <Row label="Shared">
        <div className="grid gap-2 md:grid-cols-3">
          {["One sign-in", "One design", "One directory"].map((name) => (
            <div key={name} className="rounded-xl bg-muted px-3 py-3 text-center font-heading font-bold text-primary">
              {name}
            </div>
          ))}
        </div>
      </Row>
      <Row label="Records">
        <div className="rounded-xl bg-primary px-4 py-3 text-center font-heading font-bold text-primary-foreground">One database, the shared source of truth</div>
      </Row>
      <div className="mt-2 grid gap-2 md:grid-cols-3">
        <Note>Portal writes: reports, budgets, board work.</Note>
        <Note>Time Track writes: projects, hours, rates.</Note>
        <Note>Admin writes: people, orgs, roles.</Note>
      </div>
    </div>
  );
}

function Language() {
  const rows = [
    ["One sign-in", "Auth app, Better Auth, OAuth"],
    ["One people directory", "Platform namespace, TenantMembership"],
    ["One database", "PostgreSQL schemas, Prisma"],
    ["Shared look", "@mc/ui, design tokens"],
    ["Separate apps", "Monorepo, Turbo, pnpm"],
  ];
  return (
    <div className="flex flex-1 flex-col">
      <SlideHeading kicker="Language guide" title="Speaking in outcomes, not code" />
      <table className="mt-8 w-full overflow-hidden rounded-xl text-left text-sm">
        <thead className="bg-primary text-primary-foreground">
          <tr>
            <th className="px-4 py-3 font-heading">Say this (Executive language)</th>
            <th className="px-4 py-3 font-heading">Leave for later (Developer details)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([say, later], index) => (
            <tr key={say} className={index % 2 === 0 ? "bg-card" : "bg-muted"}>
              <th className="px-4 py-3 font-heading font-bold text-primary">{say}</th>
              <td className="px-4 py-3 text-ink-soft">{later}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Paths() {
  const options = [
    { title: "Fold into Portal", body: "One combined app owned by CASWJ.", tradeoff: "Time Track workflow absorbed; shared work set aside.", mark: "/brand/caswj-flame.png" },
    { title: "CASWJ owns platform", body: "Shared apps handed off for CASWJ only.", tradeoff: "CASWJ hosts, pays, and finds maintainers.", mark: "/brand/caswj-flame.png" },
    { title: "Modernize Utah stewards", body: "Shared platform hosted free; CASWJ is first org.", tradeoff: "Depends on Modernize Utah; shared with other orgs.", mark: "/brand/ca-logo.png", featured: true },
  ];
  return (
    <div className="flex flex-1 flex-col">
      <SlideHeading kicker="Step 5 · Paths forward" title="Three ways CASWJ can proceed" tone="warm" />
      <div className="mt-8 grid gap-3 lg:grid-cols-3">
        {options.map((option, index) => (
          <article key={option.title} className={cn("flex flex-col rounded-2xl border bg-card p-5", option.featured ? "border-2 border-status-good-line bg-status-good/40" : "border-border")}>
            <div className="flex items-start justify-between gap-3">
              <p className="font-heading text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">Option {index + 1}</p>
              <img src={option.mark} alt="" className="size-7 rounded-full object-contain" />
            </div>
            <h2 className="mt-3 font-heading text-xl font-bold">{option.title}</h2>
            <p className="mt-2 text-ink-soft">{option.body}</p>
            <p className="mt-auto border-t border-border pt-3 font-heading text-sm font-bold text-[var(--caswj-pink)]">Tradeoff: {option.tradeoff}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function Comparison() {
  const rows = [
    ["What CASWJ uses", "One combined app", "Portal and Time Track (CASWJ only)", "Portal and Time Track (first org)"],
    ["Sign-in and people", "Rebuilt inside Portal", "One shared system", "One shared system"],
    ["Who owns code", "CASWJ", "CASWJ (after handoff)", "Modernize Utah"],
    ["Who hosts and pays", "CASWJ", "CASWJ", "Modernize Utah"],
    ["Who maintains", "CASWJ + consultant", "CASWJ + consultant", "Modernize Utah + Dillon"],
    ["Dillon’s role", "Product owner", "Owner and maintainer", "Contributor for CASWJ"],
    ["Other arts orgs", "No", "No", "Yes, later"],
  ];
  return (
    <div className="flex flex-1 flex-col">
      <SlideHeading kicker="Comparison" title="Same questions, side by side" />
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead>
            <tr className="font-heading text-primary-foreground">
              <th className="rounded-tl-xl bg-primary px-3 py-3">Question</th>
              <th className="bg-primary px-3 py-3">1. Fold into Portal</th>
              <th className="bg-primary px-3 py-3">2. CASWJ owns platform</th>
              <th className="rounded-tr-xl bg-primary px-3 py-3">3. Modernize Utah stewards</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row[0]} className={index % 2 === 0 ? "bg-card" : "bg-muted"}>
                <th className="px-3 py-2.5 font-heading font-bold">{row[0]}</th>
                <td className="px-3 py-2.5 text-ink-soft">{row[1]}</td>
                <td className="px-3 py-2.5 text-ink-soft">{row[2]}</td>
                <td className={cn("px-3 py-2.5", row[3] === "Yes, later" ? "font-heading font-bold text-primary" : "text-ink-soft")}>{row[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Guide() {
  const steps = [
    ["Confirm the problem:", "Separate apps worked; double entry did not.", "bg-primary text-primary-foreground"],
    ["Confirm rejected path:", "Syncing two apps costs too much.", "bg-primary text-primary-foreground"],
    ["Agree software shape:", "Does the shared foundation fit?", "bg-status-good text-primary"],
    ["Choose operating model:", "Compare the three ownership paths.", "bg-gold text-primary"],
    ["Leave a takeaway:", "Share the one-page stack and options table.", "bg-muted text-primary"],
  ];
  return (
    <div className="flex flex-1 flex-col">
      <SlideHeading kicker="Meeting guide" title="How to run the conversation" tone="warm" />
      <ol className="mt-8 grid gap-3">
        {steps.map(([lead, rest, badge], index) => (
          <li key={lead} className="flex items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full font-heading text-sm font-bold", badge)}>{index + 1}</span>
            <p>
              <span className="font-heading font-bold">{lead} </span>
              <span className="text-ink-soft">{rest}</span>
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Close() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-primary px-8 py-16 text-center text-primary-foreground">
      <Marks large />
      <h1 className="mt-10 font-heading text-4xl font-bold tracking-tight text-primary-foreground md:text-5xl">Ready to decide together?</h1>
      <p className="mt-4 max-w-xl text-lg text-primary-foreground/75">One shared foundation for CASWJ today, built cleanly for the future.</p>
      <span className="mt-8 h-1 w-12 rounded-full bg-gold" />
    </div>
  );
}

const bodies: Array<() => ReactNode> = [Cover, Decisions, History, Learned, Design, Stack, Language, Paths, Comparison, Guide, Close];

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-2 md:grid-cols-[5.5rem_1fr]">
      <p className="font-heading text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">{label}</p>
      {children}
    </div>
  );
}

function App({ name, detail, className }: { name: string; detail: string; className: string }) {
  return (
    <div className={cn("rounded-xl border-2 bg-card px-3 py-3 text-center", className)}>
      <p className="font-heading font-bold">{name}</p>
      <p className="text-sm text-ink-soft">{detail}</p>
    </div>
  );
}

function Note({ children }: { children: string }) {
  return <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-ink-soft">{children}</p>;
}

export function SlideDeck() {
  const [index, setIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const dark = index === 0 || index === bodies.length - 1;
  const Body = bodies[index];

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight" || event.key === "PageDown") setIndex((current) => Math.min(bodies.length - 1, current + 1));
      if (event.key === "ArrowLeft" || event.key === "PageUp") setIndex((current) => Math.max(0, current - 1));
      if (event.key === "n" || event.key === "N") setShowNotes((current) => !current);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <section aria-label={`Slide ${index + 1} of ${bodies.length}`} className={cn("flex flex-1 flex-col", dark ? "bg-primary" : "bg-background")}>
        <div className={cn("mx-auto flex w-full max-w-6xl flex-1 flex-col", dark ? "" : "px-6 py-8 md:px-10")}>{Body ? <Body /> : null}</div>
      </section>
      {showNotes ? <p className="border-t border-border bg-muted px-6 py-3 text-sm text-ink-soft">{notes[index]}</p> : null}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-6 py-3">
        <p className="font-heading text-sm font-bold text-muted-foreground">
          {index + 1} / {bodies.length}
        </p>
        <Link href="/review" className="text-sm text-primary underline-offset-2 hover:underline">
          All materials
        </Link>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => setShowNotes((current) => !current)}>
            {showNotes ? "Hide notes" : "Notes"}
          </Button>
          <Button type="button" variant="outline" disabled={index === 0} onClick={() => setIndex((current) => current - 1)}>
            Back
          </Button>
          <Button type="button" disabled={index === bodies.length - 1} onClick={() => setIndex((current) => current + 1)}>
            Next
          </Button>
        </div>
      </footer>
    </div>
  );
}

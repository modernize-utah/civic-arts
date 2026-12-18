"use client";

import { Button, Card, CardContent, CardHeader, CardTitle } from "@mc/ui";
import { useEffect, useState, type ReactNode } from "react";

const slides = [
  {
    kicker: "Cultural Arts Society of West Jordan",
    title: "Where we started",
    notes: "Walk this as history. Confirm that separate apps still feel right before talking about how they share a foundation.",
  },
  {
    kicker: "What we learned",
    title: "Two apps drifted apart",
    notes: "Do not reopen sync as a live option. Name it, say why it was set aside, and move on.",
  },
  {
    kicker: "The design",
    title: "One foundation, two focused apps",
    notes: "Stay in user language. If Dillon asks how it is built, then say the apps share one repository and one database.",
  },
  {
    kicker: "How the pieces sit together",
    title: "People, apps, then shared foundations",
    notes: "Point at the shared row when you talk about the old double-entry problem. Each app owns its work.",
  },
  {
    kicker: "Paths forward",
    title: "Three ways CASWJ can proceed",
    notes: "Ask one question at a time. First the software shape, then who owns and operates it. Leave the one-page comparison with Dillon.",
  },
] as const;

function SoftCard({ title, children, className }: { title: string; children: string; className?: string }) {
  return (
    <Card size="sm" className={className ? `bg-muted ${className}` : "bg-muted"}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-ink-soft">{children}</p>
      </CardContent>
    </Card>
  );
}

function SlideBody({ index }: { index: number }) {
  if (index === 0) {
    return (
      <>
        <p className="max-w-3xl text-lg text-ink-soft">Separate apps were a good idea. The cost was two logins and the same people entered twice.</p>
        <div className="mt-4 grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Portal</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-ink-soft">You were already building this for CASWJ operations, reporting, and board work.</p>
            </CardContent>
          </Card>
          <p className="self-center text-center font-heading text-xs font-bold tracking-[0.08em] text-muted-foreground uppercase">and</p>
          <Card size="sm">
            <CardHeader>
              <CardTitle>Voluntime</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-ink-soft">You asked for volunteer developers, and asked me to build this for volunteer time, projects, and hours.</p>
            </CardContent>
          </Card>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <SoftCard title="What we agreed">Keep the tools focused. Portal stays the operations home. Voluntime stays the volunteer time home.</SoftCard>
          <SoftCard title="What we needed to solve">Staff and volunteers should not sign in twice, and CASWJ should not keep two copies of the same people.</SoftCard>
        </div>
      </>
    );
  }

  if (index === 1) {
    return (
      <>
        <div className="grid gap-3 md:grid-cols-3">
          <SoftCard title="Two logins">A person needed a separate sign-in for each app.</SoftCard>
          <SoftCard title="Double entry">People and organizations had to be typed in both places.</SoftCard>
          <SoftCard title="Two looks">The apps started to look and behave like different products.</SoftCard>
        </div>
        <Card size="sm" className="mt-3 bg-primary text-primary-foreground">
          <CardHeader>
            <CardTitle className="text-primary-foreground">The sync we considered</CardTitle>
          </CardHeader>
          <CardContent>
            <p>
              Keep two apps, and copy records from the Portal into Voluntime, with the Portal as the master. That could work. Each app could still drift in data and in look and feel, and the sync was more work than it was worth.
            </p>
          </CardContent>
        </Card>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-dashed border-border bg-muted p-4">
            <p className="font-heading font-bold">Portal records</p>
            <p className="text-ink-soft">Master copy of people and organizations</p>
          </div>
          <div className="rounded-xl border border-dashed border-border bg-muted p-4">
            <p className="font-heading font-bold">Voluntime records</p>
            <p className="text-ink-soft">A second copy that has to be kept in line</p>
          </div>
        </div>
      </>
    );
  }

  if (index === 2) {
    const gains = [
      ["One sign-in", "Staff, board, leaders, and volunteers use one account."],
      ["One directory", "People and organizations live in one place."],
      ["Two apps", "Portal for operations. Voluntime for hours."],
      ["One look", "Both apps draw from the same design."],
      ["One database", "No second copy to keep in sync."],
    ];
    return (
      <>
        <p className="max-w-3xl text-lg text-ink-soft">The apps live together and share one database. A person is entered once, signs in once, and uses the tool that fits the work.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {gains.map(([title, body]) => (
            <div key={title} className="rounded-xl bg-muted p-4">
              <p className="font-heading font-bold">{title}</p>
              <p className="mt-1 text-sm text-ink-soft">{body}</p>
            </div>
          ))}
        </div>
        <SoftCard className="mt-3" title="What this means for CASWJ">
          You keep focused tools, without the double work. A later arts organization could use the same foundation with its own people, brand, and data, if we choose that path.
        </SoftCard>
      </>
    );
  }

  if (index === 3) {
    return (
      <>
        <div className="grid gap-2">
          <StackRow label="People">
            <div className="rounded-lg bg-primary px-3 py-2 text-center text-primary-foreground">
              <p className="font-heading font-bold">CASWJ staff, board, AO leaders, and volunteers</p>
              <p className="text-sm text-primary-foreground/80">They use the apps. The shared pieces stay underneath.</p>
            </div>
          </StackRow>
          <StackRow label="Apps">
            <div className="grid gap-2 md:grid-cols-3">
              <Pill title="Portal" detail="Operations, reporting, board" />
              <Pill title="Voluntime" detail="Volunteer time and projects" />
              <Pill title="Admin" detail="People, organizations, access" />
            </div>
          </StackRow>
          <StackRow label="Shared">
            <div className="grid gap-2 md:grid-cols-3">
              <Pill title="One sign-in" />
              <Pill title="One design" />
              <Pill title="One directory" />
            </div>
          </StackRow>
          <StackRow label="Records">
            <div className="rounded-lg bg-primary px-3 py-2 text-center text-primary-foreground">
              <p className="font-heading font-bold">One database</p>
              <p className="text-sm text-primary-foreground/80">Each app writes its own work. Every app reads the shared directory.</p>
            </div>
          </StackRow>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <SoftCard title="Portal writes">Reports, calendar, budgets, board work, and imported hour totals.</SoftCard>
          <SoftCard title="Voluntime writes">Volunteer projects, time entries, rates, and invitations.</SoftCard>
          <SoftCard title="Admin writes">People, organizations, roles, and who may sign in.</SoftCard>
        </div>
      </>
    );
  }

  const options = [
    {
      title: "Fold Voluntime into the Portal",
      points: ["No shared platform. Volunteer time becomes part of the original Portal app.", "CASWJ uses one combined app."],
      cost: "Cost: the focused Voluntime app is absorbed, and much of the shared work already done is set aside.",
    },
    {
      title: "Finish the platform, CASWJ owns it",
      points: ["Keep Portal and Voluntime on the shared foundation.", "Make it CASWJ only. Turn the assets over to you. I stay available as a consultant."],
      cost: "Cost: CASWJ hosts, pays, and finds people to maintain a multi-app system.",
    },
    {
      title: "Finish the platform, Modernize Utah stewards it",
      points: ["Modernize Utah maintains, hosts, and supports the apps.", "You are a contributor. CASWJ is the first organization. Other arts groups can use it later."],
      cost: "Cost: CASWJ does not own the platform, and depends on Modernize Utah for hosting and upkeep.",
    },
  ];

  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {options.map((option, optionIndex) => (
        <Card key={option.title} size="sm">
          <CardHeader>
            <p className="font-heading text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">Option {optionIndex + 1}</p>
            <CardTitle>{option.title}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <ul className="list-disc space-y-2 pl-5 text-ink-soft">
              {option.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <p className="border-t border-border pt-3 text-ink-soft">{option.cost}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function StackRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-2 md:grid-cols-[5.5rem_1fr]">
      <p className="font-heading text-xs font-bold tracking-[0.1em] text-muted-foreground uppercase">{label}</p>
      {children}
    </div>
  );
}

function Pill({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-center">
      <p className="font-heading font-bold">{title}</p>
      {detail ? <p className="text-sm text-ink-soft">{detail}</p> : null}
    </div>
  );
}

export function SlideDeck() {
  const [index, setIndex] = useState(0);
  const [notes, setNotes] = useState(false);
  const slide = slides[index];

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight" || event.key === "PageDown") setIndex((current) => Math.min(slides.length - 1, current + 1));
      if (event.key === "ArrowLeft" || event.key === "PageUp") setIndex((current) => Math.max(0, current - 1));
      if (event.key === "n" || event.key === "N") setNotes((current) => !current);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section aria-label={`Slide ${index + 1} of ${slides.length}`} className="flex flex-1 flex-col">
      <p className="font-heading text-sm font-bold tracking-[0.12em] text-muted-foreground uppercase">{slide.kicker}</p>
      <h1 className="mt-1 font-heading text-h1-sm leading-tight font-bold md:text-h1">{slide.title}</h1>
      <div className="mt-5 flex-1">
        <SlideBody index={index} />
      </div>
      {notes ? <p className="mt-4 rounded-xl bg-muted p-4 text-sm text-ink-soft">{slide.notes}</p> : null}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="font-heading text-sm font-bold text-muted-foreground">
          {index + 1} / {slides.length}
        </p>
        <p className="text-sm text-muted-foreground">Arrow keys or buttons.</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => setNotes((current) => !current)}>
            {notes ? "Hide notes" : "Show notes"}
          </Button>
          <Button type="button" variant="outline" disabled={index === 0} onClick={() => setIndex((current) => current - 1)}>
            Back
          </Button>
          <Button type="button" disabled={index === slides.length - 1} onClick={() => setIndex((current) => current + 1)}>
            Next
          </Button>
        </div>
      </div>
    </section>
  );
}

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ContentSection,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  buttonVariants,
} from "@mc/ui";
import type { ReactNode } from "react";
import { ReviewFrame } from "../frame";
import { PrintButton } from "../print-button";

const comparison = [
  ["What CASWJ uses", "One combined Portal app", "Portal and Voluntime, CASWJ only", "Portal and Voluntime, CASWJ as first organization"],
  ["Sign-in and people", "One system, rebuilt inside the Portal", "One shared system", "One shared system"],
  ["Who owns the work", "Needs a separate ownership decision", "CASWJ, after handoff", "Modernize Utah"],
  ["Who hosts and pays", "Needs a separate hosting decision", "CASWJ", "Modernize Utah"],
  ["Who maintains", "Whoever is named as owner", "CASWJ, with me as later consultant", "Modernize Utah, with Dillon as contributor"],
  ["Dillon’s role", "Product owner of one CASWJ app", "Owner and maintainer", "Contributor for CASWJ needs"],
  ["Other arts orgs", "No", "No", "Yes, later"],
];

const writers = [
  ["Portal", "Operations, reporting, board, imported hour totals", "Shared people and organizations"],
  ["Voluntime", "Projects, time entries, rates, invitations", "Shared people and organizations"],
  ["Admin", "People, organizations, roles, access", "The same shared directory"],
];

const story = [
  ["1. Started", "Dillon was building the Portal. I built Voluntime. Separate apps kept each tool focused."],
  ["2. Problem", "Two logins, double entry, and two looks. A Portal-master sync could drift and was more work than it was worth."],
  ["3. Design", "One sign-in, one directory, one look, one database. Portal and Voluntime stay separate apps."],
  ["4. Decision", "First choose the software shape. Then choose who owns, hosts, and maintains it."],
];

const costs = [
  ["Option 1 cost", "Simplest CASWJ story: one app. Voluntime’s volunteer workflow is absorbed into a Portal built for operations and reporting, and the shared-platform work is set aside."],
  ["Option 2 cost", "CASWJ keeps full control, matching the original account-ownership model. CASWJ also takes on hosting, cost, and finding people to maintain the system."],
  ["Option 3 cost", "CASWJ gets the tools without hosting cost or sole maintenance, and Dillon can still add features. CASWJ does not own the platform, and uptime depends on Modernize Utah."],
];

export default function LeaveBehindPage() {
  return (
    <ReviewFrame
      actions={
        <div className="flex gap-2">
          <a className={buttonVariants({ variant: "outline" })} href="/review">
            Back to materials
          </a>
          <PrintButton />
        </div>
      }
    >
      <div className="print:hidden">
        <p className="font-heading text-sm font-bold tracking-[0.12em] text-muted-foreground uppercase">Cultural Arts Society of West Jordan</p>
        <h1 className="mt-2 font-heading text-h1-sm leading-tight font-bold md:text-h1">CASWJ tools: paths forward</h1>
        <p className="mt-2 max-w-3xl text-ink-soft">A one-page comparison of the shared design and the three ways to proceed. This is a discussion draft, not a decision.</p>
      </div>
      <header className="hidden print:block">
        <p className="font-heading text-xs font-bold tracking-[0.12em] uppercase">Cultural Arts Society of West Jordan</p>
        <h1 className="font-heading text-2xl font-bold">CASWJ tools: paths forward</h1>
      </header>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4 print:mt-3 print:grid-cols-4">
        {story.map(([title, body]) => (
          <div key={title} className="rounded-xl bg-muted p-3">
            <p className="font-heading text-sm font-bold">{title}</p>
            <p className="mt-1 text-sm text-ink-soft">{body}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2 print:mt-4 print:gap-4">
        <ContentSection title="How the shared foundation works">
          <div className="grid gap-2 text-sm">
            <Layer label="People">
              <span className="rounded-lg bg-primary px-3 py-2 text-center font-heading font-bold text-primary-foreground">Staff, board, AO leaders, volunteers</span>
            </Layer>
            <Layer label="Apps">
              <span className="grid grid-cols-3 gap-2">
                {["Portal", "Voluntime", "Admin"].map((name) => (
                  <span key={name} className="rounded-lg border border-border bg-card px-2 py-2 text-center font-heading text-sm font-bold">
                    {name}
                  </span>
                ))}
              </span>
            </Layer>
            <Layer label="Shared">
              <span className="grid grid-cols-3 gap-2">
                {["One sign-in", "One design", "One directory"].map((name) => (
                  <span key={name} className="rounded-lg bg-muted px-2 py-2 text-center font-heading text-sm font-bold">
                    {name}
                  </span>
                ))}
              </span>
            </Layer>
            <Layer label="Records">
              <span className="rounded-lg bg-primary px-3 py-2 text-center font-heading font-bold text-primary-foreground">One database. Each app writes its own work.</span>
            </Layer>
          </div>
        </ContentSection>
        <ContentSection title="Who writes what">
          <Table>
            <TableHeader>
              <TableRow className="h-auto">
                <TableHead>App</TableHead>
                <TableHead>Writes</TableHead>
                <TableHead>Reads</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {writers.map(([app, writes, reads]) => (
                <TableRow key={app} className="h-auto">
                  <TableCell className="h-auto font-heading font-bold whitespace-normal">{app}</TableCell>
                  <TableCell className="h-auto whitespace-normal">{writes}</TableCell>
                  <TableCell className="h-auto whitespace-normal">{reads}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ContentSection>
      </div>

      <ContentSection title="Three options, same questions" className="mt-8 print:mt-4">
        <Table>
          <TableHeader>
            <TableRow className="h-auto">
              <TableHead>Question</TableHead>
              <TableHead>1. Fold into the Portal</TableHead>
              <TableHead>2. CASWJ owns the platform</TableHead>
              <TableHead>3. Modernize Utah stewards it</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {comparison.map((row) => (
              <TableRow key={row[0]} className="h-auto">
                {row.map((cell, cellIndex) => (
                  <TableCell key={cell} className={cellIndex === 0 ? "h-auto font-heading font-bold whitespace-normal" : "h-auto whitespace-normal"}>
                    {cell}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ContentSection>

      <div className="mt-6 grid gap-3 lg:grid-cols-3 print:mt-3">
        {costs.map(([title, body]) => (
          <Card key={title} size="sm">
            <CardHeader>
              <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-ink-soft">{body}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">Cultural Arts Society of West Jordan. Discussion materials for Dillon. Prepared by Modernize Utah.</p>
    </ReviewFrame>
  );
}

function Layer({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-2 sm:grid-cols-[4.5rem_1fr]">
      <p className="font-heading text-xs font-bold tracking-[0.1em] text-muted-foreground uppercase">{label}</p>
      {children}
    </div>
  );
}

"use client";

import {
  Alert,
  AlertDescription,
  AreaTotal,
  Badge,
  BigNumber,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BulletChart,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChangeRows,
  Checkbox,
  Columns,
  CountedField,
  Donut,
  Field,
  FlameBadge,
  FormActions,
  GoalMeter,
  GradientBand,
  HeatMap,
  HorizontalBars,
  Input,
  Label,
  LineWithDots,
  PieParts,
  ProgressRing,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  StackedShare,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  Toggle,
  toast,
  Waffle,
  Wordmark,
} from "@mc/ui";
import { Calendar, CircleAlert, CircleCheck, CircleMinus, Clock, FileText, Flag, Home, Menu, Users } from "lucide-react";
import { useState } from "react";

const colors = [
  ["COL-01", "Navy", "bg-navy"],
  ["COL-02", "Paper", "bg-paper"],
  ["COL-03", "Panel", "bg-panel"],
  ["COL-04", "Mist", "bg-mist"],
  ["COL-05", "Rule", "bg-rule"],
  ["COL-06", "Muted", "bg-muted-foreground"],
  ["COL-07", "Ink soft", "bg-ink-soft"],
  ["COL-08", "Link", "bg-teal-deep"],
  ["COL-09", "Gold", "bg-gold"],
  ["COL-10", "Coral", "bg-pink"],
  ["COL-11", "Deep coral", "bg-teal"],
  ["COL-12", "Warm", "bg-orange"],
  ["COL-13", "Light gold", "bg-lime"],
  ["COL-14", "Gold hover", "bg-gold-hover"],
  ["COL-15", "Problem tint", "bg-pink/10"],
  ["COL-16", "On-navy soft", "bg-mist"],
];

const review = [
  ["P-01", "Keep focused fields clear of sticky bars", "Recommended"],
  ["P-02", "One focus ring everywhere", "Built"],
  ["P-03", "Windows high-contrast support", "Recommended"],
  ["P-04", "Icon on problem messages", "Style approved"],
  ["P-05", "Status labels with icons", "Style approved"],
  ["P-06", "Dashed second chart line", "Built"],
  ["P-07", "Smooth title sizes", "Recommended"],
  ["P-08", "Components that respond to their own width", "Recommended"],
  ["P-09", "Phone tables as labelled rows", "Style approved"],
  ["P-10", "Loading skeletons", "Style approved"],
  ["P-11", "Problem summary on long-form submit", "Recommended"],
];

function StyleId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="link"
      className="h-auto px-0 text-teal-deep"
      onClick={() => {
        void navigator.clipboard.writeText(id);
        setCopied(true);
      }}
    >
      {copied ? "Copied" : id}
    </Button>
  );
}

export function Guide() {
  const [theme, setTheme] = useState<"light" | "dark" | "device">("light");
  const [busy, setBusy] = useState(false);
  const [chip, setChip] = useState("Budget");
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);

  function applyTheme(next: "light" | "dark" | "device") {
    setTheme(next);
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    if (next === "device") {
      root.removeAttribute("data-theme");
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) root.classList.add("dark");
    } else {
      root.setAttribute("data-theme", next);
      root.classList.add(next === "dark" ? "dark" : "light");
    }
  }

  return (
    <>
      <a href="#main" className="absolute -top-40 left-2 z-50 bg-card px-3 py-2 focus:top-2">
        Skip to main content
      </a>
      <GradientBand />
      <header className="flex items-center justify-between gap-4 bg-brand px-6 py-4 text-on-brand">
        <Wordmark tone="white" />
        <div className="flex gap-2">
          {(["light", "dark", "device"] as const).map((item) => (
            <Button
              key={item}
              type="button"
              variant="outline"
              aria-pressed={theme === item}
              onClick={() => applyTheme(item)}
              className={
                theme === item
                  ? "border-on-brand bg-on-brand text-brand hover:bg-on-brand"
                  : "border-on-brand bg-transparent text-on-brand hover:bg-on-brand/10"
              }
            >
              {item === "device" ? "Match my device" : item}
            </Button>
          ))}
        </div>
      </header>
      <main id="main" className="mx-auto grid max-w-6xl gap-10 px-6 py-8">
        <section id="overview" className="grid gap-4">
          <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Portal / Design / Style guide</p>
          <h1 className="font-heading leading-tight tracking-tight text-h1-sm md:text-h1">Arts IS</h1>
          <p className="text-muted-foreground">Information Systems for the Arts</p>
          <p>Sample page. Names and numbers are examples, not real records. Press an ID to copy it.</p>
          <Card>
            <CardHeader>
              <CardTitle>People</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    {["Name", "Role", "Organization", "Status"].map((column) => (
                      <TableHead key={column}>{column}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>Jordan Example</TableCell>
                    <TableCell>Board member</TableCell>
                    <TableCell>West Jordan Symphony</TableCell>
                    <TableCell><Badge variant="good">Active</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Alex Example</TableCell>
                    <TableCell>Chair</TableCell>
                    <TableCell>West Jordan Youth Theatre</TableCell>
                    <TableCell><Badge variant="warn">Invited</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Sam Example</TableCell>
                    <TableCell>Staff</TableCell>
                    <TableCell>CASWJ</TableCell>
                    <TableCell><Badge variant="good">Active</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Riley Example</TableCell>
                    <TableCell>—</TableCell>
                    <TableCell>Example Chorale</TableCell>
                    <TableCell><Badge variant="muted">Access ended</Badge></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </section>

        <section id="colors" className="grid gap-4">
          <h2 className="font-heading text-xl">Colors</h2>
          <p>Balance on any screen: 55% white, 25% navy, 10% gold, 5% pink, 5% teal. Pink, gold, and teal are never text on white.</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {colors.map(([id, name, swatch]) => (
              <Card key={id} className="gap-2 py-4">
                <CardContent className="grid gap-2">
                  <div className={`h-12 rounded-md border border-border ${swatch}`} />
                  <StyleId id={id} />
                  <strong className="font-heading">{name}</strong>
                </CardContent>
              </Card>
            ))}
          </div>
          <GradientBand />
          <p className="text-sm text-muted-foreground">Dark theme uses deep navy backgrounds, near-white text, and gold primary buttons.</p>
        </section>

        <section id="type" className="grid gap-2">
          <h2 className="font-heading text-xl">Typography</h2>
          <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Monthly check-in</p>
          <h1 className="font-heading leading-tight tracking-tight text-h1-sm md:text-h1">Annual report</h1>
          <h2 className="font-heading text-xl">Reporting periods</h2>
          <h3 className="font-heading text-base">Your tasks this month</h3>
          <p className="font-heading text-6xl leading-none font-bold">8.4</p>
          <p>Enter attendance for each event this month.</p>
          <p className="text-sm text-muted-foreground">Calendar weeks run Sunday through Saturday.</p>
          <p className="text-sm text-muted-foreground">Portal / People / Jordan Example</p>
        </section>

        <section id="shape" className="grid gap-3">
          <h2 className="font-heading text-xl">Spacing and motion</h2>
          <p>4, 8, 12, 16, 24, 32, 40, 48. Buttons use 6px corners. Fields use the input radius. Cards use the card radius.</p>
          <Button>Press me</Button>
          <p className="text-sm text-muted-foreground">Press sinks to 95% and springs back. Nothing moves when the device asks for reduced motion.</p>
        </section>

        <section id="buttons" className="grid gap-4">
          <h2 className="font-heading text-xl">Buttons</h2>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2"><StyleId id="BTN-01" /><Button disabled={busy} onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 800); }}>{busy ? "Working…" : "Primary"}</Button></span>
            <span className="inline-flex items-center gap-2"><StyleId id="BTN-02" /><Button variant="outline">Outline</Button></span>
            <span className="inline-flex items-center gap-2"><StyleId id="BTN-04" /><Button size="sm">Small</Button></span>
            <span className="inline-flex items-center gap-2"><StyleId id="BTN-09" /><Button size="cta">Large call to action</Button></span>
            <span className="inline-flex items-center gap-2"><StyleId id="BTN-05" /><Button variant="link">Questions?</Button></span>
            <span className="inline-flex items-center gap-2"><StyleId id="BTN-10" /><Button size="icon" aria-label="Edit"><Menu /></Button></span>
          </div>
          <div className="rounded-lg bg-brand p-4">
            <span className="inline-flex items-center gap-2"><StyleId id="BTN-03" /><Button variant="gold">Gold on navy</Button></span>
          </div>
          <div className="flex items-center gap-2">
            <StyleId id="BTN-11" />
            {["Budget", "Forms"].map((name) => (
              <Toggle
                key={name}
                variant="outline"
                pressed={chip === name}
                onPressedChange={() => setChip(name)}
                className="h-11 rounded-md px-3 data-[pressed]:bg-primary data-[pressed]:text-primary-foreground"
              >
                {name === "Forms" ? <FileText /> : null}
                {name}
              </Toggle>
            ))}
          </div>
        </section>

        <section id="links" className="grid gap-3">
          <h2 className="font-heading text-xl">Links</h2>
          <div className="flex flex-wrap items-center gap-2">
            <StyleId id="LNK-01" />
            <span>Read the <a href="#links" className="text-teal-deep underline underline-offset-2">reporting guide</a> before you start.</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StyleId id="LNK-04" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink href="#overview">Portal</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbLink href="#tables">People</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Jordan Example</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </section>

        <section id="forms" className="grid max-w-xl gap-4">
          <h2 className="font-heading text-xl">Form fields</h2>
          <Field label="Email address" htmlFor="email">
            <Input id="email" type="email" defaultValue="jordan@example.com" />
          </Field>
          <div className="grid gap-2">
            <Label>Organization</Label>
            <Select defaultValue="wjs" items={{ wjs: "West Jordan Symphony" }}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="wjs">West Jordan Symphony</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Field label="What went well this season?" htmlFor="season">
            <Textarea id="season" defaultValue="Two sold-out concerts." />
          </Field>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              toast.success("Saved.");
            }}
          >
            <p className="m-0 text-sm text-muted-foreground">
              Profile form example. Sample values only. Submit stays on this page.
            </p>
            <CountedField id="bio" name="bio" label="Bio" prompt="A few sentences about you." defaultValue="" max={1000} long rows={4} />
            <Field label="Mailing address" htmlFor="guide-mailing">
              <Textarea id="guide-mailing" name="mailing" rows={3} defaultValue="" />
            </Field>
            <FormActions>
              <Button type="submit">Save profile</Button>
              <Button type="reset" variant="outline">
                Discard changes
              </Button>
            </FormActions>
          </form>
          <label className="flex min-h-11 items-center gap-3">
            <Checkbox defaultChecked />
            Send me a copy
          </label>
          <StyleId id="FLD-14" />
          <div className="flex gap-2" aria-label="Sign-in code">
            {digits.map((digit, index) => (
              <Input
                key={index}
                inputMode="numeric"
                maxLength={1}
                value={digit}
                aria-label={`Digit ${index + 1}`}
                className="size-11 px-0 text-center"
                onChange={(event) => {
                  const next = [...digits];
                  next[index] = event.target.value.replace(/\D/g, "").slice(-1);
                  setDigits(next);
                }}
              />
            ))}
          </div>
          <Field label="Attendance" htmlFor="attendance" error="Enter a whole number, 0 or more.">
            <Input id="attendance" aria-invalid />
          </Field>
        </section>

        <section id="messages" className="grid gap-3">
          <h2 className="font-heading text-xl">Messages</h2>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => toast.success("Saved.")}>
              Show saved toast
            </Button>
            <Button variant="outline" onClick={() => toast.error("Not saved. Something went wrong. Please try again.")}>
              Show error toast
            </Button>
          </div>
          <Alert>
            <AlertDescription>Your changes were saved.</AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>The file has 3 rows without an email address. Fix them and upload again.</AlertDescription>
          </Alert>
          <Card>
            <CardContent>This page shows sample data only.</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Report submitted</CardTitle>
              <CardDescription>Staff will review it within two weeks.</CardDescription>
            </CardHeader>
          </Card>
          <Badge variant="warn">Draft, not certified</Badge>
        </section>

        <section id="status" className="grid gap-3">
          <h2 className="font-heading text-xl">Status labels</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="good"><CircleCheck /> Approved</Badge>
            <Badge variant="warn"><Clock /> Draft</Badge>
            <Badge variant="bad"><CircleAlert /> Overdue</Badge>
            <Badge variant="muted"><CircleMinus /> Not started</Badge>
            <span className="inline-flex items-center gap-1.5 font-heading font-semibold"><Flag className="size-4" /> Needs attention</span>
            <Badge variant="good">Wellness</Badge>
            <Badge variant="warn">Impact</Badge>
            <span className="text-xs font-bold text-muted-foreground">Alex Example Staff</span>
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-gold text-xs font-bold text-brand">3</span>
          </div>
        </section>

        <section id="tables" className="grid gap-4">
          <h2 className="font-heading text-xl">Tables</h2>
          <StyleId id="TBL-01" />
          <Table>
            <TableHeader>
              <TableRow>
                {["Name", "Role", "Organization", "Status", "Count"].map((column) => (
                  <TableHead key={column}>{column}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>
                  <span className="block">Jordan Example</span>
                  <span className="block text-sm font-normal text-muted-foreground">jordan@example.com</span>
                </TableCell>
                <TableCell>Board member</TableCell>
                <TableCell>West Jordan Symphony</TableCell>
                <TableCell><Badge variant="good">Active</Badge></TableCell>
                <TableCell className="text-right tabular-nums">1,204</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Riley Example</TableCell>
                <TableCell>—</TableCell>
                <TableCell>Example Chorale</TableCell>
                <TableCell><Badge variant="muted">Access ended</Badge></TableCell>
                <TableCell className="text-muted-foreground">—</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <h3 className="font-heading text-base">Calendar</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Wk</TableHead>
                <TableHead>Sun</TableHead>
                <TableHead>Mon</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Week 10</TableCell>
                <TableCell>28</TableCell>
                <TableCell>
                  1
                  <a href="#tables" className="mt-1 block border-l-[3px] border-teal bg-teal/15 px-1 py-0.5 text-sm no-underline">
                    <strong>WJS</strong> Spring concert
                  </a>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </section>

        <section id="cards" className="grid gap-4">
          <h2 className="font-heading text-xl">Cards and surfaces</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Your tasks</CardTitle>
                <CardDescription>2 reports due this month.</CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Monthly check-in</CardTitle>
                <CardDescription>October, due Nov 15</CardDescription>
              </CardHeader>
            </Card>
            <div className="rounded-xl bg-brand p-6 text-on-brand">
              <Wordmark tone="white" />
              <h3 className="mt-4 font-heading text-base">2026 Annual Report</h3>
              <p>West Jordan Symphony</p>
            </div>
            <Card className="justify-center text-center">
              <CardHeader>
                <CardTitle>Thank you</CardTitle>
                <CardDescription>Your report is with CASWJ staff.</CardDescription>
              </CardHeader>
            </Card>
          </div>
          <p className="flex gap-4">
            <span className="grid"><strong className="font-heading text-2xl">438</strong><span className="text-sm text-muted-foreground">Last year</span></span>
            <span className="grid"><strong className="font-heading text-2xl">12</strong><span className="text-sm text-muted-foreground">Events</span></span>
          </p>
        </section>

        <section id="navigation" className="grid gap-4">
          <h2 className="font-heading text-xl">Navigation</h2>
          <div className="grid gap-4 md:grid-cols-[288px_1fr]">
            <nav aria-label="Sample menu" className="flex flex-col gap-2 rounded-xl bg-brand p-4 text-on-brand">
              <Wordmark tone="white" />
              <a href="#navigation" aria-current="page" className="flex min-h-11 items-center gap-2 rounded-[10px] bg-white/10 px-3 font-semibold no-underline">
                <Home className="size-5" /> Home
              </a>
              <a href="#tables" className="flex min-h-11 items-center gap-2 rounded-[10px] px-3 no-underline hover:bg-white/10">
                <Users className="size-5" /> People
              </a>
              <a href="#charts" className="flex min-h-11 items-center gap-2 rounded-[10px] px-3 no-underline hover:bg-white/10">
                <Calendar className="size-5" /> Reporting
              </a>
              <a href="https://wjarts.org" className="px-3 text-on-brand no-underline hover:text-gold">Back to wjarts.org</a>
            </nav>
            <div className="grid content-start gap-2">
              <nav aria-label="Report sections" className="grid gap-1">
                <a href="#navigation" className="flex min-h-11 items-center gap-2 no-underline"><span className="size-3.5 rounded-full bg-teal" /> 1. Organization</a>
                <a href="#navigation" className="flex min-h-11 items-center gap-2 no-underline"><span className="size-3.5 rounded-full bg-gold" /> 2. Programs</a>
                <a href="#navigation" className="flex min-h-11 items-center gap-2 no-underline">
                  <span className="size-3.5 rounded-full bg-pink" /> 3. Community impact
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-gold text-xs font-bold text-brand">3</span>
                </a>
              </nav>
              <p className="text-sm text-muted-foreground">7879 S 1530 W, Suite 600, West Jordan, UT 84088</p>
            </div>
          </div>
        </section>

        <section id="charts" className="grid gap-4">
          <h2 className="font-heading text-xl">Charts</h2>
          <p>Every number is also text. Missing data is never drawn as zero. A second series is dashed.</p>
          <ul className="flex list-none gap-4 p-0 text-sm">
            <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-chart-1" /> This year</li>
            <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-chart-2" /> Last year</li>
            <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-chart-3" /> Other</li>
          </ul>
          <div className="grid gap-6 md:grid-cols-2">
            <div><StyleId id="CHT-01" /><LineWithDots /></div>
            <div><StyleId id="CHT-09" /><AreaTotal /></div>
            <div><StyleId id="CHT-10" /><Columns /></div>
            <div><StyleId id="CHT-11" /><HorizontalBars /></div>
            <div><StyleId id="CHT-12" /><Donut /></div>
            <div><StyleId id="CHT-13" /><PieParts /></div>
            <div><StyleId id="CHT-03" /><GoalMeter /></div>
            <div><StyleId id="CHT-02" /><ChangeRows /></div>
            <div><StyleId id="CHT-15" /><BigNumber /></div>
            <div><StyleId id="CHT-16" /><ProgressRing /></div>
            <div><StyleId id="CHT-14" /><Waffle /></div>
            <div><StyleId id="CHT-17" /><BulletChart /></div>
            <div><StyleId id="CHT-19" /><StackedShare /></div>
            <div><StyleId id="CHT-20" /><HeatMap /></div>
          </div>
        </section>

        <section id="lists" className="grid gap-4">
          <h2 className="font-heading text-xl">Lists and threads</h2>
          <dl className="grid grid-cols-[140px_1fr] gap-2">
            <dt className="font-heading font-semibold">Email</dt><dd>jordan@example.com</dd>
            <dt className="font-heading font-semibold">Organization</dt><dd>West Jordan Symphony</dd>
          </dl>
          <ol className="grid list-decimal gap-2 pl-5">
            <li><strong className="font-heading">Approved</strong> by Alex Example, Nov 10</li>
            <li><strong className="font-heading">Submitted</strong> by Jordan Example, Nov 8</li>
          </ol>
        </section>

        <section id="icons" className="grid gap-2">
          <h2 className="font-heading text-xl">Icons</h2>
          <p className="flex items-center gap-2">Lucide, stroke 2. <Home className="size-5" aria-hidden /> 20px menu. <Flag className="size-[18px]" aria-hidden /> 18px inline.</p>
        </section>

        <section id="logo" className="grid gap-4">
          <h2 className="font-heading text-xl">Logo</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl bg-brand p-4"><StyleId id="LOG-01" /><Wordmark tone="white" /></div>
            <Card><CardContent><StyleId id="LOG-02" /><Wordmark tone="navy" /></CardContent></Card>
            <Card><CardContent><StyleId id="LOG-03" /><FlameBadge /></CardContent></Card>
          </div>
          <p className="text-sm text-muted-foreground">Wordmark and flame badge never appear together. The files are not recolored.</p>
        </section>

        <section id="loading" className="grid gap-3">
          <h2 className="font-heading text-xl">Loading</h2>
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-4 w-full" />
          <Button disabled>Submitting…</Button>
          <p className="text-sm text-muted-foreground">Saving… then Saved with the time.</p>
        </section>

        <section id="pages" className="grid gap-3">
          <h2 className="font-heading text-xl">Pages</h2>
          <Table>
            <TableHeader>
              <TableRow>
                {["Pages", "Layout", "Main styles"].map((column) => (
                  <TableHead key={column}>{column}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                ["Sign in, Privacy, Terms", "Public", "FLD-01, FLD-05, MSG-04"],
                ["People, Contacts", "List", "FLD-10, TBL-01, BTN-01"],
                ["Annual report", "Long report", "CRD-05, NAV-05, BTN-06"],
              ].map((row) => (
                <TableRow key={row[0]}>
                  {row.map((cell) => (
                    <TableCell key={cell}>{cell}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>

        <section id="review" className="grid gap-3">
          <h2 className="font-heading text-xl">2026 review</h2>
          <Table>
            <TableHeader>
              <TableRow>
                {["ID", "Recommendation", "Status"].map((column) => (
                  <TableHead key={column}>{column}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {review.map((row) => (
                <TableRow key={row[0]}>
                  {row.map((cell) => (
                    <TableCell key={cell}>{cell}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      </main>
    </>
  );
}

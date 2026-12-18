import { buttonVariants, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mc/ui";
import { ReviewFrame } from "./frame";

export default function ReviewPage() {
  return (
    <ReviewFrame>
      <p className="font-heading text-sm font-bold tracking-[0.12em] text-muted-foreground uppercase">Cultural Arts Society of West Jordan</p>
      <h1 className="mt-2 font-heading text-h1-sm leading-tight font-bold md:text-h1">CASWJ tools: paths forward</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Use the slides in the meeting. Leave the one-page comparison with Dillon afterward. Arrow keys move the slides. A button shows speaker notes.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Five-slide walkthrough</CardTitle>
            <CardDescription className="text-base">History, the problem, the shared foundation, and the three options.</CardDescription>
          </CardHeader>
          <CardContent>
            <a className={buttonVariants()} href="/review/slides">Open the slides</a>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">One-page leave-behind</CardTitle>
            <CardDescription className="text-base">Print landscape. Same questions for each option, plus the real costs.</CardDescription>
          </CardHeader>
          <CardContent>
            <a className={buttonVariants({ variant: "outline" })} href="/review/leave-behind">Open the comparison</a>
          </CardContent>
        </Card>
      </div>
    </ReviewFrame>
  );
}

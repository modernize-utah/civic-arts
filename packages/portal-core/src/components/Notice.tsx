import { Alert, AlertDescription, Badge as StatusBadge } from "@mc/ui";
import { CircleAlert, CircleCheck, CircleMinus, Clock } from "lucide-react";
import { MESSAGES } from "../admin/messages";

// Result banner after a save. Success confirmations toast instead of sitting at the top of the page.
// Problems stay inline and are also toasted. Standing notices with custom children still render.
export function Notice({ msg, children }: { msg?: string; children?: React.ReactNode }) {
  const m = msg ? MESSAGES[msg] : undefined;
  if (!m && !children) return null;
  const tone = m?.tone ?? "info";
  if (tone === "problem") {
    return (
      <ProblemMessage>
        {m && <p>{m.text}</p>}
        {children}
      </ProblemMessage>
    );
  }
  if (!m && children) {
    return (
      <Alert role="status">
        <AlertDescription>{children}</AlertDescription>
      </Alert>
    );
  }
  if (children) return <>{children}</>;
  return null;
}

// MSG-06 (style batch 1): a problem message with a navy alert icon and a hidden "Problem:" prefix, so the
// meaning does not rest on the pink bar alone. Children are the message: text, paragraphs, or a list.
export function ProblemMessage({
  children,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "p";
}) {
  const Body = as === "p" ? "span" : "div";
  return (
    <Alert variant="destructive" className={className}>
      <CircleAlert aria-hidden="true" />
      <Body>
        <span className="sr-only">Problem: </span>
        {children}
      </Body>
    </Alert>
  );
}

// BDG-10 (style batch 1): an icon per state in place of the dot. The words still carry the meaning.
const BADGE_ICONS = { good: CircleCheck, warn: Clock, bad: CircleAlert, muted: CircleMinus } as const;

export function Badge({
  tone,
  children,
  className,
  title,
}: {
  tone: "good" | "warn" | "muted" | "bad";
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  const Icon = BADGE_ICONS[tone];
  return (
    <StatusBadge variant={tone} title={title} className={className}>
      <Icon aria-hidden="true" />
      {children}
    </StatusBadge>
  );
}

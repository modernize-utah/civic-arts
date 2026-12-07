import type { ReactNode } from "react";
import { cn } from "../../cn";

export function ContentSection({
  title,
  description,
  children,
  level = 2,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  level?: 2 | 3;
  className?: string;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <section className={cn("grid gap-3", className)}>
      <div className="min-w-0">
        <Heading className={cn("font-heading font-semibold", level === 2 ? "text-xl" : "text-base")}>{title}</Heading>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

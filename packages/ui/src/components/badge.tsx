"use client";

import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../cn"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-[var(--radius-pill)] border border-transparent px-2.5 py-0.5 text-sm font-medium normal-case whitespace-nowrap no-underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 aria-invalid:border-destructive aria-invalid:ring-destructive/30 [&>svg]:pointer-events-none [&>svg]:size-3.5!",
  {
    variants: {
      variant: {
        default: "bg-primary/10 text-primary",
        secondary: "bg-secondary text-secondary-foreground",
        destructive: "bg-destructive/10 text-destructive",
        outline: "border-border bg-card text-foreground",
        ghost: "text-foreground hover:bg-muted",
        link: "text-teal-deep underline underline-offset-2",
        good: "h-auto gap-1.5 rounded-full border-status-good-line bg-status-good px-2.5 py-[3px] font-heading text-[13px] font-bold text-navy before:size-2 before:rounded-full before:bg-current before:content-[''] has-[svg]:before:hidden",
        warn: "h-auto gap-1.5 rounded-full border-status-warn-line bg-status-warn px-2.5 py-[3px] font-heading text-[13px] font-bold text-navy before:size-2 before:rounded-full before:bg-current before:content-[''] has-[svg]:before:hidden",
        bad: "h-auto gap-1.5 rounded-full border-status-bad-line bg-status-bad px-2.5 py-[3px] font-heading text-[13px] font-bold text-navy before:size-2 before:rounded-full before:bg-current before:content-[''] has-[svg]:before:hidden",
        muted: "h-auto gap-1.5 rounded-full border-rule bg-mist px-2.5 py-[3px] font-heading text-[13px] font-bold text-navy before:size-2 before:rounded-full before:bg-current before:content-[''] has-[svg]:before:hidden",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }

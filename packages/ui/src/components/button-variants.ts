import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[var(--radius-button)] border border-transparent bg-clip-padding font-heading text-base font-bold tracking-[0.5px] whitespace-nowrap no-underline outline-none select-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:not-aria-[haspopup]:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[inset_0_-3px_0_var(--edge)] hover:bg-primary/90",
        outline:
          "border-2 border-primary bg-card text-foreground hover:bg-muted aria-expanded:bg-muted aria-expanded:text-foreground",
        gold: "bg-gold text-brand shadow-[inset_0_-3px_0_var(--band-navy)] hover:bg-gold-hover",
        secondary:
          "border-border bg-background text-foreground hover:bg-muted aria-expanded:bg-muted aria-expanded:text-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:ring-destructive/30",
        link: "h-auto border-0 bg-transparent px-0 font-sans text-base font-medium text-brand-accent underline decoration-1 underline-offset-2 hover:bg-transparent hover:text-foreground",
      },
      size: {
        default: "h-11 gap-2 px-4",
        xs: "h-7 gap-1 px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1.5 px-3 text-sm has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-5",
        cta: "h-[52px] gap-2 rounded-xl px-6 text-base",
        icon: "size-11",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

/** Icon-only control (TBL-06 / BTN-10): 44×44 bordered square for edit links in tables. */
const iconButtonClassName =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-paper p-0 text-navy no-underline transition-colors hover:bg-mist hover:text-navy active:scale-95 motion-reduce:active:scale-100 [&_svg]:h-5 [&_svg]:w-5";

export { buttonVariants, iconButtonClassName };
export type ButtonVariantProps = VariantProps<typeof buttonVariants>;

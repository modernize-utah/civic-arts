/**
 * Tailwind class strings for staff comments, board scoring, results, and the meeting view.
 */

export const linkButtonClass =
  "min-h-11 cursor-pointer border-0 bg-transparent p-0 font-[inherit] text-teal-deep underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--caswj-focus)]";

export const commentsClass = "my-3 grid gap-3";

export const commentsHeadClass =
  "m-0 font-heading text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground";

export const commentAddClass = "justify-self-start";

export const commentThreadClass =
  "grid justify-items-start gap-2 rounded-r-lg border border-border border-l-4 border-l-gold bg-paper px-4 py-3 [&_[data-slot=button]]:mr-2";

export const commentThreadResolvedClass = `${commentThreadClass} border-l-teal [&_summary]:flex [&_summary]:min-h-11 [&_summary]:cursor-pointer [&_summary]:items-center`;

export const commentClass = "w-full";

export const commentReplyClass = `${commentClass} ml-2 border-l-2 border-border pl-3`;

export const commentWhoClass = "m-0";

export const commentTagClass =
  "ml-2 rounded-full bg-mist px-2 py-[3px] font-heading text-[11px] font-bold uppercase tracking-[0.08em]";

export const commentBodyClass = "mt-1 whitespace-pre-wrap";

export const commentBoxClass = "grid w-full gap-2 [&_label]:font-bold";

export const railCountClass =
  "h-[22px] min-w-[22px] shrink-0 rounded-full bg-gold px-2 text-center font-heading text-xs font-bold leading-[22px] text-[var(--caswj-on-accent)]";

export const scoresClass = "my-4 grid grid-cols-2 gap-4 max-[560px]:grid-cols-1";

const scoreBaseClass =
  "score relative overflow-hidden rounded-xl bg-brand p-6 text-on-brand shadow-[inset_0_0_0_1px_var(--caswj-edge-brand)] after:absolute after:inset-x-0 after:bottom-0 after:h-1.5 after:content-['']";

export const scoreOverallClass =
  `${scoreBaseClass} col-span-full flex flex-wrap items-end gap-x-8 gap-y-2 p-8 after:bg-gold`;

export const scoreWellnessClass = `${scoreBaseClass} after:bg-teal`;

export const scoreImpactClass = `${scoreBaseClass} after:bg-pink`;

export const scoreBigOverallClass =
  "font-heading text-[96px] font-bold leading-none tracking-[-0.03em] text-gold max-[560px]:text-[72px] [&_small]:ml-3 [&_small]:text-[32px] [&_small]:text-[var(--caswj-on-brand-soft)]";

export const scoreBigWellnessClass =
  "font-heading text-[56px] font-bold leading-none tracking-[-0.03em] text-teal [&_small]:ml-2 [&_small]:text-[22px] [&_small]:text-[var(--caswj-on-brand-soft)]";

export const scoreBigImpactClass =
  "font-heading text-[56px] font-bold leading-none tracking-[-0.03em] text-pink [&_small]:ml-2 [&_small]:text-[22px] [&_small]:text-[var(--caswj-on-brand-soft)]";

export const scoreNameClass = "mt-3 font-heading text-xs font-bold uppercase tracking-[0.12em]";

export const scoreNameOverallClass = "mt-0 font-heading text-[15px] font-bold uppercase tracking-[0.12em]";

export const scoreWeightClass = "mt-1 text-base text-[var(--caswj-on-brand-soft)]";

export const scoreWeightOverallClass = "text-base text-[var(--caswj-on-brand-soft)]";

export const bandsClass =
  "mt-3 grid grid-cols-5 overflow-hidden rounded-xl border border-border max-md:grid-cols-1";

export const bandClass =
  "relative border-r border-border bg-paper px-3 pb-3 pt-4 text-base last:border-r-0 before:absolute before:inset-x-0 before:top-0 before:h-1 before:content-[''] max-md:border-r-0 max-md:border-b max-md:border-border [&_b]:mb-1 [&_b]:block [&_b]:font-heading [&_b]:text-base [&_b]:font-bold [&_b]:leading-tight";

export const bandLowClass = `${bandClass} before:bg-pink`;

export const bandMidClass = `${bandClass} before:bg-gold`;

export const bandSplitClass =
  `${bandClass} before:bg-[linear-gradient(90deg,_var(--caswj-gold)_50%,_var(--caswj-teal)_50%)]`;

export const bandHighClass = `${bandClass} before:bg-teal`;

export const bandOnClass = "bg-mist";

export const scorerClass = "mt-3 flex flex-wrap gap-2";

export const scorerButtonClass =
  "relative h-11 w-11 cursor-pointer overflow-hidden rounded-lg border-0 bg-paper p-0 pb-[3px] font-heading text-base font-bold tracking-[0.5px] text-navy shadow-[inset_0_0_0_1px_var(--caswj-rule)] after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:content-[''] hover:bg-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--caswj-focus)] aria-checked:bg-primary aria-checked:text-primary-foreground aria-checked:shadow-none disabled:cursor-default disabled:opacity-60 aria-checked:disabled:opacity-100";

export const scorerLowClass = `${scorerButtonClass} after:bg-pink`;

export const scorerMidClass = `${scorerButtonClass} after:bg-gold`;

export const scorerHighClass = `${scorerButtonClass} after:bg-teal`;

export const adviceClass = "mt-4 rounded-r-lg border-l-4 border-l-gold bg-status-warn px-4 py-3 [&_b]:font-heading";

export const criterionClass = "[&_h4]:mx-auto [&_h4]:my-0 [&_h4]:mr-0 [&_h4]:text-base [&>p]:m-0";

export const scoringClass = "mt-8 border-t-4 border-navy pt-6";

export const scoreGroupClass = "score-group my-6 grid gap-4 [&_h3]:m-0";

export const scoreLeftClass = "font-bold";

export const boardStepsClass =
  "[&_ol]:my-4 [&_ol]:flex [&_ol]:list-none [&_ol]:flex-wrap [&_ol]:gap-2 [&_ol]:p-0 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:gap-2 [&_a]:rounded-full [&_a]:border [&_a]:border-border [&_a]:bg-paper [&_a]:py-0 [&_a]:pl-2 [&_a]:pr-4 [&_a]:font-semibold [&_a]:text-navy [&_a]:no-underline [&_a[aria-current=step]]:border-primary [&_a[aria-current=step]]:bg-primary [&_a[aria-current=step]]:text-primary-foreground [&_a[aria-current=step]_[data-ui~=hint]]:text-primary-foreground [&_a:focus-visible]:outline [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-[var(--caswj-focus)]";

export const stepNumClass =
  "inline-flex h-[30px] w-[30px] items-center justify-center rounded-full bg-mist font-heading text-sm font-bold text-navy";

export const boardGoClass = "my-8 border-t border-border pt-4";

export const scoreTableClass = "score-table [&_th[scope=row]]:max-w-[22rem] [&_th[scope=row]]:font-semibold [&_caption]:py-2 [&_caption]:font-bold";

export const recsClass = "grid gap-3 pl-6 [&_p]:my-0.5";

export const finalHeadClass = "mb-4 flex flex-wrap items-center gap-x-6 gap-y-3";

export const presentTitleClass = "text-5xl";

export const presentBigClass = "text-[1.375rem]";

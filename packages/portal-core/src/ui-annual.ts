/**
 * Tailwind class strings for the monthly check-in, annual report, summary, and photos.
 * Cover-art gradients, the rail scrim sibling, main:has(rail), and phone chart-point
 * scale stay in annual.css / charts.css.
 */

export const mutedClass = "text-muted-foreground";

export const kickerClass =
  "m-0 font-heading text-xs font-bold uppercase leading-none tracking-[0.12em] text-muted-foreground";

export const checkinHeadClass = "mb-2 mt-6 [&_h2]:my-2";

export const checkinDueClass = "flex flex-wrap items-center gap-x-4 gap-y-2";

export const besideClass = "my-2 flex flex-wrap gap-3";

export const factClass = "m-0 rounded-lg bg-mist px-3 py-2 text-base [&_b]:block [&_b]:font-heading [&_b]:text-lg";

export const questionClass = "my-6 border-l-4 border-border py-1 pl-4 [&_h4]:mb-2 [&_h4]:mt-0 [&_h4]:text-base";

export const questionNeedsClass = `${questionClass} border-l-pink`;

export const questionMetaClass = "my-2 flex flex-wrap gap-2";

export const answerFieldClass = "answer-field";

export const answerNumberClass = "max-w-48";

export const answerLockedClass =
  "answer-locked my-1 whitespace-pre-wrap rounded-none border-0 border-l-[3px] border-l-border bg-transparent py-1 pl-4 pr-0";

export const answerEntriesClass = "m-0 border-0 p-0";

export const answerVenuesClass = "answer-venues";

export const historyTextClass = "whitespace-pre-wrap";

export const flagClass =
  "inline-flex items-center gap-2 rounded-full border border-status-bad-line bg-status-bad py-2 pl-2 pr-3 font-heading text-xs font-bold leading-none tracking-[0.04em] text-navy [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:shrink-0";

export const factorClass =
  "inline-flex items-center gap-2 rounded-full border border-border bg-paper px-3 py-2 font-heading text-xs font-bold uppercase leading-none tracking-[0.12em] text-navy before:h-2.5 before:w-2.5 before:rounded-full before:content-['']";

export const factorWellnessClass = `${factorClass} before:bg-teal`;

export const factorImpactClass = `${factorClass} before:bg-pink`;

export const reportSectionClass = "scroll-mt-4";

export const sectionFootClass = "mt-6 flex items-center justify-end gap-3 border-t border-border pt-4";

export const sectionConfirmClass = "mt-6 border-t border-border pt-4";

export const approveClass =
  "m-0 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border-2 border-navy bg-paper px-3 font-heading text-sm font-bold leading-none text-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--caswj-focus)] aria-disabled:cursor-default aria-disabled:border-muted-foreground aria-disabled:text-muted-foreground max-md:px-4 max-md:py-2 [&_svg]:h-[22px] [&_svg]:w-[22px] [&_svg]:shrink-0 [&_span]:max-w-0 [&_span]:overflow-hidden [&_span]:opacity-0 [&_span]:transition-[max-width,opacity,margin] [&_span]:duration-200 [&_span]:ease-out hover:[&_span]:ml-2 hover:[&_span]:max-w-[min(720px,70vw)] hover:[&_span]:opacity-100 focus-visible:[&_span]:ml-2 focus-visible:[&_span]:max-w-[min(720px,70vw)] focus-visible:[&_span]:opacity-100 max-md:[&_span]:ml-2 max-md:[&_span]:max-w-full max-md:[&_span]:whitespace-normal max-md:[&_span]:text-left max-md:[&_span]:opacity-100 motion-reduce:[&_span]:transition-none";

export const approveDoneClass = "border-primary bg-primary text-primary-foreground";

export const approveStaticClass =
  "cursor-default [&_span]:ml-2 [&_span]:max-w-[min(720px,70vw)] [&_span]:opacity-100";

export const coverArtClass =
  "cover-art flex min-h-[200px] items-center justify-center px-8 py-10 [&_img]:h-auto [&_img]:w-[min(340px,_80%)]";

export const coverArtCompactClass =
  "cover-art flex min-h-28 items-center justify-center px-8 py-6 [&_img]:h-auto [&_img]:w-[min(240px,_70%)]";

export const coverInnerClass = "inner grid gap-3 p-8";

export const coverKickerClass = `kicker ${kickerClass} text-gold`;

export const coverTitleClass = "m-0 text-[40px] text-on-brand";

export const coverTitleCompactClass = "m-0 text-[32px] text-on-brand";

export const coverOrgClass = "org m-0 font-heading text-[22px] font-bold leading-tight";

export const coverDueClass =
  "due flex flex-wrap gap-x-6 gap-y-2 text-[var(--caswj-on-brand-soft)] [&_strong]:text-on-brand";

export const coverDaysLeftSoonClass = "days-left soon text-gold";

export const coverNoteClass = "cover-note m-0 text-[var(--caswj-on-brand-soft)]";

export const coverBadgeClass = "mr-2";

export const progressClass = "h-2.5 overflow-hidden rounded-full bg-white/15 [&_span]:block [&_span]:h-full [&_span]:bg-gold";

export const annualClass = "overflow-x-clip pl-14 max-md:pl-0 md:pl-0";

export const railClass =
  "rail group/rail fixed z-40 top-1/2 -translate-y-1/2 left-[calc(var(--caswj-sidebar-width)+12px)] max-md:bottom-4 max-md:left-auto max-md:right-3 max-md:top-auto max-md:translate-y-0";

export const railNavClass =
  "w-max max-w-12 overflow-hidden rounded-2xl bg-brand px-2 py-3 shadow-[inset_0_0_0_1px_var(--caswj-edge-brand),var(--caswj-shadow-float)] transition-[max-width] duration-200 ease-out group-hover/rail:max-w-[min(480px,calc(100vw-32px))] group-has-[:focus-visible]/rail:max-w-[min(480px,calc(100vw-32px))] max-md:group-hover/rail:max-w-[248px] max-md:group-has-[:focus-visible]/rail:max-w-[248px] max-md:group-focus-within/rail:max-w-[248px] motion-reduce:transition-none";

export const railHeadClass =
  "rail-head mb-2 flex min-h-10 items-center gap-3 border-b border-white/20 px-1 pb-2 text-on-brand max-md:group-[:not(:hover):not(:focus-within)]/rail:mb-0 max-md:group-[:not(:hover):not(:focus-within)]/rail:border-b-0 max-md:group-[:not(:hover):not(:focus-within)]/rail:pb-0 [&_svg]:h-6 [&_svg]:w-6 [&_svg]:shrink-0";

export const railTitleClass =
  "whitespace-nowrap font-heading text-xs font-bold uppercase leading-none tracking-[0.12em] text-on-brand opacity-0 transition-opacity duration-[120ms] ease-out group-hover/rail:opacity-100 group-has-[:focus-visible]/rail:opacity-100 max-md:group-focus-within/rail:opacity-100 motion-reduce:transition-none";

export const railListClass =
  "m-0 grid list-none gap-0.5 p-0 max-md:hidden max-md:group-hover/rail:grid max-md:group-focus-within/rail:grid";

export const railLinkClass =
  "flex min-h-11 items-center gap-3 whitespace-nowrap rounded-lg px-1 text-on-brand no-underline hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--caswj-focus-on-brand)]";

export const railNameClass =
  "font-sans text-[15px] font-semibold leading-tight opacity-0 transition-opacity duration-[120ms] ease-out group-hover/rail:opacity-100 group-has-[:focus-visible]/rail:opacity-100 max-md:whitespace-normal max-md:group-focus-within/rail:opacity-100 motion-reduce:transition-none";

export const railStateClass =
  "ml-auto pl-6 pr-2 font-heading text-[11px] font-bold uppercase leading-none tracking-[0.08em] text-[var(--caswj-on-brand-soft)] opacity-0 transition-opacity duration-[120ms] ease-out group-hover/rail:opacity-100 group-has-[:focus-visible]/rail:opacity-100 max-md:hidden motion-reduce:transition-none";

export const railScrimClass =
  "pointer-events-none fixed inset-0 z-[35] opacity-0 bg-[var(--caswj-scrim)] transition-opacity duration-200 ease-out motion-reduce:transition-none";

export const railDotClass =
  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-white/60 [&_svg]:h-3.5 [&_svg]:w-3.5";

export const railDotApprovedClass = `${railDotClass} border-teal bg-teal [&_svg]:h-4 [&_svg]:w-4`;

export const railDotDraftClass = `${railDotClass} border-gold bg-gold`;

export const railDotAttentionClass = `${railDotClass} border-pink bg-pink [&_svg]:h-5 [&_svg]:w-5`;

export const railDotEmptyClass = `${railDotClass} bg-transparent`;

export const trackingClass = "grid gap-2 pl-6";

export const ackClass =
  "my-4 grid gap-2 [&_div]:flex [&_div]:flex-wrap [&_div]:gap-x-3 [&_div]:gap-y-1 [&_dt]:min-w-56 [&_dt]:font-bold [&_dd]:m-0";

export const thanksArtClass = "cover-art thanks-art min-h-6 p-0";

export const inlineFormFieldClass = "flex-[1_1_18rem]";

export const stackFormClass = "grid max-w-xl gap-3";

export const questionListClass = "[&_li]:my-3";

export const questionRetiredClass = "opacity-60";

export const reminderListClass = "grid gap-2 pl-6";

export const photoDropClass = "rounded-xl border-2 border-dashed border-border bg-paper p-6 text-center [&_label]:cursor-pointer";

export const photoDropOverClass = "border-teal-deep bg-mist";

export const photosClass = "mt-4 grid list-none gap-4 p-0 grid-cols-[repeat(auto-fill,_minmax(220px,_1fr))]";

export const photoClass = "photo group/photo m-0 overflow-hidden rounded-xl border border-border bg-paper";

export const photoPreviewClass =
  "ph relative flex aspect-video w-full items-center justify-center overflow-hidden border-0 bg-mist p-0 [&_img]:h-full [&_img]:w-full [&_img]:object-cover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--caswj-focus)]";

export const photoPreviewButtonClass = `${photoPreviewClass} cursor-pointer`;

export const photoExpandClass =
  "absolute right-2 top-2 inline-flex h-[30px] w-[30px] items-center justify-center rounded-md bg-[rgba(0,_24,_54,_0.45)] text-on-brand opacity-55 group-hover/photo:bg-[rgba(0,_24,_54,_0.7)] group-hover/photo:opacity-100 group-has-[:focus-visible]/photo:bg-[rgba(0,_24,_54,_0.7)] group-has-[:focus-visible]/photo:opacity-100 [&_svg]:h-4 [&_svg]:w-4";

export const photoTagsClass = "flex flex-wrap items-center gap-x-3 gap-y-2 px-3 pt-3";

export const photoDimsClass = "text-xs text-muted-foreground";

export const photoMetaClass =
  "grid gap-2 p-3 text-base [&_label]:font-heading [&_label]:text-[13px] [&_label]:font-bold [&_label]:leading-tight [&_p]:m-0";

export const photoReqClass = "ml-2 font-sans text-[11px] font-semibold leading-none text-muted-foreground";

export const photoMetaActionsClass = "flex flex-wrap items-center gap-2";

export const flagLineClass = "my-3";

export const photoDialogClass =
  "max-w-[min(960px,_calc(100vw-32px))] rounded-xl border-0 p-0 backdrop:bg-[rgb(var(--caswj-shade)/0.6)]";

export const photoDialogBodyClass = "grid gap-2 p-4";

export const photoLargeClass = "mx-auto block max-h-[70vh] max-w-full object-contain";

export const reportViewClass =
  "report-view [&_[data-ui~=section-head]]:mt-8 [&_[data-ui~=section]>[data-ui~=section-head]:first-child]:mt-0";

export const missingListClass =
  "m-0 columns-2 pl-5 [column-gap:2rem] [&_li]:mb-2 [&_li]:mt-0 [&_li]:[break-inside:avoid]";

export const trackedAreaClass = "[&+&]:mt-8";

export const areaHeadClass =
  "mb-2 mt-6 border-l-4 border-l-gold pl-3 font-heading text-xl font-bold leading-tight tracking-[-0.01em]";

export const figuresClass = "m-0";

export const figureClass =
  "grid items-baseline gap-x-6 gap-y-1 border-b border-border py-3 grid-cols-[minmax(0,_1.6fr)_minmax(7rem,_auto)_minmax(0,_1.4fr)] last:border-b-0 max-md:grid-cols-[minmax(0,_1fr)_auto] [&_dt]:font-semibold [&_dd]:m-0";

export const figureValueClass =
  "whitespace-nowrap text-right font-heading text-lg font-bold leading-tight tabular-nums";

export const figureNoteClass = "text-sm text-muted-foreground max-md:col-span-full";

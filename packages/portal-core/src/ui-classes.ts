/**
 * Shared Tailwind class strings for portal/admin layout primitives.
 * Pair each with a matching `data-ui` token so remaining structural CSS
 * (SPC-01, nested flatten, sticky tables, select pickers) can still find them.
 */

/** Card section on the panel background. */
export const sectionClass =
  "mt-6 rounded-xl border border-border bg-paper p-6 [&_h2]:mb-3 [&_h2]:mt-0 [&_h2]:text-xl [&_>_:last-child]:mb-0";

/** Surface card. */
export const cardClass =
  "rounded-xl border border-border bg-card p-6 [&_h2]:mb-2 [&_h2]:mt-0 [&_h2]:text-lg [&_p]:m-0 [&_p]:text-ink-soft";

/** Notice / empty-state card. */
export const noticeClass =
  "rounded-xl border border-border bg-card p-6 [&_p]:m-0 [&_p]:text-ink-soft [&_p+p]:mt-2";

/** Scrollable table card. */
export const tableWrapClass =
  "relative my-3 overflow-x-auto rounded-xl border border-border bg-paper px-3 py-1";

/** Filter row. */
export const filtersClass =
  "mb-4 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] items-end gap-4 [&_label]:font-heading [&_label]:text-[0.9375rem] [&_label]:font-bold";

/** Standard stacked form. */
export const formClass =
  "my-4 grid gap-2 [&_label]:font-heading [&_label]:text-[0.9375rem] [&_label]:font-bold [&_[data-slot=button]]:mt-2 [&_[data-slot=button]]:justify-self-start";

/** Form laid out as a responsive grid. */
export const formGridClass =
  "my-4 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] items-start gap-4 [&>fieldset]:col-span-full [&>.field-wide]:col-span-full [&>[data-ui~=hint]]:col-span-full [&>[data-ui~=check]]:col-span-full [&>[data-ui~=form-actions]]:col-span-full [&>h3]:col-span-full [&>h3]:mb-0 [&>h3]:mt-2 [&_label]:font-heading [&_label]:text-[0.9375rem] [&_label]:font-bold";

/** Single labeled control. */
export const fieldClass =
  "m-0 grid min-w-0 gap-2 [&_label]:font-heading [&_label]:text-[0.9375rem] [&_label]:font-bold [&_legend]:font-heading [&_legend]:text-[0.9375rem] [&_legend]:font-bold";

/** Grouped fields. A labeled group, not a box inside the form. */
export const fieldsetFieldClass =
  `${fieldClass} rounded-none border-0 border-l-[3px] border-l-border py-1 pl-4 pr-0`;

/** Supporting text under a control. */
export const hintClass = "m-0 text-[0.9375rem] text-muted-foreground";

/** Button row under a form. */
export const formActionsClass = "flex flex-wrap gap-3";

/** Compact horizontal form. */
export const inlineFormClass = "flex flex-wrap items-end gap-3";

/** Checkbox / radio row. */
export const checkClass = "flex min-h-11 items-center gap-3";

/** Validation / error line. */
export const fieldProblemClass = "m-0 font-semibold text-[var(--pink)]";

/** Autosave status line. */
export const saveStateClass = "m-0 mt-1 min-h-[1.5em] text-[0.9375rem] text-ink-soft";

/** Autosave error. */
export const saveStateProblemClass = "m-0 mt-1 min-h-[1.5em] text-[0.9375rem] font-semibold text-navy";

/** Small uppercase label above content. */
export const labelClass =
  "mb-1 font-heading text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground";

/** Chip toggle. */
export const chipClass =
  "relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-input bg-paper px-4 font-sans text-[15px] font-semibold leading-none text-navy no-underline transition-[background-color,color,transform] duration-200 hover:bg-mist active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--caswj-focus)] disabled:cursor-progress disabled:scale-100 disabled:opacity-55 aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:font-bold aria-pressed:text-primary-foreground aria-[current=true]:border-transparent aria-[current=true]:bg-primary aria-[current=true]:font-bold aria-[current=true]:text-primary-foreground has-[:checked]:border-transparent has-[:checked]:bg-primary has-[:checked]:font-bold has-[:checked]:text-primary-foreground has-[>input:focus-visible]:outline has-[>input:focus-visible]:outline-2 has-[>input:focus-visible]:outline-offset-2 has-[>input:focus-visible]:outline-[var(--caswj-focus)] [&_input[type=radio]]:pointer-events-none [&_input[type=radio]]:absolute [&_input[type=radio]]:m-0 [&_input[type=radio]]:h-px [&_input[type=radio]]:w-px [&_input[type=radio]]:opacity-0";

/** Chip row wrapper. */
export const chipRowClass = "flex flex-wrap gap-2";

/** Text, date, and number inputs. */
export const inputClass =
  "min-h-11 w-full min-w-0 rounded-lg border border-input bg-paper px-3 [font:inherit] text-navy read-only:bg-mist aria-busy:cursor-progress aria-busy:border-border aria-busy:bg-mist aria-busy:text-muted-foreground";

/** Native select. */
export const selectClass = inputClass;

/** Multi-line answer. */
export const textareaClass =
  "w-full min-h-[140px] min-w-0 resize-y rounded-lg border border-input bg-paper p-3 [font:inherit] leading-normal text-navy";

/** Checkbox or radio that is not hidden inside a chip. */
export const checkInputClass = "h-[22px] w-[22px] accent-[var(--caswj-fill-strong)]";

/** File picker. */
export const fileInputClass =
  `${inputClass} cursor-pointer py-2 file:mr-3 file:min-h-7 file:cursor-pointer file:rounded-[6px] file:border-2 file:border-navy file:bg-paper file:px-3 file:font-heading file:font-bold file:text-navy`;

/** Standard data table. Sticky columns and phone cards stay in tables.css. */
export const tableClass =
  "w-full border-collapse text-[0.9375rem] tabular-nums [&_th]:border-b-2 [&_th]:border-navy [&_th]:px-3 [&_th]:py-3 [&_th]:text-left [&_th]:font-heading [&_th]:text-[0.8125rem] [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-muted-foreground [&_.num]:text-right [&_td]:h-12 [&_td]:border-b [&_td]:border-border [&_td]:p-3 [&_td]:align-top [&_tbody_tr:last-child_td]:border-b-0 [&_tbody_th]:border-b [&_tbody_th]:border-border [&_tbody_th]:p-3 [&_tbody_th]:text-left [&_tbody_th]:align-top [&_tbody_th]:text-[0.9375rem] [&_tbody_th]:font-bold [&_tbody_th]:normal-case [&_tbody_th]:tracking-normal [&_tbody_th]:whitespace-normal [&_tbody_tr:last-child_th]:border-b-0 [@media(hover:hover)]:[&_tbody_tr]:transition-colors [@media(hover:hover)]:[&_tbody_tr]:duration-[var(--dur-quick)] [@media(hover:hover)]:[&_tbody_tr:hover]:bg-panel";

/** Status banner. */
export const messageClass =
  "rounded-lg border border-border border-l-[6px] border-l-navy bg-paper px-4 py-3 text-navy";

/** Confirmation panel. */
export const confirmClass =
  "max-w-[560px] rounded-xl border border-border border-l-[6px] border-l-navy bg-paper p-6 [&_h1]:text-2xl";

/** Annual / summary cover. */
export const coverClass =
  "my-6 overflow-hidden rounded-xl bg-brand text-on-brand shadow-[inset_0_0_0_1px_var(--caswj-edge-brand)] [&_.cover-art]:flex [&_.cover-art]:min-h-[200px] [&_.cover-art]:items-center [&_.cover-art]:justify-center [&_.cover-art]:px-8 [&_.cover-art]:py-10 [&_.cover-art_img]:h-auto [&_.cover-art_img]:w-[min(340px,80%)] [&_.inner]:grid [&_.inner]:gap-3 [&_.inner]:p-8 [&_.kicker]:text-gold [&_h2]:m-0 [&_h2]:text-[40px] [&_h2]:text-on-brand [&_.org]:m-0 [&_.org]:font-heading [&_.org]:text-[22px] [&_.org]:font-bold [&_.org]:leading-tight [&_.due]:flex [&_.due]:flex-wrap [&_.due]:gap-x-6 [&_.due]:gap-y-2 [&_.due]:text-[var(--caswj-on-brand-soft)] [&_.due_strong]:text-on-brand [&_.due_.days-left.soon]:text-gold [&_.cover-note]:m-0 [&_.cover-note]:text-[var(--caswj-on-brand-soft)]";

/** Compact cover used on the summary. */
export const coverCompactClass =
  "[&_.cover-art]:min-h-28 [&_.cover-art]:px-8 [&_.cover-art]:py-6 [&_.cover-art_img]:w-[min(240px,70%)] [&_h2]:text-[32px] [&_[data-slot=badge]]:mr-2";

/** Section heading row. */
export const sectionHeadClass =
  "mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-b-2 border-navy pb-3 [&_h3]:m-0 [&_h3]:mr-auto";

/** Draft / cancelled flag. */
export const draftFlagClass = "border-l-4 border-l-status-warn-line bg-status-warn px-4 py-3 text-navy";

/** Secondary line under a table value. */
export const cellSubClass = "text-sm text-muted-foreground max-md:font-sans max-md:font-normal";

/** Missing table value. */
export const cellMissingClass = "text-muted-foreground";

/** Change history list. */
export const historyClass = "m-0 list-none border-l-2 border-border p-0 [&_li]:py-2 [&_li]:pl-4";

/** Definition list of details. */
export const detailsClass =
  "grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 [&_dt]:font-bold [&_dd]:m-0";

/** Unstyled content list with indent. */
export const plainListClass = "pl-6";

/** Privacy / terms article. */
export const policyClass = "max-w-[72ch] [&_h2]:mt-8 [&_li]:mb-2";

/** Back link on policy pages. */
export const policyBackClass = "inline-flex min-h-11 items-center print:hidden";

/** Calendar month chrome. */
export const monthHeadClass = "flex flex-wrap items-center justify-between gap-3";
export const monthNavClass = "flex gap-2";
export const monthPhoneListClass = "hidden max-md:block";
export const calWrapClass = "overflow-x-auto max-md:hidden";
export const calClass =
  "w-full min-w-[720px] table-fixed border-collapse [&_th]:border-b-2 [&_th]:border-navy [&_th]:px-1 [&_th]:py-2 [&_th]:text-left [&_th]:font-heading [&_th]:text-[0.8125rem] [&_th]:font-bold [&_th]:uppercase [&_th]:leading-[1.2] [&_th]:tracking-[0.5px] [&_th]:text-navy [&_th_abbr]:no-underline";
export const calWeekHeadClass = "w-11 text-center";
export const calWeekClass = "w-11 border-b border-border pt-3 text-center align-top tabular-nums";
export const calDayClass =
  "h-[calc(var(--space-48)*2+var(--space-16))] border border-border bg-paper p-2 align-top data-[out]:bg-panel data-[out]:[&_.cal-date]:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--caswj-focus)] aria-[current=date]:[&_.cal-date]:rounded-full aria-[current=date]:[&_.cal-date]:bg-primary aria-[current=date]:[&_.cal-date]:px-2 aria-[current=date]:[&_.cal-date]:text-primary-foreground";
export const calDateClass = "cal-date mb-1 inline-block font-heading text-sm font-bold leading-[1.6]";
export const calEventsClass = "m-0 grid list-none gap-1 p-0";
export const calEventClass =
  "[&_a]:block [&_a]:rounded [&_a]:border-l-[3px] [&_a]:border-l-status-good-line [&_a]:bg-status-good [&_a]:px-2 [&_a]:py-0.5 [&_a]:text-[0.8125rem] [&_a]:leading-[1.3] [&_a]:text-navy [&_a]:no-underline [&_a]:[overflow-wrap:anywhere] [&_a:hover]:underline [&_a:focus-visible]:outline [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-1 [&_a:focus-visible]:outline-[var(--caswj-focus)] data-[status=tentative]:[&_a]:border-l-status-warn-line data-[status=tentative]:[&_a]:bg-status-warn data-[status=cancelled]:[&_a]:border-l-border data-[status=cancelled]:[&_a]:bg-mist data-[status=cancelled]:[&_a]:line-through";
export const calStatusClass = "italic";
export const calendarEmbedClass = "h-[720px] w-full rounded-lg border border-border max-md:h-[560px]";

/** Rich text editor chrome. Document internals stay in rte.css. */
export const rteClass =
  "overflow-hidden rounded-lg border border-input bg-paper transition-[border-color,box-shadow] duration-[var(--dur-quick)] ease-[var(--ease-out)] hover:border-navy focus-within:border-navy focus-within:shadow-[0_0_0_1px_var(--navy)]";
export const rteInvalidClass = "border-pink";
export const rteToolbarClass = "flex min-h-[52px] flex-wrap items-center gap-0.5 border-b border-border bg-panel p-1";
export const rteBtnClass =
  "rte-btn inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent p-0 text-navy transition-[background-color,color,transform] duration-200 hover:bg-mist active:scale-[0.92] aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--caswj-focus)] aria-pressed:focus-visible:outline-[var(--caswj-on-strong)] [&_svg]:h-5 [&_svg]:w-5";
export const rteSepClass = "mx-1 h-8 w-px bg-[var(--rule)]";
export const rteLinkClass = "flex flex-wrap items-center gap-2 border-b border-border bg-paper p-2";
export const rteLinkProblemClass = "m-0 flex-[1_1_100%] font-semibold text-[var(--pink)]";
export const rteAreaClass = "relative";
export const rtePlaceholderClass = "pointer-events-none absolute left-3.5 right-3.5 top-3 select-none leading-normal text-muted-foreground";
export const rteFootClass = "flex flex-wrap justify-between gap-x-3 gap-y-1 border-t border-border px-4 py-2 text-[13px] text-muted-foreground";
export const rteBodyClass = "min-h-[150px] px-4 py-3 leading-normal text-navy outline-none [overflow-wrap:anywhere]";
export const rteViewClass = "whitespace-normal";
export const rteLabelClass = "mb-2 block font-heading text-[0.9375rem] font-bold";

/** Thank-you panel after submit. */
export const thanksClass =
  "my-6 overflow-hidden rounded-xl border border-border bg-paper text-center [&_.thanks-art]:min-h-6 [&_.thanks-art]:p-0 [&_.inner]:px-6 [&_.inner]:py-8 [&_h3]:text-[28px] [&_p]:mx-auto [&_p]:mt-3 [&_p]:max-w-[60ch] [&_p]:text-ink-soft [&_.check-draw]:mx-auto [&_.check-draw]:mb-2 [&_.check-draw]:block";

/** Pink bar used by data-ui field-problem. */
export const fieldProblemBannerClass =
  `${fieldProblemClass} mt-3 border-l-4 border-pink bg-[var(--caswj-problem-tint)] px-3 py-2`;

/** Report metric card. */
export const reportMetricClass = "my-4 [&_h3]:mb-2 [&_h3]:mt-0";

/** Report field stack. */
export const reportFieldsClass = "mt-3 grid grid-cols-[minmax(0,22rem)] gap-4";

/** Month columns inside a report metric. */
export const reportFieldsMonthsClass = "grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]";

/** One report field, including tabular numbers. */
export const reportFieldClass = "[&_input]:tabular-nums";

/** Autosave summary under report entry. */
export const saveSummaryClass = "mt-2 font-semibold";

/** Keep / use conflict buttons. */
export const reportChoiceClass = "mt-2 flex flex-wrap gap-2";

/** Direct child action under a report field. */
export const reportFieldActionClass = "mt-2";

/** Estimate, note, or history disclosure. */
export const reportExtraClass =
  "mt-1 [&_textarea]:w-full [&>summary]:flex [&>summary]:min-h-11 [&>summary]:cursor-pointer [&>summary]:items-center [&>summary]:text-teal-deep [&>summary]:underline";

/** Locked report value. */
export const reportLockedValueClass = "mt-1 font-heading text-xl font-bold tabular-nums";

/** Calculated counts and item facts. */
const itemDlClass =
  "mt-2 grid grid-cols-[minmax(0,max-content)_minmax(0,1fr)] gap-x-4 gap-y-2 [&_dt]:font-bold [&_dd]:m-0 [&_dd]:tabular-nums max-[560px]:grid-cols-[minmax(0,1fr)] max-[560px]:[&_dd]:mb-2";
export const itemCalcsClass = itemDlClass;
export const itemFactsClass = itemDlClass;

/** Add-item disclosure or form. */
export const itemAddClass =
  "my-4 [&>summary]:flex [&>summary]:min-h-11 [&>summary]:cursor-pointer [&>summary]:items-center [&>summary]:font-bold [&>summary]:text-teal-deep [&>summary]:underline";

/** Onboarding checklist table. Sticky freeze stays aligned with tables.css phone cards. */
export const onboardingTableClass =
  "[&_th]:whitespace-nowrap [&_td]:whitespace-nowrap [&_thead_th]:min-w-[170px] [&_thead_th]:align-bottom [&_thead_th]:whitespace-normal [&_thead_th:first-child]:sticky [&_thead_th:first-child]:left-0 [&_thead_th:first-child]:z-[2] [&_thead_th:first-child]:bg-paper [&_thead_th:first-child]:shadow-[-16px_0_0_var(--caswj-paper)] [&_tbody_th]:sticky [&_tbody_th]:left-0 [&_tbody_th]:z-[1] [&_tbody_th]:min-w-[200px] [&_tbody_th]:border-b [&_tbody_th]:border-border [&_tbody_th]:bg-paper [&_tbody_th]:p-3 [&_tbody_th]:align-top [&_tbody_th]:font-sans [&_tbody_th]:text-base [&_tbody_th]:font-normal [&_tbody_th]:normal-case [&_tbody_th]:tracking-normal [&_tbody_th]:whitespace-normal [&_tbody_th]:text-navy [&_tbody_th]:shadow-[-16px_0_0_var(--caswj-paper)] [&_tbody_tr:last-child_th]:border-b-0 max-md:[&_th]:static max-md:[&_td]:static max-md:[&_thead_th:first-child]:shadow-none max-md:[&_tbody_th]:min-w-0 max-md:[&_tbody_th]:shadow-none";

/** Inline checklist actions. */
export const rowActionsInlineClass = "flex min-w-[300px] flex-wrap items-center gap-2";

/** Done date cell. */
export const doneCellClass = "tabular-nums";

/** Side-by-side forms. */
export const formRowPairClass = "grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6";

/** Group editor form. */
export const groupFormClass = "mt-4 border-t border-border pt-2 [&_h3]:mb-0";

/** Ordered item list. */
export const orderListClass = "my-3 grid list-none gap-2 p-0";

/** One orderable row. */
export const orderRowClass =
  "grid min-h-12 grid-cols-[auto_72px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-paper px-3 py-2 data-[dragging]:border-dashed data-[dragging]:opacity-50 max-[560px]:grid-cols-[auto_64px_minmax(0,1fr)]";

/** Drag handle. */
export const dragHandleClass = "cursor-grab select-none tracking-[-3px] text-muted-foreground";

/** Order number field. */
export const orderNumberClass = "min-h-11 w-[72px] rounded-lg border border-input px-2 [font:inherit] tabular-nums";

/** Item name in an order row. */
export const orderNameClass = "min-w-0";

/** Move / take-out buttons. */
export const orderButtonsClass = "flex flex-wrap gap-2 max-[560px]:col-span-full";

/** Setup / venue / period lists. */
export const setupListClass = "my-3 grid list-none gap-2 p-0";

/** Period cards. */
export const periodListClass = "[&>li]:grid [&>li]:gap-2 [&>li]:border-b [&>li]:border-border [&>li]:py-3";

/** Period heading line. */
export const periodSummaryClass = "m-0";

/** Growing name field in setup rows. */
export const setupNameClass = "flex-[1_1_260px]";

/** Column-matching fieldset. Keep `mapping` so misc.css select pickers still find it. */
export const mappingClass =
  "mapping my-4 min-w-0 rounded-xl border border-border px-[clamp(var(--space-8),3vw,var(--space-16))] py-4 [&_legend]:px-2 [&_legend]:font-heading [&_legend]:font-bold [&_select]:min-h-11 [&_select]:w-full [&_select]:min-w-[8.5rem] [&_select]:rounded-lg [&_select]:border [&_select]:border-input [&_select]:bg-paper [&_select]:px-3 [&_select]:[font:inherit] [&_select]:text-navy [&_[data-ui~=table]_tbody_th]:border-b [&_[data-ui~=table]_tbody_th]:border-border [&_[data-ui~=table]_tbody_th]:text-base [&_[data-ui~=table]_tbody_th]:normal-case [&_[data-ui~=table]_tbody_th]:tracking-normal [&_[data-ui~=table]_tbody_th]:text-navy [&_[data-ui~=table]_tbody_th]:[overflow-wrap:anywhere]";

/** Example value under a mapped column. */
export const mappingExampleClass = "block font-sans font-normal";

/** Import row counts. */
export const importCountsClass =
  "my-6 flex list-none flex-wrap gap-3 p-0 [&>li]:min-w-[9rem] [&>li]:rounded-xl [&>li]:border [&>li]:border-border [&>li]:bg-paper [&>li]:px-4 [&>li]:py-3 [&_strong]:block [&_strong]:font-heading [&_strong]:text-[1.75rem] [&_strong]:leading-[1.1] [&_strong]:tabular-nums";

/** Table cell that should not wrap. */
export const cellNowrapClass = "whitespace-nowrap";

/** Native disclosure summary. */
export const detailsSummaryClass = "flex min-h-11 cursor-pointer items-center text-teal-deep underline";

/** Stacked actions in a table or list row. */
export const rowActionsClass = "grid gap-2";

/** Pick-mode outline. */
export const commentOutlineClass =
  "pointer-events-none fixed z-[1000] rounded-[6px] border-[3px] border-teal-deep shadow-[0_0_0_2px_var(--caswj-paper),0_0_0_9999px_rgb(var(--caswj-shade)/0.08)] transition-[top,left,width,height] duration-[var(--dur-quick,120ms)] ease-out motion-reduce:transition-none";

/** Label on the outline. */
export const commentOutlineTagClass =
  "absolute bottom-full left-[-3px] mb-1 max-w-[320px] overflow-hidden text-ellipsis whitespace-nowrap rounded-[6px] bg-brand px-2 py-[3px] font-heading text-[0.8125rem] font-bold leading-[1.3] text-on-brand";

/** Pick-mode banner. Keep `comment-banner` so base.css focus rings still match. */
export const commentBannerClass =
  "comment-banner fixed top-3 left-1/2 z-[1001] flex w-[min(720px,calc(100vw-32px))] -translate-x-1/2 items-center justify-between gap-4 rounded-[10px] bg-brand py-3 pr-3 pl-4 text-on-brand shadow-[inset_0_0_0_1px_var(--caswj-edge-brand),var(--caswj-shadow-float)] max-[560px]:flex-col max-[560px]:items-stretch";

/** Comment composer. */
export const commentPanelClass =
  "fixed right-6 bottom-6 z-[1002] max-h-[calc(100vh-48px)] w-[min(420px,calc(100vw-32px))] cursor-auto overflow-y-auto rounded-xl border border-border bg-paper p-6 shadow-[0_12px_32px_rgb(var(--caswj-shade)/0.25)] max-[560px]:right-0 max-[560px]:bottom-0 max-[560px]:box-border max-[560px]:max-h-[70vh] max-[560px]:w-full max-[560px]:rounded-t-xl max-[560px]:rounded-b-none";

export const commentPanelTitleClass = "mb-1 mt-0 text-xl";
export const commentPanelFormClass = "grid gap-3";
export const commentTargetClass = "m-0 font-bold";
export const commentTypesClass = "m-0 flex flex-wrap gap-x-6 gap-y-1 border-0 p-0";
export const commentTypesLegendClass = "p-0 font-heading text-[0.9375rem] font-bold";
export const commentAboutClass = "my-1 mb-2 grid gap-1";
export const commentQuoteClass = "m-0 border-l-[3px] border-border px-3 py-2 text-ink-soft";

/** Feedback replies. Distinct from board comment threads. */
export const feedbackThreadClass = "my-2 mb-3 grid list-none gap-3 border-l-[3px] border-border py-0 pr-0 pl-4";
export const threadEntryBodyClass = "mt-0.5 mb-0";
export const threadFormsClass =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] items-start gap-4";
export const replyFormClass = "grid max-w-[40rem] gap-2 [&_[data-ui~=hint]]:m-0";

/** Feedback / notes list. */
export const feedbackListClass = "m-0 list-none p-0";
export const feedbackItemClass = "border-t border-border py-4";
export const feedbackMetaClass = "flex flex-wrap items-center gap-x-3 gap-y-2";
export const feedbackBodyClass = "my-3 mb-2 max-w-[72ch] whitespace-pre-wrap [overflow-wrap:anywhere]";

/** Required / optional marker beside a label. */
export const reqClass = "ml-2 font-sans text-[11px] font-semibold leading-none text-muted-foreground";

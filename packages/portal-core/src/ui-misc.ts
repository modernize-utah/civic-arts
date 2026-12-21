/**
 * Shared Tailwind class strings for leftover misc.css class styles
 * (help, profiles, home, documents, finance forms, handoff).
 * Keep CSS-only hooks (`row-edit`, `finance-forms`, `answer-field`,
 * `score-table`, `score-group`) where sibling / :has() / print rules still need them.
 */

const cardLiftClass =
  "[@media(hover:hover)]:transition-[transform,box-shadow] [@media(hover:hover)]:duration-[var(--dur-quick)] [@media(hover:hover)]:ease-[var(--ease-out)] motion-safe:[@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:shadow-[var(--caswj-shadow-hover)] motion-safe:[@media(hover:hover)]:active:translate-y-0 motion-safe:[@media(hover:hover)]:active:shadow-none";

/** Help index: auto-fill guide cards. */
export const guideListClass =
  "grid list-none grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4 p-0 [&>li]:flex [&_h2]:mb-2 [&_h2]:mt-0 [&_h2]:text-2xl [&_p]:my-1";

/** Whole-card link (CRD-03). Pair with cardClass. */
export const cardLinkClass =
  `group/card-link block flex-1 text-inherit no-underline hover:text-inherit [&_:is(h2,h3)]:text-navy [&_:is(h2,h3)]:underline [&_:is(h2,h3)]:decoration-teal-deep [&_:is(h2,h3)]:underline-offset-[3px] ${cardLiftClass}`;

/** "Go" arrow under a linked card. */
export const cardLinkGoClass =
  "mt-3 inline-flex text-teal-deep motion-safe:[@media(hover:hover)]:transition-transform motion-safe:[@media(hover:hover)]:duration-[var(--dur-quick)] motion-safe:[@media(hover:hover)]:ease-[var(--ease-out)] motion-safe:[@media(hover:hover)]:group-hover/card-link:translate-x-1 [&_svg]:h-[18px] [&_svg]:w-[18px]";

/** One help guide article. */
export const guideClass =
  "max-w-[72ch] [&_code]:rounded [&_code]:bg-mist [&_code]:px-[5px] [&_code]:py-px [&_code]:text-[0.9em] [&_h2]:mt-10 [&_h2]:scroll-mt-4 [&_h2]:border-b-2 [&_h2]:border-navy [&_h2]:pb-2 [&_h2:focus]:outline-none [&_li_ul]:mt-2 [&_ol]:grid [&_ol]:gap-2 [&_ol]:pl-6 [&_ul]:grid [&_ul]:gap-2 [&_ul]:pl-6";

export const guideTocClass = "mb-6 mt-0 rounded-lg border border-border bg-paper px-4 py-3 [&_ol]:mb-0 [&_ol]:mt-2";

export const guideMetaClass =
  "mb-4 mt-0 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-0.5 rounded-lg bg-mist px-4 py-3 text-base [&>div]:contents [&_dd]:m-0 [&_dt]:font-bold";

export const guideShotClass =
  "my-4 [&_figcaption]:mt-1 [&_figcaption]:text-xs [&_figcaption]:text-muted-foreground [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg [&_img]:border [&_img]:border-border [&_img]:shadow-[0_2px_8px_rgb(var(--caswj-shade)/0.08)]";

/** Number answers keep the form field look. */
export const answerNumberClass = "answer-number min-h-11 max-w-48";

/** Score grid alignment on top of tableClass. */
export const scoreTableClass =
  "score-table [&_caption]:text-left [&_td]:text-center [&_th[scope=col]]:text-center [&_th[scope=col]:first-child]:text-left [&_th[scope=row]]:text-left";

export const profileRowBodyClass = "min-w-0 flex-1";
export const profileNameClass = "font-heading font-bold";
export const profileHeadClass =
  "mb-2 mt-2 flex flex-wrap items-start gap-6 [&_h1]:mb-2 [&_h1]:mt-0";
export const profileSectionClass =
  "mt-8 max-w-[40rem] border-t-2 border-navy pt-4 [&_h2]:mb-3 [&_h2]:mt-0 [&_h2]:text-xl";
export const profilePortraitClass =
  "inline-grid aspect-square w-40 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand font-heading text-5xl font-bold text-on-brand max-[560px]:w-28 max-[560px]:text-[2.25rem]";
export const profileThumbClass =
  "aspect-square w-14 shrink-0 rounded-xl bg-brand object-cover";
export const profileAnswersClass =
  "m-0 [&>div]:border-b [&>div]:border-border [&>div]:py-3 [&>div:first-child]:pt-0 [&>div:last-child]:border-b-0 [&>div:last-child]:pb-0 [&_dd]:m-0 [&_dd]:whitespace-pre-line [&_dt]:mb-1 [&_dt]:font-heading [&_dt]:font-bold";
export const profilePendingClass = "mb-4 flex items-center gap-4 [&_p]:m-0";

export const homeBlockClass = "mt-8 border-t-2 border-navy pt-4 [&_h2]:mb-3 [&_h2]:mt-0 [&_h2]:text-xl [&_p]:mb-3 [&_p]:mt-0";
export const homeRolesClass =
  "home-roles m-0 w-full list-none p-0 [&_span]:text-ink-soft [&>li]:flex [&>li]:flex-wrap [&>li]:items-center [&>li]:justify-start [&>li]:gap-x-3 [&>li]:gap-y-1 [&>li]:border-b [&>li]:border-border [&>li]:px-2 [&>li]:py-3 [&>li:last-child]:border-b-0";
export const homeColumnsClass = "grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-x-10 gap-y-0";
export const homeActionsClass = "flex flex-wrap gap-3";

/** Gap after a venue name inside its summary. */
export const summaryCellSubClass = "ml-2";

/** Keep `row-edit` for tables.css phone placement. */
export const rowEditThClass = "row-edit w-[1%] whitespace-nowrap";
export const rowEditTdClass = "row-edit w-[1%] whitespace-nowrap py-0.5 align-middle";

export const docLinksClass = "doc-links my-4 flex flex-wrap gap-3";
export const docLinkClass =
  `doc-link relative inline-flex min-h-14 items-center gap-3 overflow-hidden rounded-[10px] border border-border bg-paper px-4 py-2 text-navy no-underline after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-teal after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--caswj-focus)] max-[560px]:flex-wrap [&>span]:grid [&>span]:gap-0.5 [&_b]:font-heading [&_small]:text-[13px] [&_small]:text-muted-foreground motion-safe:[@media(hover:hover)]:hover:[&_.doc-action_svg]:translate-x-[3px] motion-safe:[@media(hover:hover)]:[&[target=_blank]:hover_.doc-action_svg]:translate-x-[2px] motion-safe:[@media(hover:hover)]:[&[target=_blank]:hover_.doc-action_svg]:-translate-y-[2px] ${cardLiftClass}`;
export const docIconClass = "doc-icon h-[26px] w-[26px] shrink-0 text-teal-deep";
export const docActionClass =
  "doc-action ml-2 inline-flex min-h-9 items-center gap-2 whitespace-nowrap border-l border-border pl-3 font-heading text-[15px] font-bold leading-none tracking-[0.5px] text-teal-deep underline underline-offset-[3px] max-[560px]:ml-[38px] max-[560px]:border-l-0 max-[560px]:pl-0 motion-safe:[@media(hover:hover)]:[&_svg]:transition-transform motion-safe:[@media(hover:hover)]:[&_svg]:duration-[var(--dur-quick)] motion-safe:[@media(hover:hover)]:[&_svg]:ease-[var(--ease-out)] [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:shrink-0";

export const handoffFormsClass = "handoff-forms mt-4 border-t border-dashed border-border pt-4";
export const handoffClass = "handoff grid justify-items-start gap-2 [&_[data-ui~=hint]]:m-0 [&_[data-ui~=hint]]:min-h-[1.5em]";
export const handoffTextClass = "handoff-text w-full max-w-xl font-mono text-sm";
export const issueInputClass = "issue-input max-w-40";

export const setupSummaryClass = "setup-summary mt-0.5 block";
export const setupsClass = "setups mt-4 border-t border-dashed border-border pt-3 [&_h3]:mt-0";
export const setupAddClass =
  "setup-add mt-3 [&>summary]:flex [&>summary]:min-h-11 [&>summary]:cursor-pointer [&>summary]:items-center [&>summary]:text-teal-deep [&>summary]:underline";

export const factMissingClass = "fact-missing font-sans text-base font-normal text-muted-foreground";

export const emailPreviewClass =
  "email-preview m-0 max-w-[640px] whitespace-pre-wrap rounded-[var(--caswj-radius-menu)] border border-border bg-panel p-4 font-sans text-[15px] leading-normal text-navy [overflow-wrap:anywhere]";

export const flagFillClass = "flag-fill fill-pink";

export const channelGroupClass = "channel-group mb-3";
export const channelListClass = "channel-list mb-0 mt-1 pl-6 [&_li]:mb-1";
export const channelFlagClass = "channel-flag ml-2";

export const docListClass = "doc-list mb-3 mt-0 grid list-none gap-3 p-0 [&>li]:grid [&>li]:gap-2 [&_.doc-link]:w-full";
export const docActionsClass = "doc-actions flex flex-wrap gap-2";
export const docNameClass = "doc-name inline-block py-1";

/** Keep `finance-forms` for print.css. */
export const financeFormsClass = "finance-forms [&_[data-ui~=chip-row]]:mb-3 [&_[data-ui~=chip-row]]:mt-2";
export const chipIconClass = "chip-icon gap-2 py-2 pl-2 pr-4 text-left leading-tight";
export const ciDotClass =
  "ci-dot inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-status-good text-teal-deep transition-[background-color,color] duration-[var(--dur-quick)] ease-[var(--ease-out)] group-aria-pressed/chip:bg-primary-foreground group-aria-pressed/chip:text-primary [&_svg]:h-[18px] [&_svg]:w-[18px]";
export const iconPickClass = "icon-pick flex items-center gap-3 [&_select]:flex-1";
export const financeFormClass = "finance-form [&_p]:mb-2 [&_p]:mt-0";
export const financeFrameClass = "finance-frame block h-[900px] w-full rounded-lg border border-border";
export const financeFormsListLinkClass = "[overflow-wrap:anywhere]";

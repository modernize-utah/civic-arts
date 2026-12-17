/**
 * Shared Tailwind class strings for portal/admin layout primitives.
 * Pair each with the matching `ui*` data-ui props so domain CSS can target
 * `[data-ui~="…"]` instead of legacy class names.
 */

export const uiSection = { "data-ui": "section" } as const;
export const uiCard = { "data-ui": "card" } as const;
export const uiNotice = { "data-ui": "notice" } as const;
export const uiCards = { "data-ui": "cards" } as const;
export const uiTableWrap = { "data-ui": "table-wrap" } as const;
export const uiFilters = { "data-ui": "filters" } as const;
export const uiForm = { "data-ui": "form" } as const;
export const uiFormGrid = { "data-ui": "form form-grid" } as const;
export const uiField = { "data-ui": "field" } as const;
export const uiHint = { "data-ui": "hint" } as const;
export const uiFormActions = { "data-ui": "form-actions" } as const;
export const uiInlineForm = { "data-ui": "inline-form" } as const;
export const uiCheck = { "data-ui": "check" } as const;
export const uiFieldProblem = { "data-ui": "field-problem" } as const;
export const uiSaveState = { "data-ui": "save-state" } as const;
export const uiSaveStateProblem = { "data-ui": "save-state field-problem" } as const;
export const uiLabel = { "data-ui": "label" } as const;
export const uiChip = { "data-ui": "chip" } as const;
export const uiChipRow = { "data-ui": "chip-row" } as const;
export const uiChipGroup = { "data-ui": "chip-group" } as const;

/** Card section on the panel background. Spread `uiSection` on the same node. */
export const sectionClass =
  "mt-6 rounded-xl border border-border bg-paper p-6 [&_h2]:mb-3 [&_h2]:mt-0 [&_h2]:text-xl [&_>_:last-child]:mb-0";

/** Surface card. Spread `uiCard` on the same node. */
export const cardClass =
  "rounded-xl border border-border bg-card p-6 [&_h2]:mb-2 [&_h2]:mt-0 [&_h2]:text-lg [&_p]:m-0 [&_p]:text-ink-soft";

/** Notice / empty-state card. Spread `uiNotice` on the same node. */
export const noticeClass =
  "rounded-xl border border-border bg-card p-6 [&_p]:m-0 [&_p]:text-ink-soft [&_p+p]:mt-2";

/** Auto-fit card grid. Spread `uiCards` on the same node. */
export const cardsClass = "my-6 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4";

/** Scrollable table card. Spread `uiTableWrap` on the same node. */
export const tableWrapClass =
  "relative my-3 overflow-x-auto rounded-xl border border-border bg-paper px-3 py-1";

/** Table wrap inside a section (no double card chrome). Spread `uiTableWrap`. */
export const tableWrapInSectionClass = "relative my-3 overflow-x-auto border-0 p-0";

/** Filter row. Spread `uiFilters` on the same node. */
export const filtersClass =
  "mb-4 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] items-end gap-4";

/** Standard stacked form. Spread `uiForm` on the same node. */
export const formClass = "my-4 grid gap-2";

/** Form laid out as a responsive grid. Spread `uiFormGrid` on the same node. */
export const formGridClass =
  "my-4 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] items-start gap-4";

/** Single labeled control. Spread `uiField` on the same node. */
export const fieldClass = "m-0 grid min-w-0 gap-2";

/** Supporting text under a control. Spread `uiHint` on the same node. */
export const hintClass = "m-0 text-[0.9375rem] text-muted-foreground";

/** Button row under a form. Spread `uiFormActions` on the same node. */
export const formActionsClass = "flex flex-wrap gap-3";

/** Compact horizontal form. Spread `uiInlineForm` on the same node. */
export const inlineFormClass = "flex flex-wrap items-end gap-3";

/** Checkbox / radio row. Spread `uiCheck` on the same node. */
export const checkClass = "flex min-h-11 items-center gap-3";

/** Validation / error line. Spread `uiFieldProblem` on the same node. */
export const fieldProblemClass = "m-0 font-semibold text-[var(--pink)]";

/** Autosave status line. Spread `uiSaveState` on the same node. */
export const saveStateClass = "m-0 text-sm text-muted-foreground";

/** Autosave error. Spread `uiSaveStateProblem` on the same node. */
export const saveStateProblemClass = "m-0 text-sm font-semibold text-[var(--pink)]";

/** Small uppercase label above content. Spread `uiLabel` on the same node. */
export const labelClass =
  "mb-1 font-heading text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground";

/** Chip toggle. Spread `uiChip` on the same node. */
export const chipClass =
  "relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-input bg-paper px-4 font-sans text-[15px] font-semibold leading-none text-navy no-underline transition-[background-color,color,transform] duration-200 hover:bg-mist active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--caswj-focus)] disabled:cursor-progress disabled:scale-100 disabled:opacity-55 aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:font-bold aria-pressed:text-primary-foreground aria-[current=true]:border-transparent aria-[current=true]:bg-primary aria-[current=true]:font-bold aria-[current=true]:text-primary-foreground has-[:checked]:border-transparent has-[:checked]:bg-primary has-[:checked]:font-bold has-[:checked]:text-primary-foreground has-[>input:focus-visible]:outline has-[>input:focus-visible]:outline-2 has-[>input:focus-visible]:outline-offset-2 has-[>input:focus-visible]:outline-[var(--caswj-focus)] [&_input[type=radio]]:pointer-events-none [&_input[type=radio]]:absolute [&_input[type=radio]]:m-0 [&_input[type=radio]]:h-px [&_input[type=radio]]:w-px [&_input[type=radio]]:opacity-0";

/** Chip row wrapper. Spread `uiChipRow` on the same node. */
export const chipRowClass = "flex flex-wrap gap-2";

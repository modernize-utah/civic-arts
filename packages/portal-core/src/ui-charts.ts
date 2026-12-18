/**
 * Tailwind class strings for reporting charts, goal meters, and combined figures.
 * SVG series fills stay as named classes on each mark (see charts.css leftovers
 * only when a class name is composed at runtime).
 */

export const totalsNameClass = "min-w-56 [&_summary]:flex [&_summary]:min-h-11 [&_summary]:cursor-pointer [&_summary]:items-center";

export const totalsTableClass = "[&_td:last-child]:min-w-52 [&_td:nth-child(4)]:min-w-36";

export const chartGridCardsClass = "my-6 grid gap-6";

export const chartCardClass = "chart-card min-w-0";

export const chartHeadClass = "flex flex-wrap items-start justify-between gap-3 [&_h3]:m-0";

export const chartClass =
  "relative w-full [container-type:inline-size] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full [&_svg]:overflow-visible [&_text]:fill-[var(--caswj-muted)] [&_text]:font-sans [&_text]:text-xs [&_text]:tabular-nums";

export const chartTextInkClass = "fill-navy font-heading font-bold";

export const chartGridClass = "stroke-[var(--caswj-chart-grid)] stroke-1";

export const chartLineClass = "stroke-2 [stroke-linejoin:round]";

export const chartLineS1Class = `${chartLineClass} stroke-teal`;

export const chartLineS2Class = `${chartLineClass} stroke-gold [stroke-dasharray:6_4]`;

export const chartDotClass =
  "chart-dot origin-center [transform-box:fill-box] [transform:scale(var(--chart-point-scale,_1))]";

export const chartDotS1Class = `${chartDotClass} fill-teal`;

export const chartDotS2Class = `${chartDotClass} fill-gold`;

export const chartMarkClass =
  "cursor-default outline-none focus-visible:stroke-[var(--caswj-focus)] focus-visible:stroke-2";

export const chartTipClass =
  "pointer-events-none absolute z-[2] max-w-[260px] -translate-x-1/2 rounded-lg border border-border bg-paper px-3 py-2 text-[0.8125rem] text-navy shadow-[var(--caswj-shadow-tip)] [transform:translate(-50%,_calc(-100%-10px))]";

export const legendClass =
  "mb-3 mt-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0 text-sm text-ink-soft [&_li]:inline-flex [&_li]:items-center [&_li]:gap-2";

export const keyLineClass = "inline-block h-0.5 w-[18px] shrink-0 rounded-sm";

export const keyS1Class = `${keyLineClass} bg-teal`;

export const keyS2Class =
  "relative inline-block h-0.5 w-[22px] shrink-0 rounded-sm bg-[linear-gradient(90deg,_var(--caswj-gold)_0_5px,_transparent_5px_17px,_var(--caswj-gold)_17px_22px)] after:absolute after:left-2 after:top-[-2px] after:h-1.5 after:w-1.5 after:bg-gold after:content-['']";

export const meterClass = "mb-6 mt-0";

export const meterTopClass = "flex flex-wrap justify-between gap-3 text-sm";

export const meterTrackClass =
  "relative mt-2 h-3 overflow-hidden rounded-full bg-[var(--caswj-chart-track)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--caswj-focus)]";

export const meterMissingClass =
  "bg-[repeating-linear-gradient(45deg,_var(--caswj-chart-missing)_0_2px,_var(--caswj-paper)_2px_5px)]";

export const meterFillClass = "absolute inset-y-0 left-0 right-auto rounded-full bg-teal";

export const changeRowsClass = "m-0 list-none p-0";

export const changeRowClass =
  "grid min-h-9 grid-cols-[minmax(0,_14rem)_minmax(6rem,_1fr)_minmax(0,_12rem)] items-center gap-3 border-b border-border py-1 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--caswj-focus)] max-[560px]:grid-cols-[minmax(0,_1fr)_minmax(0,_1fr)]";

export const changeNameClass = "text-ink-soft max-[560px]:col-span-full";

export const changeTrackClass =
  "relative h-4 bg-[linear-gradient(var(--caswj-chart-axis),_var(--caswj-chart-axis))_center/1px_100%_no-repeat]";

export const changeBarClass = "absolute inset-y-0 rounded-[3px]";

export const changeBarPosClass = `${changeBarClass} bg-teal`;

export const changeBarNegClass = `${changeBarClass} bg-pink`;

export const changeDotClass =
  "absolute left-1/2 top-1/2 h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full";

export const changeDotMidClass = `${changeDotClass} bg-[var(--caswj-chart-mid)]`;

export const changeDotNoneClass =
  `${changeDotClass} border-[1.5px] border-[var(--caswj-chart-missing)] bg-paper`;

export const changeValueClass = "text-muted-foreground";

export const changeStrongClass = "font-bold text-navy";

export const perOrgBarClass = "h-2.5 overflow-hidden rounded-[5px] bg-[var(--caswj-chart-grid)] [&>span]:block [&>span]:h-full [&>span]:rounded-[5px] [&>span]:bg-teal max-md:col-span-full max-md:row-start-2";

export const perOrgBarMissingClass =
  "bg-[repeating-linear-gradient(135deg,_var(--caswj-chart-grid)_0_4px,_var(--caswj-chart-mid)_4px_6px)]";

export const perOrgValueClass = "text-right font-bold tabular-nums";

export const missingValueClass = "font-semibold text-muted-foreground";

export const combinedFigureClass =
  "grid gap-x-8 gap-y-2 border-b border-border py-6 grid-cols-[minmax(12rem,_1fr)_minmax(0,_2.4fr)] last:border-b-0 max-md:grid-cols-[minmax(0,_1fr)]";

export const combinedLabelClass = "m-0 font-heading text-[0.9375rem] font-bold leading-snug";

export const combinedValueClass =
  "mt-2 whitespace-nowrap font-heading text-[1.875rem] font-bold leading-tight tabular-nums";

export const combinedTotalHintClass = "mt-2";

export const perOrgClass = "m-0 grid list-none gap-2 p-0";

export const perOrgItemClass =
  "grid items-center gap-3 text-[0.9375rem] grid-cols-[minmax(9rem,_1.3fr)_minmax(4rem,_1fr)_minmax(5.5rem,_auto)] max-md:grid-cols-[minmax(0,_1fr)_auto]";

export const perOrgNameClass = "text-ink-soft";

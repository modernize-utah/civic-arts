/** React-owned fishbone chrome. Engine-generated board nodes keep short class names in fishbone.css. */

export const fbRootClass =
  "fb m-0 box-border min-h-screen bg-white pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] font-[family-name:var(--body)] leading-[normal] text-[var(--ink)] [color-scheme:light] [&_*]:box-border [&_:focus-visible]:[outline:3px_solid_var(--focus)] [&_:focus-visible]:outline-offset-2 [&_h2]:leading-[1.2] [&_h2]:tracking-normal [&_h3]:leading-[1.2] [&_h3]:tracking-normal [&_[hidden]]:!hidden";

export const fbBandClass = "band h-3 bg-[var(--band)]";

export const fbBarClass =
  "bar flex flex-wrap items-center gap-x-5 gap-y-3 px-6 py-4 max-[640px]:px-4 max-[640px]:py-3";

export const fbTitleWrapClass = "titlewrap relative flex min-w-0 flex-[1_1_300px] flex-nowrap items-center gap-x-3.5 gap-y-1.5";

export const fbSrClass = "sr absolute left-[-9999px]";

export const fbTitleInClass =
  "title-in ml-[-6px] w-auto min-w-0 max-w-[26ch] flex-[1_1_auto] rounded-md border-[1.5px] border-dashed border-transparent bg-transparent px-1.5 py-1 font-[family-name:var(--display)] text-[1.35rem] font-extrabold hover:border-[var(--line)] focus:border-[var(--line)] placeholder:text-[var(--ink-soft)]";

export const fbDateInClass =
  "date-in flex-none rounded-md border-[1.5px] border-[var(--line)] bg-[var(--surface)] px-2 py-[5px] font-[family-name:var(--body)] text-[0.9rem] text-[var(--ink)]";

export const fbActionsClass =
  "actions ml-auto flex flex-none flex-nowrap items-center gap-2.5 max-[640px]:ml-0 max-[640px]:flex-[1_1_100%] max-[640px]:flex-wrap [&_.fbtn]:whitespace-nowrap";

export const fbHelpClass =
  "fhelp inline-flex h-[38px] w-[38px] flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 font-[family-name:var(--body)] text-[var(--ink)] hover:bg-[var(--ghost)] [&_svg]:block [&_svg]:h-[38px] [&_svg]:w-[38px]";

export const fbPeopleClass = "people flex flex-wrap items-center gap-1.5";

export const fbBtnClass =
  "fbtn cursor-pointer rounded-[var(--caswj-radius-menu)] border-[1.5px] border-[var(--ink)] bg-transparent px-3.5 py-2 font-[family-name:var(--body)] text-[0.9rem] font-bold text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-45";

export const fbBtnSolidClass =
  "fbtn solid cursor-pointer rounded-[var(--caswj-radius-menu)] border-[1.5px] border-[var(--ink)] bg-[var(--ink)] px-3.5 py-2 font-[family-name:var(--body)] text-[0.9rem] font-bold text-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-45";

export const fbMenuClass = "menu relative";

export const fbPopClass =
  "pop absolute top-[calc(100%+6px)] right-0 z-20 flex min-w-[180px] flex-col rounded-[10px] border border-[var(--line)] bg-[var(--surface)] p-1.5 shadow-[0_10px_30px_rgba(0,0,0,.15)] [&_button]:cursor-pointer [&_button]:rounded-md [&_button]:border-0 [&_button]:bg-transparent [&_button]:px-2.5 [&_button]:py-[9px] [&_button]:text-left [&_button]:text-[var(--ink)] [&_button:hover]:bg-[var(--ghost)] [&_button.warn]:text-[var(--danger)] [&_hr]:mx-0.5 [&_hr]:my-1 [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-[var(--line)]";

export const fbStatusClass = "status px-6 pb-2 text-[0.85rem] text-[var(--ink-soft)] empty:hidden";

export const fbScrollerClass =
  "scroller relative mx-6 h-[max(480px,calc(100vh-190px))] cursor-grab overflow-hidden rounded-xl border border-[var(--line)] bg-white p-0 touch-none max-[640px]:mx-4 [&.panning]:cursor-grabbing [&.panning]:select-none [&_.note]:cursor-auto [&_input]:cursor-auto [&_textarea]:cursor-auto [&.scroller]:max-w-none [&.scroller]:w-auto [&.scroller]:flex-none";

export const fbBoardClass = "board absolute top-0 left-0 origin-top-left p-12";

export const fbZoomClass =
  "zoomctl absolute right-3.5 bottom-3.5 z-10 flex cursor-default items-center gap-0.5 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] p-1 shadow-[0_4px_14px_rgba(32,40,72,.12)] [&_button]:h-8 [&_button]:min-w-[34px] [&_button]:cursor-pointer [&_button]:rounded-md [&_button]:border-0 [&_button]:bg-transparent [&_button]:px-2 [&_button]:text-[0.9rem] [&_button]:font-bold [&_button]:text-[var(--ink)] [&_button:hover]:bg-[var(--ghost)]";

export const fbHintClass = "fhint px-2 pl-1.5 text-[0.75rem] whitespace-nowrap text-[var(--ink-soft)] [@media(hover:none)]:hidden";

export const fbFootClass = "foot mx-6 mb-6 border-t border-[#D6DDE7] pt-3 text-[0.82rem] leading-[1.45] text-[var(--ink-soft)] max-[640px]:mx-4 max-[640px]:mb-4";

export const fbMottoClass =
  "motto mt-3.5 flex flex-wrap gap-x-3.5 gap-y-1 rounded-lg bg-[var(--ink)] px-4 py-2.5 font-[family-name:var(--display)] text-base font-extrabold";

export const fbM1Class = "m1 text-[var(--teal)]";
export const fbM2Class = "m2 text-[var(--gold)]";
export const fbM3Class = "m3 text-[var(--lime,var(--caswj-lime))]";

export const fbOverlayClass =
  "overlay fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,16,30,.55)] p-5";

export const fbCardClass =
  "fcard w-[min(420px,100%)] rounded-[14px] bg-[var(--surface)] p-[26px] text-[var(--ink)] shadow-[0_20px_60px_rgba(0,0,0,.3)] [&_h2]:mb-1.5 [&_h2]:mt-0 [&_h2]:font-[family-name:var(--display)] [&_h2]:text-2xl [&_h2]:font-extrabold [&_p]:mb-[18px] [&_p]:mt-0 [&_p]:leading-[1.45] [&_p]:text-[var(--ink-soft)]";

export const fbLibClass =
  "lib flex max-h-[85vh] w-[min(640px,100%)] flex-col [&_input[type=search]]:w-full [&_input[type=search]]:rounded-lg [&_input[type=search]]:border-[1.5px] [&_input[type=search]]:border-[var(--line)] [&_input[type=search]]:bg-[var(--ghost)] [&_input[type=search]]:px-3 [&_input[type=search]]:py-2.5 [&_input[type=search]]:font-[family-name:var(--body)]";

export const fbRowClass = "row mt-[22px] flex justify-end gap-2.5";

export const fbGuideLinkClass =
  "fguide-link mt-[-8px] mb-1.5 inline cursor-pointer border-0 bg-transparent p-0 font-semibold text-[var(--teal-deep)] underline hover:text-[var(--ink)]";

export const fbJoinedClass = "joined mb-1.5";
export const fbLblClass = "lbl mb-1.5 block text-[0.92rem] font-bold";
export const fbJoinedChipsClass = "joined-chips m-0 flex max-h-[120px] list-none flex-wrap gap-1.5 overflow-auto p-0";
export const fbNameInputClass =
  "w-full rounded-lg border-[1.5px] border-[var(--line)] bg-[var(--ghost)] px-3 py-2.5 font-[family-name:var(--body)]";
export const fbSwatchNoteClass = "swatch-note mt-2 text-[0.8rem] text-[var(--ink-soft)]";
export const fbErrClass = "err mt-2 min-h-[1.2em] text-[0.85rem] text-[var(--danger)]";
export const fbChoiceBtnsClass = "choice-btns mt-[22px] flex flex-wrap justify-end gap-2.5";

export const fbChipClass =
  "chip inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] py-1 pr-2.5 pl-1.5 text-[0.85rem]";
export const fbDotClass = "dot block h-3.5 w-3.5 shrink-0 rounded-full border-0";

export const fbLibItemClass =
  "flex items-start gap-3 rounded-[10px] border border-[var(--line)] px-3.5 py-3 [&.current]:border-[var(--ink)] [&.empty]:m-0 [&.empty]:px-0.5 [&.empty]:py-[18px] [&.empty]:text-[var(--ink-soft)]";
export const fbLibInfoClass = "info min-w-0 flex-1";
export const fbLibTitleClass = "m-0 font-[family-name:var(--display)] text-[1.02rem] font-bold";
export const fbLibMetaClass = "m mt-[3px] text-[0.8rem] text-[var(--ink-soft)]";
export const fbLibProblemClass = "p mt-1.5 text-[0.86rem] [overflow-wrap:anywhere]";
export const fbLibActsClass = "acts flex flex-none gap-1.5 [&_.fbtn]:px-2.5 [&_.fbtn]:py-1.5 [&_.fbtn]:text-[0.82rem] [&_a.fbtn]:inline-flex [&_a.fbtn]:items-center [&_a.fbtn]:text-[var(--paper)] [&_a.fbtn]:no-underline";
export const fbLibListClass = "m-3.5 mt-3.5 mb-0 flex min-h-20 list-none flex-col gap-2 overflow-auto p-0";

export const fbGuideOverlayClass = `${fbOverlayClass} fguide-overlay z-[60] max-[560px]:p-3`;
export const fbGuideClass =
  "fguide relative flex max-h-[calc(100dvh-40px)] w-[min(720px,100%)] flex-col overflow-hidden rounded-[14px] bg-[var(--surface)] leading-normal text-[var(--ink)] shadow-[0_20px_60px_rgba(0,0,0,.3)] max-[560px]:max-h-[calc(100dvh-24px)]";
export const fbGuideXClass =
  "fguide-x absolute top-[22px] right-[26px] z-[1] inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--ghost)] max-[560px]:top-[18px] max-[560px]:right-5";
export const fbGuideBodyClass =
  "fguide-body min-h-0 flex-[1_1_auto] overflow-y-auto overscroll-contain px-8 pt-6 pb-2 max-[560px]:px-[18px] max-[560px]:pt-5 max-[560px]:pb-1 [&_h2]:mt-0.5 [&_h2]:mr-[60px] [&_h2]:mb-1.5 [&_h2]:font-[family-name:var(--display)] [&_h2]:text-[1.9rem] [&_h2]:leading-[1.15] [&_h2]:font-extrabold [&_h2]:tracking-normal [&_h2]:text-[var(--ink)] [&_h2:focus]:outline-none max-[560px]:[&_h2]:text-[1.55rem] [&_h3]:mt-[22px] [&_h3]:mb-2 [&_h3]:font-[family-name:var(--display)] [&_h3]:text-[1.15rem] [&_h3]:leading-[1.25] [&_h3]:font-bold [&_h3]:tracking-normal [&_h3]:text-[var(--ink)] [&_p]:mb-3 [&_p]:mt-0 [&_p]:text-[var(--ink)]";
export const fbGuideSrcClass = "fguide-src text-[0.85rem] text-[var(--ink-soft)] italic";
export const fbGuideStepsClass =
  "fguide-steps m-0 flex list-none flex-col gap-3 p-0 [counter-reset:step] [&>li]:relative [&>li]:min-h-[30px] [&>li]:pl-11 [&>li]:[counter-increment:step] [&>li]:before:absolute [&>li]:before:top-[-1px] [&>li]:before:left-0 [&>li]:before:flex [&>li]:before:h-[30px] [&>li]:before:w-[30px] [&>li]:before:items-center [&>li]:before:justify-center [&>li]:before:rounded-full [&>li]:before:bg-[var(--ink)] [&>li]:before:font-[family-name:var(--display)] [&>li]:before:text-[0.95rem] [&>li]:before:font-extrabold [&>li]:before:text-white [&>li]:before:shadow-[inset_0_-3px_0_var(--gold)] [&>li]:before:content-[counter(step)] [&_strong]:font-[family-name:var(--display)] [&_strong]:font-bold";
export const fbGuideTableClass =
  "fguide-table my-1 mb-4 w-full border-collapse text-[0.95rem] [&_td]:border-b [&_td]:border-[var(--line)] [&_td]:px-3 [&_td]:py-2.5 [&_td]:text-left [&_td]:align-top [&_th]:border-b [&_th]:border-[var(--line)] [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-left [&_th]:align-top [&_thead_th]:border-b-0 [&_thead_th]:bg-[var(--ink)] [&_thead_th]:font-[family-name:var(--display)] [&_thead_th]:text-[0.85rem] [&_thead_th]:font-bold [&_thead_th]:tracking-[0.04em] [&_thead_th]:text-white [&_thead_th]:uppercase [&_thead_th:first-child]:rounded-tl-lg [&_thead_th:last-child]:rounded-tr-lg [&_tbody_th]:w-[34%] [&_tbody_th]:font-[family-name:var(--display)] [&_tbody_th]:font-bold [&_tbody_tr:nth-child(even)]:bg-[var(--ghost)] max-[560px]:[&_thead]:absolute max-[560px]:[&_thead]:left-[-9999px] max-[560px]:block max-[560px]:[&_tbody]:block max-[560px]:[&_td]:block max-[560px]:[&_td]:w-auto max-[560px]:[&_td]:border-0 max-[560px]:[&_td]:p-0 max-[560px]:[&_th]:block max-[560px]:[&_th]:w-auto max-[560px]:[&_th]:border-0 max-[560px]:[&_th]:p-0 max-[560px]:[&_tr]:block max-[560px]:[&_tr]:w-auto max-[560px]:[&_tr]:border-b max-[560px]:[&_tr]:border-[var(--line)] max-[560px]:[&_tr]:px-3 max-[560px]:[&_tr]:py-2.5 max-[560px]:[&_tbody_th]:mb-0.5 max-[560px]:[&_tbody_th]:w-auto";
export const fbGuideCloseClass = "fguide-close my-5 mb-4 flex justify-end [&_.fbtn]:min-h-11 [&_.fbtn]:px-[22px] [&_.fbtn]:py-2.5";
export const fbGuideFootClass = "fguide-foot flex-none px-8 pb-[22px] max-[560px]:px-[18px] max-[560px]:pb-4 [&_.motto]:mt-3 max-[560px]:[&_.motto]:gap-x-2.5 max-[560px]:[&_.motto]:gap-y-0.5 max-[560px]:[&_.motto]:px-3 max-[560px]:[&_.motto]:py-2 max-[560px]:[&_.motto]:text-[0.88rem]";

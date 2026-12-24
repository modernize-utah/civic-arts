"use client";

// Page comment tool (Task 7 addition, draft criteria C1 to C8; prototype, not approved).
// "Comment on this page" in the footer turns on pick mode. The part of the page under the pointer
// (or chosen with Tab) gets an outline; clicking or Enter picks it and opens a small comment panel.
// While picking, nothing on the page reacts to clicks. Esc leaves pick mode.

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { checkClass, fieldClass, formActionsClass, hintClass, checkInputClass, textareaClass, commentOutlineClass, commentOutlineTagClass, commentBannerClass, commentPanelClass, commentPanelTitleClass, commentPanelFormClass, commentTargetClass, commentTypesClass, commentTypesLegendClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { usePathname } from "next/navigation";
import { sendPageComment, type CommentState } from "@/app/(portal)/feedback/actions";
import { COMMENT_TYPE, MAX_FEEDBACK_LENGTH, type CommentType } from "@mc/portal-core/feedback";
import { Notice } from "@mc/portal-core/components/Notice";
import { useProblemToast } from "@mc/portal-core/components/useProblemToast";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";

export const START_COMMENT_EVENT = "caswj:comment";

const CANDIDATES = [
  "button", "a[href]", "input", "select", "textarea", "label", "table", "tr", "th", "td",
  "h1", "h2", "h3", "h4", "p", "li", "img", "nav", "form", "section", "fieldset", "[data-slot=badge]", "[data-comment-label]",
].join(",");

const KIND: Record<string, string> = {
  BUTTON: "Button", A: "Link", INPUT: "Field", SELECT: "Field", TEXTAREA: "Field", LABEL: "Label",
  TABLE: "Table", TR: "Table row", TH: "Table heading", TD: "Table cell", H1: "Page title", H2: "Heading",
  H3: "Heading", H4: "Heading", P: "Text", LI: "List item", IMG: "Image", NAV: "Navigation", FORM: "Form",
  SECTION: "Section", FIELDSET: "Group of fields",
};

const squash = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const isTool = (el: Element | null) => Boolean(el?.closest("[data-comment-tool]"));
const isField = (el: Element) => el.matches("input, select, textarea");

// Never read what a person typed: fields are named by their label, not their value.
function fieldName(el: Element): string {
  const id = el.getAttribute("id");
  const byFor = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
  return squash(el.getAttribute("aria-label") || byFor?.textContent || el.closest("label")?.textContent || el.getAttribute("name"));
}

export function describeTarget(el: Element): string {
  const kind = el.getAttribute("data-comment-label") ? "" : el.classList.contains("badge") ? "Status label" : KIND[el.tagName] ?? "Part of the page";
  let name = squash(el.getAttribute("data-comment-label") || el.getAttribute("aria-label"));
  if (!name) {
    if (isField(el)) name = fieldName(el);
    else if (el.tagName === "TABLE") name = squash(el.querySelector("caption")?.textContent || el.querySelector("th")?.textContent);
    else if (["SECTION", "FORM", "NAV", "FIELDSET"].includes(el.tagName))
      name = squash(el.querySelector("h1, h2, h3, legend")?.textContent || el.getAttribute("aria-label"));
    else if (el.tagName === "IMG") name = squash(el.getAttribute("alt"));
    else name = squash((el as HTMLElement).innerText);
  }
  return short(kind && name ? `${kind}: ${name}` : kind || name || "Part of the page", 120);
}

function snippetOf(el: Element): string | null {
  if (isField(el)) return null;
  if (el.querySelector('input[type="password"], input[autocomplete="one-time-code"]')) return null;
  const text = squash((el as HTMLElement).innerText);
  return text ? short(text, 200) : null;
}

// A CSS path from the page body to the element, using only tag names, safe ids, and positions.
export function locatorFor(el: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node !== document.body && parts.length < 14) {
    const id = node.getAttribute("id");
    if (id && /^[a-z][\w-]*$/i.test(id)) {
      parts.unshift(`#${id}`);
      break;
    }
    const tag = node.tagName.toLowerCase();
    const parent: Element | null = node.parentElement;
    const same = parent ? [...parent.children].filter((c) => c.tagName === node!.tagName) : [];
    parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(node) + 1})` : tag);
    node = parent;
  }
  return parts.join(" > ").slice(0, 500);
}

function candidateFrom(target: EventTarget | null): Element | null {
  if (!(target instanceof Element) || isTool(target)) return null;
  return target.closest(CANDIDATES) ?? target;
}

function visibleCandidates(): Element[] {
  return [...document.querySelectorAll(CANDIDATES)].filter((el) => {
    if (isTool(el)) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

type Picked = { label: string; text: string | null; locator: string; width: number };

function Outline({ el, tag }: { el: Element; tag: string }) {
  const [rect, setRect] = useState(() => el.getBoundingClientRect());
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setRect(el.getBoundingClientRect()));
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [el]);
  return (
    <div
      className={commentOutlineClass}
      aria-hidden="true"
      style={{ top: rect.top - 3, left: rect.left - 3, width: rect.width + 6, height: rect.height + 6 }}
    >
      <span className={commentOutlineTagClass}>{tag}</span>
    </div>
  );
}

export function CommentTool() {
  const pathname = usePathname();
  const [mode, setMode] = useState<"off" | "picking" | "writing">("off");
  const [hovered, setHovered] = useState<Element | null>(null);
  const [picked, setPicked] = useState<{ el: Element; info: Picked } | null>(null);
  const [shown, setShown] = useState<Element | null>(null);
  const [round, setRound] = useState(0);
  const keyIndex = useRef(-1);
  const hoveredRef = useRef<Element | null>(null);
  const hover = useCallback((el: Element | null) => {
    hoveredRef.current = el;
    setHovered(el);
  }, []);

  const stop = useCallback(() => {
    setMode("off");
    hover(null);
    setPicked(null);
    keyIndex.current = -1;
    document.getElementById("comment-tool-button")?.focus();
  }, [hover]);

  const pick = useCallback((el: Element) => {
    setPicked({
      el,
      info: { label: describeTarget(el), text: snippetOf(el), locator: locatorFor(el), width: window.innerWidth },
    });
    hover(null);
    setRound((r) => r + 1);
    setMode("writing");
  }, [hover]);

  // Start from the sidebar button.
  useEffect(() => {
    const start = () => {
      setShown(null);
      setMode("picking");
    };
    window.addEventListener(START_COMMENT_EVENT, start);
    return () => window.removeEventListener(START_COMMENT_EVENT, start);
  }, []);

  // Leaving the page ends any comment in progress (adjust state during render when the path changes).
  const [pathSeen, setPathSeen] = useState(pathname);
  if (pathname !== pathSeen) {
    setPathSeen(pathname);
    setMode("off");
    setPicked(null);
    setHovered(null);
  }
  useEffect(() => {
    hoveredRef.current = null;
    keyIndex.current = -1;
  }, [pathname]);

  // From the feedback list: /some/page#comment-on=<locator> outlines the part that was commented on.
  useEffect(() => {
    const show = () => {
      const m = window.location.hash.match(/^#comment-on=(.+)$/);
      if (!m) return;
      try {
        const el = document.querySelector(decodeURIComponent(m[1]));
        if (el) {
          setShown(el);
          el.scrollIntoView({ block: "center" });
        }
      } catch {
        // A locator that no longer matches anything is ignored.
      }
    };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [pathname]);

  // Pick mode: the page's own clicks are stopped before they reach it.
  useEffect(() => {
    if (mode !== "picking") return;
    const over = (e: Event) => {
      const el = candidateFrom(e.target);
      if (el) hover(el);
    };
    const swallow = (e: Event) => {
      if (isTool(e.target as Element)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const click = (e: MouseEvent) => {
      if (isTool(e.target as Element)) return;
      e.preventDefault();
      e.stopPropagation();
      const el = candidateFrom(e.target);
      if (el) pick(el);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        stop();
      } else if (e.key === "Tab" && !isTool(document.activeElement)) {
        e.preventDefault();
        const list = visibleCandidates();
        if (list.length === 0) return;
        keyIndex.current = (keyIndex.current + (e.shiftKey ? -1 : 1) + list.length) % list.length;
        const el = list[keyIndex.current];
        el.scrollIntoView({ block: "nearest" });
        hover(el);
      } else if (e.key === "Enter" && !isTool(document.activeElement)) {
        e.preventDefault();
        if (hoveredRef.current) pick(hoveredRef.current);
      }
    };
    document.addEventListener("mouseover", over, true);
    document.addEventListener("pointerdown", swallow, true);
    document.addEventListener("mousedown", swallow, true);
    document.addEventListener("click", click, true);
    document.addEventListener("submit", swallow, true);
    document.addEventListener("keydown", key, true);
    document.body.classList.add("comment-picking");
    return () => {
      document.removeEventListener("mouseover", over, true);
      document.removeEventListener("pointerdown", swallow, true);
      document.removeEventListener("mousedown", swallow, true);
      document.removeEventListener("click", click, true);
      document.removeEventListener("submit", swallow, true);
      document.removeEventListener("keydown", key, true);
      document.body.classList.remove("comment-picking");
    };
  }, [mode, pick, stop, hover]);

  useEffect(() => {
    if (mode !== "writing") return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [mode, stop]);

  return (
    <div data-comment-tool className="print:hidden">
      {mode === "picking" && (
        <div className={commentBannerClass} role="status">
          <span>Pick the part of the page you want to comment on. Tab moves between parts, Enter picks, Esc stops.</span>
          <button type="button" className={buttonVariants({ variant: "gold" })} onClick={stop}>
            Stop
          </button>
        </div>
      )}
      {mode === "picking" && hovered && <Outline el={hovered} tag={describeTarget(hovered)} />}
      {mode === "writing" && picked && <Outline el={picked.el} tag="Commenting on this" />}
      {shown && mode === "off" && (
        <>
          <Outline el={shown} tag="The part this comment is about" />
          <div className={commentBannerClass} role="status">
            <span>Outlined: the part of the page this comment is about.</span>
            <button
              type="button"
              className={buttonVariants({ variant: "gold" })}
              onClick={() => {
                setShown(null);
                history.replaceState(null, "", window.location.pathname + window.location.search);
              }}
            >
              Done
            </button>
          </div>
        </>
      )}

      {mode === "writing" && picked && (
        <CommentPanel
          key={round}
          info={picked.info}
          pathname={pathname}
          onClose={stop}
          onAnother={() => setMode("picking")}
        />
      )}
    </div>
  );
}

function CommentPanel({
  info,
  pathname,
  onClose,
  onAnother,
}: {
  info: Picked;
  pathname: string;
  onClose: () => void;
  onAnother: () => void;
}) {
  const [state, action] = useActionState<CommentState, FormData>(sendPageComment, {});
  const [type, setType] = useState<CommentType>("fix");
  useProblemToast(state.msg);
  // Kept in state so a refusal never loses what was typed (React clears a form after each send).
  const [body, setBody] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => bodyRef.current?.focus(), []);

  return (
    <div className={commentPanelClass} role="dialog" aria-modal="false" aria-labelledby="comment-panel-h">
      {state.sent ? (
        <>
          <h2 id="comment-panel-h" className={commentPanelTitleClass}>Comment sent</h2>
          <p>Thank you. Administrators will see it in the feedback list.</p>
          <div data-ui="form-actions" className={formActionsClass}>
            <button type="button" className={buttonVariants({ variant: "default" })} onClick={onClose}>
              Close
            </button>
            <button type="button" className={buttonVariants({ variant: "outline" })} onClick={onAnother}>
              Comment on something else
            </button>
          </div>
        </>
      ) : (
        <form action={action} className={commentPanelFormClass}>
          <h2 id="comment-panel-h" className={commentPanelTitleClass}>Comment on this part</h2>
          <p className={commentTargetClass}>{info.label}</p>
          {state.msg && <Notice msg={state.msg} />}
          <input type="hidden" name="page_path" value={pathname} />
          <input type="hidden" name="target_label" value={info.label} />
          <input type="hidden" name="target_text" value={info.text ?? ""} />
          <input type="hidden" name="target_locator" value={info.locator} />
          <input type="hidden" name="viewport_width" value={info.width} />
          <fieldset className={commentTypesClass}>
            <legend className={commentTypesLegendClass}>Type</legend>
            {(Object.keys(COMMENT_TYPE) as CommentType[]).map((k) => (
              <label data-ui="check" className={checkClass} key={k}>
                <input type="radio" name="comment_type" value={k} checked={type === k} onChange={() => setType(k)} className={checkInputClass} />
                {COMMENT_TYPE[k]}
              </label>
            ))}
          </fieldset>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="comment-body">Your comment</label>
            <textarea
              id="comment-body"
              ref={bodyRef}
              name="body"
              rows={4}
              required
              maxLength={MAX_FEEDBACK_LENGTH}
              aria-describedby="comment-hint"
              value={body}
              onChange={(e) => setBody(e.target.value)} className={`${textareaClass} box-border`} />
            <p id="comment-hint" data-ui="hint" className={hintClass}>
              Page {pathname}. No personal details about participants. {body.length.toLocaleString("en-US")} of{" "}
              {MAX_FEEDBACK_LENGTH.toLocaleString("en-US")} characters.
            </p>
          </div>
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Send comment" pendingLabel="Sending…" />
            <button type="button" className={buttonVariants({ variant: "outline" })} onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

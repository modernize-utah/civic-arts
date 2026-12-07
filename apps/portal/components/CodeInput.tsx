"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { CODE_LENGTH } from "@/lib/auth/session";

const SHORT_CODE = "Enter the 6 digits from the email.";

type View = { value: string; start: number; end: number; focused: boolean };

// The 6-digit code field. Submits the form once all digits are typed or pasted, then dims and
// locks while the server checks the code. The Sign in button remains as a fallback.
// Style batch 4 (FLD-14): one real input sits over six drawn boxes (aria-hidden), so autofill, paste and screen
// readers still see a single field and the server receives exactly what it did before. The boxes are drawn only
// once JavaScript runs; without it this is the plain FLD-05 field. Selecting a box selects that digit in the real
// input; Backspace on a selected digit clears it and the later digits slide left (decision 1). Sign in with fewer
// than 6 digits shakes the boxes and shows the server's own message under them, and nothing is sent.
export function CodeInput() {
  // The full code last sent on its own: a corrected code (one digit replaced) is sent again, the same one is not
  // (until a digit is removed, as before).
  const lastSent = useRef("");
  // How the last press on the field was made; touch keeps the browser's own focus so the phone keyboard opens.
  const pointer = useRef("mouse");
  const input = useRef<HTMLInputElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLSpanElement | null)[]>([]);
  const { pending } = useFormStatus();
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<View>({ value: "", start: 0, end: 0, focused: false });

  function draw() {
    const el = input.current;
    if (!el) return;
    setView({
      value: el.value,
      start: el.selectionStart ?? 0,
      end: el.selectionEnd ?? 0,
      focused: document.activeElement === el,
    });
  }

  function select(start: number, end: number) {
    try {
      input.current?.setSelectionRange(start, end);
    } catch {
      // Some input types do not allow a selection; this one does, so nothing to do.
    }
    draw();
  }

  // A short code is invalid, so Sign in (and Enter) is stopped by the browser before anything is sent.
  function validate() {
    const el = input.current;
    if (!el) return;
    el.setCustomValidity(el.value.length === CODE_LENGTH ? "" : SHORT_CODE);
  }

  // After every change of value: clear the problem, re-check, and send a new full code on its own.
  function changed(el: HTMLInputElement) {
    setProblem(false);
    group.current?.classList.remove("invalid");
    validate();
    if (el.value.length < CODE_LENGTH) lastSent.current = "";
    else if (el.value !== lastSent.current) {
      lastSent.current = el.value;
      el.form?.requestSubmit();
    }
  }

  // Select the box under the pointer, not the invisible text position.
  function pickBox(el: HTMLInputElement, clientX: number, clicks: number) {
    let i = 0;
    cells.current.forEach((c, k) => {
      if (c && clientX >= c.getBoundingClientRect().left - 4) i = k;
    });
    const v = el.value;
    if (clicks >= 2 && v.length) select(0, v.length);
    else if (i < v.length) select(i, i + 1);
    else select(v.length, v.length);
  }

  useEffect(() => {
    setReady(true);
    validate();
    draw();
    const onSelection = () => {
      if (document.activeElement === input.current) draw();
    };
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, []);

  // An early Sign in: move focus off and back, so a screen reader reads the field with its problem line once,
  // even when focus was already in the field (Enter).
  useEffect(() => {
    const el = input.current;
    if (!attempt || !el) return;
    el.blur();
    el.focus();
  }, [attempt]);

  const { value, start, end, focused } = view;

  return (
    <>
      <label htmlFor="code">6-digit code</label>
      <div className="otp" ref={group}>
        <input
          ref={input}
          id="code"
          name="code"
          className={ready ? "otp-input" : undefined}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={CODE_LENGTH + 1}
          spellCheck={false}
          required
          autoFocus
          readOnly={pending}
          aria-busy={pending}
          aria-invalid={problem || undefined}
          aria-describedby={problem ? "code-hint code-problem" : "code-hint"}
          onInput={(e) => {
            const el = e.currentTarget;
            const raw = el.value;
            const digits = raw.replace(/\D/g, "").slice(0, CODE_LENGTH);
            if (raw !== digits) {
              // Keep the caret after the same digit once spaces or letters are removed.
              const before = raw.slice(0, el.selectionStart ?? raw.length).replace(/\D/g, "").length;
              el.value = digits;
              select(Math.min(before, digits.length), Math.min(before, digits.length));
            }
            changed(el);
            // After typing, select the next filled digit so typing keeps replacing; otherwise sit at the end.
            const at = el.selectionStart ?? 0;
            if (at < el.value.length && el.selectionEnd === at) select(at, at + 1);
            else draw();
          }}
          onPaste={(e) => {
            // A pasted full code replaces what is there, so it is never mixed with digits already typed.
            const el = e.currentTarget;
            const digits = e.clipboardData.getData("text").replace(/\D/g, "");
            if (!ready || el.readOnly || !digits) return;
            e.preventDefault();
            const s = el.selectionStart ?? el.value.length;
            const en = el.selectionEnd ?? s;
            const next =
              digits.length >= CODE_LENGTH
                ? digits.slice(0, CODE_LENGTH)
                : (el.value.slice(0, s) + digits + el.value.slice(en)).slice(0, CODE_LENGTH);
            const caret = digits.length >= CODE_LENGTH ? CODE_LENGTH : Math.min(s + digits.length, CODE_LENGTH);
            el.value = next;
            select(caret, caret);
            changed(el);
          }}
          onInvalid={(e) => {
            // Our own problem line replaces the browser's bubble (B.10).
            e.preventDefault();
            setProblem(true);
            setAttempt((n) => n + 1);
            const box = group.current;
            if (box) {
              box.classList.remove("invalid");
              void box.offsetWidth; // restart the shake
              box.classList.add("invalid");
            }
          }}
          onPointerDown={(e) => {
            pointer.current = e.pointerType;
          }}
          onMouseDown={(e) => {
            if (!ready || pointer.current !== "mouse") return;
            // Mouse: keep the browser from placing the caret by the hidden text, then select the box.
            e.preventDefault();
            e.currentTarget.focus();
            pickBox(e.currentTarget, e.clientX, e.detail);
          }}
          onClick={(e) => {
            // Touch and pen: the browser focuses the field (and opens the keyboard); then select the box.
            if (!ready || pointer.current === "mouse") return;
            pickBox(e.currentTarget, e.clientX, e.detail);
          }}
          onKeyDown={(e) => {
            const el = e.currentTarget;
            if (!ready || el.readOnly) return;
            const v = el.value;
            const s = el.selectionStart ?? 0;
            const en = el.selectionEnd ?? 0;
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              const t = e.key === "ArrowLeft" ? Math.max(0, s - 1) : Math.min(v.length, s + 1);
              if (t < v.length) select(t, t + 1);
              else select(v.length, v.length);
            } else if (e.key === "Home") {
              e.preventDefault();
              if (v.length) select(0, 1);
              else select(0, 0);
            } else if (e.key === "End") {
              e.preventDefault();
              select(v.length, v.length);
            } else if (e.key === "Backspace" && en - s === 1) {
              // One selected digit: clear it, the later digits slide left, and step back to the previous digit.
              e.preventDefault();
              el.value = v.slice(0, s) + v.slice(en);
              changed(el);
              if (s > 0) select(s - 1, s);
              else if (el.value.length) select(0, 1);
              else select(0, 0);
            }
          }}
          onFocus={() => {
            setTimeout(() => {
              const el = input.current;
              if (el && el.selectionStart === el.selectionEnd) select(el.value.length, el.value.length);
              else draw();
            }, 0);
          }}
          onBlur={draw}
          onSelect={draw}
        />
        {ready && (
          <div className={focused && end - start > 1 ? "otp-boxes all" : "otp-boxes"} aria-hidden="true">
            {Array.from({ length: CODE_LENGTH }, (_, i) => {
              const digit = value[i] ?? "";
              const classes = [
                digit && "filled",
                focused && end > start && i >= start && i < end && "sel",
                focused && end === start && i === Math.min(start, CODE_LENGTH - 1) && "active",
              ].filter(Boolean);
              return (
                <span
                  key={i}
                  ref={(c) => {
                    cells.current[i] = c;
                  }}
                  className={classes.join(" ") || undefined}
                >
                  {digit && <b key={digit}>{digit}</b>}
                </span>
              );
            })}
          </div>
        )}
      </div>
      <p id="code-hint" className="hint" role="status">
        {pending ? "Checking your code…" : "Signs in automatically once all 6 digits are entered."}
      </p>
      {problem && (
        <p id="code-problem" className="field-problem otp-msg">
          {SHORT_CODE}
        </p>
      )}
      {/* Drawn before JavaScript runs too (hidden), so the form does not move when the boxes appear. */}
      <div className="otp-actions" data-ready={ready}>
        <button
          type="button"
          className="link-button"
          disabled={pending || !ready}
          onClick={() => {
            const el = input.current;
            if (!el) return;
            el.value = "";
            lastSent.current = "";
            changed(el);
            el.focus();
            select(0, 0);
          }}
        >
          Clear code
        </button>
      </div>
    </>
  );
}

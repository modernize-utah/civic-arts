"use client";

import { useRef, useState, useTransition } from "react";
import { saveMyTheme } from "@/app/(portal)/profiles/actions";
import { THEMES, THEME_LABELS, themeAttribute, type Theme } from "@/lib/theme";

// THM-01 Appearance group (Style batch 5, D.1 and D.2): on your own profile only. FLD-09 fieldset and legend with
// three BTN-11 chips that work as radios: Tab into the group, arrows move, Space chooses. The page changes theme at
// once (no reload) and the choice is saved to the account; the saved state says when it is kept.
export function AppearanceSetting({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial);
  const [saved, setSaved] = useState<Theme>(initial);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "problem">("idle");
  const [problem, setProblem] = useState("");
  const [, startTransition] = useTransition();
  // Only the latest choice's answer is shown; an earlier one that finishes late only updates what is saved.
  const latest = useRef(0);
  const savedRef = useRef<Theme>(initial);

  const apply = (t: Theme) => {
    const attr = themeAttribute(t);
    if (attr) document.documentElement.setAttribute("data-theme", attr);
    else document.documentElement.removeAttribute("data-theme");
  };

  const choose = (t: Theme) => {
    setTheme(t);
    apply(t);
    setStatus("saving");
    const ticket = ++latest.current;
    startTransition(async () => {
      const result = await saveMyTheme(t);
      if (result.ok) savedRef.current = result.theme;
      if (ticket !== latest.current) return;
      if (result.ok) {
        setSaved(result.theme);
        setStatus("saved");
      } else {
        // Not kept: go back to the saved choice so the page matches the account.
        setTheme(savedRef.current);
        setSaved(savedRef.current);
        apply(savedRef.current);
        setProblem(result.problem);
        setStatus("problem");
      }
    });
  };

  return (
    <fieldset className="field chip-group" aria-describedby="appearance-state">
      <legend>Appearance</legend>
      <div className="chip-row">
        {THEMES.map((t) => (
          <label key={t} className="chip">
            <input type="radio" name="theme" value={t} checked={theme === t} onChange={() => choose(t)} />
            {THEME_LABELS[t]}
          </label>
        ))}
      </div>
      <p id="appearance-state" className={status === "problem" ? "save-state field-problem" : "save-state"} aria-live="polite">
        {status === "saving" && "Saving…"}
        {status === "saved" && `Saved. ${THEME_LABELS[saved]} follows you to every device you sign in on.`}
        {status === "idle" && (theme === "device" ? "Follows your device's light or dark setting." : `${THEME_LABELS[theme]} on every device you sign in on.`)}
        {status === "problem" && problem}
      </p>
    </fieldset>
  );
}

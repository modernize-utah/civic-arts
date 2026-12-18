"use client";

import { useEffect, useRef } from "react";
import {
  fbBandClass, fbBtnSolidClass, fbGuideBodyClass, fbGuideClass, fbGuideCloseClass, fbGuideFootClass, fbGuideOverlayClass,
  fbGuideSrcClass, fbGuideStepsClass, fbGuideTableClass, fbGuideXClass, fbM1Class, fbM2Class, fbM3Class, fbMottoClass,
} from "./chrome";

// "How to use a fishbone diagram" guide, text from Dillon (2026-11-14). Plain React: it touches no board data.
const CATEGORIES: [string, string][] = [
  ["People", "Roles, skills, training, availability, and participation"],
  ["Processes", "Workflows, procedures, handoffs, and decision-making"],
  ["Tools and equipment", "Software, systems, equipment, and technical support"],
  ["Materials and resources", "Supplies, funding, staff time, and information"],
  ["Measurement", "What gets tracked, how feedback is collected, and how success is defined"],
  ["Environment", "Physical space, scheduling, accessibility, and external conditions"],
];

const STEPS: [string, string][] = [
  ["Agree on the focus.", "Write one clearly stated problem or goal at the head of the fish."],
  ["Choose the main categories.", "Select about three to seven categories that fit the topic. Give each category its own large bone."],
  ["Add specific factors.", "Brainstorm what might be causing the problem or what would help achieve the goal. Record each idea on a branch under the category where it fits best."],
  ["Explore the details.", "Ask “Why might this be happening?” or “What would make this possible?” Add the answers as smaller branches off the relevant idea."],
  ["Review the diagram together.", "Revisit categories with few ideas and ask whether the group has overlooked any contributing factors."],
];

const FOCUSABLE = 'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])';

export function FishboneGuide({ onClose }: { onClose: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    title.current?.focus();
    return () => opener?.focus();
  }, []);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
    if (e.key !== "Tab" || !card.current) return;
    const items = Array.from(card.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    const at = document.activeElement;
    if (e.shiftKey && (at === first || at === title.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  }

  return (
    <div className={fbGuideOverlayClass} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={fbGuideClass} role="dialog" aria-modal="true" aria-labelledby="guideTitle" ref={card} onKeyDown={onKeyDown}>
        <div className={`${fbBandClass} flex-none`} aria-hidden="true"></div>
        <button className={fbGuideXClass} type="button" aria-label="Close the guide" title="Close the guide" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
          </svg>
        </button>
        <div className={fbGuideBodyClass}>
          <h2 id="guideTitle" ref={title} tabIndex={-1}>Fishbone Diagram</h2>

          <h3>What it is</h3>
          <p>A fishbone diagram, also called an Ishikawa or cause-and-effect diagram, is a visual tool for exploring what contributes to a problem or what needs to be in place to reach a goal. The problem or goal goes at the head of the fish. The large bones represent broad categories, and the smaller branches capture specific factors and the details behind them.</p>

          <h3>Why use it</h3>
          <p>A fishbone diagram helps a group see the whole picture before deciding what to do. It gives participants a shared place to organize ideas, see how factors relate, and notice areas they may have overlooked. For a problem, the diagram surfaces possible causes to investigate. For a goal, it shows the conditions and resources the group may need to put in place.</p>

          <h3>How it works</h3>
          <ol className={fbGuideStepsClass}>
            {STEPS.map(([lead, rest]) => (
              <li key={lead}><strong>{lead}</strong> {rest}</li>
            ))}
          </ol>

          <h3 id="guideCats">Example categories for the main bones</h3>
          <table className={fbGuideTableClass} aria-labelledby="guideCats">
            <thead>
              <tr><th scope="col">Category</th><th scope="col">What it can include</th></tr>
            </thead>
            <tbody>
              {CATEGORIES.map(([cat, what]) => (
                <tr key={cat}><th scope="row">{cat}</th><td>{what}</td></tr>
              ))}
            </tbody>
          </table>
          <p>The traditional categories are Methods, Machines, People, Materials, Measurement, and Environment. A group can rename or replace them to fit the discussion. For example, a group designing a volunteer program might use Recruitment, Onboarding, Scheduling, Communication, Support, and Recognition.</p>
          <p className={fbGuideSrcClass}>Adapted from the Utah Division of Arts &amp; Museums Change Leader Institute, &ldquo;Facilitation Tools,&rdquo; pp. 88&ndash;90.</p>

          <div className={fbGuideCloseClass}>
            <button className={fbBtnSolidClass} type="button" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className={fbGuideFootClass}>
          <div className={fbMottoClass}>
            <span className={fbM1Class}>Dream Boldly.</span>
            <span className={fbM2Class}>Awaken Creativity.</span>
            <span className={fbM3Class}>Inspire Together.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Circle with a question mark, for the header button.
export function HelpIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="11.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9.2 9.3a2.9 2.9 0 1 1 4.1 2.65c-.8.37-1.3 1.05-1.3 1.9v.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="17.4" r="1.15" fill="currentColor" />
    </svg>
  );
}

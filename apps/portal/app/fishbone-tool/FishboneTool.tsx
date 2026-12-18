"use client";

import { chipClass } from "@mc/portal-core/ui-classes";
import { useEffect, useRef, useState } from "react";
import {
  fbActionsClass, fbBandClass, fbBarClass, fbBoardClass, fbBtnClass, fbBtnSolidClass, fbCardClass, fbChoiceBtnsClass,
  fbDateInClass, fbErrClass, fbFootClass, fbGuideLinkClass, fbHelpClass, fbHintClass, fbJoinedChipsClass, fbJoinedClass,
  fbLblClass, fbLibClass, fbM1Class, fbM2Class, fbM3Class, fbMenuClass, fbMottoClass, fbNameInputClass, fbOverlayClass,
  fbPeopleClass, fbPopClass, fbRootClass, fbRowClass, fbScrollerClass, fbSrClass, fbStatusClass, fbSwatchNoteClass,
  fbTitleInClass, fbTitleWrapClass, fbZoomClass,
} from "./chrome";
import { createFishboneClient } from "./client";
import { startFishbone } from "./engine";
import { FishboneGuide, HelpIcon } from "./FishboneGuide";
import "./fishbone.css";

// The page markup, copied from docs/fishbone-reference.html. The board itself is drawn by engine.ts.
// slug picks the board: "main" at /fishbone-tool, others at /fishbone-tool/<slug>.
export function FishboneTool({ slug }: { slug: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    if (!root.current) return;
    return startFishbone(root.current, createFishboneClient(), slug);
  }, [slug]);

  return (
    <div className={fbRootClass} ref={root}>
      <div className={fbBandClass} aria-hidden="true"></div>
      <header className={fbBarClass}>
        <div className={fbTitleWrapClass}>
          <label className={fbSrClass} htmlFor="titleInput">Session title</label>
          <input id="titleInput" className={fbTitleInClass} data-key="title" maxLength={80} placeholder="Name this session" />
          <label className={fbSrClass} htmlFor="dateInput">Session date</label>
          <input id="dateInput" className={fbDateInClass} data-key="date" type="date" />
        </div>
        <div className={fbActionsClass}>
          <button className={fbHelpClass} id="helpBtn" type="button" aria-label="How to use a fishbone diagram" title="How to use a fishbone diagram" onClick={() => setGuide(true)}>
            <HelpIcon />
          </button>
          <div className={fbPeopleClass} id="people" aria-label="People here now"></div>
          <button className={chipClass} id="meChip" type="button" title="Change your name or color" hidden></button>
          <button className={fbBtnClass} id="addBone" type="button">Add a bone</button>
          <div className={fbMenuClass}>
            <button className={fbBtnClass} id="diagBtn" type="button" aria-haspopup="true" aria-expanded="false">Diagrams</button>
            <div className={fbPopClass} id="diagPop" hidden>
              <button type="button" data-act="newboard">Start a new board</button>
              <button type="button" data-act="boards">Find a board</button>
              <button type="button" data-act="copylink">Copy link to this board</button>
              <hr />
              <button type="button" data-act="save">Save this diagram</button>
              <button type="button" data-act="browse">Find a saved diagram</button>
              <hr />
              <button type="button" data-act="clear" className="warn">Clear the board</button>
            </div>
          </div>
          <div className={fbMenuClass}>
            <button className={fbBtnSolidClass} id="exportBtn" type="button" aria-haspopup="true" aria-expanded="false">Export</button>
            <div className={fbPopClass} id="exportPop" hidden>
              <button type="button" data-fmt="png">Download as PNG image</button>
              <button type="button" data-fmt="pdf">Download as PDF</button>
            </div>
          </div>
        </div>
      </header>
      <div className={fbStatusClass} id="status" role="status" aria-live="polite">Connecting to the shared board…</div>

      <main id="main" className={fbScrollerClass} aria-label="Fishbone board. Drag empty space to pan, scroll to zoom.">
        <div className={fbBoardClass} id="board"></div>
        <div className={fbZoomClass} role="toolbar" aria-label="Zoom">
          <span className={fbHintClass}>Drag to pan, scroll to zoom</span>
          <button type="button" id="zoomOut" aria-label="Zoom out">−</button>
          <button type="button" id="zoomReset" aria-label="Reset zoom to 100%">100%</button>
          <button type="button" id="zoomIn" aria-label="Zoom in">+</button>
          <button type="button" id="zoomFit">Fit</button>
        </div>
      </main>
      <footer className={fbFootClass}>
        <div className={fbMottoClass}>
          <span className={fbM1Class}>Dream Boldly.</span>
          <span className={fbM2Class}>Awaken Creativity.</span>
          <span className={fbM3Class}>Inspire Together.</span>
        </div>
      </footer>

      <div className={fbOverlayClass} id="libOverlay" hidden>
        <div className={`${fbCardClass} ${fbLibClass}`} role="dialog" aria-modal="true" aria-labelledby="libTitle">
          <h2 id="libTitle">Saved diagrams</h2>
          <p>Search by title, date, problem statement, bone, or note. Opening one replaces what&apos;s on the board for everyone.</p>
          <label className={fbSrClass} htmlFor="libSearch">Search saved diagrams</label>
          <input type="search" id="libSearch" placeholder="Search saved diagrams" autoComplete="off" />
          <ul id="libList" className="m-0 mt-3.5 flex min-h-20 list-none flex-col gap-2 overflow-auto p-0"></ul>
          <div className={fbRowClass}>
            <button className={fbBtnClass} type="button" id="libClose">Close</button>
          </div>
        </div>
      </div>

      <div className={fbOverlayClass} id="boardsOverlay" hidden>
        <div className={`${fbCardClass} ${fbLibClass}`} role="dialog" aria-modal="true" aria-labelledby="boardsTitle">
          <h2 id="boardsTitle">Boards</h2>
          <p>Every board has its own link. Open one, or copy its link to send to others.</p>
          <label className={fbSrClass} htmlFor="boardsSearch">Search boards</label>
          <input type="search" id="boardsSearch" placeholder="Search by title, date, or goal" autoComplete="off" />
          <ul id="boardsList" className="m-0 mt-3.5 flex min-h-20 list-none flex-col gap-2 overflow-auto p-0"></ul>
          <div className={fbRowClass}>
            <button className={fbBtnClass} type="button" id="boardsClose">Close</button>
          </div>
        </div>
      </div>

      <div className={fbOverlayClass} id="choiceOverlay" hidden>
        <div className={fbCardClass} role="alertdialog" aria-modal="true" aria-labelledby="choiceTitle" aria-describedby="choiceText">
          <h2 id="choiceTitle"></h2>
          <p id="choiceText"></p>
          <div className={fbChoiceBtnsClass} id="choiceBtns"></div>
        </div>
      </div>

      <div className={fbOverlayClass} id="joinOverlay" hidden>
        <form className={fbCardClass} id="joinForm">
          <h2>Join the session</h2>
          <p>Your name and color go on every note you add, so the group can see whose idea is whose.</p>
          <button className={fbGuideLinkClass} type="button" onClick={() => setGuide(true)}>How does a fishbone diagram work?</button>
          <div className={fbJoinedClass} id="joinedList" hidden>
            <span className={`${fbLblClass} mb-2 mt-0`}>Joined so far</span>
            <ul className={fbJoinedChipsClass} id="joinedChips" aria-label="People who have joined this board"></ul>
          </div>
          <label className={`${fbLblClass} mb-1.5 mt-3.5`} htmlFor="nameInput">Your name</label>
          <input type="text" id="nameInput" className={fbNameInputClass} maxLength={40} autoComplete="name" required />
          <span className={`${fbLblClass} mt-4 mb-2`}>Your color</span>
          <div className="swatches" id="swatches" role="radiogroup" aria-label="Your color"></div>
          <div className={fbSwatchNoteClass}>Colors already in use are greyed out. A dashed ring means someone is picking that color right now.</div>
          <div className={fbErrClass} id="joinErr"></div>
          <div className={fbRowClass}>
            <button className={fbBtnClass} type="button" id="joinCancel" hidden>Cancel</button>
            <button className={fbBtnSolidClass} type="submit">Join</button>
          </div>
        </form>
      </div>

      {guide && <FishboneGuide onClose={() => setGuide(false)} />}
    </div>
  );
}

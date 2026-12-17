"use client";

import { chipClass } from "@mc/portal-core/ui-classes";
import { useEffect, useRef, useState } from "react";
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
    <div className="fb" ref={root}>
      <div className="band" aria-hidden="true"></div>
      <header className="bar">
        <div className="titlewrap">
          <label className="sr" htmlFor="titleInput">Session title</label>
          <input id="titleInput" className="title-in" data-key="title" maxLength={80} placeholder="Name this session" />
          <label className="sr" htmlFor="dateInput">Session date</label>
          <input id="dateInput" className="date-in" data-key="date" type="date" />
        </div>
        <div className="actions">
          <button className="fhelp" id="helpBtn" type="button" aria-label="How to use a fishbone diagram" title="How to use a fishbone diagram" onClick={() => setGuide(true)}>
            <HelpIcon />
          </button>
          <div className="people" id="people" aria-label="People here now"></div>
          <button className={chipClass} id="meChip" type="button" title="Change your name or color" hidden></button>
          <button className="fbtn" id="addBone" type="button">Add a bone</button>
          <div className="menu">
            <button className="fbtn" id="diagBtn" type="button" aria-haspopup="true" aria-expanded="false">Diagrams</button>
            <div className="pop" id="diagPop" hidden>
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
          <div className="menu">
            <button className="fbtn solid" id="exportBtn" type="button" aria-haspopup="true" aria-expanded="false">Export</button>
            <div className="pop" id="exportPop" hidden>
              <button type="button" data-fmt="png">Download as PNG image</button>
              <button type="button" data-fmt="pdf">Download as PDF</button>
            </div>
          </div>
        </div>
      </header>
      <div className="status" id="status" role="status" aria-live="polite">Connecting to the shared board…</div>

      <main id="main" className="scroller" aria-label="Fishbone board. Drag empty space to pan, scroll to zoom.">
        <div className="board" id="board"></div>
        <div className="zoomctl" role="toolbar" aria-label="Zoom">
          <span className="fhint">Drag to pan, scroll to zoom</span>
          <button type="button" id="zoomOut" aria-label="Zoom out">−</button>
          <button type="button" id="zoomReset" aria-label="Reset zoom to 100%">100%</button>
          <button type="button" id="zoomIn" aria-label="Zoom in">+</button>
          <button type="button" id="zoomFit">Fit</button>
        </div>
      </main>
      <footer className="foot">
        <div className="motto">
          <span className="m1">Dream Boldly.</span>
          <span className="m2">Awaken Creativity.</span>
          <span className="m3">Inspire Together.</span>
        </div>
      </footer>

      <div className="overlay" id="libOverlay" hidden>
        <div className="fcard lib" role="dialog" aria-modal="true" aria-labelledby="libTitle">
          <h2 id="libTitle">Saved diagrams</h2>
          <p>Search by title, date, problem statement, bone, or note. Opening one replaces what&apos;s on the board for everyone.</p>
          <label className="sr" htmlFor="libSearch">Search saved diagrams</label>
          <input type="search" id="libSearch" placeholder="Search saved diagrams" autoComplete="off" />
          <ul id="libList"></ul>
          <div className="row">
            <button className="fbtn" type="button" id="libClose">Close</button>
          </div>
        </div>
      </div>

      <div className="overlay" id="boardsOverlay" hidden>
        <div className="fcard lib" role="dialog" aria-modal="true" aria-labelledby="boardsTitle">
          <h2 id="boardsTitle">Boards</h2>
          <p>Every board has its own link. Open one, or copy its link to send to others.</p>
          <label className="sr" htmlFor="boardsSearch">Search boards</label>
          <input type="search" id="boardsSearch" placeholder="Search by title, date, or goal" autoComplete="off" />
          <ul id="boardsList"></ul>
          <div className="row">
            <button className="fbtn" type="button" id="boardsClose">Close</button>
          </div>
        </div>
      </div>

      <div className="overlay" id="choiceOverlay" hidden>
        <div className="fcard" role="alertdialog" aria-modal="true" aria-labelledby="choiceTitle" aria-describedby="choiceText">
          <h2 id="choiceTitle"></h2>
          <p id="choiceText"></p>
          <div className="choice-btns" id="choiceBtns"></div>
        </div>
      </div>

      <div className="overlay" id="joinOverlay" hidden>
        <form className="fcard" id="joinForm">
          <h2>Join the session</h2>
          <p>Your name and color go on every note you add, so the group can see whose idea is whose.</p>
          <button className="fguide-link" type="button" onClick={() => setGuide(true)}>How does a fishbone diagram work?</button>
          <div className="joined" id="joinedList" hidden>
            <span className="lbl">Joined so far</span>
            <ul className="joined-chips" id="joinedChips" aria-label="People who have joined this board"></ul>
          </div>
          <label className="lbl" htmlFor="nameInput">Your name</label>
          <input type="text" id="nameInput" maxLength={40} autoComplete="name" required />
          <span className="lbl" style={{ display: "block", fontWeight: 700, margin: "16px 0 8px", fontSize: ".92rem" }}>Your color</span>
          <div className="swatches" id="swatches" role="radiogroup" aria-label="Your color"></div>
          <div className="swatch-note">Colors already in use are greyed out. A dashed ring means someone is picking that color right now.</div>
          <div className="err" id="joinErr"></div>
          <div className="row">
            <button className="fbtn" type="button" id="joinCancel" hidden>Cancel</button>
            <button className="fbtn solid" type="submit">Join</button>
          </div>
        </form>
      </div>

      {guide && <FishboneGuide onClose={() => setGuide(false)} />}
    </div>
  );
}

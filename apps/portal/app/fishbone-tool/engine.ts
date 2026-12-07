// The Fishbone board, ported from docs/fishbone-reference.html. Layout, drawing, pan and zoom, and export are
// the reference's code; its claude.ai storage is replaced with the fishbone_* tables (migration
// 20261113000001), live row changes, and presence for who is here and typing.
// startFishbone returns a cleanup function that removes every listener and channel.
type BoardClient = {
  from: (table: string) => any;
  rpc: (name: string, args?: Record<string, unknown>) => Promise<{ data: any; error: { message: string } | null }>;
  channel: (...args: any[]) => any;
  getChannels: () => any[];
  removeChannel: (channel: any) => void;
};
type RealtimeChannel = { unsubscribe: () => void; track: (...args: any[]) => any };
import type { jsPDF as JsPDF } from "jspdf";


const ACCENTS = ["#FF5E9F", "#D4AC59", "#4EBFAE", "#0E6E73"];
const COLORS = ["#2E86DE", "#10AC84", "#EE5253", "#F79F1F", "#8E44AD", "#00A8B5", "#E84393", "#6C5CE7", "#7F8C2D", "#B9770E"];
const BAND = ["#FF5E9F", "#FF9A4D", "#0E6E73", "#4EBFAE", "#C6E05A"];
const TABLES = ["fishbone_boards", "fishbone_bones", "fishbone_notes", "fishbone_color_claims", "fishbone_saved"] as const;
type Table = (typeof TABLES)[number];

type Me = { name: string; color: string };
type Bone = { id: string; name: string; order: number; t: number };
type Note = { id: string; cat: string; text: string; name: string; color: string; uid: string; t: number };
type Claim = { uid: string; name: string };
type SavedBone = { id: string; name: string; order: number; t: number };
type SavedNote = { id: string; cat: string; text: string; name: string; color: string; uid: string; t: number };
type Saved = { id: string; title: string; date: string; problem: string; bones: SavedBone[]; notes: SavedNote[]; savedAt: number; savedBy: string };
// name and color only once joined; picking, pickedAt, and pickName while the join dialog is open.
type Presence = { name?: string; color?: string; focus?: string | null; typing?: boolean; picking?: string | null; pickedAt?: number; pickName?: string };
type Peer = { key: string; isMe: boolean; presence: Presence };
type BoardRow = { slug: string; title: string; session_date: string | null; problem: string; created_at: string; locked: boolean };
export const boardPath = (slug: string) => (slug === "main" ? "/fishbone-tool" : `/fishbone-tool/${slug}`);
type DbError = { code?: string; message?: string } | null | undefined;
type Cmd = (string | number)[];

export function startFishbone(root: HTMLElement, sb: BoardClient, slug: string): () => void {
  const ac = new AbortController();
  const signal = ac.signal;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (!signal.aborted) fn();
    }, ms);
    timers.add(t);
    return t;
  };
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;
  const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K | string, fn: (e: HTMLElementEventMap[K]) => void, opts: AddEventListenerOptions = {}) =>
    el.addEventListener(type, fn as EventListener, { ...opts, signal });
  const boardEl = $("#board"), statusEl = $("#status");

  // ---------- local identity: a random id per browser, plus the typed name and color ----------
  const lsGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
  let me: Me | null = null;
  try {
    const m = JSON.parse(lsGet("fishbone.me") || "null");
    if (m && typeof m.name === "string" && COLORS.includes(m.color)) me = { name: m.name.slice(0, 40), color: m.color };
  } catch { me = null; }
  let uid = lsGet("fishbone.clientId") || "";
  if (!/^[A-Za-z0-9-]{8,64}$/.test(uid)) {
    uid = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "c" + Math.random().toString(36).slice(2, 14);
    lsSet("fishbone.clientId", uid);
  }

  // ---------- state ----------
  let boardId: string | null = null;
  let channel: RealtimeChannel | null = null;
  let bones: Bone[] = [], notes: Note[] = [], problem = "", peers: Peer[] = [];
  let session = { title: "", date: "", savedId: "" };
  let savedList: Saved[] = [], working = false;
  let readOnly = true, locked = false, editingNote: string | null = null, editingBone: string | null = null;
  const loaded = { bones: false, notes: false, meta: false };

  // ---------- reads ----------
  const ms = (s: string | null | undefined) => (s ? Date.parse(s) || 0 : 0);
  // Only the newest reload of each table counts: an older reply that arrives late would show a stale list.
  const reloadSeq: Partial<Record<Table, number>> = {};
  const stale = (t: Table, n: number) => reloadSeq[t] !== n || signal.aborted;
  async function loadTable(t: Table) {
    if (!boardId) return;
    const n = (reloadSeq[t] = (reloadSeq[t] || 0) + 1);
    if (t === "fishbone_boards") {
      const { data, error } = await sb.from(t).select("title, session_date, problem, saved_id, locked").eq("id", boardId).maybeSingle();
      if (stale(t, n)) return;
      if (error || !data) return connectionTrouble();
      session = { title: data.title || "", date: data.session_date || "", savedId: data.saved_id || "" };
      const wasLocked = locked;
      locked = !!data.locked;
      readOnly = locked;
      if (locked) setStatus("This board is locked. You can view it but not change it.");
      else if (wasLocked) setStatus("");
      if (data.problem !== problem || wasLocked !== locked) { problem = data.problem || ""; render(); }
      loaded.meta = true;
      showSession();
    } else if (t === "fishbone_bones") {
      const { data, error } = await sb.from(t).select("id, name, sort_order, created_at").eq("board_id", boardId);
      if (stale(t, n)) return;
      if (error || !data) return connectionTrouble();
      bones = data.map((b) => ({ id: b.id, name: b.name || "", order: b.sort_order || 0, t: ms(b.created_at) }));
      loaded.bones = true;
      render();
    } else if (t === "fishbone_notes") {
      const { data, error } = await sb.from(t).select("id, bone_id, body, author_name, color, client_id, created_at").eq("board_id", boardId);
      if (stale(t, n)) return;
      if (error || !data) return connectionTrouble();
      notes = data.map((n) => ({ id: n.id, cat: n.bone_id, text: n.body, name: n.author_name, color: n.color, uid: n.client_id, t: ms(n.created_at) }));
      loaded.notes = true;
      void checkMyColor();
      render();
    } else if (t === "fishbone_color_claims") {
      const { data, error } = await sb.from(t).select("color, client_id, author_name").eq("board_id", boardId);
      if (stale(t, n)) return;
      if (error || !data) return connectionTrouble();
      const m: Record<string, Claim> = {};
      data.forEach((c) => { if (COLORS.includes(c.color)) m[c.color] = { uid: c.client_id, name: (c.author_name || "").slice(0, 40) }; });
      colorClaims = m;
      claimsLoaded = true;
      void checkMyColor();
      if (!$("#joinOverlay").hidden) renderSwatches();
    } else if (t === "fishbone_saved") {
      const { data, error } = await sb.from(t).select("id, title, session_date, payload, saved_by, saved_at").eq("board_id", boardId);
      if (stale(t, n)) return;
      if (error || !data) return connectionTrouble();
      savedList = data.map((s) => {
        const p = (s.payload || {}) as { problem?: string; bones?: SavedBone[]; notes?: SavedNote[] };
        return {
          id: s.id, title: s.title || "", date: s.session_date || "", savedAt: ms(s.saved_at), savedBy: s.saved_by || "",
          problem: typeof p.problem === "string" ? p.problem : "", bones: Array.isArray(p.bones) ? p.bones : [], notes: Array.isArray(p.notes) ? p.notes : [],
        };
      });
      if (!$("#libOverlay").hidden) renderLibrary();
    }
    checkLoaded();
  }
  // Several changes in a burst (clearing, opening a saved diagram) reload each table once.
  const pending = new Map<Table, ReturnType<typeof setTimeout>>();
  function refresh(t: Table) {
    if (pending.has(t)) return;
    pending.set(t, later(() => { pending.delete(t); void loadTable(t); }, 120));
  }
  const refreshAll = () => TABLES.forEach(refresh);
  let connectionTimer: ReturnType<typeof setTimeout> | null = null;
  function checkLoaded() {
    if (loaded.bones && loaded.notes && loaded.meta) {
      if (connectionTimer) { clearTimeout(connectionTimer); connectionTimer = null; }
      if (!locked && /^(Connecting|The shared board can't|The live connection)/.test(statusEl.textContent || "")) setStatus("");
    }
  }
  function connectionTrouble() {
    setStatus("The shared board can't be reached right now. It will update once the connection comes back.");
  }

  // ---------- join dialog ----------
  const sw = $("#swatches");
  let colorClaims: Record<string, Claim> = {}, claimsLoaded = false;
  // Who holds each color: a saved claim, someone here now, or notes already written in it.
  function takenColors() {
    const t: Record<string, string> = {};
    notes.forEach((n) => { if (n.uid && n.uid !== uid && COLORS.includes(n.color)) t[n.color] = n.name || "someone"; });
    peers.forEach((p) => { const pr = p.presence || {}; if (!p.isMe && pr.color && COLORS.includes(pr.color)) t[pr.color] = String(pr.name || "someone").slice(0, 40); });
    Object.keys(colorClaims).forEach((c) => { const cl = colorClaims[c]; if (cl.uid && cl.uid !== uid) t[c] = cl.name || "someone"; });
    return t;
  }
  // Colors someone else has selected in their open join dialog but not confirmed yet. When two people select
  // the same color, whoever selected it first keeps it (ties go to the lower browser id).
  let picking: string | null = null, pickedAt = 0, pickName = "";
  function pendingColors() {
    const t: Record<string, string> = {};
    peers.forEach((p) => {
      const pr = p.presence || {};
      if (p.isMe || !pr.picking || !COLORS.includes(pr.picking)) return;
      const theirs = pr.pickedAt || 0;
      const iWin = picking === pr.picking && (pickedAt < theirs || (pickedAt === theirs && uid < p.key));
      if (!iWin) t[pr.picking] = String(pr.pickName || "").trim().slice(0, 40) || "someone";
    });
    return t;
  }
  function setPicking(color: string | null) {
    if (color === picking) return;
    picking = color;
    pickedAt = Date.now();
    sendPresence();
  }
  function renderSwatches() {
    const taken = takenColors(), pending = pendingColors();
    const selected = (sw.querySelector("input:checked") as HTMLInputElement | null)?.value;
    const current = selected || (me && me.color);
    let lostTo = "";
    sw.innerHTML = "";
    COLORS.forEach((c, i) => {
      const l = document.createElement("label");
      const who = taken[c], holder = !who ? pending[c] : undefined;
      l.className = who ? "taken" : holder ? "pending" : "";
      l.innerHTML = `<input type="radio" name="color" value="${c}"><span style="--c:${c}"></span>`;
      const r = l.querySelector("input") as HTMLInputElement;
      r.disabled = !!(who || holder);
      r.setAttribute("aria-label", who ? `Color ${i + 1}, taken by ${who}` : holder ? `Color ${i + 1}, being picked by ${holder}` : `Color ${i + 1}`);
      l.title = who ? `Taken by ${who}` : holder ? `Being picked by ${holder}` : "Available";
      if (c === current && !r.disabled) r.checked = true;
      if (c === selected && holder) lostTo = holder;
      sw.appendChild(l);
    });
    if (!sw.querySelector("input:checked")) {
      const free = Array.from(sw.querySelectorAll<HTMLInputElement>("input:not(:disabled)"));
      if (free.length) free[Math.floor(Math.random() * free.length)].checked = true;
    }
    if (lostTo) $("#joinErr").textContent = `${lostTo === "someone" ? "Someone else" : lostTo} just picked that color. Choose another.`;
    if (!sw.querySelector("input:not(:disabled)")) $("#joinErr").textContent = "Every color is in use. Ask someone who has left to free theirs.";
    if (!$("#joinOverlay").hidden) setPicking((sw.querySelector("input:checked") as HTMLInputElement | null)?.value || null);
    renderJoined();
  }
  // Everyone who has joined this board so far, with their color.
  function renderJoined() {
    const box = $("#joinedList"), list = $("#joinedChips");
    const people = Object.entries(colorClaims).map(([color, c]) => ({ color, name: c.name || "Someone", mine: c.uid === uid }))
      .sort((a, b) => a.name.localeCompare(b.name));
    list.innerHTML = "";
    people.forEach((p) => {
      const c = document.createElement("li");
      c.className = "chip";
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.background = p.color;
      const t = document.createElement("span");
      t.textContent = p.name + (p.mine ? " (you)" : "");
      c.append(dot, t);
      list.appendChild(c);
    });
    box.hidden = !people.length;
  }
  function openJoin(isChange: boolean, msg?: string) {
    $<HTMLInputElement>("#nameInput").value = me ? me.name : "";
    pickName = me ? me.name : "";
    $("#joinOverlay").hidden = false;
    sw.innerHTML = "";
    renderSwatches();
    $("#joinCancel").hidden = !isChange;
    $("#joinErr").textContent = msg || "";
    later(() => $("#nameInput").focus(), 30);
  }
  function closeJoin() {
    $("#joinOverlay").hidden = true;
    setPicking(null);
  }
  on(sw, "change", () => {
    $("#joinErr").textContent = "";
    setPicking((sw.querySelector("input:checked") as HTMLInputElement | null)?.value || null);
  });
  let nameTimer: ReturnType<typeof setTimeout> | null = null;
  on($("#nameInput"), "input", () => {
    if (nameTimer) clearTimeout(nameTimer);
    nameTimer = later(() => { pickName = $<HTMLInputElement>("#nameInput").value.trim().slice(0, 40); sendPresence(); }, 300);
  });
  // The table's key (board, color) makes the claim safe when two people pick the same color at once.
  async function claimColor(color: string, name: string): Promise<{ ok: boolean; msg?: string }> {
    if (!boardId || readOnly) return { ok: true };
    const { error } = await sb.from("fishbone_color_claims").insert({ board_id: boardId, color, client_id: uid, author_name: name });
    if (!error) { refresh("fishbone_color_claims"); return { ok: true }; }
    if (error.code === "23505") {
      const { data } = await sb.from("fishbone_color_claims").select("client_id, author_name").eq("board_id", boardId).eq("color", color).maybeSingle();
      if (data && data.client_id === uid) {
        if (data.author_name !== name) await sb.from("fishbone_color_claims").update({ author_name: name }).eq("board_id", boardId).eq("color", color).eq("client_id", uid);
        return { ok: true };
      }
      refresh("fishbone_color_claims");
      return { ok: false, msg: `That color was just taken by ${data?.author_name || "someone"}. Choose another.` };
    }
    return { ok: false, msg: "Your color didn't save. Check your connection and try again." };
  }
  async function releaseColor(color: string) {
    if (!boardId || readOnly || !color) return;
    await sb.from("fishbone_color_claims").delete().eq("board_id", boardId).eq("color", color).eq("client_id", uid);
    refresh("fishbone_color_claims");
  }
  let joining = false;
  on($("#joinForm"), "submit", async (e: Event) => {
    e.preventDefault();
    if (joining) return;
    const name = $<HTMLInputElement>("#nameInput").value.trim().slice(0, 40);
    const color = (sw.querySelector("input:checked:not(:disabled)") as HTMLInputElement | null)?.value;
    if (!name) { $("#joinErr").textContent = "Type your name to join."; return; }
    if (!color) { $("#joinErr").textContent = "Pick a color to join."; return; }
    if (takenColors()[color]) { $("#joinErr").textContent = "That color is taken. Choose another."; renderSwatches(); return; }
    if (pendingColors()[color]) { renderSwatches(); return; }
    joining = true;
    const res = await claimColor(color, name);
    joining = false;
    if (!res.ok) { $("#joinErr").textContent = res.msg || ""; renderSwatches(); return; }
    const old = me && me.color;
    me = { name, color };
    lsSet("fishbone.me", JSON.stringify(me));
    if (old && old !== color) void releaseColor(old);
    closeJoin();
    updateMe();
    render();
  });
  on($("#joinCancel"), "click", closeJoin);
  on($("#meChip"), "click", () => openJoin(true));
  // A returning person keeps their color if it's still free; otherwise they pick a new one.
  let checkedMine = false;
  async function checkMyColor() {
    if (checkedMine || !claimsLoaded || !loaded.notes || !me || !boardId || readOnly) return;
    checkedMine = true;
    const who = takenColors()[me.color];
    if (who) { openJoin(false, `${who} is using your color now. Pick a new one to keep going.`); return; }
    const cl = colorClaims[me.color];
    if (!cl || cl.uid !== uid) {
      const res = await claimColor(me.color, me.name);
      if (!res.ok) openJoin(false, res.msg);
    }
  }

  function updateMe() {
    const chip = $("#meChip");
    if (!me) { chip.hidden = true; return; }
    chip.hidden = false;
    chip.innerHTML = `<span class="dot" style="background:${me.color}"></span><span></span>`;
    (chip.lastChild as HTMLElement).textContent = me.name + " (you)";
    root.style.setProperty("--me", me.color);
    sendPresence();
  }

  // ---------- live presence: who is where ----------
  let myFocus: string | null = null, typing = false, typingTimer: ReturnType<typeof setTimeout> | null = null, presenceReady = false;
  function sendPresence() {
    if (!channel || !presenceReady) return;
    const joined = me ? { name: me.name, color: me.color, focus: myFocus, typing } : {};
    channel.track({ ...joined, picking, pickedAt, pickName }).catch(() => {});
  }
  const keyOf = (el: EventTarget | null) => (el instanceof HTMLElement && el.dataset ? el.dataset.key || null : null);
  on(document, "focusin", (e: FocusEvent) => {
    const k = keyOf(e.target);
    if (k && k !== myFocus) { myFocus = k; typing = false; sendPresence(); }
  });
  on(document, "focusout", () => {
    later(() => {
      const k = keyOf(document.activeElement);
      if (k !== myFocus) { myFocus = k; typing = false; sendPresence(); }
    }, 0);
  });
  on(document, "input", (e: Event) => {
    if (!keyOf(e.target)) return;
    if (!typing) { typing = true; sendPresence(); }
    if (typingTimer) clearTimeout(typingTimer);
    typingTimer = later(() => { typing = false; sendPresence(); }, 1500);
  });
  function applyPeerFocus() {
    root.querySelectorAll(".peer-tag").forEach((t) => t.remove());
    root.querySelectorAll<HTMLElement>("[data-key]").forEach((el) => { el.style.boxShadow = ""; });
    const groups: Record<string, Presence[]> = {};
    peers.forEach((p) => {
      const pr = p.presence || {};
      if (p.isMe || typeof pr.focus !== "string" || !pr.name) return;
      (groups[pr.focus] = groups[pr.focus] || []).push(pr);
    });
    Object.keys(groups).forEach((key) => {
      let el: HTMLElement | null = null;
      try { el = root.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`); } catch { return; }
      if (!el) return;
      if (el.offsetParent === null) { const bn = el.closest(".bone"); const t = bn && bn.querySelector<HTMLElement>(":scope > .tag"); if (t) el = t; }
      const list = groups[key];
      const col = (c?: string) => (c && COLORS.includes(c) ? c : "#4A5A70");
      el.style.boxShadow = list.map((pr, i) => `0 0 0 ${3 + i * 3}px ${col(pr.color)}`).join(",");
      const tag = document.createElement("span");
      tag.className = "peer-tag";
      tag.style.background = col(list[0].color);
      const names = list.map((pr) => String(pr.name).slice(0, 24)).join(", ");
      tag.textContent = list.some((pr) => pr.typing === true) ? names + " typing…" : names;
      const host = el.parentElement;
      if (host) { if (getComputedStyle(host).position === "static") host.style.position = "relative"; host.appendChild(tag); }
    });
  }

  // ---------- session title and date ----------
  const titleIn = $<HTMLInputElement>("#titleInput"), dateIn = $<HTMLInputElement>("#dateInput");
  function showSession() {
    if (document.activeElement !== titleIn) titleIn.value = session.title || "";
    if (document.activeElement !== dateIn) dateIn.value = session.date || "";
    document.title = session.title || "Strategy Session Fishbone";
    titleIn.readOnly = readOnly;
    dateIn.readOnly = readOnly;
  }
  const BOARD_FIELD = { title: "title", date: "session_date", savedId: "saved_id" } as const;
  async function saveSession(field: keyof typeof BOARD_FIELD, val: string) {
    if (!boardId || readOnly || (session[field] || "") === val) return;
    session = { ...session, [field]: val };
    const { error } = await sb.from("fishbone_boards").update({ [BOARD_FIELD[field]]: val || (field === "title" ? "" : null), updated_at: new Date().toISOString() }).eq("id", boardId);
    if (error) failWrite(error);
    refresh("fishbone_boards");
  }
  on(titleIn, "blur", () => saveSession("title", titleIn.value.trim().slice(0, 80)));
  on(titleIn, "keydown", (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); titleIn.blur(); } });
  on(dateIn, "change", () => saveSession("date", dateIn.value));
  function sessionDateLabel() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(session.date || "");
    const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
    return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  }

  // ---------- rendering ----------
  function sortedBones() { return bones.slice().sort((a, b) => (a.order - b.order) || (a.t - b.t) || (a.id < b.id ? -1 : 1)); }
  function notesFor(id: string) { return notes.filter((n) => n.cat === id).sort((a, b) => a.t - b.t); }

  // Head (340 x 240) and tail traced from the Figma file "CASWJ Fishbone Head and Tail".
  // m = [a, b, c, d] is an optional rotation/scale matrix from Figma (x' = a*x + c*y + dx, y' = b*x + d*y + dy).
  function parsePath(d: string, dx: number, dy: number, m?: number[]): Cmd[] {
    const t = d.match(/[MCLZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [], out: Cmd[] = [];
    let i = 0;
    const [ma, mb, mc, md] = m || [1, 0, 0, 1];
    while (i < t.length) {
      const c = t[i++].toUpperCase(), n = c === "M" || c === "L" ? 2 : c === "C" ? 6 : 0, a: Cmd = [c];
      for (let k = 0; k < n; k += 2) { const x = parseFloat(t[i++]), y = parseFloat(t[i++]); a.push(ma * x + mc * y + dx, mb * x + md * y + dy); }
      out.push(a);
    }
    return out;
  }
  type Detail = { cmds: Cmd[]; fill: string; op: number };
  const HEAD_SHAPE = parsePath("M 21.4653 0 C 93.6667 0 188 31.3623 269.2917 98.1777 C 284.9028 114.5406 284.9028 125.4493 269.2917 141.8123 C 228.3125 179.9925 151.2014 231.5 79 231.5 C 64.3646 231.5 6.5 235 6.5 183.5 C 6.5 155.4624 21.4653 131.5 13 112 C 4.5347 92.5 0 31.3623 0 31.3623 C 0 10.9086 6.8299 0 21.4653 0 Z", 0, 1);
  const HEAD_DETAILS: Detail[] = [
    { cmds: parsePath("M 9.4518 8.3265 C 25.0409 -13.1031 46.5355 11.3108 57.3537 31.1842 C 73.581 61.8975 86.3314 95.4776 103.6405 111.7376 C 78.7587 95.4776 31.8863 78.4672 15.3271 61.4465 C -1.232 44.4259 -6.1373 29.7561 9.4518 8.3265 Z", 2.96, 179.83, [0.809, -0.588, 0.588, 0.809]), fill: "#FFFFFF", op: 0.13 },
  ];
  const TAIL_SHAPE = parsePath("M 172.0753 121.7607 C 133.2753 101.8873 105.0571 63.9473 75.0753 27.814 C 55.6753 4.3273 25.6935 -8.3193 9.8208 6.134 C -7.8156 22.394 1.0026 54.914 15.1117 78.4007 C 25.6935 96.4673 41.5662 109.114 48.6208 121.7607 C 41.5662 134.4073 25.6935 147.054 15.1117 165.1207 C 1.0026 188.6073 -7.8156 221.1273 9.8208 237.3873 C 25.6935 251.8407 55.6753 239.194 75.0753 215.7073 C 105.0571 179.574 133.2753 141.634 172.0753 121.7607 Z", 11.34, 13.74);
  const TAIL_DETAILS: Detail[] = [
    { cmds: parsePath("M 0 2.9695 C 14.1091 -6.0638 37.0364 6.5828 54.6727 26.4562 C 81.1273 57.1695 109.3454 87.8828 137.5636 104.1428 C 97 87.8828 63.4909 58.9762 38.8 35.4895 C 22.9273 21.0362 10.5818 12.0028 0 2.9695 Z", 26.45, 24.13), fill: "#FFFFFF", op: 0.13 },
    { cmds: parsePath("M 0 95.7533 C 21.1636 97.56 44.0909 74.0733 65.2545 50.5867 C 89.9455 25.2933 111.1091 9.0333 139.3273 0 C 104.0545 21.68 88.1818 52.3933 58.2 83.1067 C 37.0364 104.7867 14.1091 112.0133 0 95.7533 Z", 24.69, 142.73), fill: "#FFFFFF", op: 0.12 },
  ];
  const cmdsToD = (cmds: Cmd[]) => cmds.map((c) => c[0] + (c.length > 1 ? " " + c.slice(1).map((v) => +(+v).toFixed(2)).join(" ") : "")).join(" ");
  const detailsSVG = (list: Detail[]) => list.map((d) => `<path d="${cmdsToD(d.cmds)}" fill="${d.fill}" fill-opacity="${d.op}"/>`).join("");
  const placeCmds = (cmds: Cmd[], ox: number, oy: number, sx: number, sy: number): Cmd[] =>
    cmds.map((c) => (c[0] === "Z" ? ["Z"] : [c[0], ...c.slice(1).map((v, i) => (i % 2 === 0 ? ox + +v * sx : oy + +v * sy))]));
  function ribSVG(top: boolean) {
    return `<svg class="rib" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <line x1="${top ? 20 : 99}" y1="${top ? 2 : 0}" x2="${top ? 99 : 20}" y2="${top ? 100 : 98}" vector-effect="non-scaling-stroke"/></svg>`;
  }

  // Unsent text in "Add a note" boxes and open note edits, by field. Someone else's change redraws the board;
  // this puts every unsent draft back, so nobody's typing is lost. Cleared when that text is sent or cancelled.
  const drafts = new Map<string, string>();
  on(root, "input", (e: Event) => {
    const el = e.target as HTMLTextAreaElement;
    const k = keyOf(el);
    if (k && (k.startsWith("add-") || k.startsWith("edit-"))) { if (el.value) drafts.set(k, el.value); else drafts.delete(k); }
  });
  let focusEdit: string | null = null;
  function render() {
    const list = sortedBones();
    const slots = list.length + (readOnly ? 0 : 1); // +1 ghost
    const cols = Math.max(1, Math.ceil(slots / 2));
    boardEl.style.gridTemplateColumns = `184px repeat(${cols}, auto) auto`;

    const active = document.activeElement as HTMLInputElement | null;
    const keep = active && root.contains(active) && active.dataset && active.dataset.key
      ? { key: active.dataset.key, val: active.value, s: active.selectionStart, e: active.selectionEnd } : null;

    boardEl.innerHTML = "";
    const tail = document.createElement("div");
    tail.className = "tail";
    tail.innerHTML = `<svg viewBox="0 0 184 271" aria-hidden="true"><path d="${cmdsToD(TAIL_SHAPE)}" fill="#001836"/>${detailsSVG(TAIL_DETAILS)}</svg>`;
    boardEl.appendChild(tail);

    const spine = document.createElement("div");
    spine.className = "spine";
    spine.style.gridColumn = `2 / ${cols + 2}`;
    boardEl.appendChild(spine);

    list.forEach((b, i) => boardEl.appendChild(boneEl(b, i)));

    if (!readOnly) {
      const gi = list.length;
      const g = document.createElement("section");
      g.className = "bone ghost " + (gi % 2 === 0 ? "top" : "bottom");
      g.style.gridColumn = String(Math.floor(gi / 2) + 2);
      g.innerHTML = `<button class="ghostbtn" type="button">+ Add a bone</button>`;
      on(g.querySelector("button")!, "click", addBone);
      boardEl.appendChild(g);
    }

    const head = document.createElement("div");
    head.className = "head";
    head.style.gridColumn = String(cols + 2);
    head.innerHTML = `<svg viewBox="0 0 340 240" aria-hidden="true"><path d="${cmdsToD(HEAD_SHAPE)}" fill="#001836"/>${detailsSVG(HEAD_DETAILS)}</svg>
      <label for="problem">Goal or problem</label>
      <textarea id="problem" data-key="problem" maxlength="200" placeholder="What is the goal or problem?"></textarea>`;
    const ta = head.querySelector("textarea")!;
    ta.value = problem;
    ta.readOnly = readOnly;
    // Size the box to its text so the text block sits in the vertical middle of the head.
    const fit = () => {
      const empty = !ta.value;
      if (empty) ta.value = ta.placeholder;
      ta.style.height = "auto";
      ta.style.height = Math.min(ta.scrollHeight + 2, 180) + "px";
      if (empty) ta.value = "";
    };
    on(ta, "input", fit);
    requestAnimationFrame(fit);
    on(ta, "blur", () => saveProblem(ta.value));
    on(ta, "keydown", (e: KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ta.blur(); } });
    boardEl.appendChild(head);

    drafts.forEach((v, k) => {
      const el = boardEl.querySelector<HTMLTextAreaElement>(`[data-key="${CSS.escape(k)}"]`);
      if (el) el.value = v;
    });
    if (keep) {
      const el = boardEl.querySelector<HTMLInputElement>(`[data-key="${CSS.escape(keep.key)}"]`);
      if (el) { el.value = keep.val; el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch { /* date inputs */ } }
    }
    $("#addBone").toggleAttribute("disabled", readOnly);
    applyPeerFocus();
    positionTags();
    if (!viewTouched && !fittedOnce) {
      if (loaded.bones && loaded.notes) fittedOnce = true;
      requestAnimationFrame(fitView);
    }
  }

  // Bone names sit on their rib as rotated tags, reading downward like a classic fishbone.
  type Rib = { P: { x: number; y: number }; Q: { x: number; y: number }; len: number; u: { x: number; y: number }; top: boolean };
  function ribGeom(bone: HTMLElement): Rib {
    const w = bone.offsetWidth, h = bone.offsetHeight, top = bone.classList.contains("top");
    const P = top ? { x: 0.2 * w, y: 0.02 * h } : { x: 0.99 * w, y: 0 };
    const Q = top ? { x: 0.99 * w, y: h } : { x: 0.2 * w, y: 0.98 * h };
    const len = Math.hypot(Q.x - P.x, Q.y - P.y) || 1;
    return { P, Q, len, u: { x: (Q.x - P.x) / len, y: (Q.y - P.y) / len }, top };
  }
  const ribXAt = (r: Rib, y: number) => r.P.x + (r.Q.x - r.P.x) * (y - r.P.y) / ((r.Q.y - r.P.y) || 1);
  // Each note (and the add box) sits centered on the rib at its own height, so they step along the bone.
  function fanNotes(bone: HTMLElement, r: Rib, span: number) {
    const ul = bone.querySelector<HTMLElement>(":scope > .notes"), adder = bone.querySelector<HTMLElement>(":scope > .adder");
    const want = Math.round(span) + "px";
    if (r.top) { if (ul && ul.style.marginTop !== want) ul.style.marginTop = want; }
    else if (adder && !adder.hidden) { if (adder.style.marginBottom !== want) adder.style.marginBottom = want; }
    else if (ul && ul.style.marginBottom !== want) ul.style.marginBottom = want;
    const br = bone.getBoundingClientRect(), S = view.s || 1;
    const els = [...(ul ? Array.from(ul.children) : []), ...(adder && !adder.hidden ? [adder] : [])] as HTMLElement[];
    els.forEach((el) => {
      const cur = parseFloat(el.dataset.tx || "0");
      const er = el.getBoundingClientRect(), ew = er.width / S, eh = er.height / S;
      const cy = (er.top - br.top) / S + eh / 2;
      const baseLeft = (er.left - br.left) / S - cur;
      const target = ribXAt(r, cy) - ew / 2;
      // Keep cards inside their own bone column so they never slide under the head or the next bone.
      const clamped = Math.max(0, Math.min(target, bone.offsetWidth - ew - 6));
      const tx = Math.round(clamped - baseLeft);
      if (Math.abs(tx - cur) > 0.5) { el.dataset.tx = String(tx); el.style.transform = `translateX(${tx}px)`; }
    });
  }
  let positioning = false, measureCtx: CanvasRenderingContext2D | null = null;
  function positionTags() {
    if (positioning) return;
    positioning = true;
    for (let pass = 0; pass < 3; pass++) {
      boardEl.querySelectorAll<HTMLElement>(".bone:not(.ghost)").forEach((bone) => {
        const tag = bone.querySelector<HTMLElement>(":scope > .tag");
        if (!tag) return;
        const r = ribGeom(bone);
        tag.style.transform = "none";
        tag.style.width = "auto";
        // Measure the label text directly; a button squeezed near the bone's edge under-reports its width.
        const mctx = measureCtx || (measureCtx = document.createElement("canvas").getContext("2d"));
        const cs = getComputedStyle(tag);
        let textW = (tag.textContent || "").length * 9;
        if (mctx) {
          mctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          (mctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0.04em";
          textW = mctx.measureText((tag.textContent || "").toUpperCase()).width + (tag.textContent || "").length * 0.6;
        }
        const L = Math.min(Math.ceil(textW) + 34, r.len - 30);
        tag.style.width = L + "px";
        const extra = tag.scrollWidth - tag.clientWidth;
        const Lfit = extra > 1 ? Math.min(L + extra + 2, r.len - 30) : L;
        const off = 12 + Lfit / 2;
        const c = r.top ? { x: r.P.x + r.u.x * off, y: r.P.y + r.u.y * off } : { x: r.Q.x - r.u.x * off, y: r.Q.y - r.u.y * off };
        let ang = Math.atan2(r.u.y, r.u.x) * 180 / Math.PI;
        if (ang > 90) ang -= 180; else if (ang < -90) ang += 180; // keep labels upright
        tag.style.width = Lfit + "px";
        tag.style.left = c.x + "px";
        tag.style.top = c.y + "px";
        tag.style.transform = `translate(-50%,-50%) rotate(${ang}deg)`;
        tag.style.visibility = "visible";
        // While renaming, the text box takes the tag's place on the rib, at the same angle.
        if (bone.classList.contains("editing")) {
          const cat = bone.querySelector<HTMLElement>(":scope > .cat");
          if (cat) {
            const Le = Math.max(Lfit, Math.min(230, r.len - 30)), offE = 12 + Le / 2;
            const ce = r.top ? { x: r.P.x + r.u.x * offE, y: r.P.y + r.u.y * offE } : { x: r.Q.x - r.u.x * offE, y: r.Q.y - r.u.y * offE };
            cat.style.width = Le + "px";
            cat.style.left = ce.x + "px";
            cat.style.top = ce.y + "px";
            cat.style.transform = `translate(-50%,-50%) rotate(${ang}deg)`;
          }
        }
        fanNotes(bone, r, (12 + Lfit + 14) * r.u.y + 6);
        const xb = bone.querySelector<HTMLElement>(":scope > .bone-x");
        if (xb) {
          const xp = r.top ? { x: r.P.x - r.u.x * 18, y: r.P.y - r.u.y * 18 } : { x: r.Q.x + r.u.x * 18, y: r.Q.y + r.u.y * 18 };
          xb.style.left = xp.x + "px";
          xb.style.top = xp.y + "px";
          xb.style.visibility = "visible";
        }
      });
      boardEl.querySelectorAll<HTMLElement>(".bone.ghost").forEach((bone) => {
        const btn = bone.querySelector<HTMLElement>(":scope > .ghostbtn");
        if (!btn) return;
        const r = ribGeom(bone);
        btn.style.transform = "none";
        btn.style.left = "0px";
        btn.style.top = "0px";
        const L = Math.min(btn.offsetWidth, r.len - 30), off = 12 + L / 2;
        const c = r.top ? { x: r.P.x + r.u.x * off, y: r.P.y + r.u.y * off } : { x: r.Q.x - r.u.x * off, y: r.Q.y - r.u.y * off };
        let ang = Math.atan2(r.u.y, r.u.x) * 180 / Math.PI;
        if (ang > 90) ang -= 180; else if (ang < -90) ang += 180;
        btn.style.left = c.x + "px";
        btn.style.top = c.y + "px";
        btn.style.transform = `translate(-50%,-50%) rotate(${ang}deg)`;
        btn.style.visibility = "visible";
      });
    }
    positioning = false;
  }
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => positionTags()) : null;
  ro?.observe(boardEl);

  // ---------- pan and zoom ----------
  // The board sits in a fixed window: drag empty space to pan, scroll (or pinch) to zoom.
  const scroller = $(".scroller");
  const view = { x: 24, y: 24, s: 1 };
  let viewTouched = false, fittedOnce = false;
  function applyView() {
    boardEl.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`;
    const zr = $("#zoomReset");
    if (zr) zr.textContent = Math.round(view.s * 100) + "%";
  }
  function fitView() {
    const vw = scroller.clientWidth, vh = scroller.clientHeight, bw = boardEl.offsetWidth, bh = boardEl.offsetHeight;
    if (!bw || !bh) return;
    view.s = Math.max(0.25, Math.min(1, vw / bw, vh / bh));
    view.x = (vw - bw * view.s) / 2;
    view.y = (vh - bh * view.s) / 2;
    applyView();
  }
  function zoomAt(px: number, py: number, factor: number) {
    const s2 = Math.min(2, Math.max(0.25, view.s * factor)), k = s2 / view.s;
    view.x = px - (px - view.x) * k;
    view.y = py - (py - view.y) * k;
    view.s = s2;
    applyView();
  }
  function zoomCenter(factor: number) { zoomAt(scroller.clientWidth / 2, scroller.clientHeight / 2, factor); viewTouched = true; }
  on(scroller, "wheel", (e: WheelEvent) => {
    e.preventDefault();
    const r = scroller.getBoundingClientRect();
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
    viewTouched = true;
  }, { passive: false });
  const NO_PAN = "input,textarea,button,select,a,label,.note,.tag,.ghostbtn,.adder,.cat,.zoomctl";
  const pointers = new Map<number, { x: number; y: number }>();
  let panStart: { x: number; y: number; vx: number; vy: number } | null = null, pinchStart: { d: number; s: number } | null = null;
  on(scroller, "pointerdown", (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest(NO_PAN)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    scroller.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { panStart = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; scroller.classList.add("panning"); }
    else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchStart = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: view.s }; panStart = null; }
  });
  on(scroller, "pointermove", (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinchStart) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = scroller.getBoundingClientRect();
      zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, (pinchStart.s * d / pinchStart.d) / view.s);
    } else if (panStart) {
      view.x = panStart.vx + e.clientX - panStart.x;
      view.y = panStart.vy + e.clientY - panStart.y;
      applyView();
    }
    viewTouched = true;
  });
  const endPointer = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (!pointers.size) { panStart = null; scroller.classList.remove("panning"); }
  };
  on(scroller, "pointerup", endPointer);
  on(scroller, "pointercancel", endPointer);
  // Keyboard users: never let the browser scroll the window; pan so the focused field is in view.
  on(scroller, "scroll", () => { scroller.scrollLeft = 0; scroller.scrollTop = 0; });
  on(document, "focusin", (e: FocusEvent) => {
    const t = e.target as HTMLElement;
    if (!scroller.contains(t) || t.closest(".zoomctl")) return;
    const r = t.getBoundingClientRect(), sr = scroller.getBoundingClientRect();
    let dx = 0, dy = 0;
    if (r.left < sr.left + 24) dx = sr.left + 24 - r.left; else if (r.right > sr.right - 24) dx = sr.right - 24 - r.right;
    if (r.top < sr.top + 24) dy = sr.top + 24 - r.top; else if (r.bottom > sr.bottom - 24) dy = sr.bottom - 24 - r.bottom;
    if (dx || dy) { view.x += dx; view.y += dy; applyView(); }
  });
  on($("#zoomIn"), "click", () => zoomCenter(1.2));
  on($("#zoomOut"), "click", () => zoomCenter(1 / 1.2));
  on($("#zoomReset"), "click", () => zoomCenter(1 / view.s));
  on($("#zoomFit"), "click", () => { fitView(); viewTouched = true; });
  on(window, "resize", () => { if (!viewTouched) fitView(); });
  applyView();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!signal.aborted) positionTags(); });

  function boneEl(b: Bone, i: number) {
    const top = i % 2 === 0;
    const s = document.createElement("section");
    s.className = "bone " + (top ? "top" : "bottom");
    s.style.setProperty("--accent", ACCENTS[i % ACCENTS.length]);
    s.style.gridColumn = String(Math.floor(i / 2) + 2);
    if (editingBone === b.id) s.classList.add("editing");
    s.innerHTML = ribSVG(top) + `
      <button class="tag${b.name ? "" : " empty"}" type="button" title="Rename this bone"></button>
      <button class="bone-x" type="button" title="Delete this bone" aria-label="Delete this bone">×</button>
      <div class="cat">
        <input type="text" maxlength="40" placeholder="Name this bone" aria-label="Category name" data-key="cat-${b.id}">
        <button class="icon" type="button" title="Remove this bone" aria-label="Remove this bone">×</button>
      </div>
      <ul class="notes"></ul>
      <div class="adder">
        <textarea maxlength="280" placeholder="Add a note" aria-label="Add a note to this bone" data-key="add-${b.id}"></textarea>
        <button type="button">Add</button>
      </div>`;
    const name = s.querySelector<HTMLInputElement>(".cat input")!;
    name.value = b.name || "";
    name.readOnly = readOnly;
    const tagBtn = s.querySelector<HTMLButtonElement>(":scope > .tag")!;
    const xBtn = s.querySelector<HTMLButtonElement>(":scope > .bone-x")!;
    xBtn.hidden = readOnly;
    xBtn.setAttribute("aria-label", b.name ? `Delete the ${b.name} bone` : "Delete this unnamed bone");
    on(xBtn, "click", (e: MouseEvent) => { e.stopPropagation(); void removeBone(b); });
    tagBtn.textContent = b.name || (readOnly ? "Unnamed bone" : "Name this bone");
    tagBtn.setAttribute("aria-label", (b.name ? `Bone: ${b.name}.` : "Unnamed bone.") + (readOnly ? "" : " Rename this bone"));
    on(tagBtn, "click", () => {
      if (readOnly) return;
      editingBone = b.id;
      s.classList.add("editing");
      positionTags();
      name.focus();
      name.select();
    });
    on(name, "blur", () => {
      later(() => {
        if (s.contains(document.activeElement)) return;
        if (editingBone === b.id) editingBone = null;
        s.classList.remove("editing");
        positionTags();
      }, 120);
      void renameBone(b.id, name.value);
    });
    on(name, "keydown", (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); name.blur(); } });
    const icon = s.querySelector<HTMLButtonElement>(".cat .icon")!;
    on(icon, "click", () => void removeBone(b));
    icon.hidden = readOnly;

    const ul = s.querySelector(".notes")!;
    notesFor(b.id).forEach((n) => ul.appendChild(noteEl(n)));

    const adder = s.querySelector<HTMLElement>(".adder")!;
    const ta = adder.querySelector("textarea")!;
    const go = () => void addNote(b.id, ta);
    on(adder.querySelector("button")!, "click", go);
    on(ta, "keydown", (e: KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(); } });
    adder.hidden = readOnly;
    return s;
  }

  function noteEl(n: Note) {
    const li = document.createElement("li");
    li.className = "note";
    li.style.setProperty("--c", n.color || "#888");
    const mine = n.uid === uid;
    if (editingNote === n.id && !readOnly) {
      li.classList.add("editing");
      li.innerHTML = `<textarea maxlength="280" aria-label="Edit note" data-key="edit-${n.id}"></textarea>
        <div class="meta"><span class="who"></span><span class="acts" style="opacity:1"><button type="button" data-a="save">Save</button><button type="button" data-a="cancel">Cancel</button></span></div>`;
      const ta = li.querySelector("textarea")!;
      ta.value = drafts.get(`edit-${n.id}`) ?? n.text;
      on(li.querySelector('[data-a="save"]')!, "click", () => void saveNote(n, ta.value));
      on(li.querySelector('[data-a="cancel"]')!, "click", () => { editingNote = null; drafts.delete(`edit-${n.id}`); render(); });
      on(ta, "keydown", (e: KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void saveNote(n, ta.value); }
        if (e.key === "Escape") { editingNote = null; drafts.delete(`edit-${n.id}`); render(); }
      });
      if (focusEdit === n.id) { focusEdit = null; later(() => ta.focus(), 0); }
    } else {
      li.innerHTML = `<div class="text"></div><div class="meta"><span class="who"></span><span class="acts"></span></div>`;
      li.querySelector(".text")!.textContent = n.text;
      const acts = li.querySelector(".acts")!;
      if (!readOnly && mine) {
        const e = document.createElement("button");
        e.type = "button";
        e.textContent = "Edit";
        on(e, "click", () => { editingNote = n.id; focusEdit = n.id; render(); });
        acts.appendChild(e);
      }
      if (!readOnly) {
        const d = document.createElement("button");
        d.type = "button";
        d.textContent = "Delete";
        on(d, "click", () => void deleteNote(n, mine));
        acts.appendChild(d);
      }
    }
    li.title = "Added by " + (n.name || "someone");
    li.setAttribute("aria-label", `Note by ${n.name || "someone"}: ${n.text}`);
    return li;
  }

  function renderPeople() {
    const el = $("#people");
    el.innerHTML = "";
    peers.filter((p) => !p.isMe && p.presence && p.presence.name).forEach((p) => {
      const c = document.createElement("span");
      c.className = "chip";
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.background = p.presence.color && COLORS.includes(p.presence.color) ? p.presence.color : "#888";
      const t = document.createElement("span");
      t.textContent = String(p.presence.name).slice(0, 40);
      c.append(dot, t);
      el.appendChild(c);
    });
  }

  function setStatus(msg: string) { statusEl.textContent = msg || ""; }

  // ---------- writes ----------
  function needJoin() { if (!me) { openJoin(false); return true; } return false; }
  function failWrite(e: DbError) {
    // A refused write most often means the board was just locked; reload it to find out.
    if (e && e.code === "42501") { refresh("fishbone_boards"); setStatus("That change wasn't allowed. The board may have just been locked."); return; }
    setStatus("That change didn't save. Check your connection and try again.");
  }
  async function addBone() {
    if (!boardId || readOnly || needJoin()) return;
    const max = bones.reduce((m, b) => Math.max(m, b.order || 0), 0);
    const id = crypto.randomUUID();
    editingBone = id;
    const { error } = await sb.from("fishbone_bones").insert({ id, board_id: boardId, name: "", sort_order: max + 1 });
    if (error) { editingBone = null; failWrite(error); return; }
    await loadTable("fishbone_bones");
    const el = boardEl.querySelector<HTMLInputElement>(`[data-key="cat-${id}"]`);
    if (el) el.focus();
  }
  async function renameBone(id: string, raw: string) {
    const b = bones.find((x) => x.id === id), val = raw.trim().slice(0, 40);
    if (!boardId || readOnly || !b || b.name === val) return;
    b.name = val;
    const { error } = await sb.from("fishbone_bones").update({ name: val }).eq("id", id);
    if (error) failWrite(error);
    refresh("fishbone_bones");
  }
  async function removeBone(b: Bone) {
    if (!boardId || readOnly) return;
    const count = notesFor(b.id).length;
    const label = b.name ? `"${b.name}"` : "this unnamed bone";
    const ch = await askChoice(`Delete ${label}?`,
      count ? `This also deletes its ${count} note${count > 1 ? "s" : ""} for everyone on the board. It can't be undone unless the diagram was saved.` : "This removes the bone for everyone on the board.",
      [{ k: "cancel", label: "Cancel" }, { k: "del", label: "Delete bone", solid: true }]);
    if (ch !== "del") return;
    // Its notes go with it (on delete cascade).
    const { error } = await sb.from("fishbone_bones").delete().eq("id", b.id);
    if (error) failWrite(error);
    refresh("fishbone_bones");
    refresh("fishbone_notes");
  }
  async function saveProblem(raw: string) {
    const val = raw.trim().slice(0, 200);
    if (!boardId || readOnly || val === problem) return;
    problem = val;
    const { error } = await sb.from("fishbone_boards").update({ problem: val, updated_at: new Date().toISOString() }).eq("id", boardId);
    if (error) failWrite(error);
    refresh("fishbone_boards");
  }
  async function addNote(cat: string, ta: HTMLTextAreaElement) {
    const text = ta.value.trim();
    if (!text || !boardId || readOnly || needJoin() || !me) return;
    const key = `add-${cat}`;
    ta.value = "";
    drafts.delete(key);
    const { error } = await sb.from("fishbone_notes").insert({ board_id: boardId, bone_id: cat, body: text.slice(0, 280), author_name: me.name, color: me.color, client_id: uid });
    if (error) {
      drafts.set(key, text);
      const box = boardEl.querySelector<HTMLTextAreaElement>(`[data-key="${CSS.escape(key)}"]`);
      if (box && !box.value) box.value = text;
      failWrite(error);
      return;
    }
    await loadTable("fishbone_notes");
    // Keep typing in the same box after adding.
    const again = boardEl.querySelector<HTMLTextAreaElement>(`[data-key="add-${CSS.escape(cat)}"]`);
    if (again && document.activeElement !== again) again.focus();
  }
  async function saveNote(n: Note, raw: string) {
    const val = raw.trim();
    editingNote = null;
    drafts.delete(`edit-${n.id}`);
    if (!val || val === n.text) { render(); return; }
    const { error } = await sb.from("fishbone_notes").update({ body: val.slice(0, 280) }).eq("id", n.id);
    if (error) failWrite(error);
    await loadTable("fishbone_notes");
  }
  async function deleteNote(n: Note, mine: boolean) {
    if (!boardId || readOnly) return;
    if (!mine) {
      const ch = await askChoice(`Delete ${n.name || "someone"}'s note?`, "This removes it for everyone on the board.",
        [{ k: "cancel", label: "Cancel" }, { k: "del", label: "Delete note", solid: true }]);
      if (ch !== "del") return;
    }
    const { error } = await sb.from("fishbone_notes").delete().eq("id", n.id);
    if (error) failWrite(error);
    await loadTable("fishbone_notes");
  }

  on($("#addBone"), "click", addBone);

  // ---------- menus ----------
  const exportBtn = $("#exportBtn"), pop = $("#exportPop");
  const diagBtn = $("#diagBtn"), diagPop = $("#diagPop");
  on(exportBtn, "click", () => { const open = pop.hidden; pop.hidden = !open; exportBtn.setAttribute("aria-expanded", String(open)); diagPop.hidden = true; });
  on(document, "click", (e: MouseEvent) => {
    if (!(e.target as HTMLElement).closest(".menu")) {
      root.querySelectorAll<HTMLElement>(".menu .pop").forEach((p) => { p.hidden = true; });
      root.querySelectorAll(".menu > .fbtn").forEach((b) => b.setAttribute("aria-expanded", "false"));
    }
  });

  // ---------- diagrams: save, find, clear ----------
  on(diagBtn, "click", () => { const open = diagPop.hidden; diagPop.hidden = !open; diagBtn.setAttribute("aria-expanded", String(open)); pop.hidden = true; });
  on(diagPop, "click", (e: MouseEvent) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-act]");
    if (!b) return;
    diagPop.hidden = true;
    diagBtn.setAttribute("aria-expanded", "false");
    if (b.dataset.act === "newboard") void newBoard();
    if (b.dataset.act === "boards") void openBoards();
    if (b.dataset.act === "copylink") void copyLink(slug);
    if (b.dataset.act === "save") void saveDiagram();
    if (b.dataset.act === "browse") openLibrary();
    if (b.dataset.act === "clear") void clearFlow();
  });

  // ---------- boards: each at its own address ----------
  let startingBoard = false;
  async function newBoard() {
    if (startingBoard) return;
    startingBoard = true;
    setStatus("Starting a new board…");
    const { data, error } = await sb.rpc("fishbone_new_board");
    startingBoard = false;
    if (error || typeof data !== "string") {
      flash(error && /fishbone_daily_limit/.test(error.message) ? "No more new boards can be started today. Reuse a board from Find a board, or try tomorrow." : "The new board didn't start. Check your connection and try again.");
      return;
    }
    window.location.assign(boardPath(data));
  }
  async function copyLink(s: string) {
    const url = window.location.origin + boardPath(s);
    try {
      await navigator.clipboard.writeText(url);
      flash(`Link copied: ${url}`);
    } catch {
      flash(`Copy this link: ${url}`);
    }
  }
  let boards: BoardRow[] = [];
  async function openBoards() {
    $("#boardsOverlay").hidden = false;
    $("#boardsList").innerHTML = `<li class="empty" style="border:none">Loading boards…</li>`;
    later(() => $("#boardsSearch").focus(), 30);
    const { data, error } = await sb.from("fishbone_boards").select("slug, title, session_date, problem, created_at, locked").order("created_at", { ascending: false }).limit(200);
    if (error || !data) { $("#boardsList").innerHTML = `<li class="empty" style="border:none">The boards didn't load. Check your connection and try again.</li>`; return; }
    boards = data as BoardRow[];
    renderBoards();
  }
  function renderBoards() {
    const ul = $("#boardsList");
    ul.innerHTML = "";
    const q = $<HTMLInputElement>("#boardsSearch").value.trim().toLowerCase();
    const items = boards.filter((b) => !q || [b.title, b.problem, b.session_date || "", fmtDate(b.session_date || ""), b.slug].join(" ").toLowerCase().includes(q));
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.style.border = "none";
      li.textContent = boards.length ? "No boards match that search." : "No boards yet.";
      ul.appendChild(li);
      return;
    }
    items.forEach((b) => {
      const li = document.createElement("li");
      const here = b.slug === slug;
      if (here) li.className = "current";
      li.innerHTML = `<div class="info"><h3></h3><div class="m"></div><div class="p"></div></div><div class="acts"><a class="fbtn solid" data-a="open">Open</a><button class="fbtn" type="button" data-a="copy">Copy link</button></div>`;
      li.querySelector("h3")!.textContent = (b.title || "Untitled board") + (here ? " (this board)" : "");
      const started = new Date(b.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
      li.querySelector(".m")!.textContent = [fmtDate(b.session_date || "") || "No session date", `started ${started}`, b.locked ? "locked" : ""].filter(Boolean).join(", ");
      li.querySelector(".p")!.textContent = b.problem ? String(b.problem).slice(0, 200) : "";
      const open = li.querySelector<HTMLAnchorElement>('[data-a="open"]')!;
      open.href = boardPath(b.slug);
      if (here) open.addEventListener("click", (e) => { e.preventDefault(); $("#boardsOverlay").hidden = true; }, { signal });
      on(li.querySelector('[data-a="copy"]')!, "click", () => void copyLink(b.slug));
      ul.appendChild(li);
    });
  }
  on($("#boardsSearch"), "input", renderBoards);
  on($("#boardsClose"), "click", () => { $("#boardsOverlay").hidden = true; });
  on($("#boardsOverlay"), "keydown", (e: KeyboardEvent) => { if (e.key === "Escape") $("#boardsOverlay").hidden = true; });

  let flashTimer: ReturnType<typeof setTimeout> | null = null;
  function flash(msg: string) {
    setStatus(msg);
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = later(() => { if (statusEl.textContent === msg) setStatus(locked ? "This board is locked. You can view it but not change it." : ""); }, 5000);
  }

  function askChoice(title: string, text: string, buttons: { k: string; label: string; solid?: boolean }[]): Promise<string> {
    return new Promise((resolve) => {
      $("#choiceTitle").textContent = title;
      $("#choiceText").textContent = text;
      const box = $("#choiceBtns");
      box.innerHTML = "";
      const esc = (e: KeyboardEvent) => { if (e.key === "Escape") done("cancel"); };
      const done = (k: string) => { $("#choiceOverlay").hidden = true; document.removeEventListener("keydown", esc); resolve(k); };
      document.addEventListener("keydown", esc, { signal });
      buttons.forEach((b) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "fbtn" + (b.solid ? " solid" : "");
        el.textContent = b.label;
        on(el, "click", () => done(b.k));
        box.appendChild(el);
      });
      $("#choiceOverlay").hidden = false;
      later(() => { const f = (box.querySelector(".solid") || box.firstChild) as HTMLElement | null; f?.focus(); }, 30);
    });
  }

  function currentProblem() { const el = root.querySelector<HTMLTextAreaElement>("#problem"); return el ? el.value.trim().slice(0, 200) : problem; }
  function boardHasContent() { return bones.some((b) => b.name) || notes.length > 0 || !!currentProblem() || !!(titleIn.value.trim() || session.title); }
  function snapshotBoard() {
    return {
      title: (titleIn.value.trim() || session.title || "").slice(0, 80),
      date: session.date || "",
      problem: currentProblem(),
      bones: sortedBones().map((b) => ({ id: b.id, name: String(b.name || "").slice(0, 40), order: +b.order || 0, t: +b.t || 0 })),
      notes: notes.map((n) => ({ id: n.id, cat: n.cat, text: String(n.text || "").slice(0, 280), name: String(n.name || "").slice(0, 40), color: n.color, uid: n.uid || "", t: +n.t || 0 })),
    };
  }
  async function saveDiagram(): Promise<boolean> {
    if (!boardId || readOnly) { flash("This board is locked, so it can't be saved again."); return false; }
    if (needJoin() || !me) return false;
    if (!boardHasContent()) { flash("There's nothing on the board to save yet."); return false; }
    const snap = snapshotBoard();
    const row = {
      board_id: boardId, title: snap.title, session_date: snap.date || null,
      payload: { problem: snap.problem, bones: snap.bones, notes: snap.notes },
      saved_by: me.name, saved_at: new Date().toISOString(),
    };
    const id = session.savedId;
    if (id && savedList.some((s) => s.id === id)) {
      const { error } = await sb.from("fishbone_saved").update(row).eq("id", id);
      if (error) { failWrite(error); return false; }
    } else {
      const newId = crypto.randomUUID();
      const { error } = await sb.from("fishbone_saved").insert({ id: newId, ...row });
      if (error) { failWrite(error); return false; }
      await saveSession("savedId", newId);
    }
    refresh("fishbone_saved");
    flash(`Saved "${snap.title || "Untitled diagram"}".`);
    return true;
  }
  // Removes everything on the live board, bones included, so it starts empty. Saved diagrams are untouched.
  // `seeded: true` stops pages loaded before boards started empty from putting six bones back.
  async function wipeBoard() {
    if (!boardId) return;
    const steps = [
      sb.from("fishbone_bones").delete().eq("board_id", boardId), // notes go with their bones
      sb.from("fishbone_notes").delete().eq("board_id", boardId),
      sb.from("fishbone_color_claims").delete().eq("board_id", boardId),
      sb.from("fishbone_boards").update({ problem: "", title: "", session_date: null, saved_id: null, seeded: true, updated_at: new Date().toISOString() }).eq("id", boardId),
    ];
    for (const s of steps) { const { error } = await s; if (error) throw error; }
    problem = "";
    session = { title: "", date: "", savedId: "" };
    const pe = root.querySelector<HTMLTextAreaElement>("#problem");
    if (pe) pe.value = "";
    titleIn.value = "";
    dateIn.value = "";
    colorClaims = {};
    if (me) await claimColor(me.color, me.name);
  }
  async function clearFlow() {
    if (!boardId || readOnly) { flash("This board is locked, so it can't be cleared."); return; }
    if (working) return;
    if (!bones.length && !boardHasContent()) { flash("The board is already clear."); return; }
    const ch = await askChoice("Clear the board?",
      "This removes every bone, note, the problem statement, title, and date for everyone on the board. Saved diagrams stay saved. Anything not saved can't be brought back.",
      [{ k: "cancel", label: "Cancel" }, { k: "clear", label: "Clear without saving" }, { k: "save", label: "Save, then clear", solid: true }]);
    if (ch !== "save" && ch !== "clear") return;
    if (ch === "save" && !(await saveDiagram())) return;
    working = true;
    setStatus("Clearing the board…");
    try {
      await wipeBoard();
      refreshAll();
      flash("The board is clear and ready for a new session.");
    } catch (e) { failWrite(e as DbError); }
    working = false;
  }

  async function openSaved(s: Saved) {
    if (!boardId || readOnly) { flash("This board is locked, so a saved diagram can't be opened on it."); return; }
    if (working) return;
    const name = s.title || "Untitled diagram";
    if (boardHasContent() && session.savedId !== s.id) {
      $("#libOverlay").hidden = true;
      const ch = await askChoice(`Open "${name}"?`, "This replaces what's on the board now, for everyone. Save the current board first if you want to keep it.",
        [{ k: "cancel", label: "Cancel" }, { k: "open", label: "Open without saving" }, { k: "save", label: "Save current, then open", solid: true }]);
      if (ch !== "save" && ch !== "open") return;
      if (ch === "save" && !(await saveDiagram())) return;
    } else if (session.savedId === s.id) {
      $("#libOverlay").hidden = true;
      const ch = await askChoice(`Reopen "${name}"?`, "This board was opened from this saved copy. Reopening it throws away any changes made since it was last saved.",
        [{ k: "cancel", label: "Cancel" }, { k: "open", label: "Reopen saved copy", solid: true }]);
      if (ch !== "open") return;
    }
    $("#libOverlay").hidden = true;
    working = true;
    setStatus(`Opening "${name}"…`);
    try {
      await wipeBoard();
      const boneIds: Record<string, string> = {};
      const boneRows = s.bones.map((b) => {
        const id = crypto.randomUUID();
        boneIds[b.id] = id;
        return { id, board_id: boardId, name: String(b.name || "").slice(0, 40), sort_order: +b.order || 0 };
      });
      if (boneRows.length) { const { error } = await sb.from("fishbone_bones").insert(boneRows); if (error) throw error; }
      const noteRows = s.notes.filter((n) => boneIds[n.cat] && String(n.text || "").trim()).sort((a, b) => (+a.t || 0) - (+b.t || 0)).map((n) => ({
        board_id: boardId, bone_id: boneIds[n.cat], body: String(n.text).trim().slice(0, 280),
        author_name: String(n.name || "").trim().slice(0, 40) || "Someone",
        color: COLORS.includes(n.color) ? n.color : COLORS[0],
        client_id: /^[A-Za-z0-9-]{1,64}$/.test(n.uid || "") ? n.uid : "saved",
      }));
      if (noteRows.length) { const { error } = await sb.from("fishbone_notes").insert(noteRows); if (error) throw error; }
      const { error } = await sb.from("fishbone_boards").update({
        problem: String(s.problem || "").slice(0, 200), title: String(s.title || "").slice(0, 80),
        session_date: /^\d{4}-\d{2}-\d{2}$/.test(s.date) ? s.date : null, saved_id: s.id, seeded: true, updated_at: new Date().toISOString(),
      }).eq("id", boardId);
      if (error) throw error;
      problem = String(s.problem || "").slice(0, 200);
      refreshAll();
      flash(`Opened "${name}". Use Save this diagram to keep any changes.`);
    } catch (e) { failWrite(e as DbError); }
    working = false;
  }
  async function deleteSaved(s: Saved) {
    const name = s.title || "Untitled diagram";
    $("#libOverlay").hidden = true;
    const ch = await askChoice(`Delete "${name}"?`, "This permanently removes the saved copy for everyone. The live board isn't affected.",
      [{ k: "cancel", label: "Cancel" }, { k: "del", label: "Delete saved copy", solid: true }]);
    if (ch === "del") {
      const { error } = await sb.from("fishbone_saved").delete().eq("id", s.id);
      if (error) failWrite(error);
      else {
        if (session.savedId === s.id) await saveSession("savedId", "");
        flash(`Deleted "${name}".`);
      }
      await loadTable("fishbone_saved");
    }
    openLibrary();
  }

  function fmtDate(d: string) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
  }
  function renderLibrary() {
    const ul = $("#libList");
    ul.innerHTML = "";
    const q = $<HTMLInputElement>("#libSearch").value.trim().toLowerCase();
    const items = savedList.slice().sort((a, b) => b.savedAt - a.savedAt).filter((s) => {
      if (!q) return true;
      const hay = [s.title, s.problem, s.date, fmtDate(s.date), s.savedBy, ...s.bones.map((b) => b.name), ...s.notes.map((n) => n.text + " " + n.name)].join(" ").toLowerCase();
      return hay.includes(q);
    });
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.style.border = "none";
      li.textContent = savedList.length ? "No saved diagrams match that search." : "No saved diagrams yet. Use Save this diagram to keep the current board.";
      ul.appendChild(li);
      return;
    }
    items.forEach((s) => {
      const li = document.createElement("li");
      if (s.id === session.savedId) li.className = "current";
      const nb = s.bones.length, nn = s.notes.length;
      const savedOn = s.savedAt ? new Date(s.savedAt).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
      li.innerHTML = `<div class="info"><h3></h3><div class="m"></div><div class="p"></div></div><div class="acts"><button class="fbtn solid" type="button" data-a="open">Open</button><button class="fbtn" type="button" data-a="del">Delete</button></div>`;
      li.querySelector("h3")!.textContent = (s.title || "Untitled diagram") + (s.id === session.savedId ? " (on the board now)" : "");
      li.querySelector(".m")!.textContent = [fmtDate(s.date) || "No session date", `${nb} bone${nb === 1 ? "" : "s"}, ${nn} note${nn === 1 ? "" : "s"}`, savedOn ? `saved ${savedOn}${s.savedBy ? " by " + String(s.savedBy).slice(0, 40) : ""}` : ""].filter(Boolean).join(", ");
      li.querySelector(".p")!.textContent = s.problem ? String(s.problem).slice(0, 200) : "";
      const openB = li.querySelector<HTMLButtonElement>('[data-a="open"]')!, delB = li.querySelector<HTMLButtonElement>('[data-a="del"]')!;
      on(openB, "click", () => void openSaved(s));
      on(delB, "click", () => void deleteSaved(s));
      openB.disabled = readOnly;
      delB.hidden = readOnly;
      ul.appendChild(li);
    });
  }
  function openLibrary() {
    $("#libOverlay").hidden = false;
    renderLibrary();
    later(() => $("#libSearch").focus(), 30);
  }
  on($("#libSearch"), "input", renderLibrary);
  on($("#libClose"), "click", () => { $("#libOverlay").hidden = true; });
  on($("#libOverlay"), "keydown", (e: KeyboardEvent) => { if (e.key === "Escape") $("#libOverlay").hidden = true; });
  on(pop, "click", (e: MouseEvent) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-fmt]");
    if (b) { pop.hidden = true; void doExport(b.dataset.fmt || "png"); }
  });

  // ---------- export ----------
  const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  function wrap(text: string, max: number) {
    const words = String(text).split(/\s+/), lines: string[] = [];
    let cur = "";
    words.forEach((w) => {
      while (w.length > max) { if (cur) { lines.push(cur); cur = ""; } lines.push(w.slice(0, max)); w = w.slice(max); }
      if ((cur + " " + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [""];
  }
  // Everyone who wrote a note, plus anyone on the board right now, with their color.
  function participantsList() {
    const m: Record<string, { name: string; color: string; count: number }> = {};
    const add = (raw: string | undefined, color: string | undefined, n: number) => {
      const name = String(raw || "Someone").slice(0, 40), k = name.toLowerCase() + "|" + color;
      if (!m[k]) m[k] = { name, color: color && COLORS.includes(color) ? color : "#888888", count: 0 };
      m[k].count += n;
    };
    notes.forEach((n) => add(n.name, n.color, 1));
    peers.forEach((p) => { const pr = p.presence || {}; if (pr.name) add(pr.name, pr.color, 0); });
    if (me) add(me.name, me.color, 0);
    return Object.values(m).sort((a, b) => a.name.localeCompare(b.name));
  }

  type Pt = [number, number];
  interface Renderer<R> {
    begin(w: number, h: number): void;
    rect(a: { x: number; y: number; w: number; h: number; r?: number; fill?: string; stroke?: string; sw?: number; op?: number }): void;
    band(a: { x: number; y: number; w: number; h: number; round?: boolean }): void;
    line(a: { x1: number; y1: number; x2: number; y2: number; stroke: string; sw: number; cap?: boolean }): void;
    poly(a: { pts: Pt[]; fill?: string; stroke?: string; sw?: number }): void;
    circle(a: { cx: number; cy: number; r: number; fill: string }): void;
    path(a: { cmds: Cmd[]; fill?: string; op?: number; stroke?: string; sw?: number }): void;
    text(a: { x: number; y: number; s: string; size: number; bold?: boolean; fill: string; align?: "right" }): void;
    runs(a: { x: number; y: number; size: number; bold?: boolean; runs: { s: string; fill: string }[] }): void;
    measure(s: string, size: number, bold?: boolean): number;
    rtext(a: { cx: number; cy: number; ux: number; uy: number; s: string; size: number; bold?: boolean; fill: string }): void;
    end(): R;
  }

  // Lays out the fishbone once and draws it through a renderer, so the PNG (via SVG)
  // and the PDF (drawn directly, with real text) always match.
  function drawFishbone<R>(g: Renderer<R>): R {
    const all = sortedBones();
    const list = all.filter((b) => (b.name || "").trim() || notesFor(b.id).length);
    const probText = currentProblem();
    const INK = "#001836", SOFT = "#4A5A70", PAPER = "#FFFFFF", EDGE = "#C9D1DD";
    const colW = 360, pad = 40, tailW = 184, headW = 340, lineH = 17, noteGap = 10, noteW = 170, tagT = 26;
    const cols = Math.max(1, Math.ceil(list.length / 2));
    const blocks = list.map((b) => {
      const ns = notesFor(b.id).map((n) => ({ n, lines: wrap(n.text, 23) }));
      const span = (Math.min(String(b.name || "Unnamed bone").length * 10 + 30, 240) + 26) * 0.75 + 10;
      const h = span + 16 + ns.reduce((s, x) => s + x.lines.length * lineH + 12 + noteGap, 0);
      return { b, ns, h, accent: all.indexOf(b) };
    });
    const topH = Math.max(190, ...blocks.filter((_, i) => i % 2 === 0).map((x) => x.h), 0) + 30;
    const botH = Math.max(190, ...blocks.filter((_, i) => i % 2 === 1).map((x) => x.h), 0) + 30;
    const mastH = 36, titleH = 50 + mastH;
    const spineY = pad + titleH + topH;
    const W = pad * 2 + tailW + cols * colW + headW;
    const ppl = participantsList();
    const pCol = 250, pPer = Math.max(1, Math.floor((W - pad * 2) / pCol)), pRows = Math.ceil(ppl.length / pPer);
    const partY = spineY + botH + 10;
    const partH = ppl.length ? 34 + pRows * 24 + 16 : 0;
    const footY = partY + partH + 10;
    const H = footY + 66;
    const x0 = pad + tailW;
    const spineEnd = x0 + cols * colW;
    g.begin(W, H);
    g.rect({ x: 0, y: 0, w: W, h: H, fill: PAPER });
    g.band({ x: 0, y: 0, w: W, h: 14 });
    // masthead
    g.text({ x: pad, y: pad + 8, s: "Cultural Arts Society of West Jordan", size: 14, bold: true, fill: INK });
    g.text({ x: W - pad, y: pad + 8, s: "wjarts.org", size: 12, fill: SOFT, align: "right" });
    g.line({ x1: pad, y1: pad + 18, x2: W - pad, y2: pad + 18, stroke: "#D6DDE7", sw: 1 });
    const liveTitle = titleIn.value.trim() || session.title || "Strategy session fishbone";
    g.text({ x: pad, y: pad + mastH + 22, s: liveTitle, size: 22, bold: true, fill: INK });
    g.text({ x: pad, y: pad + mastH + 42, s: sessionDateLabel(), size: 13, fill: SOFT });
    // participants
    if (ppl.length) {
      g.text({ x: pad, y: partY + 20, s: "Participants", size: 16, bold: true, fill: INK });
      ppl.forEach((p, i) => {
        const cx = pad + (i % pPer) * pCol, cy = partY + 44 + Math.floor(i / pPer) * 24;
        g.circle({ cx: cx + 7, cy: cy - 4, r: 6, fill: p.color });
        g.runs({ x: cx + 20, y: cy, size: 13, bold: true, runs: [{ s: p.name.length > 22 ? p.name.slice(0, 21) + "..." : p.name, fill: INK }, { s: `${p.count} note${p.count === 1 ? "" : "s"}`, fill: SOFT }] });
      });
    }
    // footer, per CASWJ Print
    g.line({ x1: pad, y1: footY, x2: W - pad, y2: footY, stroke: "#D6DDE7", sw: 1 });
    g.rect({ x: pad, y: footY + 12, w: W - pad * 2, h: 36, r: 8, fill: INK });
    g.runs({ x: pad + 16, y: footY + 36, size: 16, bold: true, runs: [{ s: "Dream Boldly.", fill: "#FF5E9F" }, { s: "Awaken Creativity.", fill: "#D4AC59" }, { s: "Inspire Together.", fill: "#4EBFAE" }] });
    // tail and spine
    g.rect({ x: pad + tailW - 40, y: spineY - 6, w: spineEnd - (pad + tailW) + 76, h: 12, r: 6, fill: INK });
    g.path({ cmds: placeCmds(TAIL_SHAPE, pad, spineY - 135.5, 1, 1), fill: INK });
    TAIL_DETAILS.forEach((d) => g.path({ ...d, cmds: placeCmds(d.cmds, pad, spineY - 135.5, 1, 1) }));
    // head: same shape as the board, stretched taller when the problem statement is long
    const pl = wrap(probText || "Goal or problem not set", 16).slice(0, 8);
    const hh = Math.max(240, pl.length * 22 + 110), hx = spineEnd - 4, hy = spineY - hh / 2, sy = hh / 240;
    g.path({ cmds: placeCmds(HEAD_SHAPE, hx, hy, 1, sy), fill: INK });
    HEAD_DETAILS.forEach((d) => g.path({ ...d, cmds: placeCmds(d.cmds, hx, hy, 1, sy) }));
    const py = spineY - (pl.length - 1) * 11 + 6.5;
    pl.forEach((l, i) => g.text({ x: hx + 34, y: py + i * 22, s: l, size: 18, bold: true, fill: PAPER }));
    // bones
    function noteBox(x: number, y: number, item: { n: Note; lines: string[] }) {
      const h = item.lines.length * lineH + 12, col = COLORS.includes(item.n.color) ? item.n.color : "#888888";
      g.rect({ x, y, w: noteW, h, r: 5, fill: PAPER, stroke: EDGE, sw: 1 });
      g.rect({ x, y, w: 8, h, r: 2, fill: col });
      item.lines.forEach((l, j) => g.text({ x: x + 16, y: y + 17 + j * lineH, s: l, size: 13, fill: INK }));
    }
    blocks.forEach((blk, i) => {
      const top = i % 2 === 0, c = Math.floor(i / 2);
      const bx = x0 + c * colW;
      const rx1 = bx + 72, rx2 = bx + colW - 8;
      const rib = (y1: number) => g.line({ x1: rx1, y1, x2: rx2, y2: spineY, stroke: INK, sw: 3.5, cap: true });
      const ribX = (y1: number, y: number) => rx1 + (rx2 - rx1) * (y - y1) / (spineY - y1);
      const noteX = (y1: number, cy: number) => Math.max(bx, Math.min(ribX(y1, cy) - noteW / 2, bx + colW - noteW - 6));
      let tagSpan = 0;
      const tagOn = (y1: number, draw: boolean) => {
        // P is the upper end of the rib, Q the lower; u points down the rib.
        const P = top ? { x: rx1, y: y1 } : { x: rx2, y: spineY }, Q = top ? { x: rx2, y: spineY } : { x: rx1, y: y1 };
        const len = Math.hypot(Q.x - P.x, Q.y - P.y), u = { x: (Q.x - P.x) / len, y: (Q.y - P.y) / len }, n = { x: -u.y, y: u.x };
        let label = (blk.b.name || "Unnamed bone").toUpperCase();
        const maxText = len - 64;
        while (label.length > 3 && g.measure(label, 14, true) > maxText) label = label.slice(0, -2).trimEnd() + "…";
        const L = g.measure(label, 14, true) + 30, off = 12 + L / 2;
        tagSpan = (12 + L + 14) * u.y + 6;
        if (!draw) return;
        const cc = top ? { x: P.x + u.x * off, y: P.y + u.y * off } : { x: Q.x - u.x * off, y: Q.y - u.y * off };
        const corner = (a: number, b: number): Pt => [cc.x + u.x * a + n.x * b, cc.y + u.y * a + n.y * b];
        g.poly({ pts: [corner(-L / 2, -tagT / 2), corner(L / 2, -tagT / 2), corner(L / 2, tagT / 2), corner(-L / 2, tagT / 2)], fill: INK });
        const capA = top ? -L / 2 : L / 2 - 6, capB = top ? -L / 2 + 6 : L / 2;
        g.poly({ pts: [corner(capA, -tagT / 2), corner(capB, -tagT / 2), corner(capB, tagT / 2), corner(capA, tagT / 2)], fill: ACCENTS[blk.accent % ACCENTS.length] });
        const tu = u.x < 0 ? { x: -u.x, y: -u.y } : u; // keep labels upright
        g.rtext({ cx: cc.x + u.x * (top ? 3 : -3), cy: cc.y + u.y * (top ? 3 : -3), ux: tu.x, uy: tu.y, s: label, size: 14, bold: true, fill: PAPER });
      };
      if (top) {
        const y1 = spineY - topH + 10;
        rib(y1);
        tagOn(y1, false);
        let y = y1 + tagSpan + 4;
        blk.ns.forEach((x) => { const h = x.lines.length * lineH + 12; noteBox(noteX(y1, y + h / 2), y, x); y += h + noteGap; });
        tagOn(y1, true);
      } else {
        const y1 = spineY + botH - 10;
        rib(y1);
        tagOn(y1, false);
        let y = y1 - tagSpan - 4;
        blk.ns.slice().reverse().forEach((x) => { const h = x.lines.length * lineH + 12; y -= h; noteBox(noteX(y1, y + h / 2), y, x); y -= noteGap; });
        tagOn(y1, true);
      }
    });
    return g.end();
  }

  function svgRenderer(): Renderer<{ svg: string; W: number; H: number }> {
    const F = "'Helvetica Neue', Helvetica, Arial, sans-serif";
    let o = "", W = 0, H = 0;
    return {
      begin(w, h) { W = w; H = h; o = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="band" x1="0" x2="1" y1="0" y2="0">${BAND.map((c, i) => `<stop offset="${i / (BAND.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient></defs>`; },
      rect(a) { o += `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" rx="${a.r || 0}" fill="${a.fill || "none"}"${a.op != null ? ` fill-opacity="${a.op}"` : ""}${a.stroke ? ` stroke="${a.stroke}" stroke-width="${a.sw || 1}"` : ""}/>`; },
      band(a) { o += `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" rx="${a.round ? a.h / 2 : 0}" fill="url(#band)"/>`; },
      line(a) { o += `<line x1="${a.x1}" y1="${a.y1}" x2="${a.x2}" y2="${a.y2}" stroke="${a.stroke}" stroke-width="${a.sw}"${a.cap ? ' stroke-linecap="round"' : ""}/>`; },
      poly(a) { o += `<polygon points="${a.pts.map((p) => p.join(",")).join(" ")}" fill="${a.fill || "none"}"${a.stroke ? ` stroke="${a.stroke}" stroke-width="${a.sw}" stroke-linejoin="round"` : ""}/>`; },
      circle(a) { o += `<circle cx="${a.cx}" cy="${a.cy}" r="${a.r}" fill="${a.fill}"/>`; },
      path(a) {
        const op = a.op != null ? a.op : 1;
        o += `<path d="${cmdsToD(a.cmds)}" fill="${a.fill || "none"}"${a.fill ? ` fill-opacity="${op}"` : ""}${a.stroke ? ` stroke="${a.stroke}" stroke-width="${a.sw || 1}" stroke-opacity="${op}" stroke-linecap="round"` : ""}/>`;
      },
      text(a) { o += `<text x="${a.x}" y="${a.y}" font-family="${F}" font-size="${a.size}"${a.bold ? ' font-weight="700"' : ""}${a.align === "right" ? ' text-anchor="end"' : ""} fill="${a.fill}">${esc(a.s)}</text>`; },
      runs(a) { o += `<text x="${a.x}" y="${a.y}" font-family="${F}" font-size="${a.size}"${a.bold ? ' font-weight="700"' : ""} xml:space="preserve">${a.runs.map((r, i) => `<tspan fill="${r.fill}">${esc((i ? "   " : "") + r.s)}</tspan>`).join("")}</text>`; },
      measure(s, size, bold) { return String(s).length * size * (bold ? 0.6 : 0.54); },
      rtext(a) { const ang = Math.atan2(a.uy, a.ux) * 180 / Math.PI; o += `<text transform="translate(${a.cx} ${a.cy}) rotate(${ang})" x="0" y="${a.size * 0.36}" text-anchor="middle" font-family="${F}" font-size="${a.size}"${a.bold ? ' font-weight="700"' : ""} fill="${a.fill}">${esc(a.s)}</text>`; },
      end() { return { svg: o + "</svg>", W, H }; },
    };
  }

  // PDF text must fit the standard PDF fonts; swap common typographic characters for plain ones.
  const pdfSafe = (s: string) => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
  function pdfRenderer(mod: typeof import("jspdf")): Renderer<JsPDF> {
    let pdf!: JsPDF;
    const mix = (a: string, b: string, t: number) => { const pa = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16)); return pa.map((v, i) => Math.round(v + (pb[i] - v) * t)); };
    const bandAt = (t: number) => { const seg = Math.min(BAND.length - 2, Math.floor(t * (BAND.length - 1))); return mix(BAND[seg], BAND[seg + 1], t * (BAND.length - 1) - seg); };
    return {
      begin(w, h) { pdf = new mod.jsPDF({ orientation: w > h ? "landscape" : "portrait", unit: "pt", format: [w, h], compress: true }); pdf.setLineJoin("round"); },
      rect(a) {
        const style = a.fill && a.stroke ? "FD" : a.fill ? "F" : "S";
        const useOp = a.op != null && a.op < 1;
        if (useOp) { pdf.saveGraphicsState(); pdf.setGState(new mod.GState({ opacity: a.op })); }
        if (a.fill) pdf.setFillColor(a.fill);
        if (a.stroke) { pdf.setDrawColor(a.stroke); pdf.setLineWidth(a.sw || 1); }
        if (a.r) pdf.roundedRect(a.x, a.y, a.w, a.h, a.r, a.r, style); else pdf.rect(a.x, a.y, a.w, a.h, style);
        if (useOp) pdf.restoreGraphicsState();
      },
      band(a) {
        const n = Math.max(40, Math.round(a.w / 6)), sw = a.w / n;
        for (let i = 0; i < n; i++) { const c = bandAt((i + 0.5) / n); pdf.setFillColor(c[0], c[1], c[2]); pdf.rect(a.x + i * sw, a.y, sw + 0.6, a.h, "F"); }
      },
      line(a) { pdf.setDrawColor(a.stroke); pdf.setLineWidth(a.sw); pdf.setLineCap(a.cap ? "round" : "butt"); pdf.line(a.x1, a.y1, a.x2, a.y2); },
      poly(a) {
        const [sx, sy] = a.pts[0], d: number[][] = [];
        for (let i = 1; i < a.pts.length; i++) d.push([a.pts[i][0] - a.pts[i - 1][0], a.pts[i][1] - a.pts[i - 1][1]]);
        if (a.fill) pdf.setFillColor(a.fill);
        if (a.stroke) { pdf.setDrawColor(a.stroke); pdf.setLineWidth(a.sw || 1); }
        pdf.lines(d, sx, sy, [1, 1], a.fill ? (a.stroke ? "FD" : "F") : "S", true);
      },
      circle(a) { pdf.setFillColor(a.fill); pdf.circle(a.cx, a.cy, a.r, "F"); },
      path(a) {
        let cx = +a.cmds[0][1], cy = +a.cmds[0][2];
        const sx = cx, sy0 = cy, segs: number[][] = [];
        let closed = false;
        a.cmds.slice(1).forEach((c) => {
          const v = c.slice(1).map(Number);
          if (c[0] === "C") { segs.push([v[0] - cx, v[1] - cy, v[2] - cx, v[3] - cy, v[4] - cx, v[5] - cy]); cx = v[4]; cy = v[5]; }
          else if (c[0] === "L") { segs.push([v[0] - cx, v[1] - cy]); cx = v[0]; cy = v[1]; }
          else if (c[0] === "Z") closed = true;
        });
        const useOp = a.op != null && a.op < 1;
        if (useOp) { pdf.saveGraphicsState(); pdf.setGState(new mod.GState({ opacity: a.op, "stroke-opacity": a.op })); }
        if (a.fill) pdf.setFillColor(a.fill);
        if (a.stroke) { pdf.setDrawColor(a.stroke); pdf.setLineWidth(a.sw || 1); pdf.setLineCap("round"); }
        pdf.lines(segs, sx, sy0, [1, 1], a.fill ? (a.stroke ? "FD" : "F") : "S", closed);
        if (useOp) pdf.restoreGraphicsState();
      },
      text(a) { pdf.setFont("helvetica", a.bold ? "bold" : "normal"); pdf.setFontSize(a.size); pdf.setTextColor(a.fill); pdf.text(pdfSafe(a.s), a.x, a.y, a.align === "right" ? { align: "right" } : undefined); },
      runs(a) {
        pdf.setFont("helvetica", a.bold ? "bold" : "normal");
        pdf.setFontSize(a.size);
        let x = a.x;
        a.runs.forEach((r, i) => { const s = (i ? "   " : "") + pdfSafe(r.s); pdf.setTextColor(r.fill); pdf.text(s, x, a.y); x += pdf.getTextWidth(s); });
      },
      measure(s, size, bold) { pdf.setFont("helvetica", bold ? "bold" : "normal"); pdf.setFontSize(size); return pdf.getTextWidth(pdfSafe(s)); },
      rtext(a) {
        pdf.setFont("helvetica", a.bold ? "bold" : "normal");
        pdf.setFontSize(a.size);
        pdf.setTextColor(a.fill);
        const s = pdfSafe(a.s), w = pdf.getTextWidth(s), n = { x: -a.uy, y: a.ux }, b = a.size * 0.36;
        const x = a.cx - a.ux * w / 2 + n.x * b, y = a.cy - a.uy * w / 2 + n.y * b;
        pdf.text(s, x, y, { angle: -Math.atan2(a.uy, a.ux) * 180 / Math.PI });
      },
      end() { return pdf; },
    };
  }

  function svgToCanvas(svg: string, W: number, H: number): Promise<HTMLCanvasElement> {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const scale = 2, c = document.createElement("canvas");
        c.width = W * scale;
        c.height = H * scale;
        const ctx = c.getContext("2d");
        if (!ctx) return rej(new Error("canvas"));
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        res(c);
      };
      img.onerror = () => rej(new Error("render"));
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
  }
  function download(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.className = "dl-link";
    root.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  let exporting = false;
  async function doExport(fmt: string) {
    if (exporting) return;
    exporting = true;
    const prev = statusEl.textContent || "";
    setStatus(fmt === "pdf" ? "Making the PDF…" : "Making the image…");
    try {
      const t0 = new Date();
      const today = `${t0.getFullYear()}-${String(t0.getMonth() + 1).padStart(2, "0")}-${String(t0.getDate()).padStart(2, "0")}`;
      const stamp = /^\d{4}-\d{2}-\d{2}$/.test(session.date || "") ? session.date : today;
      const rawTitle = titleIn.value.trim() || session.title || "Strategy session fishbone";
      const safeTitle = rawTitle.replace(/[\\/:*?"<>|#%&{}$!'@+`=]/g, "").replace(/\s+/g, " ").trim().slice(0, 80) || "Strategy session fishbone";
      const base = `${safeTitle} ${stamp}`;
      if (fmt === "png") {
        const { svg, W, H } = drawFishbone(svgRenderer());
        const canvas = await svgToCanvas(svg, W, H);
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
        if (!blob) throw new Error("png");
        download(blob, `${base}.png`);
      } else {
        const mod = await import("jspdf");
        download(drawFishbone(pdfRenderer(mod)).output("blob"), `${base}.pdf`);
      }
      setStatus(locked ? "This board is locked. You can view it but not change it." : prev.startsWith("Making") ? "" : prev);
    } catch {
      setStatus("The export didn't finish. Try again in a moment.");
    }
    exporting = false;
  }

  // ---------- init ----------
  // Development only: lets a browser check the live state while testing.
  if (process.env.NODE_ENV !== "production") {
    (window as unknown as { __fishbone: unknown }).__fishbone = { peers: () => peers, me: () => ({ uid, me, myFocus, typing }), channel: () => channel };
  }
  render();
  updateMe();
  connectionTimer = later(() => { if (!(loaded.bones && loaded.notes)) connectionTrouble(); }, 10000);

  void (async function init() {
    const { data, error } = await sb.from("fishbone_boards").select("id").eq("slug", slug).maybeSingle();
    if (signal.aborted) return;
    if (error) { connectionTrouble(); return; }
    if (!data) { setStatus("There's no board at this address. Check the link, or use Diagrams, Find a board."); return; }
    boardId = data.id;
    await loadTable("fishbone_boards");
    await Promise.all([loadTable("fishbone_bones"), loadTable("fishbone_notes"), loadTable("fishbone_color_claims"), loadTable("fishbone_saved")]);
    if (signal.aborted) return;
    if (!me && !readOnly) openJoin(false);

    // One channel: database changes on the five tables, and presence for who is here and where they're typing.
    // A channel left from an earlier mount (hot reload) would be handed back already joined, without these
    // listeners, so remove it first.
    for (const old of sb.getChannels().filter((c) => c.topic.endsWith(`fishbone:${slug}`))) await sb.removeChannel(old);
    if (signal.aborted) return;
    let ch = sb.channel(`fishbone:${slug}`, { config: { presence: { key: uid } } });
    TABLES.forEach((t) => {
      ch = ch.on("postgres_changes", { event: "*", schema: "public", table: t }, () => refresh(t));
    });
    ch.on("presence", { event: "sync" }, () => {
      const state = ch.presenceState() as Record<string, Presence[]>;
      peers = Object.entries(state).map(([key, metas]) => ({ key, isMe: key === uid, presence: (metas[metas.length - 1] || {}) as Presence }));
      renderPeople();
      applyPeerFocus();
      if (!$("#joinOverlay").hidden) renderSwatches();
    });
    let everJoined = false;
    ch.subscribe((status, err) => {
      if (signal.aborted) return;
      // The live connection's state, for checking in a browser: <div class="fb" data-live="SUBSCRIBED">.
      root.dataset.live = status + (err ? `: ${err.message}` : "");
      if (status === "SUBSCRIBED") {
        presenceReady = true;
        sendPresence();
        // Catch anything that changed while the connection was down.
        if (everJoined) refreshAll();
        everJoined = true;
        checkLoaded();
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        presenceReady = false;
        setStatus("The live connection to the board stopped. It will reconnect on its own; reload the page if it doesn't.");
      }
    });
    channel = ch;
  })();

  return () => {
    ac.abort();
    timers.forEach(clearTimeout);
    ro?.disconnect();
    if (channel) void sb.removeChannel(channel);
  };
}

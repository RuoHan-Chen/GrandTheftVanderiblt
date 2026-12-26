import { isTouchDevice } from "./touch";
import { CONFIG } from "../core/config";
import type { Waypoint } from "../systems/waypoint";
import { el } from "./dom";
import { keyLabel } from "../core/input";
import { chunkAvailable, chunkEdges, chunkRuns, clampCenter, easeToward, fitScale, formatMeters, playerColor, scaleBar, viewToWorld, worldToMap, worldToView, zoomAbout, type MapView, type OtherPlayer, type SnapPlace } from "./mapMath";
import { CACHE_PX_PER_M, type MapContext } from "./mapContext";
import { NIGHT, type MapData, type MapPose, type QuestMark } from "./mapView";
import type { Bounds } from "./mapMath";
import type { RouteView } from "../systems/route";
import { strokeRoute } from "./routeDraw";
import { isShuttleMark, mapShuttle } from "./shuttleMarks";
import { SPORT_MARKS } from "./sportMarks";
import type { RaceView } from "../systems/dailyRace";
import { topScores, type HoopScore } from "../net/hoops";
import { raceName, standings } from "../net/race";
import type { DiscScore } from "../net/discBoard";
import { formatPoints, kickStandings, type KickScore } from "../net/kickBoard";
import { formatTime } from "../modes/run";
import { entranceStand, formatDistance } from "./waypointMath";
import { icon } from "./hotbarIcons";

const M = CONFIG.ui.map, U = CONFIG.ui;
const barPx = (viewW: number): number => (viewW <= 680 ? Math.min(M.scaleBarPx, Math.max(72, Math.floor(viewW * 0.3))) : M.scaleBarPx);
const GOLD = "#ffd75a", WAYPOINT = "#ffc933";
let raceOpen: boolean | undefined; // the leaderboard as you last left it; a phone starts with it shut
const RACE_TAP_PX = 22, isActivity = (name: string | null): boolean => !!name && (/^Speed run \d$/.test(name) || SPORT_MARKS.some((m) => m.name === name) || isShuttleMark(name)); // a speed run start, a sport ring or a shuttle stop wins a click over the buildings around it
const PLAYER_ID = "player:"; // a roster click puts a place with this id under the reticle
const PAN: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] };

/** What the map needs from the game to place and read the waypoint. */
export interface WaypointAccess {
  get(): Waypoint | null;
  set(w: Waypoint): void;
  clear(): void;
  /** The golden route line to the waypoint, or null when there is none. */
  route(): RouteView | null;
  /** The outside door of a building nearest to `from`, or null when its chunk is not loaded. */
  entrance(buildingId: string, from: { x: number; z: number }): { x: number; z: number; nx: number; nz: number } | null;
}

/** Plan mode (My NPC): the map shows a route and lets the player pick a building for a class, instead of placing a waypoint. */
export interface MapPlan {
  /** Drawn over the map each frame. */
  draw(g: CanvasRenderingContext2D, at: (x: number, z: number) => [number, number], scale: number): void;
  /** Changes whenever draw() would look different, so the map redraws. */
  stamp(): string;
  /** Where the view should be: it slides there whenever `key` changes. */
  focus(): { key: string; x: number; z: number } | null;
  /** While a building is being picked: the button's label and what to do with the building the reticle is on. Null: no button. */
  pick(): { label: string; use(osmName: string): void } | null;
}

export interface WorldMapHost {
  plan?: MapPlan;
  data: MapData;
  available: ReadonlySet<string>;
  /** Everywhere the player can go, the simple city past the detailed chunks too. */
  open: ReadonlySet<string>;
  pose: () => MapPose;
  others: () => readonly OtherPlayer[];
  rideShuttle?: (to: { x: number; z: number; yaw: number }) => void;
  teleport?: (x: number, z: number) => void;
  waypoint: WaypointAccess;
  /** Field goals, under the races: the week's best. */
  kicks?: { board(): readonly KickScore[]; top(): KickScore | null; refresh(): void; me(): string };
  /** Disc golf, under those: today's best rounds. */
  discs?: { board(): readonly DiscScore[]; top(): DiscScore | null; refresh(): void };
  /** Today's race: marked in green, with its leaderboard down the left side. */
  race?: { view(): RaceView | null; route(): RouteView | null; refresh(): void; hoops(): { board: readonly HoopScore[]; top: HoopScore | null }; me(): string | null };
  /** The quest you are on: where it goes next, and the way there. */
  quest?: () => QuestMark;
  close: () => void;
}

const LEGEND: readonly (readonly [string, string])[] = [
  ["arrow", "You"], ["dot", "Other player"], ["pin", "Waypoint"], ["route", "Route"], ["diamond", "Discovered"], ["unknown", "Not discovered"], ["reticle", "Selected place"],
  ["park", "Park"], ["building", "Building"], ["interior", "Enterable"], ["road", "Road"], ["play", "Play area"], ["locked", "Not playable yet"],
];

const hint = (parent: HTMLElement, keys: string, text: string): void => { const h = el("span", "u-map-hint", "", parent); el("kbd", "", keys, h); h.append(text); };

/**
 * Full screen map (M). The live game shows through, blurred, around the land; the land fades out at its edge.
 * The map pans and zooms under a reticle at the screen center. The reticle locks onto the building near it; the waypoint action
 * (Enter or the button) places or removes a waypoint there. Admins and development builds also get a teleport button and Shift-click travel.
 */
export function buildWorldMap(host: WorldMapHost): HTMLElement {
  const data = host.data, b = data.bounds, wp = host.waypoint;
  const nameOf = (osmName: string): string => (host.plan || isActivity(osmName) ? osmName : data.label(osmName)); // the planner names every building, found or not
  const isPlayer = (p: SnapPlace | null): boolean => !!p && p.id.startsWith(PLAYER_ID);
  const titleOf = (p: SnapPlace): string => (p.name ? (isPlayer(p) ? p.name : nameOf(p.name)) : "Building");
  const wrap = el("div", "u-mapfull");
  const cv = el("canvas", "u-mapcv", "", wrap);
  const g = cv.getContext("2d")!;

  // ---- overlay: top right column (close, then legend and the online list, which Menus adds inside .u-map-panels), place name and scale bottom left, keys and the waypoint button bottom right
  const side = el("div", "u-map-side", "", wrap);
  const actions = el("div", "u-map-actions", "", side);
  const destination = mapShuttle(host.pose().x);
  if (host.rideShuttle && !host.plan) {
    const board = el("button", "u-btn primary u-map-shuttle", destination.id === "broadway" ? "GO TO BROADWAY" : "BACK TO CAMPUS", actions);
    board.onclick = () => host.rideShuttle?.(destination.arrive);
  }
  const close = el("button", "u-btn u-map-close", "CLOSE", actions);
  close.setAttribute("aria-label", "Close the map");
  const xi = el("span", "u-map-xi", "\u2715", close); // the cross sits in the same button as the word
  xi.setAttribute("aria-hidden", "true");
  close.onclick = () => host.close();
  const panels = el("div", "u-map-panels", "", side);
  const key = el("div", "u-map-key u-panel", "", panels);
  el("div", "u-lbl u-map-title", destination.id === "campus" ? "Lower Broadway" : "Campus map", key);
  const legend = el("div", "u-map-legend", "", key);
  const ends = !data.detailed; // no city past the detailed ground (phones): the map has to show where the game stops
  for (const [cls, label] of LEGEND) {
    if (!ends && (cls === "play" || cls === "locked")) continue;
    const it = el("span", "u-lg", "", legend); const icon = el("i", `u-lg-i ${cls}`, "", it);
    if (cls === "interior") { icon.style.background = NIGHT.interior; icon.style.border = `2px solid ${NIGHT.interiorEdge}`; }
    it.append(label);
  }
  for (const [color, label] of [[CONFIG.race.color, "Speed run"], [CONFIG.quest.color, "Quest"], [U.shuttleColor, "Shuttle stop"], [U.sportColors.fieldGoal, "Field goals"], [U.sportColors.discGolf, "Disc golf"], [U.sportColors.basketball, "Basketball"], [U.sportColors.dash, "Track dash"], [U.sportColors.volleyball, "Volleyball"], [U.sportColors.frisbee, "Frisbee catch"], [U.sportColors.spikeball, "Spikeball"], [U.sportColors.karts, "Go karts"]] as const) {
    const it = el("span", "u-lg", "", legend); const dot = el("i", "u-lg-i ring", "", it); dot.style.borderColor = color; if (label === "Quest") dot.style.borderRadius = "0"; it.append(label);
  }
  const place = el("div", "u-map-place", "", wrap), placeName = el("div", "u-map-name", "", place), placeSub = el("div", "u-map-sub", "", place);
  const bar = el("div", "u-map-scale", "", wrap), barLine = el("div", "u-map-scaleline", "", bar), barText = el("span", "", "", bar);
  const foot = el("div", "u-map-foot u-panel", "", wrap);
  const hints = el("div", "u-map-hints", "", foot);
  hint(hints, "Drag or arrows", "pan"); hint(hints, "Scroll, pinch or + -", "zoom"); hint(hints, "Click", "select a place"); hint(hints, keyLabel("KeyM"), "close");
  if (host.teleport) hint(hints, "Shift + click", "teleport");
  const note = el("div", "u-map-note", "", foot);
  const warp = host.teleport ? el("button", "u-btn u-map-act", "TELEPORT", foot) : null;
  const act = el("button", "u-btn primary u-map-act", "", foot);
  const actText = el("span", "", "SET WAYPOINT", act);

  // The left column: leaderboards, then the admin's list of real and fake players, which Menus adds inside.
  const column = el("div", "u-map-left", "", wrap);
  // Level with the panels on the right, or under them where they reach across a narrow screen. It stops above the place readout.
  const placeColumn = (): void => {
    const left = side.offsetLeft + panels.offsetLeft, top = side.offsetTop + panels.offsetTop;
    const wide = Math.max(0, ...Array.from(column.children, (c) => (c as HTMLElement).offsetWidth));
    const y = left < column.offsetLeft + wide ? top + panels.offsetHeight + 8 : top;
    const floor = column.offsetLeft + wide > foot.offsetLeft ? Math.min(place.offsetTop, foot.offsetTop) : place.offsetTop, room = floor - y - 8; // a phone upright: the keys box reaches under the column
    column.style.top = `${y}px`;
    column.style.maxHeight = `${room}px`;
    column.style.setProperty("--room", `${room}px`);
    const roster = panels.querySelector<HTMLElement>(".u-online"); // the online list stops above the keys and buttons
    if (roster) side.style.setProperty("--above-foot", `${Math.max(80, foot.offsetTop - side.offsetTop - roster.offsetTop - 8)}px`);
  };
  if (host.race && !host.plan) {
    const panel = el("div", "u-map-race u-panel", "", column);
    const head = el("button", "u-lbl u-map-title u-race-head", "Leaderboards", panel), list = el("div", "", "", panel);
    const open = (on: boolean): void => { list.hidden = !on; panel.classList.toggle("shut", !on); head.setAttribute("aria-expanded", String(on)); };
    open(raceOpen ?? !isTouchDevice());
    head.onclick = (e) => { open((raceOpen = !!list.hidden)); if (e.detail) head.blur(); }; // so Enter stays the waypoint key
    let shown = "";
    const fill = (): void => {
      const r = host.race!.view(), hoops = host.race!.hoops().board, me = host.race!.me(), kicks = host.kicks?.board(), discs = host.discs?.board() ?? [], text = JSON.stringify([r, hoops, me, kicks, discs]);
      if (text === shown) return;
      shown = text;
      list.replaceChildren();
      // Each board: its name with what it counts beside it, then the podium and, under it, you.
      const section = (mark: Parameters<typeof icon>[0], color: string, title: string, when: string): HTMLElement => {
        const box = el("div", "u-race-run", "", list), top = el("div", "u-race-name", "", box);
        const name = el("b", "", "", top), art = icon(mark);
        art.style.color = color; // the same colour as its ring on the map
        name.append(art, title);
        el("span", "u-sub", when, top);
        return box;
      };
      const line = (box: HTMLElement, mine: boolean, place: string, value: string): void => {
        const row = el("div", mine ? "u-race-rank u-race-me" : "u-race-rank", "", box);
        el("span", "", place, row);
        el("span", "", value, row);
      };
      r?.races.forEach((race, n) => {
        const box = section("stopwatch", CONFIG.race.color, raceName(n), "Best of today");
        for (const e of standings(race.board, me)) line(box, e.name === me, `${e.rank}. ${e.name}`, e.behind === undefined ? formatTime(e.sec) : `${formatTime(e.sec)} (+${e.behind.toFixed(1)} s)`);
        if (!race.board.length) el("div", "u-sub", "No times yet", box);
      });
      const hoopBox = section("basketball", U.sportColors.basketball, "Basketball", "Best of the week");
      for (const e of topScores(hoops, me)) line(hoopBox, e.name === me, `${e.rank}. ${e.name}`, String(e.points));
      if (!hoops.length) el("div", "u-sub", "No scores yet", hoopBox);
      if (!kicks) return;
      const box = section("football", U.sportColors.fieldGoal, "Field goals", "Best of the week"), self = host.kicks!.me();
      for (const e of kickStandings(kicks, self)) line(box, e.name === self, `${e.rank}. ${e.name}`, formatPoints(e.pts));
      if (!kicks.length) el("div", "u-sub", "No scores yet", box);
      if (!host.discs) return;
      const golf = section("disc", U.sportColors.discGolf, "Disc golf", "Best of today");
      for (const e of kickStandings(discs, self)) line(golf, e.name === self, `${e.rank}. ${e.name}`, `${formatPoints(e.pts)} in ${formatTime(e.sec)}`);
      if (!discs.length) el("div", "u-sub", "No rounds yet", golf);
    };
    host.race.refresh();
    host.kicks?.refresh();
    host.discs?.refresh();
    fill();
    let seen = false; // the map is built before it is attached
    const live = setInterval(() => { if (wrap.isConnected) { seen = true; fill(); } else if (seen) clearInterval(live); }, 500);
  }

  // ---- view state
  const view: MapView = { cx: 0, cz: 0, scale: 1, w: 0, h: 0 };
  let dpr = Math.min(M.maxDpr, window.devicePixelRatio || 1), fit = 1, fitAll = 1, goal = 1, anchorX = 0, anchorY = 0; // fit: the play area fills the view; fitAll: the whole wider map does (the farthest you can zoom out)
  let wide: MapContext | null = null, vb: Bounds = b; // the wider area behind the play area, once it has loaded, and the bounds the view may roam in
  let ease: { x: number; z: number; hold: SnapPlace | null } | null = null; // a click or a settle is sliding the view; `hold` is what the reticle stays locked on meanwhile
  let sel: SnapPlace | null = null; // the building the last click picked; the reticle only locks onto what was clicked, never on its own
  let lock: SnapPlace | null = null, lockAmt = 0;
  const ret = { x: 0, z: 0 }; // where the reticle is drawn (world): on the locked building, else at the view center
  let dragging = false, idle = 0, liveT = 0, noteT = 0, ready = false;
  const keys = new Set<string>();
  const runs = chunkRuns(host.available), districts = [{ data, runs }, ...data.others.map((o) => ({ data: o.data, runs: chunkRuns(o.available) }))], edges = ends ? chunkEdges(host.open) : [];

  const maxScale = () => fit * U.mapZoomMax;
  const clampView = () => { [view.cx, view.cz] = clampCenter(vb, view.cx, view.cz); };
  const snapRadius = () => Math.min(M.snapPx / view.scale, M.snapMaxM);

  const resize = (): void => {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (w < 2 || h < 2) return;
    dpr = Math.min(M.maxDpr, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    view.w = w; view.h = h; fit = fitScale(b, w, h, M.fitMargin); fitAll = fitScale(vb, w, h, M.fitMargin);
    if (!ready) { // first layout: open on the player at campus scale
      const p = host.plan?.focus() ?? host.pose();
      view.cx = p.x; view.cz = p.z; view.scale = goal = Math.min(maxScale(), fit * M.startZoom);
      anchorX = w / 2; anchorY = h / 2; ret.x = p.x; ret.z = p.z; ready = true; liveT = 1; // draw right away
    } else { view.scale = goal = Math.min(maxScale(), Math.max(fitAll, view.scale)); }
    clampView();
  };
  new ResizeObserver(resize).observe(wrap);
  void data.loadContext().then((c) => { if (c && wrap.isConnected) { wide = c; vb = c.bounds; resize(); liveT = 1; } }); // the wider map arrives a moment after the map opens

  const say = (text: string): void => { note.textContent = text; noteT = 3; };
  const travel = (x: number, z: number): void => { // to the open ground nearest (x, z)
    const available = (px: number, pz: number) => chunkAvailable(host.open, px, pz);
    if (!available(x, z)) return say("Outside the playable area");
    const spot = data.landing(x, z, available);
    if (!spot) return say("No open ground nearby");
    host.teleport!(spot.x, spot.z);
    host.close();
  };
  if (warp) warp.onclick = () => travel(sel?.x ?? view.cx, sel?.z ?? view.cz); // where the reticle is

  // ---- the waypoint action
  /** Where the action would put the waypoint: the locked building's door (or center), else the view center. */
  const aim = (): { x: number; z: number; name: string | null; place: SnapPlace | null } => {
    if (!lock) return { x: view.cx, z: view.cz, name: null, place: null };
    if (isPlayer(lock)) return { x: lock.x, z: lock.z, name: lock.name, place: null };
    if (isActivity(lock.name)) return { x: lock.x, z: lock.z, name: lock.name, place: lock };
    const e = wp.entrance(lock.id, host.pose());
    const at = e ? entranceStand(e, U.waypoint.entranceOffsetM) : { x: lock.x, z: lock.z };
    return { ...at, name: lock.name && data.discovered(lock.name) ? data.label(lock.name) : null, place: lock };
  };
  const onWaypoint = (): boolean => {
    const w = wp.get();
    if (!w) return false;
    if (lock && !isPlayer(lock)) return w.placeId === lock.id;
    return Math.hypot(w.x - view.cx, w.z - view.cz) <= Math.max(10, 18 / view.scale);
  };
  const doAction = (): void => {
    if (host.plan) {
      const pk = host.plan.pick();
      if (!pk) return;
      if (!lock?.name) { say("Pick a building first"); return; }
      pk.use(lock.name);
      return;
    }
    if (onWaypoint()) { wp.clear(); say("Waypoint removed"); return; }
    const t = aim();
    if (!chunkAvailable(host.open, t.x, t.z)) { say("Outside the playable area"); return; }
    wp.set({ x: t.x, z: t.z, name: t.name, placeId: t.place?.id, footprint: t.place?.footprint.length ? t.place.footprint : undefined });
    say(`Waypoint set${t.name ? ` at ${t.name}` : ""} · ${formatDistance(Math.hypot(t.x - host.pose().x, t.z - host.pose().z))}`);
  };
  act.onclick = () => { doAction(); act.blur(); };

  // ---- input
  const slideTo = (x: number, z: number, hold: SnapPlace | null): void => { [x, z] = clampCenter(vb, x, z); ease = { x, z, hold }; sel = hold; };
  // A roster click: the reticle slides to that player and stays on them while they move, until something else is picked or the map is panned.
  let follow: { id: number | null; place: SnapPlace; x: number; z: number } | null = null;
  const where = (f: { id: number | null }): { x: number; z: number } | undefined => (f.id === null ? host.pose() : host.others().find((o) => o.id === f.id));
  wrap.addEventListener("map-goto", (e) => {
    const { id, name } = (e as CustomEvent<{ id: number | null; name: string }>).detail, at0 = where({ id });
    if (!at0) return say("They left the game");
    const place: SnapPlace = { id: `${PLAYER_ID}${id ?? "me"}`, name, x: at0.x, z: at0.z, landmark: false, footprint: [] };
    slideTo(at0.x, at0.z, place);
    follow = { id, place, x: at0.x, z: at0.z };
  });
  const zoomBy = (factor: number, sx: number, sy: number): void => { goal = Math.min(maxScale(), Math.max(fitAll, goal * factor)); anchorX = sx; anchorY = sy; ease = null; idle = 0; };
  // Local stops become selectable at the same zoom where their rings appear.
  const localStops = () => view.scale >= CONFIG.broadway.street.stopMapScale ? data.busStops : [];
  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const c = e.code;
    if (PAN[c]) { keys.add(c); sel = null; e.preventDefault(); }
    else if (c === "Equal" || c === "NumpadAdd") { e.preventDefault(); zoomBy(M.zoomKeyStep, view.w / 2, view.h / 2); }
    else if (c === "Minus" || c === "NumpadSubtract") { e.preventDefault(); zoomBy(1 / M.zoomKeyStep, view.w / 2, view.h / 2); }
    else if ((c === "Enter" || c === "NumpadEnter") && e.target instanceof Element && e.target.closest(".u-online-row, .u-map-actions")) return; // Let Enter activate the focused control.
    else if (c === "Enter" || c === "NumpadEnter") { e.preventDefault(); if (!e.repeat) doAction(); } // preventDefault also stops a focused button from clicking a second time
  };
  const onKeyUp = (e: KeyboardEvent): void => { keys.delete(e.code); };
  const onBlur = (): void => keys.clear();
  window.addEventListener("keydown", onKey); window.addEventListener("keyup", onKeyUp); window.addEventListener("blur", onBlur);
  wrap.addEventListener("wheel", (e) => {
    e.preventDefault();
    const r = cv.getBoundingClientRect();
    zoomBy(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 16 : 1) * (e.ctrlKey ? M.pinchMul : 1) * M.wheelSens), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  const pointers = new Map<number, { x: number; y: number }>();
  let dragId = -1, sx = 0, sy = 0, dragCx = 0, dragCz = 0, moved = 0, pinchDist = 0, pinchMidX = 0, pinchMidY = 0;
  const pinchState = (): { dist: number; mx: number; my: number } => {
    const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
    return { dist: Math.hypot(b.x - a.x, b.y - a.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };
  cv.onpointerdown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cv.setPointerCapture(e.pointerId);
    if (pointers.size === 1) {
      dragId = e.pointerId; sx = e.clientX; sy = e.clientY; dragCx = view.cx; dragCz = view.cz; moved = 0;
    } else if (pointers.size === 2) {
      dragging = true; sel = null; ease = null; idle = 0;
      const p = pinchState();
      pinchDist = p.dist; pinchMidX = p.mx; pinchMidY = p.my;
    }
  };
  cv.onpointermove = (m) => {
    if (!pointers.has(m.pointerId)) return;
    pointers.set(m.pointerId, { x: m.clientX, y: m.clientY });
    if (pointers.size >= 2) {
      const p = pinchState(), r = cv.getBoundingClientRect();
      zoomBy(p.dist / pinchDist, p.mx - r.left, p.my - r.top);
      view.cx -= (p.mx - pinchMidX) / view.scale;
      view.cz += (p.my - pinchMidY) / view.scale;
      clampView();
      pinchDist = p.dist; pinchMidX = p.mx; pinchMidY = p.my;
      return;
    }
    if (m.pointerId !== dragId) return;
    moved = Math.max(moved, Math.hypot(m.clientX - sx, m.clientY - sy));
    if (moved <= 4) return;
    dragging = true; sel = null; ease = null; idle = 0;
    view.cx = dragCx - (m.clientX - sx) / view.scale; view.cz = dragCz + (m.clientY - sy) / view.scale; clampView();
  };
  const endPointer = (u: PointerEvent, tap: boolean): void => {
    if (!pointers.delete(u.pointerId)) return;
    idle = 0;
    if (pointers.size === 1) {
      const [id, pt] = [...pointers.entries()][0]!;
      dragId = id; sx = pt.x; sy = pt.y; dragCx = view.cx; dragCz = view.cz; moved = 5;
      return;
    }
    if (pointers.size > 0) return;
    dragId = -1;
    if (dragging) { dragging = false; return; }
    if (!tap) return;
    const r = cv.getBoundingClientRect(), [x, z] = viewToWorld(view, u.clientX - r.left, u.clientY - r.top); // a click: the reticle slides there and locks onto what is near it
    if (host.teleport && u.shiftKey) { travel(x, z); return; }
    const rv = host.plan ? null : host.race?.view();
    // The closest ring within reach of the click, else whatever building is there.
    const rings = host.plan ? [] : [...(rv && !rv.active ? rv.races.map((r, i) => ({ id: `race${i}`, name: raceName(i), x: r.from.x, z: r.from.z })) : []), ...SPORT_MARKS.map((m, i) => ({ id: `sport${i}`, name: m.name, x: m.x, z: m.z })), ...data.shuttles, ...localStops()];
    const off = (m: { x: number; z: number }): number => Math.hypot(x - m.x, z - m.z) * view.scale;
    const near = rings.filter((m) => off(m) <= RACE_TAP_PX).sort((a, b) => off(a) - off(b))[0];
    const hit = near ? { ...near, landmark: true, footprint: [] } : data.snap(x, z, snapRadius());
    slideTo(hit ? hit.x : x, hit ? hit.z : z, hit);
  };
  cv.onpointerup = (u) => endPointer(u, true);
  cv.onpointercancel = (u) => endPointer(u, false);

  // ---- drawing
  const at = (x: number, z: number): [number, number] => worldToView(view, x, z);
  const traceFootprint = (poly: SnapPlace["footprint"]): void => { poly.forEach((p, i) => { const [x, y] = at(p[0], p[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); };
  const text = (s: string, x: number, y: number, align: CanvasTextAlign = "center"): void => {
    g.textAlign = align; g.lineJoin = "round"; g.lineWidth = 3.5; g.strokeStyle = NIGHT.halo; g.strokeText(s, x, y); g.fillStyle = NIGHT.text; g.fillText(s, x, y);
  };
  const diamond = (x: number, y: number, r: number, fill: string): void => {
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
    g.fillStyle = fill; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "#111"; g.stroke();
  };
  const pin = (x: number, y: number): void => { // teardrop whose tip is the spot
    const r = 9;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - r * 1.5, y - r * 1.2, x - r, y - r * 3, x, y - r * 3); g.bezierCurveTo(x + r, y - r * 3, x + r * 1.5, y - r * 1.2, x, y); g.closePath();
    g.fillStyle = WAYPOINT; g.fill(); g.lineWidth = 2; g.strokeStyle = "#111"; g.stroke();
    g.beginPath(); g.arc(x, y - r * 1.9, r * 0.38, 0, Math.PI * 2); g.fillStyle = "#111"; g.fill();
  };
  const labels = (): void => {
    g.font = "600 11px Barlow, system-ui, sans-serif"; g.textBaseline = "middle";
    const placed: { x: number; y: number; w: number }[] = [], all = view.scale / fit >= U.mapLabelZoom;
    if (wide) { // names of the places beyond the play area, a little fainter than the campus ones
      g.font = "italic 600 12px Barlow, system-ui, sans-serif"; g.globalAlpha = 0.75;
      for (const n of wide.labels) {
        const [px, py] = at(n.x, n.z);
        if (px < -60 || py < -10 || px > view.w + 60 || py > view.h + 10) continue;
        const w = g.measureText(n.name).width;
        if (placed.some((q) => Math.abs(q.x - px) < (q.w + w) / 2 + 6 && Math.abs(q.y - py) < 16)) continue;
        placed.push({ x: px, y: py, w }); text(n.name, px, py);
      }
      g.globalAlpha = 1; g.font = "600 11px Barlow, system-ui, sans-serif";
    }
    // found places are placed first so their names win the room, then the well known ones, then the rest once zoomed in
    const rank = (n: { name: string }): number => (data.discovered(n.name) ? 0 : data.wellKnown(n.name) ? 1 : 2);
    const named = host.plan || scaleBar(view.scale, barPx(view.w)).meters <= U.mapNamesBarM; // zoomed out, the map stays clear of building names
    for (const n of named ? [...data.labels].sort((a, b) => rank(a) - rank(b)) : []) {
      const found = !host.plan && data.discovered(n.name);
      if ((!all && rank(n) === 2) || (lock && n.name === lock.name)) continue; // the reticle tag names the locked one
      const [px, py] = at(n.x, n.z);
      if (px < -60 || py < -10 || px > view.w + 60 || py > view.h + 10) continue;
      const label = nameOf(n.name), w = g.measureText(label).width;
      if (placed.some((q) => Math.abs(q.x - px) < (q.w + w) / 2 + 2 && Math.abs(q.y - py) < 12)) continue;
      placed.push({ x: px, y: py, w });
      if (found) { diamond(px, py - 9, 5, GOLD); text(label, px, py + 2); } else text(label, px, py);
    }
    g.font = "italic 600 11px Barlow, system-ui, sans-serif"; // field names, after the buildings so those win the room
    for (const n of named ? data.fieldLabels : []) {
      const [px, py] = at(n.x, n.z), w = g.measureText(n.name).width;
      if (px < -60 || py < -10 || px > view.w + 60 || py > view.h + 10) continue;
      if (placed.some((q) => Math.abs(q.x - px) < (q.w + w) / 2 + 2 && Math.abs(q.y - py) < 12)) continue;
      placed.push({ x: px, y: py, w }); text(n.name, px, py);
    }
  };
  const reticle = (): void => {
    const [rx, ry] = at(ret.x, ret.z);
    g.lineWidth = 1; g.strokeStyle = "rgba(255,255,255,.3)";
    g.beginPath(); g.moveTo(0, Math.round(ry) + 0.5); g.lineTo(view.w, Math.round(ry) + 0.5); g.moveTo(Math.round(rx) + 0.5, 0); g.lineTo(Math.round(rx) + 0.5, view.h); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = "#fff"; g.lineCap = "square";
    if (lockAmt < 0.98) { // open reticle: ring with four ticks
      g.globalAlpha = 1 - lockAmt;
      g.beginPath(); g.arc(rx, ry, 13, 0, Math.PI * 2); g.stroke();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { g.beginPath(); g.moveTo(rx + dx * 18, ry + dy * 18); g.lineTo(rx + dx * 30, ry + dy * 30); g.stroke(); }
      g.globalAlpha = 1;
    }
    if (lock && lockAmt > 0.02) { // locked: corner brackets close in on the building
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of lock.footprint) { const [x, y] = at(p[0], p[1]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const half = Math.max(18, (x1 - x0) / 2 + 8, (y1 - y0) / 2 + 8), size = 60 + (half - 60) * lockAmt, arm = Math.min(14, size * 0.5);
      g.globalAlpha = lockAmt; g.strokeStyle = GOLD; g.lineWidth = 3;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const cx = rx + sx * size, cy = ry + sy * size;
        g.beginPath(); g.moveTo(cx - sx * arm, cy); g.lineTo(cx, cy); g.lineTo(cx, cy - sy * arm); g.stroke();
      }
      g.beginPath(); g.arc(rx, ry, 3, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill();
      g.globalAlpha = 1;
      if (lock.name) { g.font = "700 13px Barlow, system-ui, sans-serif"; g.textBaseline = "middle"; text(titleOf(lock).toUpperCase(), rx, ry - size - 14); }
    }
    g.lineCap = "butt";
  };
  const draw = (): void => {
    const s = view.scale, p = host.pose();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, view.w, view.h);
    wide?.render(g, at, s, view.w, view.h, NIGHT); // the wider area, drawn first
    if (ends) { // everything outside the play area is dimmed: it is not playable yet
      g.save();
      g.beginPath(); g.rect(0, 0, view.w, view.h);
      for (const r of runs) { const [x0, y0] = at(r.x0, r.z1), [x1, y1] = at(r.x1, r.z0); g.rect(x0, y0, x1 - x0, y1 - y0); }
      g.clip("evenodd"); g.fillStyle = "rgba(6, 7, 10, 0.58)"; g.fillRect(0, 0, view.w, view.h);
      g.restore();
    }
    wide?.applyMask(g, at); // the land fades out toward its uneven edge
    for (const d of districts) { // the detailed ground, only where the game has it
      g.save(); g.beginPath();
      for (const r of d.runs) { const [x0, y0] = at(r.x0, r.z1), [x1, y1] = at(r.x1, r.z0); g.rect(x0, y0, x1 - x0, y1 - y0); }
      g.clip();
      const [ox, oy] = worldToMap(d.data.bounds, s, view.cx - view.w / 2 / s, view.cz + view.h / 2 / s);
      d.data.render(g, s, ox, oy, view.w, view.h, ends ? NIGHT : { ...NIGHT, land: "transparent" }, !ends && !!wide && s <= CACHE_PX_PER_M); // far out, the finer lines would show as a brighter patch
      g.restore();
    }
    if (edges.length) { // the play area's edge: a dotted line
      g.save();
      g.beginPath();
      for (const [x0, z0, x1, z1] of edges) { const [ax, ay] = at(x0, z0), [bx, by] = at(x1, z1); g.moveTo(ax, ay); g.lineTo(bx, by); }
      g.setLineDash([0.1, 7]); g.lineCap = "round"; g.lineWidth = 3; g.strokeStyle = "rgba(255, 255, 255, 0.75)"; g.stroke();
      g.restore();
    }
    if (lock) { // the locked building lit up
      g.beginPath(); traceFootprint(lock.footprint);
      g.fillStyle = "rgba(255,215,90,.38)"; g.fill(); g.lineWidth = 2.5; g.strokeStyle = GOLD; g.lineJoin = "round"; g.stroke();
    }
    const rt = wp.route();
    if (host.plan) host.plan.draw(g, at, s);
    if (rt) strokeRoute(g, rt.pts, at, Math.min(U.route.fullMaxPx, Math.max(U.route.fullMinPx, U.route.fullWidthM * s)), U.route.outlinePx, U.route.color, U.route.outline);
    const race = host.plan ? null : host.race, rv = race?.view();
    const way = race?.route();
    const quest = host.plan ? undefined : host.quest?.();
    if (quest?.route) strokeRoute(g, quest.route.pts, at, Math.min(U.route.fullMaxPx, Math.max(U.route.fullMinPx, U.route.fullWidthM * s)), U.route.outlinePx, CONFIG.quest.color, U.route.outline);
    if (way) strokeRoute(g, way.pts, at, Math.min(U.route.fullMaxPx, Math.max(U.route.fullMinPx, U.route.fullWidthM * s)), U.route.outlinePx, CONFIG.race.color, U.route.outline);
    labels();
    const ring = (x: number, y: number, color: string): void => { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.lineWidth = 4.5; g.strokeStyle = "#111"; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = color; g.stroke(); };
    const square = (x: number, y: number, color: string): void => { g.lineWidth = 4.5; g.strokeStyle = "#111"; g.strokeRect(x - 6, y - 6, 12, 12); g.lineWidth = 2.5; g.strokeStyle = color; g.strokeRect(x - 6, y - 6, 12, 12); }; // the quest's mark
    const taken: { x: number; y: number; w: number }[] = []; // ring names already written, so they never pile up
    const ringName = (label: string, x: number, y: number): void => {
      g.font = "bold 12px Barlow, system-ui, sans-serif"; g.textBaseline = "alphabetic";
      const name = label.toUpperCase(), w = g.measureText(name).width;
      if (taken.some((q) => Math.abs(q.x - x) < (q.w + w) / 2 + 4 && Math.abs(q.y - y) < 14)) return;
      taken.push({ x, y, w });
      text(name, x, y - 13);
    };
    if (quest?.target) { const { x: qx, z: qz, name } = quest.target, [x, y] = at(qx, qz); square(x, y, CONFIG.quest.color); ringName(name, x, y); }
    if (rv) { // only the starts until a run is on, then only its finish
      const marks = rv.active ? [{ spot: rv.active.to, label: "Finish" }] : rv.races.map((r, i) => ({ spot: r.from, label: raceName(i) }));
      for (const { spot, label } of marks) {
        const [x, y] = at(spot.x, spot.z);
        ring(x, y, CONFIG.race.color);
        if (lock?.name !== label) ringName(label, x, y); // the reticle already names it
      }
    }
    if (!host.plan) for (const m of localStops()) { const [x, y] = at(m.x, m.z); ring(x, y, U.shuttleColor); }
    if (!host.plan) for (const m of data.shuttles) { const [x, y] = at(m.x, m.z); ring(x, y, U.shuttleColor); if (lock?.id !== m.id) ringName(m.name, x, y); }
    if (!host.plan) SPORT_MARKS.forEach((m, i) => { const [x, y] = at(m.x, m.z); ring(x, y, m.color); if (lock?.id !== `sport${i}`) ringName(m.name, x, y); });
    const w = wp.get();
    if (w) { const [x, y] = at(w.x, w.z); pin(x, y); }
    g.font = "bold 12px Barlow, system-ui, sans-serif"; g.textBaseline = "alphabetic";
    for (const o of host.others()) {
      const [x, y] = at(o.x, o.z);
      g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fillStyle = o.tag ? CONFIG.tag.color : playerColor(o.id); g.fill(); g.lineWidth = 2; g.strokeStyle = "#fff"; g.stroke();
      if (o.tag) { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.strokeStyle = CONFIG.tag.color; g.stroke(); }
      if (lock?.id !== `${PLAYER_ID}${o.id}`) text(o.name, x, y - 13); // the name floats over the dot, unless the reticle already names it
    }
    const [qx, qy] = at(p.x, p.z);
    g.save(); g.translate(qx, qy); g.rotate(p.yaw); g.scale(0.95, 0.95);
    g.fillStyle = "#fff"; g.strokeStyle = "#111"; g.lineWidth = 2; g.lineJoin = "round";
    g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 5); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
    if (!host.plan || host.plan.pick() || lock) reticle(); // the planner only needs the crosshair while a building is being picked
  };

  // ---- per frame: input, easing, lock, overlay text, redraw when something moved
  let last = performance.now(), prevText = "", prevAct = "", prevBar = "", prevFocus = "", prevStamp = "";
  const tick = (now: number): void => {
    if (!wrap.isConnected) { window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("blur", onBlur); return; }
    placeColumn();
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!ready) { resize(); return; }
    let moving = dragging;
    let dx = 0, dz = 0;
    for (const k of keys) { const d = PAN[k]!; dx += d[0]; dz += d[1]; }
    if (dx || dz) { const n = Math.hypot(dx, dz); view.cx += (dx / n) * M.panPxPerSec / view.scale * dt; view.cz += (dz / n) * M.panPxPerSec / view.scale * dt; ease = null; idle = 0; moving = true; }
    if (Math.abs(Math.log(goal / view.scale)) > 1e-3) {
      const next = Math.exp(easeToward(Math.log(view.scale), Math.log(goal), 14, dt));
      const z = zoomAbout(view, next / view.scale, anchorX, anchorY, fitAll, maxScale());
      view.cx = z.cx; view.cz = z.cz; view.scale = z.scale; moving = true; idle = 0;
    }
    if (ease) {
      view.cx = easeToward(view.cx, ease.x, M.easePerSec, dt); view.cz = easeToward(view.cz, ease.z, M.easePerSec, dt); moving = true;
      if (Math.hypot(ease.x - view.cx, ease.z - view.cz) * view.scale < 0.4) { view.cx = ease.x; view.cz = ease.z; ease = null; }
    }
    clampView();
    if (follow && sel !== follow.place) follow = null;
    const fp = follow && where(follow);
    if (follow && !fp) { follow = null; sel = null; ease = null; say("They left the game"); }
    else if (follow && fp && (fp.x !== follow.x || fp.z !== follow.z)) { follow.x = follow.place.x = fp.x; follow.z = follow.place.z = fp.z; slideTo(fp.x, fp.z, follow.place); }
    if (!moving) idle += dt;
    lock = ease ? ease.hold : sel;
    const tx = lock ? lock.x : view.cx, tz = lock ? lock.z : view.cz;
    const wasRet = [ret.x, ret.z, lockAmt];
    ret.x = easeToward(ret.x, tx, 18, dt); ret.z = easeToward(ret.z, tz, 18, dt); lockAmt = easeToward(lockAmt, lock ? 1 : 0, 14, dt);
    if (Math.hypot(ret.x - tx, ret.z - tz) * view.scale < 0.3) { ret.x = tx; ret.z = tz; }
    if (Math.abs(lockAmt - (lock ? 1 : 0)) < 0.01) lockAmt = lock ? 1 : 0;
    const settling = ret.x !== wasRet[0] || ret.z !== wasRet[1] || lockAmt !== wasRet[2];
    if (noteT > 0 && (noteT -= dt) <= 0) note.textContent = "";
    // overlay text
    const label = lock ? titleOf(lock) : "", p = host.pose();
    const sub = host.plan ? "" : `${lock && data.interiors.has(lock.id) ? "Enterable · " : ""}${formatDistance(Math.hypot(tx - p.x, tz - p.z))} from you`;
    if (label + sub !== prevText) { prevText = label + sub; placeName.textContent = label.toUpperCase(); placeSub.textContent = sub; place.classList.toggle("on", !!lock); }
    const pick = host.plan?.pick() ?? null;
    if (host.plan) foot.hidden = !pick; // nothing to show in the corner unless a building is being picked
    const actLabel = host.plan ? (pick?.label ?? "") : onWaypoint() ? "REMOVE WAYPOINT" : "SET WAYPOINT";
    if (actLabel !== prevAct) { prevAct = actLabel; actText.textContent = actLabel; }
    const sb = scaleBar(view.scale, barPx(view.w)), sbKey = `${sb.meters}|${Math.round(sb.px)}`;
    if (sbKey !== prevBar) { prevBar = sbKey; barLine.style.width = `${sb.px.toFixed(0)}px`; barText.textContent = formatMeters(sb.meters); }
    const focus = host.plan?.focus();
    if (focus && focus.key !== prevFocus) { prevFocus = focus.key; slideTo(focus.x, focus.z, null); }
    const stamp = host.plan?.stamp() ?? "", planChanged = stamp !== prevStamp;
    prevStamp = stamp;
    liveT += dt;
    if (moving || settling || liveT >= 0.5 || ease || planChanged) { liveT = 0; draw(); } // players move while the map is open
  };
  requestAnimationFrame(tick);
  return wrap;
}

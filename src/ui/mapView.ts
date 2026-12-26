import { downtown } from "../../shared/broadway/frame";
import { CHUNK_SIZE } from "../../shared/world";
import { parkPlaces } from "../../shared/centennialPark";
import { cornerPlaces } from "../../shared/midtownCorner";
import { REC_FIELD_LABELS } from "../../shared/fitRecFields";
import { gridPoint } from "../../shared/grid";
import { TRACK_WIDTH, trackOutline } from "../../shared/track";
import { worldJson } from "../core/worldJson";
import { CONFIG } from "../core/config";
import type { RaceView } from "../systems/dailyRace";
import type { System } from "../core/game";
import { distToFootprint } from "../systems/landmarks";
import type { BuildingJson } from "../world/buildings";
import type { PathJson } from "../world/paths";
import type { RouteView } from "../systems/route";
import { el } from "./dom";
import { isTouchDevice } from "./touch";
import { MapContext } from "./mapContext";
import { strokeRoute } from "./routeDraw";
import { shuttleMarks, wagonMarks, type ShuttleMark } from "./shuttleMarks";
import { SPORT_MARKS } from "./sportMarks";
import { boundsOfChunks, centroid, chunkAvailable, minimapOffset, nearestNamed, playerColor, snapPlace, rrectEdge, stepZoom, worldToMap, type Bounds, type Named, type OtherPlayer, type SnapPlace } from "./mapMath";

type Pt = readonly [number, number];
const U = CONFIG.ui;

/** Open ground with a name but no building: always shown on the full map, nothing to discover. */
const FIELD_LABELS: readonly Named[] = [
  ...REC_FIELD_LABELS.map(({ name, u, w }) => { const [x, z] = gridPoint(6.1, u, w); return { name, x, z }; }),
  { name: "Tennis Courts", x: -398.6, z: -650.5 }, // court centre in shared/fitTennis.ts
];

// The well known buildings, by exact OSM name, with the short name the map uses. They are marked even when zoomed out.
const WELL_KNOWN = new Map<string, string>([
  ["Kirkland Hall", "Kirkland Hall"], ["Jean & Alexander Heard Library", "Heard Library"], ["Sarratt Student Center", "Sarratt"],
  ["Commons Center", "Commons Center"], ["Rand Hall", "Rand Hall"], ["Alumni Hall", "Alumni Hall"], ["Kissam Center", "Kissam Center"],
  ["Memorial Gymnasium", "Memorial Gym"], ["Blair School of Music", "Blair School of Music"], ["Buttrick Hall", "Buttrick Hall"],
  ["Featheringill / Jacobs Hall", "Featheringill Hall"], ["Rothschild College", "Rothschild College"], ["Nicolas S. Zeppos College", "Zeppos College"],
  ["Oliver C. Carmichael College", "Carmichael College"], ["Vanderbilt Recreation and Wellness Center", "Rec Center"],
  ["First Bank Stadium", "First Bank Stadium"],
]);

/** Colors of the full map and the HUD minimap: a dark GTA style. */
export interface MapTheme { land: string; lawn: string; plaza: string; sidewalk: string; roadEdge: string; road: string; building: string; buildingEdge: string; interior: string; interiorEdge: string; text: string; halo: string }
export const NIGHT: MapTheme = { land: "#23262b", lawn: "#2d3b2c", plaza: "#2c2f35", sidewalk: "#33373d", roadEdge: "#55595f", road: "#a4a7ad", building: "#4a4e56", buildingEdge: "#80858e", interior: "rgba(255,255,255,0.6)", interiorEdge: "#ffffff", text: "#f2f2ee", halo: "rgba(14,16,20,0.9)" };

// Playing fields OSM maps as pitches (paved plaza in paths.json) that are really grass or turf: drawn green.
const GREEN_PITCHES = new Set([
  "647890100", "544597211", "544658955", "544658954", "544658952", "544658953", "544597214", // track infield, practice, soccer, recreation fields
  "133565762", "1291882248", // Hawkins Field
  "807424862", "807424863", // University School field
  ...Array.from({ length: 10 }, (_, i) => String(1011040836 + i)), // tennis courts
].map((id) => `way/${id}`));

const TRACK_SHAPE = [[trackOutline(TRACK_WIDTH), "roadEdge"], [trackOutline(0), "lawn"]] as const;

type Box = readonly [number, number, number, number]; // minX, maxX, minZ, maxZ in meters
const boxOf = (pts: readonly Pt[]): Box => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return [x0, x1, z0, z1];
};

// Campus in a warm map palette. `render` draws the vectors at any scale and offset, so the full map stays sharp when zoomed;
// the constructor also draws it once to an offscreen canvas that the minimap reuses every frame.
export class MapData {
  readonly canvas = document.createElement("canvas");
  readonly pxPerM = isTouchDevice() ? U.mapPxPerM * 0.5 : U.mapPxPerM; // quarter pixel area on phones so the bitmap fits mobile canvas limits
  /** Has the player found the building with this OSM name? The game sets it; until then the map shows "?". */
  discovered: (osmName: string) => boolean = () => false;
  label(osmName: string): string { return this.discovered(osmName) ? WELL_KNOWN.get(osmName) ?? osmName : "?"; }
  wellKnown(osmName: string): boolean { return WELL_KNOWN.has(osmName); }
  /** The wider area behind the full map (Centennial Park, downtown), fetched the first time the map opens. Null until then, or if it is missing. */
  context: MapContext | null = null;
  private contextLoad: Promise<MapContext | null> | null = null;
  loadContext(): Promise<MapContext | null> {
    return (this.contextLoad ??= (contextFile ??= MapContext.load()).then((c) => (this.context = c)));
  }
  /** Every named building, for the labels on the full map. */
  get labels(): readonly Named[] { return this.names; }
  readonly fieldLabels = FIELD_LABELS;
  /** The shuttle stops in this district, ringed on both maps. */
  readonly shuttles: readonly ShuttleMark[];
  busStops: ShuttleMark[] = [];
  addBusStops(stops: readonly { x: number; z: number }[]): void {
    const marks: ShuttleMark[] = [];
    for (const { x, z } of stops) {
      if ([...this.shuttles, ...marks].some(m => Math.hypot(m.x - x, m.z - z) < CONFIG.broadway.street.shuttleReach)) continue;
      marks.push({ id: `shuttle:bus:${x},${z}`, name: "Broadway shuttle", x, z });
    }
    this.busStops = marks;
  }
  /** Set when the player can walk past the detailed ground: the chunks that are detailed, so the maps know where to draw the city instead. */
  detailed: ReadonlySet<string> | null = null;
  /** The other districts, which the full map draws too when the city joins them. */
  others: readonly DistrictMap[] = [];
  /** Lower Broadway is detailed along the street only: its map lies over the city's with no land of its own. */
  get overCity(): boolean { return !!this.detailed && downtown(this.bounds.minX + 1); }
  /** Leave the picture clear wherever it has no detail, for the city to show through. */
  private cutOut(chunks: ReadonlySet<string>): void {
    const g = this.canvas.getContext("2d")!, s = this.pxPerM, b = this.bounds, S = CHUNK_SIZE;
    this.detailed = downtown(b.minX + 1) ? new Set() : chunks;
    if (this.overCity) { g.clearRect(0, 0, this.canvas.width, this.canvas.height); this.render(g, s, 0, 0, this.canvas.width, this.canvas.height, { ...NIGHT, land: "transparent" }); return; }
    for (let x = b.minX; x < b.maxX; x += S) for (let z = b.minZ; z < b.maxZ; z += S) { // cleared one by one: a fill in a blend mode took a buffer of over 1 GB on this canvas, and the GPU with it
      if (chunkAvailable(chunks, x + S / 2, z + S / 2)) continue;
      const [px, py] = worldToMap(b, s, x, z + S);
      g.clearRect(px, py, S * s, S * s);
    }
  }
  private readonly names: Named[] = [];
  private readonly footprints: Pt[][] = [];
  /** Every building as a target for the full map reticle, and its bounding box for a quick reject. */
  private readonly snaps: SnapPlace[] = [];
  private readonly pathBoxes: Box[];
  private readonly buildingBoxes: Box[];

  constructor(readonly bounds: Bounds, private readonly buildings: readonly BuildingJson[], private readonly paths: readonly PathJson[], readonly interiors: ReadonlySet<string>) {
    const { minX, maxX, minZ, maxZ } = bounds, s = this.pxPerM;
    this.canvas.width = Math.max(1, Math.round((maxX - minX) * s));
    this.canvas.height = Math.max(1, Math.round((maxZ - minZ) * s));
    this.pathBoxes = paths.map((p) => boxOf(p.points));
    this.buildingBoxes = buildings.map((b) => boxOf(b.footprint));
    this.render(this.canvas.getContext("2d")!, s, 0, 0, this.canvas.width, this.canvas.height);
    for (const b of buildings) {
      this.footprints.push(b.footprint);
      if (b.name) this.names.push({ name: b.name, ...centroid(b.footprint) });
    }
    { const far = downtown(bounds.minX + 1); this.shuttles = [...shuttleMarks(far), ...wagonMarks(far)]; }
    for (const p of [...parkPlaces(), ...cornerPlaces()]) this.names.push({ name: p.name, ...centroid(p.footprint) });
    for (const b of buildings) this.snaps.push({ id: b.id, name: b.name ?? null, ...centroid(b.footprint), landmark: !!b.name && WELL_KNOWN.has(b.name), footprint: b.footprint });
  }

  /** The building the full map reticle at (x, z) locks onto, within maxM meters (landmarks reach farther). Null in the open. */
  snap(x: number, z: number, maxM: number): SnapPlace | null {
    const reach = maxM * U.map.landmarkSnapMul, near: SnapPlace[] = [];
    this.buildingBoxes.forEach((b, i) => { if (x >= b[0] - reach && x <= b[1] + reach && z >= b[2] - reach && z <= b[3] + reach) near.push(this.snaps[i]!); });
    return snapPlace(near, x, z, maxM, U.map.landmarkSnapMul)?.place ?? null;
  }

  /** Draws the part of the map that shows in a w by h view onto `g`. s is pixels per meter; (ox, oy) is the view's top left in map pixels (west edge and north edge of the bounds are 0, 0). `interiorsOnly` leaves the rest to the map underneath. */
  render(g: CanvasRenderingContext2D, s: number, ox: number, oy: number, w: number, h: number, t: MapTheme = NIGHT, interiorsOnly = false): void {
    const bounds = this.bounds, pad = 12 / s; // lines are drawn up to a few pixels wide, so keep shapes just outside the view
    const x0 = bounds.minX + ox / s - pad, x1 = bounds.minX + (ox + w) / s + pad, z1 = bounds.maxZ - oy / s + pad, z0 = bounds.maxZ - (oy + h) / s - pad;
    const seen = (b: Box) => b[1] >= x0 && b[0] <= x1 && b[3] >= z0 && b[2] <= z1;
    g.fillStyle = t.land; g.fillRect(0, 0, w, h);
    const trace = (pts: readonly Pt[], close: boolean) => {
      pts.forEach((p, i) => { const [x, y] = worldToMap(bounds, s, p[0], p[1]); i ? g.lineTo(x - ox, y - oy) : g.moveTo(x - ox, y - oy); });
      if (close) g.closePath();
    };
    g.lineJoin = g.lineCap = "round";
    if (!interiorsOnly) {
      this.paths.forEach((p, i) => { if (p.area && seen(this.pathBoxes[i]!)) { g.fillStyle = p.kind === "lawn" || GREEN_PITCHES.has(p.id) ? t.lawn : t.plaza; g.beginPath(); trace(p.points, true); g.fill(); } });
      const stroke = (kind: string, color: string, grow: number, min: number) => {
        g.strokeStyle = color;
        this.paths.forEach((p, i) => { if (!p.area && p.kind === kind && seen(this.pathBoxes[i]!)) { g.lineWidth = Math.max(min, p.width * s * grow); g.beginPath(); trace(p.points, false); g.stroke(); } });
      };
      // The running track's pill: the lanes, then the infield inside them.
      for (const [pts, color] of TRACK_SHAPE) { g.fillStyle = t[color]; g.beginPath(); trace(pts, true); g.fill(); }
      stroke("sidewalk", t.sidewalk, 1, 0.8);
      stroke("road", t.roadEdge, 1.5, 1.4);
      stroke("road", t.road, 0.9, 0.8);
    }
    let highlighted: boolean | undefined;
    this.buildings.forEach((b, i) => {
      if (!seen(this.buildingBoxes[i]!)) return;
      const inside = this.interiors.has(b.id);
      if (interiorsOnly && !inside) return;
      if (inside !== highlighted) {
        g.fillStyle = inside ? t.interior : t.building;
        g.strokeStyle = inside ? t.interiorEdge : t.buildingEdge;
        g.lineWidth = inside ? 1.6 : 0.8;
        highlighted = inside;
      }
      g.beginPath(); trace(b.footprint, true); g.fill(); g.stroke();
    });
  }

  /** Name of the building at or near (x, z), or null out in the open. */
  nameAt(x: number, z: number): string | null {
    // Deep, irregular Broadway lots can put the next bar's center closer than our own.
    if (downtown(x)) {
      let best: number = U.placeNameM, name: string | null = null;
      for (const b of this.buildings) {
        if (!b.name) continue;
        const d = distToFootprint(x, z, b.footprint);
        if (d === 0) return b.name;
        if (d < best) { best = d; name = b.name; }
      }
      return name;
    }
    return nearestNamed(this.names, x, z, U.placeNameM)?.name ?? null;
  }

  insideBuilding(x: number, z: number): boolean { return this.footprints.some((f) => distToFootprint(x, z, f) === 0); }

  /** (x, z) if it is in the open, else the closest open ground found by searching outward in rings. Null if nothing within 80 m. */
  landing(x: number, z: number, ok: (x: number, z: number) => boolean): { x: number; z: number } | null {
    for (let r = 0; r <= 80; r += r < 8 ? 4 : 8)
      for (let i = 0; i < (r ? 16 : 1); i++) {
        const a = (i / 16) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (ok(px, pz) && !this.insideBuilding(px, pz)) return { x: px, z: pz };
      }
    return null;
  }

  /** One map per district: campus, then Lower Broadway. Each covers its own ground, so neither shows the empty miles between them. */
  static async load(available: ReadonlySet<string>, open: ReadonlySet<string>, interiors: ReadonlySet<string>): Promise<DistrictMap[] | null> {
    try {
      if (available.size === 0) return null;
      const [b, p] = await Promise.all([worldJson<BuildingJson[]>("buildings.json"), worldJson<PathJson[]>("paths.json")]);
      const maps = [false, true].flatMap((far): DistrictMap[] => {
        const chunks = new Set([...available].filter((k) => downtown((Number(k.split(",")[0]) + 0.5) * CHUNK_SIZE) === far));
        if (!chunks.size) return [];
        const data = new MapData(boundsOfChunks(chunks), b.filter((q) => downtown(q.footprint[0]![0]) === far), p.filter((q) => downtown(q.points[0]![0]) === far), interiors);
        if (open.size > available.size) data.cutOut(chunks);
        return [{ far, available: chunks, open, data }];
      });
      if (open.size > available.size) for (const m of maps) m.data.others = maps.filter((o) => o !== m);
      return maps;
    } catch { return null; }
  }
}

let contextFile: Promise<MapContext | null> | null = null; // one for both districts

/** available: the chunks drawn in detail. open: everywhere the player can go. */
export interface DistrictMap { far: boolean; available: ReadonlySet<string>; open: ReadonlySet<string>; data: MapData }

/** yaw: which way the player faces. camYaw: which way the camera looks, which turns the heading-up minimap. */
export interface MapPose { x: number; z: number; yaw: number; camYaw: number }

const WAYPOINT_COLOR = "#ffc933";
const ZOOM_KEY = "minimapZoom";
const MZ = U.minimapZoom;

/** The minimap zoom the player last chose, kept for the browser session (tab) so a reload does not reset it. */
function loadZoom(): number {
  try { const v = Number(sessionStorage.getItem(ZOOM_KEY)); if (Number.isFinite(v) && v > 0) return Math.min(MZ.max, Math.max(MZ.min, v)); } catch { /* storage blocked: start at the default */ }
  return 1;
}

// Rounded square HUD minimap with a place label. Heading up. = and - zoom it (see systems/minimapZoom.ts).
/** The quest on the maps: null target when there is nothing to do. */
export interface QuestMark { target: { x: number; z: number; name: string } | null; route: RouteView | null }

export class Minimap implements System {
  readonly runWhenPaused = true;
  readonly box: HTMLElement;
  private readonly frame: HTMLElement;
  private readonly cv = el("canvas", "u-mini");
  private readonly title = el("div", "u-mini-name");
  private readonly sub = el("div", "u-mini-sub", "Central Campus");
  private readonly north: HTMLElement;
  private readonly shape: Path2D;
  private readonly inset: number; // half size of the shape as a fraction of the canvas half size, leaving room for the border
  private data: MapData | null = null;
  private zoomLevel = loadZoom();
  private readonly dpr = Math.min(2, window.devicePixelRatio || 1);
  private readonly touch = isTouchDevice();
  /** Today's race, in green: its path while running, and the rings to head for. */
  race: () => { view: RaceView | null; route: RouteView | null } = () => ({ view: null, route: null });
  /** Where the quest you are on goes next, and the way there. */
  quest: () => QuestMark = () => ({ target: null, route: null });
  private lastDrawAt = -Infinity;
  private lastKey = "";
  /** Other players in the room, drawn as coloured dots; past the rim they sit on it, pointing the way. */
  others: () => readonly OtherPlayer[] = () => [];
  /** The active waypoint, drawn as an amber diamond (on the rim when it is out of range). */
  waypoint: () => { x: number; z: number } | null = () => null;
  /** The golden route line to the waypoint, clipped to the minimap shape. */
  route: () => RouteView | null = () => null;

  constructor(parent: HTMLElement, private pose: () => MapPose) {
    this.box = el("div", "u-mini-box", "", parent);
    const px = Math.round(U.minimapPx * U.minimapScale), dpr = this.dpr;
    this.box.style.setProperty("--mini", `${px}px`);
    this.cv.width = this.cv.height = Math.round(px * dpr);
    this.frame = el("div", "u-mini-frame", "", this.box);
    this.north = el("span", "u-mini-n", "N", this.frame);
    this.frame.prepend(this.cv);
    this.box.append(this.title, this.sub);
    const W = this.cv.width, R = W / 2;
    this.inset = 1 - (W * 0.03) / R; // the border is 3% of the width; keep the whole stroke on the canvas
    this.shape = new Path2D();
    const half = R * this.inset;
    this.shape.roundRect(R - half, R - half, half * 2, half * 2, half * U.minimapCorner);
  }

  setData(d: MapData | null): void { this.data = d; this.lastKey = ""; } // drawn again even if the player stands still

  /** Current zoom: 1 shows the base view radius, 2 shows half of it. */
  get zoom(): number { return this.zoomLevel; }

  /** Zoom in (+1) or out (-1) one step, within the limits. */
  zoomBy(dir: 1 | -1): void {
    this.zoomLevel = stepZoom(this.zoomLevel, dir, MZ.step, MZ.min, MZ.max);
    try { sessionStorage.setItem(ZOOM_KEY, String(this.zoomLevel)); } catch { /* storage blocked: the zoom just is not remembered */ }
  }

  update(): void {
    const d = this.data;
    if (!d) return;
    const now = performance.now();
    if (this.touch && now - this.lastDrawAt < U.minimapMobileSec * 1000) return;
    const p = this.pose();
    const wp = this.waypoint(), rt = this.route(), others = this.others(), race = this.race(), quest = this.quest();
    const goals = race.view ? (race.view.active ? [race.view.active.to] : race.view.races.filter((r) => !r.done).map((r) => r.from)) : [];
    let otherKey = "";
    for (const o of others) otherKey += `${o.id}:${Math.round(o.x)},${Math.round(o.z)}${o.tag ? "!" : ""};`;
    const key = `${Math.round(p.x * 2)},${Math.round(p.z * 2)},${Math.round(p.yaw * 50)},${Math.round(p.camYaw * 50)},${this.zoomLevel},${wp ? `${Math.round(wp.x)},${Math.round(wp.z)}` : ""},${rt ? rt.pts.length : 0},${goals.map((m) => Math.round(m.x)).join()},${race.route ? race.route.pts.length : 0},${quest.target ? `${Math.round(quest.target.x)},${Math.round(quest.target.z)}` : ""},${quest.route ? quest.route.pts.length : 0},${otherKey}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.lastDrawAt = now;
    const g = this.cv.getContext("2d")!, W = this.cv.width, R = W / 2, Rs = R * this.inset, corner = U.minimapCorner;
    const radiusM = (U.minimapRadiusM * U.minimapScale) / this.zoomLevel; // meters from the center to the middle of an edge
    const rot = -p.camYaw, z = Rs / radiusM, k = z / d.pxPerM;
    const [mx, my] = worldToMap(d.bounds, d.pxPerM, p.x, p.z);
    g.clearRect(0, 0, W, W);
    g.save();
    g.clip(this.shape);
    g.fillStyle = NIGHT.land; g.fillRect(0, 0, W, W);
    g.translate(R, R); g.rotate(rot); g.scale(k, k);
    const half = Math.ceil(R / k) * Math.SQRT2, m = half / d.pxPerM; // the corners of the turned view
    if (d.detailed && [-m, 0, m].some((dx) => [-m, 0, m].some((dz) => !chunkAvailable(d.detailed!, p.x + dx, p.z + dz)))) {
      if (!d.context) void d.loadContext().then(() => { this.lastKey = ""; });
      g.save(); g.translate(-half, -half);
      d.context?.render(g, (x, zz) => { const [a, b] = worldToMap(d.bounds, d.pxPerM, x, zz); return [a - mx + half, b - my + half]; }, d.pxPerM, half * 2, half * 2, NIGHT);
      g.restore();
    }
    g.drawImage(d.canvas, -mx, -my);
    if (rt) strokeRoute(g, rt.pts, (x, zz) => { const [a, b] = worldToMap(d.bounds, d.pxPerM, x, zz); return [a - mx, b - my]; }, (U.route.miniPx * this.dpr) / k, (U.route.outlinePx * this.dpr) / k, U.route.color, U.route.outline);
    if (quest.route) strokeRoute(g, quest.route.pts, (x, zz) => { const [a, b] = worldToMap(d.bounds, d.pxPerM, x, zz); return [a - mx, b - my]; }, (U.route.miniPx * this.dpr) / k, (U.route.outlinePx * this.dpr) / k, CONFIG.quest.color, U.route.outline);
    if (race.route) strokeRoute(g, race.route.pts, (x, zz) => { const [a, b] = worldToMap(d.bounds, d.pxPerM, x, zz); return [a - mx, b - my]; }, (U.route.miniPx * this.dpr) / k, (U.route.outlinePx * this.dpr) / k, CONFIG.race.color, U.route.outline);
    g.restore();
    const mark = (dx: number, dz: number, draw: (r: number) => void, size: number) => {
      const m = minimapOffset(dx, dz, rot, radiusM, corner), r = W * (m.far ? size * 0.75 : size), at = Rs - r - W * 0.01;
      g.save(); g.translate(R + m.x * at, R + m.y * at); draw(r); g.restore();
    };
    for (const o of others) {
      mark(o.x - p.x, o.z - p.z, (r) => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = o.tag ? CONFIG.tag.color : playerColor(o.id); g.fill(); g.lineWidth = W * 0.012; g.strokeStyle = "#fff"; g.stroke();
        if (o.tag) { g.beginPath(); g.arc(0, 0, r * 1.6, 0, Math.PI * 2); g.strokeStyle = CONFIG.tag.color; g.stroke(); }
      }, o.tag ? 0.05 : 0.04);
    }
    if (wp) {
      mark(wp.x - p.x, wp.z - p.z, (r) => {
        g.beginPath(); g.moveTo(0, -r * 1.25); g.lineTo(r, 0); g.lineTo(0, r * 1.25); g.lineTo(-r, 0); g.closePath();
        g.fillStyle = WAYPOINT_COLOR; g.fill(); g.lineWidth = W * 0.014; g.strokeStyle = "#111"; g.stroke();
      }, 0.05);
    }
    const ring = (x: number, z: number, color: string, edge = false): void => mark(x - p.x, z - p.z, (r) => {
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2);
      if (edge) { g.lineWidth = W * 0.028; g.strokeStyle = "#111"; g.stroke(); } // a dark edge, for a color close to the land's
      g.lineWidth = W * 0.014; g.strokeStyle = color; g.stroke();
    }, 0.035);
    for (const m of d.busStops) if (Math.hypot(m.x - p.x, m.z - p.z) < radiusM) ring(m.x, m.z, U.shuttleColor, true);
    for (const m of d.shuttles) if (Math.hypot(m.x - p.x, m.z - p.z) < radiusM) ring(m.x, m.z, U.shuttleColor, true);
    for (const m of SPORT_MARKS) if (Math.hypot(m.x - p.x, m.z - p.z) < radiusM) ring(m.x, m.z, m.color); // only nearby ones: none are pinned to the edge
    for (const goal of goals) ring(goal.x, goal.z, CONFIG.race.color);
    if (quest.target) mark(quest.target.x - p.x, quest.target.z - p.z, (r) => { g.lineWidth = W * 0.014; g.strokeStyle = CONFIG.quest.color; g.strokeRect(-r, -r, r * 2, r * 2); }, 0.035); // a square, apart from the race and sport rings
    // Player arrow: always at the center, pointing up in heading-up mode.
    g.save(); g.translate(R, R); g.rotate(p.yaw - p.camYaw); // the map turns with the camera, so the arrow shows how far you face from it
    g.fillStyle = "#fff"; g.strokeStyle = "#111"; g.lineWidth = W * 0.012;
    g.beginPath(); g.moveTo(0, -W * 0.06); g.lineTo(W * 0.04, W * 0.045); g.lineTo(0, W * 0.025); g.lineTo(-W * 0.04, W * 0.045); g.closePath(); g.fill(); g.stroke();
    g.restore();
    g.lineWidth = W * 0.03; g.strokeStyle = "rgba(255,255,255,.55)"; g.stroke(this.shape);
    // The N rides the border where north points.
    const e = rrectEdge(Math.sin(rot), -Math.cos(rot), corner);
    this.north.style.left = `${50 + e.x * this.inset * 50}%`; this.north.style.top = `${50 + e.y * this.inset * 50}%`;
    const near = d.nameAt(p.x, p.z), away = !!d.detailed && !chunkAvailable(d.detailed, p.x, p.z), far = downtown(d.bounds.minX + 1), name = (near ? d.label(near) : away || far ? "Nashville" : "Campus").toUpperCase(), area = far ? "Lower Broadway" : away ? "Past campus" : "Central Campus";
    if (this.sub.textContent !== area) this.sub.textContent = area;
    if (this.title.textContent !== name) this.title.textContent = name;
  }
}

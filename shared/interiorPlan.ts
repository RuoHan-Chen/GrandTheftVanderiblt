// A building interior as data, and the pure geometry that the renderer, the checks and the plan preview all read.
// A plan is written in pixels of the floor plan screenshot; layoutInterior turns it into (u, w) grid meters.
// Guide: .claude/skills/interior-fit/format.md
import type { ArenaSpec } from "./arena";
import { snapWalls, type WallLine } from "./snapWalls";

/** A side of the floor plan screenshot. */
export type Side = "top" | "right" | "bottom" | "left";
/** A building grid direction: +u is grid north, +w grid east. */
export type Facing = "+u" | "+w" | "-u" | "-w";
export type Uw = [number, number];
export interface UwRect { u: [number, number]; w: [number, number] }
/** [x0, x1, y0, y1] in plan pixels. */
export type PlanRect = readonly [number, number, number, number];
export type PlanPoint = readonly [number, number];
/** A plan point and a height in meters. */
export type PlanPoint3 = readonly [number, number, number];
type Color = readonly [number, number, number, number];

/** Ties plan pixels to the grid: pixel `px` is grid point `uw`, and the top of the screenshot faces `top`. */
export interface PlanFrame { px: PlanPoint; uw: readonly [number, number]; pxPerM: number; top: Facing }

export interface PlanOpening {
  /** "shut" is a closed door to a room nobody enters. */
  kind: "door" | "open" | "fullGlass" | "window" | "exteriorWindow" | "exit" | "shut";
  /** Use the wall glazing for an exit leaf and its transom. */
  glazed?: boolean;
  /** Start and end along the wall, in pixels. */
  a: number;
  b: number;
  name?: string;
  /** Doors only: height of the header over the gap, meters, for tall or cased openings. */
  head?: number;
  /** Exits only: meters the floor just inside stands above its storey, for a vestibule up a few steps. */
  rise?: number;
  /** Exits only: the side that is outdoors, needed when there is floor on both sides. */
  out?: Side;
}

/** dir "x" runs left to right at pixel row `at`; "y" runs top to bottom at pixel column `at`. `t` is thickness in pixels. */
export type PlanWall = WallLine & {
  openings?: readonly PlanOpening[];
  style?: "half" | "glass" | "rail";
  /** Meters, for a divider that stops short of the ceiling. */
  height?: number;
};

export interface PlanRoom { name: string; at: PlanPoint }

/** Architectural trim and furniture. Rectangles use plan pixels, heights use meters. */
export interface PlanFixture {
  rect: PlanRect;
  y: number;
  h: number;
  color: Color;
  /** The fixture top is a seat facing this side, with feet on the given rise. */
  seat?: { faces: Side; rise: number; table?: { ahead: number; top: number } }; // table: how far in front its desk is, and its top above the rise, in meters
  /** A solid sloping surface rising from y to y+h on this side. */
  uphill?: Side;
  /** Platforms collide but form part of a walkable route between slopes. "glass" is a clear pane that collides. */
  surface?: "solid" | "platform" | "exteriorWindow" | "glass" | "glow" | "detail";
}

/** Convex floor outlines, furniture and sloping rails. Points use the floor plan frame. */
export interface PlanPrism {
  points: readonly PlanPoint[];
  y: number;
  h: number;
  color: Color;
  solid?: boolean;
  /** A clear pane that collides. */
  glass?: boolean;
  /** A polygon slab that reaches the floor datum and continues the walkable surface. */
  walkable?: boolean;
}
export interface GuardFinish {
  cap: Color;
  post: Color;
  band: Color;
  /** Deep fascia under a level run. */
  apron?: Color;
  /** Handrail width in meters, for a rail slimmer than the default. */
  grip?: number;
}
/** A straight member between two points, for braces and leaning trim. Ends are [x, y, meters above the floor]. */
export interface PlanBeam {
  from: PlanPoint3;
  to: PlanPoint3;
  /** Meters: across the beam, then in its upright plane. */
  size: readonly [number, number];
  color: Color;
  /** A clear pane, such as sloped roof glazing. */
  glass?: boolean;
  /** Shines like a lamp: neon tubes. */
  glow?: boolean;
}
/** A round pipe, duct, cup or lamp shade between two points. Radii in meters. It does not collide. */
export interface PlanTube {
  from: PlanPoint3;
  to: PlanPoint3;
  radius: number;
  /** At `to`, for a taper. */
  endRadius?: number;
  color: Color;
  glow?: boolean;
}
/** Unlit scenery outside clear glass, drawn as one mesh that goes dark at night. Uses the plan's frame and ground floor. */
export interface PlanBackdrop {
  boxes: readonly { rect: PlanRect; y: number; h: number; color: Color }[];
  prisms?: readonly { points: readonly PlanPoint[]; y: number; h: number; color: Color }[];
  beams?: readonly PlanBeam[];
  /** Painted light: [right, down, up] on the plan toward the sun, and how bright a face turned away from it is. */
  sun: PlanPoint3;
  shade: number;
}
export interface PlanGuard extends GuardFinish {
  points: readonly PlanPoint[];
  y: number;
  /** Lowers the band, to line up with a stringer that leaves the stone showing. */
  drop?: number;
}
export interface PlanFloor {
  prisms?: readonly PlanPrism[];
  beams?: readonly PlanBeam[];
  tubes?: readonly PlanTube[];
  guards?: readonly PlanGuard[];
  /** Omit automatic ceilings here. Upper galleries still need their own slab outlines. */
  openAbove?: readonly PlanRect[];
  /** Ceiling spans over voids where the top storey has no floor. */
  canopy?: readonly PlanRect[];
  fixtures?: readonly PlanFixture[];
  /** "1" to "9" or "B": the key that picks it in the elevator menu. */
  id: string;
  /** Height of this floor above the ground floor, meters. One floor must be 0. */
  y: number;
  /** Only when this floor's screenshot is cropped or scaled differently from the plan's frame. */
  frame?: PlanFrame;
  slabs: readonly PlanRect[];
  walls: readonly PlanWall[];
  /** A point inside every room: the checks walk to each one. */
  rooms?: readonly PlanRoom[];
  /** A third number hangs the lamp that many meters above the floor, for ceilings below the structure. */
  lights?: readonly (PlanPoint | PlanPoint3)[];
  /** The fixtures already draw the lamps, so the lights stay unseen. */
  hideLamps?: boolean;
}

type Edge<T> = readonly [T, T];
/** A flight bounded by two tread edges, ordered consistently from one side to the other.
 * Landings connect skewed flights. The route crosses the landing via its supplied waypoints. */
export interface StairRun<T> {
  start: Edge<T>;
  end: Edge<T>;
  steps: number;
  landing?: { outline: readonly T[]; via: readonly T[] };
}

/** A covering on treads, risers and landings that leaves the ends of each step showing.
 * `inset` is a fraction of the flight width on each side, `thickness` is meters. */
export interface StairRunner { color: Color; riser: Color; inset: number; thickness: number }

export type PlanStair = {
  from: string;
  to: string;
  /** The stair well, in the pixels of the `from` floor. */
  rect: PlanRect;
} & ({
  shape: "turning";
  openSteel: GuardFinish;
  runner?: StairRunner;
  /** Meters of stone step showing above the stringer. */
  cheek?: number;
  runs: readonly StairRun<PlanPoint>[];
} | {
  /** Which way you face while climbing the first flight. */
  up: Side;
  shape: "straight" | "switchback";
  openSteel?: GuardFinish;
  /** Switchbacks: the lane of the first flight, seen while facing `up`. Default left. */
  firstLane?: "left" | "right";
});

export interface PlanElevator {
  car: string;
  /** Centre of the doors, on a wall line, in the pixels of the first floor listed. */
  at: PlanPoint;
  /** The side you stand on to call it. */
  faces: Side;
  /** Door width, meters. */
  width?: number;
  floors: readonly string[];
}

export interface InteriorPlan {
  networkRoom?: string;
  /** Still being built: the enter prompt says so. */
  inProgress?: true;
  /** Fitted door names that enter this interior. Omit to allow every entrance. */
  entranceNames?: readonly string[];
  /** Short name: mesh names, preview files and data/reference/<slug>/. */
  slug: string;
  buildingId: string;
  /** Meters inside a door you appear, where the usual step would put you through a wall. */
  spawnStep?: number;
  /** Its LANDMARKS name, so the checks can match exits to its outside doors. */
  landmark?: string;
  grid: number;
  backdrop?: PlanBackdrop;
  /** World height of the ground floor, clear of the city and of other interiors (100 m apart). */
  elevation: number;
  /** Floor to ceiling slab height of the top floor, meters. Lower floors use the next floor's y. */
  storey: number;
  frame: PlanFrame;
  floors: readonly PlanFloor[];
  stairs?: readonly PlanStair[];
  elevators?: readonly PlanElevator[];
  /** Raked stands round a court, joined to the floors by its back doors and tunnels. */
  arena?: ArenaSpec;
  finish?: Partial<Record<"floor" | "ceiling" | "wall" | "door" | "stair" | "rail", Color>>;
  lightColor?: readonly [number, number, number];
  /** Reach of each ceiling light, meters, for halls longer than usual. */
  lightRange?: number;
  /** Tint and opacity of see-through panes. Default: the blue glass of CONFIG.planInterior. */
  glass?: { tint: readonly [number, number, number]; alpha: number };
}

/** Sizes shared by every plan interior (CONFIG.planInterior and CONFIG.elevator). */
export interface InteriorDims {
  snapPx: number;
  doorHeight: number;
  windowSill: number;
  windowHead: number;
  halfWall: number;
  rail: number;
  railThickness: number;
  landing: number;
  elevatorWidth: number;
  elevatorHeight: number;
  elevatorDepth: number;
  elevatorMargin: number;
}

export interface Piece extends UwRect {
  fullHeightGlass?: boolean;
  color?: Color;
  kind: "wall" | "sill" | "exteriorWindow" | "glass" | "door" | "rail";
  /** Above the floor it belongs to. */
  y: number;
  h: number;
}

export interface LayoutFloor {
  id: string;
  y: number;
  height: number;
  frame: PlanFrame;
  slabs: UwRect[];
  slabPolygons: Uw[][];
  openAbove: UwRect[];
  canopy: UwRect[];
  trim: (PlanFixture & UwRect)[];
  pieces: Piece[];
  rooms: { name: string; at: Uw }[];
  /** Middles of the doorways, open gaps and exits. */
  doors: Uw[];
  /** Named door gaps get movable leaves. Unnamed gaps remain open. */
  hinged: { name: string; centre: Uw; axis: "u" | "w"; width: number; height: number }[];
  /** Lamps, with a height above the floor where one is given. */
  lights: { at: Uw; height?: number }[];
}

export interface LayoutFlight { axis: "u" | "w"; a0: number; y0: number; a1: number; y1: number; across: [number, number] }

export interface LayoutStair {
  /** Indices into floors. */
  from: number;
  to: number;
  shape: PlanStair["shape"];
  openSteel?: GuardFinish;
  runner?: StairRunner;
  cheek?: number;
  well: UwRect;
  flights: LayoutFlight[];
  runs?: (StairRun<Uw> & { y0: number; y1: number })[];
  landing?: { rect: UwRect; y: number };
  /** Nothing comes up from below, so the space under the first flight is shut off. */
  closed: boolean;
  /** Walking route from the lower floor to the upper one. */
  path: Uw[];
}

export interface LayoutExit { floor: number; name: string; at: Uw; inward: Uw; width: number; /** Half the wall thickness. */ face: number; /** Floor height inside the door above its storey. */ rise: number }
export interface LayoutElevator { car: string; at: Uw; out: Uw; width: number; floors: number[]; shaft: UwRect }

export interface InteriorLayout {
  floors: LayoutFloor[];
  stairs: LayoutStair[];
  elevators: LayoutElevator[];
  exits: LayoutExit[];
  /** Mistakes in the data found while laying it out. */
  problems: string[];
}

const FACINGS: readonly Facing[] = ["+u", "+w", "-u", "-w"]; // clockwise
const VECTORS: Record<Facing, Uw> = { "+u": [1, 0], "+w": [0, 1], "-u": [-1, 0], "-w": [0, -1] };
const SIDES: readonly Side[] = ["top", "right", "bottom", "left"];
/** Walls stop this far under the floor above, so their tops never flicker through it. */
const UNDER_FLOOR = 0.005;
/** How far before and after a stair the walking route starts and ends. */
const STAIR_STEP_OFF = 0.4;

const rightOf = ([du, dw]: Uw): Uw => [0 - dw, du];
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

/** The grid direction a side of the screenshot faces. */
export const dirOf = (frame: PlanFrame, side: Side): Uw => VECTORS[FACINGS[(FACINGS.indexOf(frame.top) + SIDES.indexOf(side)) % 4]!];

export function toUw(frame: PlanFrame, [x, y]: PlanPoint): Uw {
  const up = VECTORS[frame.top], right = rightOf(up);
  const dx = (x - frame.px[0]) / frame.pxPerM, dy = (frame.px[1] - y) / frame.pxPerM;
  return [frame.uw[0] + up[0] * dy + right[0] * dx, frame.uw[1] + up[1] * dy + right[1] * dx];
}

export function toPlanPx(frame: PlanFrame, [u, w]: Uw): [number, number] {
  const up = VECTORS[frame.top], right = rightOf(up);
  const du = u - frame.uw[0], dw = w - frame.uw[1];
  return [frame.px[0] + (du * right[0] + dw * right[1]) * frame.pxPerM, frame.px[1] - (du * up[0] + dw * up[1]) * frame.pxPerM];
}

export function rectUw(frame: PlanFrame, [x0, x1, y0, y1]: PlanRect): UwRect {
  const a = toUw(frame, [x0, y0]), b = toUw(frame, [x1, y1]);
  return { u: span(a[0], b[0]), w: span(a[1], b[1]) };
}

export const inRect = (r: UwRect, [u, w]: Uw, pad = 0): boolean => u > r.u[0] - pad && u < r.u[1] + pad && w > r.w[0] - pad && w < r.w[1] + pad;
const overlaps = (a: UwRect, b: UwRect): boolean => a.u[0] < b.u[1] - 0.05 && b.u[0] < a.u[1] - 0.05 && a.w[0] < b.w[1] - 0.05 && b.w[0] < a.w[1] - 0.05;

/** A rect from a span along one grid axis and a span across it. */
const axisRect = (axis: "u" | "w", along: [number, number], across: [number, number]): UwRect => (axis === "u" ? { u: along, w: across } : { u: across, w: along });

interface Lift { at: Uw; out: Uw; width: number; label: string; found: boolean }

/** Cuts one wall into its solid pieces and records its exits. */
function wallPieces(wall: PlanWall & { meetFrom?: number; meetTo?: number }, floor: LayoutFloor, index: number, lifts: Lift[], dims: InteriorDims, exits: LayoutExit[], problems: string[]): void {
  const { frame } = floor, scale = frame.pxPerM;
  const point = (p: number): Uw => toUw(frame, wall.dir === "x" ? [p, wall.at] : [wall.at, p]);
  const start = point(wall.from), end = point(wall.to);
  const axis: "u" | "w" = Math.abs(end[0] - start[0]) > Math.abs(end[1] - start[1]) ? "u" : "w";
  const i = axis === "u" ? 0 : 1;
  const at = start[1 - i]!, thick = wall.t / scale;
  const [lo, hi] = span(start[i]!, end[i]!);
  // Ends that meet a crossing wall reach almost to its far face: corners close without two faces flickering.
  const grow = [wall.meetFrom, wall.meetTo].map((meet) => (meet ? meet / 2 / scale - UNDER_FLOOR : 0));
  const ends: [number, number] = start[i]! <= end[i]! ? [lo - grow[0]!, hi + grow[1]!] : [lo - grow[1]!, hi + grow[0]!];
  const top = Math.min(wall.height ?? Infinity, floor.height - UNDER_FLOOR);
  const put = (a: number, b: number, y: number, h: number, kind: Piece["kind"], depth = thick, fullHeightGlass = false): void => {
    if (b - a > 0.02 && h > 0.02) floor.pieces.push({ ...axisRect(axis, [a, b], [at - depth / 2, at + depth / 2]), y, h, kind, fullHeightGlass });
  };
  const full = wall.style === "half" ? dims.halfWall : wall.style === "rail" ? dims.rail : top;
  const kind: Piece["kind"] = wall.style === "rail" ? "rail" : wall.style === "glass" ? "glass" : "wall";
  const low = wall.style === "half" || wall.style === "rail"; // nothing above an opening in these

  const openings: { a: number; b: number; kind: PlanOpening["kind"] | "lift"; name?: string; head?: number; out?: Side; glazed?: boolean; rise?: number }[] = (wall.openings ?? []).map((o) => {
    const [a, b] = span(point(o.a)[i]!, point(o.b)[i]!);
    if (a < lo - 0.1 || b > hi + 0.1) problems.push(`floor ${floor.id}: a ${o.kind} at pixels ${o.a} to ${o.b} is off the end of its wall`);
    return { a, b, kind: o.kind, name: o.name, head: o.head, out: o.out, glazed: o.glazed, rise: o.rise };
  });
  for (const lift of lifts) {
    const along = lift.at[i]!;
    if (lift.out[i] !== 0 || Math.abs(lift.at[1 - i]! - at) > dims.snapPx / scale || along < lo || along > hi) continue;
    lift.found = true;
    openings.push({ a: along - lift.width / 2, b: along + lift.width / 2, kind: "lift", name: lift.label });
  }
  openings.sort((p, q) => p.a - q.a);

  let from = ends[0];
  for (const [n, o] of openings.entries()) {
    if (n && o.a < openings[n - 1]!.b - 0.02) problems.push(`floor ${floor.id}: two openings overlap at ${axis} ${o.a.toFixed(1)} m`);
    put(from, o.a, 0, full, kind);
    from = Math.max(from, o.b);
    if (o.kind === "door" || o.kind === "open" || o.kind === "exit") floor.doors.push(axis === "u" ? [(o.a + o.b) / 2, at] : [at, (o.a + o.b) / 2]);
    if (low || o.kind === "open") continue;
    if (o.kind === "fullGlass") {
      put(o.a, o.b, 0, top, "glass", thick / 4, true);
      continue;
    }
    if (o.kind === "window" || o.kind === "exteriorWindow") {
      put(o.a, o.b, 0, dims.windowSill, "sill");
      put(o.a, o.b, dims.windowSill, dims.windowHead - dims.windowSill, o.kind === "window" ? "glass" : o.kind, thick / 4);
      put(o.a, o.b, dims.windowHead, top - dims.windowHead, "wall");
      continue;
    }
    const head = o.kind === "lift" ? dims.elevatorHeight : o.kind === "door" ? o.head ?? dims.doorHeight : dims.doorHeight;
    if (o.kind === "door" && o.name) {
      floor.hinged.push({ name: o.name, centre: floor.doors[floor.doors.length - 1]!, axis, width: o.b - o.a, height: head });
    }
    if (o.kind === "exit" && o.glazed) put(o.a, o.b, 0, top, "glass", thick / 4, true);
    else put(o.a, o.b, head, top - head, "wall");
    if (o.kind === "shut") put(o.a, o.b, 0, dims.doorHeight, "door", thick / 3);
    if (o.kind !== "exit") continue;
    if (!o.glazed) put(o.a, o.b, 0, dims.doorHeight, "door", thick / 3);

    const name = o.name ?? "Exit";
    const mid: Uw = axis === "u" ? [(o.a + o.b) / 2, at] : [at, (o.a + o.b) / 2];
    const normal: Uw = axis === "u" ? [0, 1] : [1, 0];
    const side = (s: number): boolean => floor.slabs.some((r) => inRect(r, [mid[0] + normal[0] * s, mid[1] + normal[1] * s]));
    const step = thick / 2 + 0.5;
    let inward: Uw | undefined;
    if (o.out) {
      const out = dirOf(frame, o.out);
      if (out[i] !== 0) problems.push(`floor ${floor.id}: exit "${name}" faces along its own wall`);
      inward = [0 - out[0], 0 - out[1]];
    } else if (side(step) !== side(-step)) {
      inward = side(step) ? normal : [0 - normal[0], 0 - normal[1]];
    } else problems.push(`floor ${floor.id}: cannot tell which side of exit "${name}" is outdoors, set out`);
    if (inward) exits.push({ floor: index, name, at: mid, inward, width: o.b - o.a, face: thick / 2, rise: o.rise ?? 0 });
  }
  put(from, ends[1], 0, full, kind);
}

function layoutStair(stair: PlanStair, floors: LayoutFloor[], from: number, to: number, dims: InteriorDims): LayoutStair {
  const low = floors[from]!, high = floors[to]!;
  const well = rectUw(low.frame, stair.rect);
  if (stair.shape === "turning") {
    const total = stair.runs.reduce((sum, run) => sum + run.steps, 0);
    const at = (p: PlanPoint) => toUw(low.frame, p);
    const edge = ([a, b]: Edge<PlanPoint>): Edge<Uw> => [at(a), at(b)];
    const middle = ([[u, w], [v, z]]: Edge<Uw>): Uw => [(u + v) / 2, (w + z) / 2];
    const path: Uw[] = [];
    let y = low.y;
    const runs = stair.runs.map((r, i) => {
      const start = edge(r.start), end = edge(r.end), y0 = y;
      y += (high.y - low.y) * r.steps / total;
      const a = middle(start), b = middle(end);
      const du = b[0] - a[0], dw = b[1] - a[1], t = STAIR_STEP_OFF / Math.hypot(du, dw);
      if (!i) path.push([a[0] - du*t, a[1] - dw*t]);
      path.push(a, b);
      const landing = r.landing && { outline: r.landing.outline.map(at), via: r.landing.via.map(at) };
      if (landing) path.push(...landing.via);
      if (i === stair.runs.length - 1) path.push([b[0] + du*t, b[1] + dw*t]);
      return { start, end, steps: r.steps, y0, y1: y, landing };
    });
    return { from, to, shape: stair.shape, openSteel: stair.openSteel, runner: stair.runner, cheek: stair.cheek, well, closed: false, path, flights: [], runs };
  }
  const up = dirOf(low.frame, stair.up);
  const axis: "u" | "w" = up[0] !== 0 ? "u" : "w";
  const i = axis === "u" ? 0 : 1, sign = up[i]!;
  const along = well[axis], across = well[axis === "u" ? "w" : "u"];
  const entry = sign > 0 ? along[0] : along[1], end = sign > 0 ? along[1] : along[0];
  const length = along[1] - along[0], width = across[1] - across[0];
  const middle = (across[0] + across[1]) / 2;
  const point = (a: number, c: number): Uw => (axis === "u" ? [a, c] : [c, a]);
  const before = entry - sign * STAIR_STEP_OFF;
  const base = { from, to, shape: stair.shape, openSteel: stair.openSteel, well, closed: false };
  if (stair.shape === "straight") {
    return {
      ...base,
      flights: [{ axis, a0: entry, y0: low.y, a1: end, y1: high.y, across }],
      path: [point(before, middle), point(entry, middle), point(end, middle), point(end + sign * STAIR_STEP_OFF, middle)],
    };
  }
  const depth = Math.min(dims.landing, width / 2, length * 0.4);
  const turn = end - sign * depth, half = (low.y + high.y) / 2;
  // +1 when the right hand side of someone climbing is the larger coordinate across.
  const rightSign = rightOf(up)[1 - i]!;
  const firstUpper = (stair.firstLane === "right") === (rightSign > 0);
  const lower: [number, number] = [across[0], middle], upper: [number, number] = [middle, across[1]];
  const first = firstUpper ? upper : lower, second = firstUpper ? lower : upper;
  const c1 = (first[0] + first[1]) / 2, c2 = (second[0] + second[1]) / 2;
  const far = end - (sign * depth) / 2;
  return {
    ...base,
    flights: [
      { axis, a0: entry, y0: low.y, a1: turn, y1: half, across: first },
      { axis, a0: turn, y0: half, a1: entry, y1: high.y, across: second },
    ],
    landing: { rect: axisRect(axis, span(turn, end), across), y: half },
    path: [point(before, c1), point(entry, c1), point(far, c1), point(far, c2), point(entry, c2), point(before, c2)],
  };
}

/** How far into a switchback the wall between its flights starts. */
const WALL_START = 0.2;

/** Rails around the hole a stair leaves in the floor it arrives at, and the walls under it. */
function stairPieces(s: LayoutStair, floors: LayoutFloor[], all: readonly LayoutStair[], dims: InteriorDims): void {
  const low = floors[s.from]!, high = floors[s.to]!;
  const flight = s.flights[0]!, axis = flight.axis, other = axis === "u" ? "w" : "u";
  const along = s.well[axis], across = s.well[other];
  const sign = Math.sign(flight.a1 - flight.a0);
  const entry = flight.a0, end = sign > 0 ? along[1] : along[0];
  const t = dims.railThickness;
  const put = (floor: LayoutFloor, a: [number, number], c: [number, number], h: number, kind: Piece["kind"]): void => {
    floor.pieces.push({ ...axisRect(axis, a, c), y: 0, h, kind });
  };
  const rail = (a: [number, number], c: [number, number]): void => put(high, a, c, dims.rail, "rail");
  const onward = all.some((o) => o.from === s.to && overlaps(o.well, s.well));
  rail(along, [across[0] - t, across[0]]);
  rail(along, [across[1], across[1] + t]);
  const entryEdge = span(entry, entry - sign * t);
  if (s.shape === "straight") {
    if (!onward) rail(entryEdge, across);
    return;
  }
  const second = s.flights[1]!, middle = (across[0] + across[1]) / 2, turn = flight.a1;
  if (!s.openSteel) rail(span(end, end + sign * t), across);
  if (!onward) rail(entryEdge, flight.across);
  // The next flight up may put its own wall in the middle of this well: the rail stops where that starts.
  const next = all.find((o) => o.from === s.to && !o.openSteel && o.shape === "switchback" && o.flights[0]!.axis === axis && o.flights[0]!.a0 === entry && o.flights[0]!.a1 === turn && o.well[other][0] === across[0] && o.well[other][1] === across[1]);
  rail(span(entry, next ? entry + sign * WALL_START : turn), [middle - t / 2, middle + t / 2]);
  if (s.openSteel) return;
  put(low, span(entry + sign * WALL_START, turn), [middle - t / 2, middle + t / 2], low.height - UNDER_FLOOR, "wall");
  // Shut the cupboard under the second flight, where the landing is too low to walk.
  if (s.closed) put(low, span(entry, entry + sign * t), second.across, (second.y1 - low.y) * 0.75, "wall");
}

export function layoutInterior(plan: InteriorPlan, dims: InteriorDims): InteriorLayout {
  const problems: string[] = [];
  const exits: LayoutExit[] = [];
  const sorted = [...plan.floors].sort((a, b) => a.y - b.y);
  const indexOf = (id: string): number => sorted.findIndex((f) => f.id === id);
  if (new Set(sorted.map((f) => f.id)).size !== sorted.length) problems.push("two floors share an id");
  if (sorted.filter((f) => f.y === 0).length !== 1) problems.push("exactly one floor must have y 0");

  const floors: LayoutFloor[] = sorted.map((f, i) => {
    const frame = f.frame ?? plan.frame;
    const rooms = (f.rooms ?? []).map((r) => ({ name: r.name, at: toUw(frame, r.at) }));
    return {
      id: f.id,
      y: f.y,
      height: sorted[i + 1] ? sorted[i + 1]!.y - f.y : plan.storey,
      frame,
      slabs: f.slabs.map((r) => rectUw(frame, r)),
      slabPolygons: (f.prisms ?? []).filter((p) => p.walkable).map((p) => p.points.map((point) => toUw(frame, point))),
      openAbove: (f.openAbove ?? []).map((r) => rectUw(frame, r)),
      canopy: (f.canopy ?? []).map((r) => rectUw(frame, r)),
      trim: (f.fixtures ?? []).filter((p) => p.surface !== "solid").map((p) => ({ ...p, ...rectUw(frame, p.rect) })),
      pieces: (f.fixtures ?? []).filter((p) => p.surface === "solid").map((p) => ({
        ...rectUw(frame, p.rect), kind: "wall", y: p.y, h: p.h, color: p.color,
      })),
      rooms,
      doors: [], hinged: [],
      lights: f.lights ? f.lights.map((p) => ({ at: toUw(frame, [p[0], p[1]]), height: p[2] })) : rooms.map((r) => ({ at: r.at })),
    };
  });

  const elevators: LayoutElevator[] = [];
  const lifts = floors.map((): Lift[] => []);
  for (const e of plan.elevators ?? []) {
    const listed = e.floors.map(indexOf);
    if (listed.some((n) => n < 0) || listed.length < 2) {
      problems.push(`elevator ${e.car}: needs at least two floors that exist`);
      continue;
    }
    if (e.floors.some((id) => !/^(B|[1-9])$/.test(id))) problems.push(`elevator ${e.car}: floor ids must be B or 1 to 9`);
    const frame = floors[listed[0]!]!.frame;
    const at = toUw(frame, e.at), out = dirOf(frame, e.faces), width = e.width ?? dims.elevatorWidth;
    const axis: "u" | "w" = out[0] !== 0 ? "u" : "w";
    const i = axis === "u" ? 0 : 1;
    const half = width / 2 + dims.elevatorMargin;
    const shaft = axisRect(axis, span(at[i]!, at[i]! - out[i]! * dims.elevatorDepth), [at[1 - i]! - half, at[1 - i]! + half]);
    elevators.push({ car: e.car, at, out, width, floors: listed, shaft });
    for (const n of listed) lifts[n]!.push({ at, out, width, label: e.car, found: false });
  }

  sorted.forEach((f, n) => {
    const floor = floors[n]!;
    for (const wall of snapWalls<PlanWall>(f.walls, dims.snapPx)) wallPieces(wall, floor, n, lifts[n]!, dims, exits, problems);
    for (const lift of lifts[n]!) if (!lift.found) problems.push(`floor ${f.id}: elevator ${lift.label} has no wall at its doors`);
  });

  const stairs: LayoutStair[] = [];
  for (const s of plan.stairs ?? []) {
    const from = indexOf(s.from), to = indexOf(s.to);
    if (from < 0 || to !== from + 1) problems.push(`stair ${s.from} to ${s.to}: must join one floor to the next one up`);
    else if (s.shape === "turning" && (!s.runs.length || s.runs.some((r, i) =>
      !Number.isInteger(r.steps) || r.steps < 1 || (i < s.runs.length - 1 && !r.landing)
      || r.start.some((a, j) => a[0] === r.end[j]![0] && a[1] === r.end[j]![1])))) {
      problems.push(`stair ${s.from} to ${s.to}: invalid flights or missing landing`);
    } else stairs.push(layoutStair(s, floors, from, to, dims));
  }
  for (const s of stairs) s.closed = !s.runs && !stairs.some((o) => o.to === s.from && overlaps(o.well, s.well));
  for (const s of stairs) if (!s.runs) stairPieces(s, floors, stairs, dims);

  return { floors, stairs, elevators, exits, problems };
}

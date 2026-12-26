// Turns one floor from tools/python/ready_floor_to_plan.py into walls and rooms in the plan format (shared/interiorPlan.ts).
// Its input is meters on the drawing sheet (x east, y north). Plan pixels are 20 per meter from the sheet's top left.
import type { PlanOpening, PlanRect, PlanRoom, PlanWall } from "../../shared/interiorPlan";

export const PX_PER_M = 20;
const SHEET_HEIGHT = 8.5; // most drawings come normalised to 11 x 8.5 units; larger sheets set sheetHeight
/** How far a door or window may sit from the wall line it belongs to, and how near along it, meters. */
const OFF_LINE = 0.45, REACH = 0.6;
/** Wall pieces this close across are the same wall. */
const SAME_LINE = 0.1;

export interface ReadyPlan {
  metersPerSheetUnit: number;
  /** Sheet height in sheet units, when the drawing is not 11 x 8.5 (ESB is 36 x 24). */
  sheetHeight?: number;
  /** [x1, y1, x2, y2, thickness, paired] */
  walls: number[][];
  /** ["h" | "v", at, from, to] */
  doorLines: [string, number, number, number][];
  /** axis "x" runs along x with at = y, "y" the other way, "d" diagonal. */
  windows: { axis: string; at?: number; a?: number; b?: number }[];
  rooms: { id: string; use: string; inside?: [number, number] }[];
  hallDoors?: { code: string; kind: string; at: [number, number] }[];
  communityRooms?: { code: string }[];
}

export interface ReadyFloor {
  slabs: PlanRect[];
  walls: PlanWall[];
  rooms: PlanRoom[];
  /** What the plan format could not take. */
  skipped: { angledWalls: number; angledWindows: number; looseDoors: number; looseWindows: number };
}

interface Gap { kind: PlanOpening["kind"]; a: number; b: number }
/** A straight wall in sheet meters; dir "x" runs east to west at y = at. */
interface Line { dir: "x" | "y"; at: number; lo: number; hi: number; t: number; gaps: Gap[] }

/** Joins the wall pieces around an opening into one wall that carries it. False when no wall is near. */
function place(lines: Line[], dir: Line["dir"], at: number, gap: Gap): boolean {
  const near = lines.filter((l) => l.dir === dir && Math.abs(l.at - at) <= OFF_LINE && gap.a - REACH <= l.hi && gap.b + REACH >= l.lo);
  if (!near.length) return false;
  const best = near.reduce((p, q) => (Math.abs(q.at - at) < Math.abs(p.at - at) ? q : p));
  const same = near.filter((l) => Math.abs(l.at - best.at) <= SAME_LINE);
  const gaps = same.flatMap((l) => l.gaps);
  if (gaps.some((g) => gap.a < g.b - 0.02 && gap.b > g.a + 0.02)) return true; // already open here
  const joined: Line = {
    dir, at: best.at, t: Math.max(...same.map((l) => l.t)), gaps: [...gaps, gap],
    lo: Math.min(gap.a, ...same.map((l) => l.lo)), hi: Math.max(gap.b, ...same.map((l) => l.hi)),
  };
  for (const l of same) lines.splice(lines.indexOf(l), 1);
  lines.push(joined);
  return true;
}

/** With `hallways`, only corridors and community rooms are walked: other room doors stay shut. */
export function readyFloor(plan: ReadyPlan, hallways = false): ReadyFloor {
  const skipped = { angledWalls: 0, angledWindows: 0, looseDoors: 0, looseWindows: 0 };
  const lines: Line[] = [];
  for (const [x1 = 0, y1 = 0, x2 = 0, y2 = 0, t = 0] of plan.walls) {
    const flat = Math.abs(y1 - y2) < 0.01, upright = Math.abs(x1 - x2) < 0.01;
    if (flat === upright) skipped.angledWalls++;
    else if (flat) lines.push({ dir: "x", at: y1, lo: Math.min(x1, x2), hi: Math.max(x1, x2), t, gaps: [] });
    else lines.push({ dir: "y", at: x1, lo: Math.min(y1, y2), hi: Math.max(y1, y2), t, gaps: [] });
  }

  const community = new Set((plan.communityRooms ?? []).map((r) => r.code));
  const shutDoors = (plan.hallDoors ?? []).filter((d) => d.kind === "room" && !community.has(d.code));
  for (const [axis, at, a, b] of plan.doorLines) {
    const mid: [number, number] = axis === "h" ? [(a + b) / 2, at] : [at, (a + b) / 2];
    const shut = hallways && shutDoors.some((d) => Math.hypot(d.at[0] - mid[0], d.at[1] - mid[1]) <= REACH);
    if (!place(lines, axis === "h" ? "x" : "y", at, { kind: shut ? "shut" : "door", a, b })) skipped.looseDoors++;
  }
  for (const w of plan.windows) {
    if (w.axis === "d") skipped.angledWindows++;
    else if (!place(lines, w.axis === "x" ? "x" : "y", w.at!, { kind: "window", a: w.a!, b: w.b! })) skipped.looseWindows++;
  }

  const height = (plan.sheetHeight ?? SHEET_HEIGHT) * plan.metersPerSheetUnit;
  const px = (x: number): number => Math.round(x * PX_PER_M * 10) / 10;
  const py = (y: number): number => Math.round((height - y) * PX_PER_M * 10) / 10;
  const walls = lines.map((l): PlanWall => {
    const flat = l.dir === "x";
    const openings = l.gaps.map((g) => (flat ? { kind: g.kind, a: px(g.a), b: px(g.b) } : { kind: g.kind, a: py(g.b), b: py(g.a) }))
      .sort((p, q) => p.a - q.a);
    return {
      dir: l.dir, at: flat ? py(l.at) : px(l.at), from: flat ? px(l.lo) : py(l.hi), to: flat ? px(l.hi) : py(l.lo), t: px(l.t),
      ...(openings.length ? { openings } : {}),
    };
  });

  const xs = walls.flatMap((w) => (w.dir === "x" ? [w.from, w.to] : [w.at]));
  const ys = walls.flatMap((w) => (w.dir === "y" ? [w.from, w.to] : [w.at]));
  // Stairs and lifts are added to the plan by hand, so their rooms are not places to walk to.
  const rooms = plan.rooms
    .filter((r) => r.inside && !r.use.startsWith("W0") && (!hallways || r.use === "940" || community.has(r.id)))
    .map((r): PlanRoom => ({ name: r.id, at: [px(r.inside![0]), py(r.inside![1])] }));
  return { slabs: walls.length ? [[Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]] : [], walls, rooms, skipped };
}

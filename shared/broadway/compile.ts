// Turns a storefront description into a building fit: walls, windows with night light, doors and paving. The trim is drawn by
// src/world/broadwayTrim.ts from the same description (Massing.broadway holds the lot's id).
import type { FeatureWindow, FittedDoor, GroundPaint, Massing, Override, Volume } from "../buildingSpecs";
import { curbsAt, frameGrid, frameOffset } from "./frame";
import { width, type Lot, type Wall, type Win } from "./kit";
import { frontOf, lotPoint, LOTS, sideSign } from "./lots";
import { levelOf } from "./slope";
import { STRIPS } from "../strips";

export const wallKind = (w: Wall): string => (w === "tower" ? "stadium_glass" : ["slate", "wood", "stone", "concrete", "glass", "black", "mural", "purple", "white", "pink", "cream", "redPaint", "sky"].includes(w) ? `plain_bw_${w}` : `brick_bw_${w}`);
const round = (v: number): number => +v.toFixed(3);
type P = [number, number];

export function compileLot(lot: Lot): Override {
  const W = width(lot), s = sideSign(lot), front = frontOf(lot), floor = levelOf(lot.id)?.floor ?? 0, [GRID_U, GRID_W] = frameOffset(lot.frame);
  const at = (x: number, back = 0): P => { const [u, w] = lotPoint(lot, x, back); return [round(u + GRID_U), round(w + GRID_W)]; };
  const span = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
  const block = (x: readonly [number, number], back: readonly [number, number], y0: number, top: number, wall: Wall, roof?: string): Volume => {
    const [u0, w0] = at(x[0], back[0]), [u1, w1] = at(x[1], back[1]);
    return { u: span(u0, u1), w: span(w0, w1), y0, eave: round(floor + top), floors: wall === "tower" ? Math.round((top - (y0 - (y0 ? floor : 0))) / 4) : 1, facade: wallKind(wall), roofColor: "membrane", ...(lot.solidWall ? { solidWall: lot.solidWall } : {}), ...(roof === "gable" ? { roof: "gable", ridge: 1.6, ridgeAlong: "u" as const } : { roof: "flat" }) };
  };
  const onFront = { axis: "w" as const, ...(s > 0 ? { flip: true } : {}) };
  const flankFace = (side: "left" | "right"): { axis: "u"; flip?: boolean } => ({ axis: "u", ...((side === "right") === (lot.side === "S") ? { flip: true } : {}) });
  const glass = (w: Win, u: number, z: number, y: number, face: Pick<FeatureWindow, "axis" | "flip">): FeatureWindow => ({
    u, w: z, y: round(floor + y), width: w.w, height: w.h, ...face, columns: w.cols ?? 1, depth: w.deep !== undefined && w.deep > 0 ? w.deep : 0.1, trim: w.trim ?? 0.12, trimTone: w.frame ?? "white",
    ...(w.panes ? { glazing: w.panes } : {}), ...(w.arch ? { arch: w.arch } : {}), ...(w.round ? { roundHead: true as const } : {}), ...(w.bar ? { transomFraction: w.bar } : {}),
  });
  const windows = lot.windows.map((w) => { const [u, z] = at(w.x, w.deep !== undefined && w.deep < 0 ? -w.deep : 0); return glass(w, u, z, w.y, onFront); });
  const doors = lot.doors.map((d): FittedDoor => { const [u, w] = at(d.x, (d.back ?? 0) - 0.12); return { name: d.name ?? lot.name, ...(d.walkIn ? { walkIn: true as const } : {}), u, w, y: round(floor + (d.y ?? 0) + 0.06), width: d.w, height: d.h, ...onFront, glazed: true, storefront: "slim", ...(d.unseen ? { visual: false as const } : {}) }; });
  if (lot.flank) {
    const { at: side, windows: more, doors: ways = [] } = lot.flank, x = side === "left" ? 0 : W, face = flankFace(side);
    windows.push(...more.map((w) => { const [u, z] = at(x, w.x); return glass(w, u, z, w.y, face); }));
    doors.push(...ways.map((d): FittedDoor => { const [u, w] = at(x + (side === "left" ? -0.12 : 0.12), d.x); return { name: d.name ?? lot.name, u, w, y: round(floor + (d.y ?? 0) + 0.06), width: d.w, height: d.h, ...face, glazed: true, storefront: "slim" }; }));
  }
  const wallOf = { E: { axis: "u" }, W: { axis: "u", flip: true }, S: { axis: "w" }, N: { axis: "w", flip: true } } as const, out = { E: [0.12, 0], W: [-0.12, 0], S: [0, 0.12], N: [0, -0.12] } as const;
  for (const w of lot.extra?.windows ?? []) windows.push(glass(w, round(w.u + GRID_U), round(w.at + GRID_W), w.y, wallOf[w.face]));
  for (const d of lot.extra?.doors ?? []) doors.push({ name: d.name ?? lot.name, u: round(d.u + out[d.face][0] + GRID_U), w: round(d.at + out[d.face][1] + GRID_W), y: round(floor + (d.y ?? 0) + 0.06), width: d.w, height: d.h, ...wallOf[d.face], glazed: true, storefront: "slim" });
  const mass: Massing = {
    grid: frameGrid(lot.frame), baseH: 0, broadway: lot.id, modeledWindows: true, ...(lot.closed ? {} : { windowsLit: true as const }),
    volumes: [...main(), ...(lot.blocks ?? []).map((b) => block(b.x, b.back, b.y0 === undefined ? 0 : round(floor + b.y0), b.top, b.wall, b.roof))],
    featureWindows: windows, doors, groundPaint: paving(lot),
  };
  return { family: "F9", recipe: `broadway-${lot.id.replace(/\W+/g, "-")}`, wall: wallKind(lot.wall), levels: Math.max(1, Math.round(lot.height / 4)), floorHeight: 4, roof: "flat", parapet: false, parts: [], confidence: "high", needsPhoto: false, massing: mass };

  /** The front block, in pieces when something is cut out of its ground floor. */
  function main(): Volume[] {
    const deep = lot.frontDepth ?? lot.depth, n = lot.notch, bn = lot.backNotch;
    if (bn) {
      const z = Math.max(0, deep - bn.back), parts = [
        ...(bn.x[0] > 0 ? [block([0, bn.x[0]], [0, deep], 0, lot.height, lot.wall)] : []),
        ...(bn.x[1] < W ? [block([bn.x[1], W], [0, deep], 0, lot.height, lot.wall)] : []),
        ...(z > 0 ? [block(bn.x, [0, z], 0, lot.height, lot.wall)] : []),
      ];
      return bn.h < lot.height ? [...parts, block(bn.x, [z, deep], round(floor + bn.h), lot.height, lot.wall)] : parts;
    }
    return n ? [...(n.x[0] > 0 ? [block([0, n.x[0]], [0, n.back], 0, n.h, lot.wall)] : []), block([n.x[1], W], [0, n.back], 0, n.h, lot.wall), block([0, W], [n.back, deep], 0, n.h, lot.wall), block([0, W], [0, deep], round(floor + n.h), lot.height, lot.wall)] : [block([0, W], [0, deep], 0, lot.height, lot.wall)];
  }
  /** Concrete from the curb to the wall with the brick panels of the sidewalk. */
  function paving(l: Lot): GroundPaint[] {
    if (front > 24 || l.frame?.paved === false) return [];
    const mid = (l.u[0] + l.u[1]) / 2, curb = (l.frame ? l.frame.curb(mid, l.side) : Math.abs(curbsAt(mid)[s > 0 ? 1 : 0])) + 0.35, out = front - curb;
    const rect = (x0: number, x1: number, a: number, b: number): P[] => [at(x0, -b), at(x1, -b), at(x1, -a), at(x0, -a)];
    const panels: GroundPaint[] = [];
    if (!l.frame && l.id !== "way/959201343") for (let x = 1.1; x < W - 1; x += 4.6) panels.push({ tone: "brick", layer: 1, points: rect(x, Math.min(W - 0.5, x + 2.9), out - 2.3, out - 0.75) });
    return [{ tone: "rowConcrete", layer: 0, points: rect(-0.02, W + 0.02, -0.1, out) }, ...(l.notch ? [{ tone: "rowConcrete" as const, layer: 0 as const, points: rect(l.notch.x[0] - 0.3, l.notch.x[1] + 0.1, -l.notch.back - 0.1, 0) }] : []), ...panels];
  }
}
export const BROADWAY_FITS: Record<string, Override> = Object.fromEntries([...LOTS, ...STRIPS.flatMap((q) => q.lots)].map((l) => [l.id, compileLot(l)]));

import { widthOf, type Taper } from "../props/roadTaper";
import ClipperLib from "clipper-lib";
import { CHUNK_SIZE } from "../../shared/world";
import { CONFIG } from "../core/config";
import { chunkKey } from "./chunkStreamer";
import { FITTED, isStreet, LAID, STREET } from "./fittedPaving";
import { signedArea } from "./buildingGeometry";
import { inArea, type GroundArea } from "./groundCover";
import { buildSegIndex, clearance } from "../props/streetProps";
import { bufferPolyline, type Pt } from "./pathsGeometry";
import { cumulative, nearestOnPolyline, pointAt, type RoadRef } from "./pathsStyle";

const { Clipper, ClipType, PolyType, PolyFillType, PolyTree, JS } = ClipperLib;
const scale = 1000; // Integer millimetres keep shared edges coincident.
const edge = CONFIG.paths.grassEdge;
const bevel = CONFIG.paths.bevel;
const sidewalkCorner = CONFIG.paths.sidewalkCorner;
const concrete = CONFIG.ground.rowConcrete;
const layoutPad = 2 * (Math.max(bevel, sidewalkCorner.maxSetback, concrete.corner) + edge.width) + CONFIG.ground.promenade.border;
type Surface = GroundArea & { joints?: Pt[][] };

// Space panels along the whole run before chunking. Leave crossings as one slab.
function panelJoints(walk: RoadRef, walks: RoadRef[]) {
  const { points, width } = walk;
  const lengths = cumulative(points);
  const total = lengths.at(-1)!;
  const count = Math.round(total / concrete.panelLength);
  const joints: Pt[][] = [];
  const at = (s: number) => pointAt(points, lengths, s);
  for (let i = 1; i < count; i++) {
    const s = total * i / count;
    const mid = at(s);
    const half = concrete.jointWidth / 2;
    const cut = bufferPolyline([at(s - half), at(s + half)], width);
    if (!cut) continue;
    if (walks.some(other => other !== walk && [mid, cut.left[0]!, cut.right[0]!].some(p =>
      nearestOnPolyline(p, other.points).dist < other.width / 2 + concrete.corner))) continue;
    joints.push([...cut.left, ...cut.right.reverse()]);
  }
  return joints;
}

const priority = ["road", "steps", "pavers", "brick", "aggregate", "concrete", "walk", "sidewalk", "plaza", "rail", "water", "rock", "gravel", "sand", "mulch", "ivy", "dirt", "turf"];

export function indexSurfaces(paths: readonly { id?: string; kind: string; points: Pt[]; holes?: Pt[][]; width: number; tapers?: readonly Taper[]; area?: boolean; brick?: boolean; pavers?: boolean; aggregate?: boolean }[], ground: GroundArea[], padding = layoutPad) {
  const pad = Math.max(padding, layoutPad);
  const chunks = new Map<string, Surface[]>();
  const walks = paths.filter(p => p.kind === "concrete" && !p.area);
  function put(a: Surface) {
    const outer = a.rings[0];
    if (!outer || outer.length < 3) return;
    const xs = outer.map(p => p[0]), zs = outer.map(p => p[1]);
    for (let i = Math.floor((Math.min(...xs) - pad) / CHUNK_SIZE); i <= Math.floor((Math.max(...xs) + pad) / CHUNK_SIZE); i++)
      for (let j = Math.floor((Math.min(...zs) - pad) / CHUNK_SIZE); j <= Math.floor((Math.max(...zs) + pad) / CHUNK_SIZE); j++) {
        const key = chunkKey(i, j);
        if (!chunks.has(key)) chunks.set(key, []);
        chunks.get(key)!.push(a);
      }
  }
  for (const p of paths) {
    if (p.kind === "lawn") continue; // The terrain already supplies the lawn.
    const kind = p.pavers ? "pavers" : p.brick ? "brick" : p.aggregate ? "aggregate" : isStreet(p) ? STREET : p.kind;
    if (p.area) put({ ...(p.kind === "road" && p.id?.startsWith("road/") && { lot: true as const }), kind, rings: p.holes ? [p.points, ...p.holes] : [p.points] });
    else {
      const r = bufferPolyline(p.points, widthOf(p), CONFIG.paths.maxMitre);
      if (r) put({ kind, joints: kind === "concrete" ? panelJoints(p, walks) : undefined, rings: [[...r.left, ...r.right.reverse()]] });
    }
  }
  ground.forEach(put);
  return chunks;
}

export function surfaceClearance(chunks: ReadonlyMap<string, GroundArea[]>, reach: number) {
  const resolved = new Map<string, GroundArea[]>();
  const edges = new Map<string, ReturnType<typeof buildSegIndex>>();
  // A tuft is tested against every area in its chunk, so each is first rejected by its outer ring's bounding box.
  const boxes = new WeakMap<GroundArea, [number, number, number, number]>();
  const inside = (x: number, z: number, area: GroundArea): boolean => {
    let b = boxes.get(area);
    if (!b) {
      const r = area.rings[0] ?? [];
      boxes.set(area, (b = [Math.min(...r.map(q => q[0])), Math.max(...r.map(q => q[0])), Math.min(...r.map(q => q[1])), Math.max(...r.map(q => q[1]))]));
    }
    return x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3] && inArea(x, z, area);
  };
  const areasFor = (key: string): GroundArea[] | undefined => {
    const cached = resolved.get(key);
    if (cached) return cached;
    const raw = chunks.get(key);
    if (!raw) return undefined;
    const walks = raw.filter(a => a.kind === "sidewalk");
    if (!walks.length) { resolved.set(key, raw); return raw; }
    const [cx, cz] = key.split(",").map(Number) as [number, number];
    const x0 = cx * CHUNK_SIZE, z0 = cz * CHUNK_SIZE, pad = Math.max(layoutPad, reach);
    const bounds = [ring([[x0 - pad, z0 - pad], [x0 + CHUNK_SIZE + pad, z0 - pad], [x0 + CHUNK_SIZE + pad, z0 + CHUNK_SIZE + pad], [x0 - pad, z0 + CHUNK_SIZE + pad]])];
    const walkPaths = walks.flatMap(a => a.rings.map((r, i) => ring(r, i > 0)));
    const rounded = filletSidewalks(clipPaths(walkPaths, bounds, ClipType.ctIntersection));
    const tree = clipTree(rounded, [], ClipType.ctUnion);
    const out = [
      ...raw.filter(a => a.kind !== "sidewalk"),
      ...JS.PolyTreeToExPolygons(tree).map(p => ({ kind: "sidewalk", rings: [p.outer, ...p.holes].map(r => r.map(({ X, Y }): Pt => [X / scale, Y / scale])) })),
    ];
    resolved.set(key, out);
    return out;
  };
  return (x: number, z: number): number => {
    const key = chunkKey(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE));
    const areas = areasFor(key);
    if (!areas) return Infinity;
    if (areas.some(area => inside(x, z, area))) return 0;
    let index = edges.get(key);
    if (!index) {
      index = buildSegIndex(areas.flatMap(area => area.rings.map(ring => ({
        points: [...ring, ring[0]!], half: 0,
      }))), reach);
      edges.set(key, index);
    }
    // Include the possible reach of a bevel beyond the original footprint.
    return clearance(index, x, z) - 2 * (bevel + edge.width);
  };
}

function ring(points: Pt[], hole = false) {
  const path = points.map(([x,z]) => ({ X: Math.round(x * scale), Y: Math.round(z * scale) }));
  return Clipper.Orientation(path) === hole ? path.reverse() : path;
}

function clip<T extends ClipperLib.PolyTree | ClipperLib.Paths>(out: T, subject: ClipperLib.Paths, mask: ClipperLib.Paths, op: ClipperLib.ClipType): T {
  const c = new Clipper();
  c.StrictlySimple = true;
  c.AddPaths(subject, PolyType.ptSubject, true);
  c.AddPaths(mask, PolyType.ptClip, true);
  c.Execute(op, out as ClipperLib.Paths, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  return out;
}
/** Which ring is a hole of which. Clipper works this out very slowly where many shapes share edges, so take clipPaths unless it is needed. */
const clipTree = (subject: ClipperLib.Paths, mask: ClipperLib.Paths, op: ClipperLib.ClipType) => clip(new PolyTree(), subject, mask, op);
const clipPaths = (subject: ClipperLib.Paths, mask: ClipperLib.Paths, op: ClipperLib.ClipType) => clip([] as ClipperLib.Paths, subject, mask, op);

function offset(paths: ClipperLib.Paths, metres: number, round = false, tol: number = concrete.curveTolerance) {
  const tool = new ClipperLib.ClipperOffset();
  if (round) tool.ArcTolerance = tol * scale;
  tool.AddPaths(paths, round ? ClipperLib.JoinType.jtRound : ClipperLib.JoinType.jtSquare, ClipperLib.EndType.etClosedPolygon);
  const out: ClipperLib.Paths = [];
  tool.Execute(out, metres * scale);
  return out;
}

function roundClose(paths: ClipperLib.Paths, radius: number, tol: number) {
  return offset(offset(paths, radius, true, tol), -radius, true, tol);
}

/** Pure: circular fillet radius (m) for a converging sidewalk corner with interior grass angle thetaDeg. */
export function sidewalkFilletRadius(thetaDeg: number): number {
  const { acuteRadius, obtuseRadius, rampStartDeg } = sidewalkCorner;
  const t = Math.max(0, Math.min(1, (thetaDeg - rampStartDeg) / (90 - rampStartDeg)));
  return acuteRadius + (obtuseRadius - acuteRadius) * t;
}

// Adds tangent circular fillet wedges at concave sidewalk corners and unions them cleanly back into the polygons.
function filletSidewalks(merged: ClipperLib.Paths): ClipperLib.Paths {
  const { maxAngleDeg, maxSetback, curveTolerance, overlap } = sidewalkCorner;
  const wedges: ClipperLib.Paths = [];
  const pt = (x: number, y: number) => ({ X: Math.round(x * scale), Y: Math.round(y * scale) });
  for (const raw of merged) {
    const p = Clipper.CleanPolygon(raw, overlap * scale);
    const n = p.length;
    if (n < 3) continue;
    for (let i = 0; i < n; i++) {
      const a = p[(i - 1 + n) % n]!, v = p[i]!, b = p[(i + 1) % n]!;
      const e1x = (v.X - a.X) / scale, e1y = (v.Y - a.Y) / scale;
      const e2x = (b.X - v.X) / scale, e2y = (b.Y - v.Y) / scale;
      const l1 = Math.hypot(e1x, e1y), l2 = Math.hypot(e2x, e2y);
      if (l1 < 0.05 || l2 < 0.05) continue;
      const u1x = e1x / l1, u1y = e1y / l1, u2x = e2x / l2, u2y = e2y / l2;
      // Sidewalk lies on the left of both CCW outer rings and CW hole rings; concave corners turn right (cross < 0).
      if (u1x * u2y - u1y * u2x >= -1e-4) continue;
      const theta = Math.acos(Math.max(-1, Math.min(1, -(u1x * u2x + u1y * u2y))));
      const thetaDeg = theta * 180 / Math.PI;
      if (thetaDeg > maxAngleDeg) continue;
      const half = theta / 2, tanHalf = Math.tan(half);
      const d = Math.min(sidewalkFilletRadius(thetaDeg) / tanHalf, l1 * 0.98, l2 * 0.98, maxSetback);
      const r = d * tanHalf;
      if (r < 0.1) continue;
      const vx = v.X / scale, vy = v.Y / scale;
      const t1x = vx - u1x * d, t1y = vy - u1y * d;
      const t2x = vx + u2x * d, t2y = vy + u2y * d;
      let bx = -u1x + u2x, by = -u1y + u2y;
      const bl = Math.hypot(bx, by);
      if (bl < 1e-9) continue;
      bx /= bl; by /= bl;
      const vShift = Math.min(overlap / Math.sin(half), 0.3);
      const distC = r / Math.sin(half);
      const cx = vx + bx * distC, cy = vy + by * distC;
      const ang1 = Math.atan2(t1y - cy, t1x - cx), ang2 = Math.atan2(t2y - cy, t2x - cx);
      let sweep = ang2 - ang1;
      while (sweep > Math.PI) sweep -= 2 * Math.PI;
      while (sweep < -Math.PI) sweep += 2 * Math.PI;
      const maxStep = 2 * Math.acos(Math.max(-1, Math.min(1, 1 - curveTolerance / r)));
      const segs = Math.max(2, Math.ceil(Math.abs(sweep) / Math.max(0.05, maxStep)));
      // Tuck the straight base 2 cm inside the sidewalk so rounding cannot leave hairline slits.
      const wedge: ClipperLib.Path = [pt(vx - bx * vShift, vy - by * vShift), pt(t1x - u1y * overlap, t1y + u1x * overlap)];
      for (let k = 0; k <= segs; k++) {
        const ang = ang1 + sweep * (k / segs);
        wedge.push(pt(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r));
      }
      wedge.push(pt(t2x - u2y * overlap, t2y + u2x * overlap));
      if (!Clipper.Orientation(wedge)) wedge.reverse();
      wedges.push(wedge);
    }
  }
  if (!wedges.length) return merged;
  const c = new Clipper();
  c.StrictlySimple = true;
  c.AddPaths(merged, PolyType.ptSubject, true);
  c.AddPaths(wedges, PolyType.ptSubject, true);
  const out: ClipperLib.Paths = [];
  c.Execute(ClipType.ctUnion, out, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  return out;
}

const outlineOf = (r: ClipperLib.Path): Pt[] => [...r, r[0]!].map(({ X, Y }): Pt => [X / scale, Y / scale]);

export function surfaceLayout(areas: Surface[], cx: number, cz: number) {
  const x = cx * CHUNK_SIZE, z = cz * CHUNK_SIZE;
  const box = (pad: number) => [ring([[x-pad,z-pad],[x+CHUNK_SIZE+pad,z-pad],[x+CHUNK_SIZE+pad,z+CHUNK_SIZE+pad],[x-pad,z+CHUNK_SIZE+pad]])];
  // Limit the length of diagonals earcut can draw across winding, narrow strips.
  const tiles: ClipperLib.Paths[] = [[], []];
  const size = CONFIG.paths.surfaceTile;
  for (let i = 0; i < CHUNK_SIZE; i += size)
    for (let j = 0; j < CHUNK_SIZE; j += size) {
      const a = x+i, b = z+j;
      tiles[((i+j)/size)%2]!.push(ring([[a,b],[a+size,b],[a+size,b+size],[a,b+size]]));
    }
  const padded = box(layoutPad);
  const occupied: ClipperLib.Paths = [];
  const result: GroundArea[] = [];
  const boundaries = new Map<string, Pt[][]>();
  function emit(kind: string, paths: ClipperLib.Paths) {
    for (const bounds of tiles) {
      const tree = clipTree(paths, bounds, ClipType.ctIntersection);
      for (const p of JS.PolyTreeToExPolygons(tree)) {
        result.push({ kind: kind === "walk" ? "sidewalk" : kind, rings: [p.outer, ...p.holes].map(r => r.map(({X,Y}): Pt => [X/scale,Y/scale])) });
      }
    }
  }
  // Brick a building lays, then streets, then its other paving, so the mapped walks and drives stop at its edge. Where two fits overlap, the
  // smaller one is the inlay.
  const rank = (a: Surface): number => a.kind === LAID ? -3 : a.kind === STREET ? -2 : a.kind === FITTED + "plaza" ? -1 : Math.abs(signedArea(a.rings[0]!));
  const plazas = new Map<string, ClipperLib.Paths>();
  for (const a of areas.filter(a => a.kind === LAID || a.kind === STREET || a.kind.startsWith(FITTED)).sort((a, b) => rank(a) - rank(b))) {
    const inside = clipPaths(a.rings.map((r, i) => ring(r, i > 0)), padded, ClipType.ctIntersection);
    const visible = clipPaths(inside, occupied, ClipType.ctDifference);
    if (!visible.length) continue;
    const kind = a.kind === STREET ? "road" : a.kind;
    if (kind !== LAID) plazas.set(kind, [...plazas.get(kind) ?? [], ...visible]);
    occupied.push(...visible);
  }
  for (const [kind, visible] of plazas) {
    emit(kind, visible); // once per color: cutting to tiles is the slow part
    boundaries.set(kind, visible.map(outlineOf));
  }
  for (const kind of priority) {
    const raw = areas.filter(a => a.kind === kind).flatMap(a => a.rings.map((r,i) => ring(r, i > 0)));
    if (!raw.length) continue;
    let merged = clipPaths(raw, padded, ClipType.ctIntersection);
    if (kind === "concrete") {
      merged = roundClose(merged, concrete.corner, concrete.curveTolerance);
    } else if (kind === "sidewalk") {
      // Round converging sidewalk corners smoothly (1.5 m acute to 3 m right/obtuse) before clipping against roads.
      merged = filletSidewalks(merged);
    } else if (kind === "brick" || kind === "pavers" || kind === "aggregate") {
      // Close sharp inside corners before clipping against the road.
      merged = offset(offset(merged, bevel), -bevel);
    }
    const visible = clipPaths(merged, occupied, ClipType.ctDifference);
    // Split finishes only after union, so no internal borders or grass seams appear.
    if (kind === "pavers") {
      const inner = offset(visible, -CONFIG.ground.promenade.border);
      emit(kind, inner);
      emit("edging", clipPaths(visible, inner, ClipType.ctDifference));
    } else if (kind === "concrete") {
      const cuts = areas.flatMap(a => a.joints?.map(points => ring(points)) ?? []);
      emit("joint", clipPaths(visible, cuts, ClipType.ctIntersection));
      emit(kind, clipPaths(visible, cuts, ClipType.ctDifference));
    } else emit(kind, visible);
    occupied.push(...visible);
    boundaries.set(kind, [...boundaries.get(kind) ?? [], ...visible.map(outlineOf)]);
  }
  // Expand the combined outline so internal joins and chunk cuts never get grass.
  const outline = clipPaths(occupied, [], ClipType.ctUnion);
  const expanded = offset(outline, edge.width);
  emit("edge", clipPaths(expanded, outline, ClipType.ctDifference));
  return { result, boundaries };
}

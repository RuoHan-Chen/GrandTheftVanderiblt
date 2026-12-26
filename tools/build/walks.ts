// Real walk shapes, public/world/walks.json. The campus GIS file outlines every lawn and bed, so the narrow ground left between them, the buildings
// and the streets is the paving, with its true width, curves and flares. The lines in paths.json stay as they are for routes, lamps and people.
// Run after build:paths and build:specs, then tools/build/settle.ts for the trees: npm run build:walks. Needs data/gis/vanderbilt_campus_geodata.json (gitignored, copied by hand).
import { readFileSync, writeFileSync } from "node:fs";
import ClipperLib from "clipper-lib";
import type { Massing, Pavement } from "../../shared/buildingSpecs";
import { COMMONS_WALKS } from "../../shared/commonsWalks";
import { toLocal } from "../../shared/coords";
import { inPlayZone } from "../../shared/playZone";
import { CHUNK_SIZE } from "../../shared/world";
import { COURT_WALKS } from "../../shared/warrenCourtFit";
import { massingKeepOuts } from "../../src/props/massingKeepOut";
import { inGreekRow } from "../../src/props/greekRow";
import { fittedTerracePaths, type PathJson } from "../../src/world/paths";
import { isPeabodyBridgeWay } from "../../src/world/peabodyBridgeLayout";
import { sampleLine } from "../../src/world/pathGrading";
import type { Walks } from "../../src/world/walkShapes";
import type { Pt } from "../../src/world/pathsGeometry";
import { thin } from "./thin";

const { Clipper, ClipType, PolyType, PolyFillType, PolyTree, JS } = ClipperLib;
type Paths = ClipperLib.Paths;
const SCALE = 1000;
const W = {
  gap: 7, // half the widest ground between two lawns that still reads as a walk, m
  foot: 2.6, // the same for a footpath, which is followed past the mapped lines to its real end, m
  verge: 2, // ground this close to a street is not a footpath, m
  reach: 6, // how far from a mapped line its paving is looked for, m
  sliver: 0.45, // paving thinner than twice this is an outline error, m
  stray: 4.5, // a mapped line on a lawn this close to real paving is only drawn wrong, m
  least: 3, // smallest piece kept, m2
  smooth: 0.1, // outline tolerance, m
  gapLine: 2, // shortest stretch of a mapped line that is kept, m
};

const toPath = (points: readonly Pt[]): ClipperLib.Path => points.map(([x, z]) => ({ X: Math.round(x * SCALE), Y: Math.round(z * SCALE) }));
/** Outer rings one way round, holes the other, as the non-zero fill needs. */
const oriented = (points: readonly Pt[], hole = false): ClipperLib.Path => { const p = toPath(points); return Clipper.Orientation(p) === hole ? p.reverse() : p; };
function run(op: ClipperLib.ClipType, subject: Paths, mask: Paths = []): Paths {
  const c = new Clipper(), out: Paths = [];
  c.AddPaths(subject, PolyType.ptSubject, true);
  c.AddPaths(mask, PolyType.ptClip, true);
  c.Execute(op, out, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  return out;
}
const union = (a: Paths): Paths => run(ClipType.ctUnion, a), minus = (a: Paths, b: Paths): Paths => run(ClipType.ctDifference, a, b), both = (a: Paths, b: Paths): Paths => run(ClipType.ctIntersection, a, b);
function grow(paths: Paths, by: number): Paths {
  const tool = new ClipperLib.ClipperOffset(2, 0.03 * SCALE), out: Paths = [];
  tool.AddPaths(paths, ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon);
  tool.Execute(out, by * SCALE);
  return out;
}
/** The part of an area inside a mask, as separate pieces that know their holes. */
function pieces(area: Paths, mask: Paths): ClipperLib.ExPolygon[] {
  const tree = new PolyTree(), c = new Clipper();
  c.AddPaths(area, PolyType.ptSubject, true);
  c.AddPaths(mask, PolyType.ptClip, true);
  c.Execute(ClipType.ctIntersection, tree, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  return JS.PolyTreeToExPolygons(tree);
}
/** A line drawn with a width. bufferPolyline folds over itself at sharp bends when the width is large. */
function strip(points: readonly Pt[], width: number): Paths {
  const tool = new ClipperLib.ClipperOffset(2, 0.03 * SCALE), out: Paths = [];
  tool.AddPath(toPath(points), ClipperLib.JoinType.jtRound, ClipperLib.EndType.etOpenButt);
  tool.Execute(out, (width / 2) * SCALE);
  return out;
}

type Box = [x0: number, z0: number, x1: number, z1: number]; // m
const boxes = new WeakMap<ClipperLib.Path, Box>();
function boxOf(p: ClipperLib.Path): Box {
  let b = boxes.get(p);
  if (!b) {
    const xs = p.map((q) => q.X / SCALE), zs = p.map((q) => q.Y / SCALE);
    boxes.set(p, b = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]);
  }
  return b;
}
const around = (paths: Paths, [x0, z0, x1, z1]: Box): Paths => paths.filter((p) => { const b = boxOf(p); return b[0] < x1 && b[2] > x0 && b[1] < z1 && b[3] > z0; });
const square = ([x0, z0, x1, z1]: Box): Paths => [oriented([[x0, z0], [x1, z0], [x1, z1], [x0, z1]])];

/** Point tests against many rings, by grid cell. */
function inside(paths: Paths): (x: number, z: number) => boolean {
  const CELL = 20 * SCALE, cells = new Map<string, Paths>();
  for (const p of paths) {
    const xs = p.map((q) => q.X), ys = p.map((q) => q.Y);
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.floor(Math.max(...ys) / CELL); j++) {
      const k = `${i},${j}`;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k)!.push(p);
    }
  }
  return (x, z) => {
    const at = { X: Math.round(x * SCALE), Y: Math.round(z * SCALE) };
    let winding = 0;
    for (const p of cells.get(`${Math.floor(at.X / CELL)},${Math.floor(at.Y / CELL)}`) ?? []) if (Clipper.PointInPolygon(at, p) !== 0) winding += Clipper.Orientation(p) ? 1 : -1;
    return winding > 0;
  };
}

const cm = (points: readonly Pt[]): Pt[] => points.map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]);
/** The same for a closed ring. Points on a chunk's edge stay, so pieces cut there still meet. */
function thinRing(ring: ClipperLib.Path): Pt[] {
  const p = ring.map(({ X, Y }): Pt => [X / SCALE, Y / SCALE]), fixed = p.flatMap(([x, z], i) => x % CHUNK_SIZE === 0 || z % CHUNK_SIZE === 0 ? [i] : []);
  if (fixed.length < 2) { // any point and the one farthest from it
    const [x, z] = p[0]!, away = p.map((q) => Math.hypot(q[0] - x, q[1] - z));
    fixed.splice(0, 1, 0, away.indexOf(Math.max(...away)));
  }
  return cm(fixed.flatMap((from, i) => { const to = fixed[i + 1]; return thin(to === undefined ? [...p.slice(from), ...p.slice(0, fixed[0]! + 1)] : p.slice(from, to + 1), W.smooth).slice(0, -1); }));
}

/** fitted: the patios, decks and steps of the building models, which cover the ground themselves. */
export interface WalkInput { planted: Paths; built: Paths; streets: Paths; fitted?: Paths; walks: Pick<PathJson, "id" | "points" | "width">[] }
/** The paving of the given mapped walks, cut at the game's chunks, and the stretches of the lines it does not cover. */
export function traceWalks({ planted, built, streets, fitted = [], walks }: WalkInput): Walks {
  const lines = walks.flatMap((p) => strip(p.points, 2 * W.reach)), centers = walks.flatMap((p) => strip(p.points, p.width)), found: Paths[] = [], paving: Paths = [], beside: Paths = [], shapes: Walks["shapes"] = [];
  const cells = new Set([...lines, ...planted].flatMap((p) => { const [x0, z0, x1, z1] = boxOf(p).map((v) => Math.floor(v / CHUNK_SIZE)) as Box, out: string[] = []; for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) out.push(`${i},${j}`); return out; }));
  const margin = 3 * W.gap; // past what a shape outside the chunk can change inside it
  for (const cell of cells) {
    const [x, z] = cell.split(",").map((v) => +v * CHUNK_SIZE) as Pt;
    const tile = square([x, z, x + CHUNK_SIZE, z + CHUNK_SIZE]), wide: Box = [x - margin, z - margin, x + CHUNK_SIZE + margin, z + CHUNK_SIZE + margin];
    // Closing the gaps between lawns and walls and taking those back out leaves the narrow ground between them. Streets do not close a gap: the
    // mapped ones are narrower than the real ones, so what lies between a lawn and a street is partly parking.
    const solid = both(union(around([...planted, ...built], wide)), square(wide));
    const narrow = minus(grow(grow(solid, W.gap), -W.gap), union([...solid, ...around([...streets, ...fitted], wide)]));
    const foot = minus(grow(grow(solid, W.foot), -W.foot), grow(around(streets, wide), W.verge));
    const clean = grow(grow(both(narrow, union([...around(lines, wide), ...foot])), -W.sliver), W.sliver);
    for (const { outer, holes } of pieces(clean, tile)) found.push([outer, ...holes]);
  }
  // Only paving that a mapped walk leads to, from piece to piece across the chunks' edges.
  const near = (p: Paths): Box => { const [x0, z0, x1, z1] = boxOf(p[0]!); return [x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1]; };
  const reached = new Set(found.filter((p) => both(p, around(centers, near(p))).length));
  for (const p of reached) { // grows as it runs
    const wider = grow(p, 0.02);
    for (const q of found) if (!reached.has(q) && around([q[0]!], near(p)).length && both(wider, q).length) reached.add(q);
  }
  for (const p of reached) {
    if (Math.abs(Clipper.Area(p[0]!)) < W.least * SCALE * SCALE) continue;
    paving.push(...p);
    beside.push(...grow(p, W.stray));
    const rings = p.map(thinRing).filter((r) => r.length > 2);
    if (rings.length) shapes.push(rings);
  }
  const onGreen = inside(planted), onPaving = inside(paving), onStreet = inside(streets), byPaving = inside(beside), kept: Walks["lines"] = {};
  for (const { id, points } of walks) {
    // Where the outlines show no paving the mapped strip stays: off campus, across wide plazas, and walks newer than the file. A line on a lawn
    // that keeps close to paving is only drawn wrong.
    const line = sampleLine(points, 1), green = line.map(([x, z]) => onGreen(x, z)), covered = line.map(([x, z]) => onPaving(x, z) || onStreet(x, z));
    for (let i = 0, j = 0; i < line.length; i = j) {
      while (j < line.length && green[j] === green[i]) j++;
      if (green[i] && line.slice(i, j).every(([x, z]) => byPaving(x, z))) covered.fill(true, i, j);
    }
    const left: Pt[][] = [];
    for (let i = 0, j = 0; i < line.length; i = j) {
      while (j < line.length && covered[j] === covered[i]) j++;
      const piece = line.slice(Math.max(0, i - 1), j + 1); // one step into the paving at each end
      if (!covered[i] && piece.length > W.gapLine + 1) left.push(cm(thin(piece, W.smooth)));
    }
    if (covered.some(Boolean)) kept[id] = left;
  }
  return { lines: kept, shapes };
}

/** Plain mapped walks. Those fitted by hand, and the ones with their own surface, keep their shape. */
export const isPlainWalk = (p: PathJson): boolean => p.kind === "sidewalk" && !p.area && !p.pavers && !p.brick && !p.aggregate && p.points.some(([x, z]) => inPlayZone(x, z))
  && !isPeabodyBridgeWay(p.id) && !(p.id in COURT_WALKS) && !(p.id.split("#")[0]! in COMMONS_WALKS) && !p.id.startsWith("park/") && !p.points.some(([x, z]) => inGreekRow(x, z))
  && fittedTerracePaths(p)[0] === p;

if (process.argv[1]?.endsWith("walks.ts")) {
  interface Feature { geometry: { type: "Polygon"; coordinates: Pt[][] } | { type: "MultiPolygon"; coordinates: Pt[][][] } | null; properties: { SURFTYPE?: string | null } }
  const gis = JSON.parse(readFileSync("data/gis/vanderbilt_campus_geodata.json", "utf8")) as Record<string, { features: Feature[] }>;
  const PAVED = new Set(["Brick", "Misc. Structure"]);
  const planted = ["grass", "ground_cover", "other_landscape"].flatMap((layer) => gis[layer]!.features.flatMap(({ geometry: g, properties }) => {
    if (!g || PAVED.has(properties.SURFTYPE ?? "")) return [];
    return (g.type === "Polygon" ? [g.coordinates] : g.coordinates).flatMap((rings) => {
      const local = rings.map((r) => r.map(([lon, lat]): Pt => { const p = toLocal({ lat, lon }); return [p.x, p.z]; }));
      return local[0]?.some(([x, z]) => inPlayZone(x, z)) ? run(ClipType.ctUnion, local.filter((r) => r.length > 3).map((r, i) => oriented(r, i > 0))) : [];
    });
  }));
  const read = <T>(name: string): T => JSON.parse(readFileSync(`public/world/${name}`, "utf8")) as T;
  const paths = read<PathJson[]>("paths.json"), walks = paths.filter(isPlainWalk);
  const built = read<{ footprint: Pt[] }[]>("buildings.json").map((b) => oriented(b.footprint));
  const streets = paths.flatMap((p) => p.kind !== "road" ? [] : p.area ? [oriented(p.points)] : strip(p.points, p.width));
  // Poured paving on the ground is joined to the walks when they are drawn (src/world/fittedPaving.ts). Cutting it out here would leave slivers of grass along it.
  const poured = (p: Pavement): boolean => p.y === undefined && (p.tone === "paving" || p.tone === "patio");
  const fitted = read<{ massing?: Massing }[]>("building-specs.json").flatMap(({ massing }) => massing ? massingKeepOuts({ ...massing, pavements: massing.pavements?.filter((p) => !poured(p)) }).flatMap((k) => k.area ? [oriented(k.points as Pt[])] : []) : []);
  const out = traceWalks({ planted, built, streets, fitted, walks });
  writeFileSync("public/world/walks.json", JSON.stringify(out));
  const left = Object.values(out.lines).flat().length;
  console.log(`${Object.keys(out.lines).length} of ${walks.length} mapped walks drawn as ${out.shapes.length} shapes, ${out.shapes.flat(2).length} points, ${left} stretches still strips`);
}

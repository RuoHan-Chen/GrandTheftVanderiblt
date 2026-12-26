// Lower Broadway: OpenStreetMap (data/osm/broadway.json) and lidar roof heights -> the Broadway part of buildings, paths and roads.
// Run: npm run build:broadway. It replaces only its own entries in public/world, so it works without the campus downloads.
import { readFileSync, writeFileSync } from "node:fs";
import { width, type Lot } from "../../shared/broadway/kit";
import { lotPoint, LOTS, SKIPPED_BUILDINGS } from "../../shared/broadway/lots";
import { BROADWAY, CROSS, curbsAt, downtown, EXTENT, LAWNS, street, toStreet } from "../../shared/broadway/frame";
import { toLatLon, toLocal } from "../../shared/coords";
import type { RoadsJson } from "../../shared/roads";
import { osmToBuildings, type BuildingOut } from "./buildings";
import { osmToPaths, type PathOut } from "./paths";
import { CONFIG } from "../../src/core/config";
import { terrainSurfaceAt } from "../../src/world/buildingFacadeGrade";
import { gradeToPaths } from "../../src/world/pathGrading";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import { buildRoads, type OsmEl } from "./roads";

type El = OsmEl & { type: string; id: number; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[] };
type P = [number, number];
const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
const source = (): El[] => read<{ elements: El[] }>("data/osm/broadway.json").elements;
const at = (g: { lat: number; lon: number }): P => { const f = local(g); return toStreet(f[0], f[1]); };
const local = (g: { lat: number; lon: number }): P => { const l = toLocal(g); return [l.x, l.z]; };

/** The street and its sidewalks, moved to the curbs the elevation scan shows, with their real widths. */
export function broadwayEls(els: readonly El[] = source()): El[] {
  return els.flatMap((e): El[] => {
    const t = e.tags ?? {};
    if (!t.highway || e.type !== "way") return [e];
    const pts = e.geometry!.map(at), move = (f: (p: P) => P): El["geometry"] => pts.map((p) => { const [x, z] = street(...f(p)); return toLatLon({ x, z }); });
    if (t.name === "Broadway") {
      const [n, s] = curbsAt(pts.reduce((a, p) => a + p[0], 0) / pts.length);
      return [{ ...e, tags: { ...t, width: (s - n).toFixed(1) }, geometry: move(([u]) => { const [a, b] = curbsAt(u); return [u, (a + b) / 2]; }) }];
    }
    const cross = CROSS.find((c) => t.highway !== "footway" && t.highway !== "service" && pts.every((p) => Math.abs(p[0] - c.u) < 9));
    if (cross) return [{ ...e, tags: { ...t, width: String(cross.half * 2) } }];
    if (t.footway === "sidewalk" && pts.filter((p) => Math.abs(p[1]) < 18).length > 1 && pts.every((p) => Math.abs(p[1]) < 24)) { // along Broadway: fills the curb to the building line
      return [{ ...e, tags: { ...t, width: "3" }, geometry: move(([u, w]) => { const [n, s] = curbsAt(u); return Math.abs(w) > 18 ? [u, w] : [u, w < 0 ? n - 2.2 : s + 1.9]; }) }];
    }
    if (t.highway === "service" && pts.every((p) => Math.abs(p[1]) < 15)) return []; // valet lanes painted in the street
    if (t.highway === "service" && pts.every((p) => p[0] > -293 && p[0] < -270 && p[1] < 5)) return []; // the ways down to the garage, drawn as one drive (garage-drive)
    return [e];
  });
}

/** The outline of a lot: its front block and whatever stands behind it on the same ground. */
const outline = (l: Lot): P[] => {
  if (l.outline) return l.outline.map(([u, w]): P => [u, w]);
  const xs = [0, width(l), ...(l.blocks ?? []).filter((b) => b.y0 === undefined).flatMap((b) => b.x)], backs = [l.frontDepth ?? l.depth, ...(l.blocks ?? []).filter((b) => b.y0 === undefined).map((b) => b.back[1])];
  const wide = Math.min(...xs) < 0 || Math.max(...xs) > width(l), W = width(l), D = Math.max(...backs), side = (l.blocks ?? []).find((b) => b.x[0] < 0 || b.x[1] > W);
  if (!wide || !side) return [lotPoint(l, 0), lotPoint(l, W), lotPoint(l, W, D), lotPoint(l, 0, D)];
  const x0 = Math.min(0, side.x[0]), x1 = Math.max(W, side.x[1]); // a rear block wider than the front: a T or an L
  return [lotPoint(l, 0), lotPoint(l, W), ...(x1 > W ? [lotPoint(l, W, side.back[0]), lotPoint(l, x1, side.back[0])] : []), lotPoint(l, x1, D), lotPoint(l, x0, D), ...(x0 < 0 ? [lotPoint(l, x0, side.back[0]), lotPoint(l, 0, side.back[0])] : [])];
};

export const broadwayBuildings = (): BuildingOut[] => {
  const heights = read<{ heights: Record<string, number> }>("data/lidar/out/broadway-heights.json").heights;
  const inLot = (b: BuildingOut): boolean => { // a mapped outline whose middle lies in a fitted lot is that lot
    const [u, w] = toStreet(b.footprint.reduce((s, p) => s + p[0], 0) / b.footprint.length, b.footprint.reduce((s, p) => s + p[1], 0) / b.footprint.length);
    return LOTS.some((l) => { const o = outline(l), us = o.map((p) => p[0]), ws = o.map((p) => p[1]); return u > Math.min(...us) && u < Math.max(...us) && w > Math.min(...ws) && w < Math.max(...ws); });
  };
  const mapped = osmToBuildings(source().filter((e) => e.tags?.building && !SKIPPED_BUILDINGS.has(`way/${e.id}`)), heights).filter((b) => !inLot(b));
  return [...mapped, ...LOTS.map((l): BuildingOut => ({ id: l.id, name: l.name, footprint: ccw(outline(l).map(([u, w]) => street(u, w).map((v) => +v.toFixed(2)) as P)), height: l.height }))];
};
const ccw = (r: P[]): P[] => (r.reduce((s, [x, z], i) => { const [a, b] = r[(i + 1) % r.length]!; return s + x * b - a * z; }, 0) < 0 ? [...r].reverse() : r);

/** An approach as wide as its street really is: the generator also counts a service lane that leaves the corner the same way, and paints the stop line
 * over the sidewalk. Lanes are what fits between the middle line and the curb. */
function realArm(j: { x: number; z: number }, a: { yaw: number; half: number; lanes: number; left: number; oneway?: true; name?: string }): { half: number; lanes: number; left: number } {
  const [u, w] = toStreet(j.x, j.z), cross = CROSS.find((c) => Math.abs(c.u - u) < 9), down = Math.cos(a.yaw - (BROADWAY.grid * Math.PI) / 180) > 0; // down: driving toward the river
  const [n, s] = curbsAt(u + (down ? -25 : 25)), half = a.name === "Broadway" ? (s - n) / 2 : cross && Math.abs(w) < 40 ? cross.half : a.half;
  const lanes = Math.max(1, Math.min(a.lanes, Math.floor((a.oneway ? 2 * half : half) / LANE)));
  return { half: +half.toFixed(1), lanes, left: Math.min(a.left, lanes) };
}
/** The heading that puts an approach on its own street where it stops: read further out than the few meters by the corner, which can be skewed. */
function alongRoad(j: { x: number; z: number }, a: { yaw: number; line: number; half: number }, paths: readonly PathOut[]): number {
  const px = j.x - Math.sin(a.yaw) * a.line, pz = j.z - Math.cos(a.yaw) * a.line;
  let best = 9, yaw = a.yaw;
  for (const p of paths) if (p.kind === "road" && !p.area && p.width >= Math.min(5, a.half * 2)) for (let i = 1; i < p.points.length; i++) {
    const [ax, az] = p.points[i - 1]!, [bx, bz] = p.points[i]!, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    if (l < 1 || Math.abs((dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) / l) < 0.85) continue;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (l * l))), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(qx - px, qz - pz);
    if (d < best) { best = d; yaw = Math.atan2(j.x - qx, j.z - qz); }
  }
  return +yaw.toFixed(3);
}
/** Puts downtown corners on their streets: the middle line, the real curbs and the heading of every arm. */
export function fitJunctions(junctions: RoadsJson["junctions"], paths: readonly PathOut[]): void {
  for (const j of junctions) {
    const [u, w] = toStreet(j.x, j.z), [n, s] = curbsAt(u), [x, z] = street(u, (n + s) / 2);
    if (Math.abs(w) < 16 && j.arms.some((a) => a.name === "Broadway")) Object.assign(j, { x: +x.toFixed(2), z: +z.toFixed(2) }); // on the street's middle line, not the mean of its map nodes
    for (const a of j.arms) Object.assign(a, realArm(j, a), { yaw: alongRoad(j, a, paths) });
  }
}
const LANE = 3; // the narrowest lane drawn, meters

/** Walks from the sidewalk to the doors that stand behind a lawn: u, from w, to w. */
const DOOR_WALKS = LOTS.flatMap((l) => l.doors.flatMap((d): [number, number, number][] => { const [u, w] = lotPoint(l, d.x); return LAWNS.some((q) => u > q[0] && u < q[1] && w >= q[2] - 0.1 && w <= q[3] + 0.1) ? [w < 0 ? [u, w, -14] : [u, 14, w]] : []; }));
/** Paving between the buildings: asphalt lots and alleys in every block, brick and concrete squares. */
function grounds(): PathOut[] {
  const area = (id: string, kind: PathOut["kind"], pts: readonly (readonly [number, number])[]): PathOut => ({ id: `broadway/${id}`, kind, width: 0, area: true, points: ccw(pts.map(([u, w]) => street(u, w).map((v) => +v.toFixed(2)) as P)) }) as PathOut;
  const rect = (u0: number, u1: number, w0: number, w1: number): P[] => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]];
  const edges = [EXTENT.u[0], ...CROSS.flatMap((c) => [c.u - c.half - 3.4, c.u + c.half + 3.4])], blocks = Array.from({ length: CROSS.length }, (_, i) => [edges[i * 2]!, edges[i * 2 + 1]!] as const);
  return [
    ...blocks.flatMap(([a, b], i) => [...(i === 2 ? [area("lots-n2w", "road", rect(a, -230.6, -103, -16.4)), area("lots-n2e", "road", rect(-215.2, b, -92, -16.4))] : [area(`lots-n${i}`, "road", rect(a, b, -152, i === 0 ? -29 : i === 6 ? -83 : -16.4))]), ...(i === 2 ? [] : [area(`lots-s${i}`, "road", rect(a, b, i === 0 ? 25 : i === 1 ? 21 : 16.4, 148))])]),
    area("garage-drive", "road", rect(-285.6, -276.1, -95, -16.4)),
    area("arena-plaza", "plaza", [[-267, 12.4], [-135.5, 12.4], [-134.4, 148], [-150, 148], [-150, 30], [-267, 30]]),
    area("paseo", "plaza", rect(-230.4, -215.2, -90, -12)), area("fifth-arcade", "plaza", rect(-230.6, -215.1, -157, -90)), area("fifth-passage", "plaza", rect(-215.1, -135.5, -99, -92)), area("fifth-commerce", "plaza", rect(-275.6, -137, -166.4, -155.4)), area("apple-corner", "plaza", rect(-160, -135.5, -22, -11.2)),
    area("riverfront", "plaza", [[296, -100], [303, -100], [305, -44], [310, -29], [323.5, -21], [324, 0], [332, 38], [333.5, 60], [334, 88], [334, 148], [325, 148], [325, 74], [296, 74]]),
    area("hard-rock-lot", "road", rect(228.8, 281, -30, -15.6)), area("hard-rock-walk", "plaza", rect(228.6, 281, -37.6, -30)),
    ...DOOR_WALKS.map(([u, w0, w1], i) => area(`door-walk${i}`, "plaza", rect(u - 2, u + 2, w0, w1))),
  ];
}

export const broadwayPaths = (): PathOut[] => [...osmToPaths(broadwayEls().filter((e) => e.type === "way") as Parameters<typeof osmToPaths>[0]).filter((p) => p.points.length > 1), ...grounds()];

/** Door sills and sidewalk slopes of every lot, read off the ground as the game grades it. */
function levels(paths: readonly PathOut[], buildings: readonly BuildingOut[]): string {
  const h = new TerrainHeights();
  for (const { cx, cz, terrain } of read<{ chunks: { cx: number; cz: number; terrain: string }[] }>("public/world/terrain.json").chunks) if (cx > 12) { const b = readFileSync(`public/world/${terrain}`); h.set(cx, cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); }
  gradeToPaths(h, paths, { ...CONFIG.terrain.pathGrade, skip: () => false });
  const ground = (u: number, w: number): number => { const [x, z] = street(u, w); return terrainSurfaceAt((a, b) => h.heightAt(a, b), x, z); }, r = (v: number): number => +v.toFixed(2), step = 2;
  const rows = LOTS.map((l) => {
    const W = width(l), base = Math.min(...buildings.find((b) => b.id === l.id)!.footprint.map(([x, z]) => terrainSurfaceAt((a, b) => h.heightAt(a, b), x, z))), mid = ground(...lotPoint(l, W / 2, -0.7));
    const line = (n: number, f: (d: number) => P): number[] => Array.from({ length: Math.ceil(n / step) + 1 }, (_, i) => r(ground(...f(i * step)) - mid));
    const flank = l.flank ? { [l.flank.at]: line(l.depth, (d) => lotPoint(l, l.flank!.at === "left" ? -0.7 : W + 0.7, d)) } : {};
    return `  ${JSON.stringify(l.id)}: ${JSON.stringify({ floor: r(mid - base), step, front: line(W, (d) => lotPoint(l, d, -0.7)), ...flank })},`;
  });
  return rows.join("\n");
}

if (process.argv[1]?.endsWith("build/broadway.ts")) {
  const W = "public/world/", write = (f: string, v: unknown): void => writeFileSync(W + f, JSON.stringify(v));
  const buildings = broadwayBuildings(), paths = broadwayPaths(), far = (e: { id: string }, p: readonly (readonly [number, number])[]): boolean => !e.id.startsWith("road/") && downtown(p[0]![0]); // build:road keeps its own
  write("buildings.json", [...read<BuildingOut[]>(W + "buildings.json").filter((b) => !far(b, b.footprint)), ...buildings]);
  write("paths.json", [...read<PathOut[]>(W + "paths.json").filter((p) => !far(p, p.points)), ...paths]);
  const head = readFileSync("shared/broadway/levels.ts", "utf8").split("export const LEVELS")[0]!;
  writeFileSync("shared/broadway/levels.ts", `${head}export const LEVELS: Readonly<Record<string, Level>> = {\n${levels(paths, buildings)}\n};\n`);
  const empty = { features: [] }, mine = buildRoads(broadwayEls().filter((e) => e.type !== "way" || (e.tags?.highway && e.nodes)), empty, empty, new Set(paths.map((p) => p.id)), []);
  mine.junctions = mine.junctions.filter((j) => j.control === "signal" || j.arms.some((a) => a.name && a.half >= 3)); // two alleys meeting have no stop lines
  for (const j of mine.junctions) if (j.control === "stop") for (const a of j.arms) if (a.half < 2.5) delete a.stops;
  fitJunctions(mine.junctions, paths);
  for (const j of mine.junctions) if (/^Broadway /.test(j.name)) j.arms = j.arms.filter((a) => a.name); // a nameless arm is a way down to a garage
  const old = read<RoadsJson>(W + "roads.json"), all = new Set(read<PathOut[]>(W + "paths.json").map((p) => p.id)), ids = new Set(paths.map((p) => p.id)), keep = <T extends { x: number }>(l: readonly T[]): T[] => l.filter((q) => !downtown(q.x)), spots = (l: readonly P[]): P[] => l.filter((q) => !downtown(q[0]));
  const drawn = new Set(paths.filter((p) => p.kind === "road" && !p.area).map((p) => p.id)); // no lanes for a way that is drawn as a square
  write("roads.json", { ways: { ...Object.fromEntries(Object.entries(old.ways).filter(([id]) => !ids.has(id) && all.has(id))), ...Object.fromEntries(Object.entries(mine.ways).filter(([id]) => drawn.has(id))) }, junctions: [...keep(old.junctions), ...mine.junctions], turns: [...keep(old.turns), ...mine.turns],
    crossings: [...spots(old.crossings), ...mine.crossings], unpainted: [...spots(old.unpainted), ...mine.unpainted], buses: [...spots(old.buses), ...mine.buses] } satisfies RoadsJson);
  console.log(`${buildings.length} buildings, ${paths.length} paths, ${mine.junctions.length} junctions: ${mine.junctions.map((j) => `${j.name} ${j.control}`).join("; ")}`);
}

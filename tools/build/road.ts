// data/osm/road.json and road-under.json -> the streets, sidewalks and buildings along the road to Lower Broadway, in public/world paths.json, roads.json and
// buildings.json. Run: npm run build:road, after the other world builds. It replaces only its own "road/" entries. Building shapes and
// walls are in shared/roadBuildings.ts and reach building-specs.json through tools/build/specs.ts, which build:road runs last.
import { readFileSync, writeFileSync } from "node:fs";
import { downtown, EXTENT, toStreet } from "../../shared/broadway/frame";
import { centroid } from "../../shared/centroid";
import { chunkOf, toLocal } from "../../shared/coords";
import { CONFIG } from "../../src/core/config";
import { WEST_END_LINE } from "../../shared/broadwayRoad";
import { ROAD_EDGE, ROAD_GONE, ROAD_LOOKS, ROAD_NEW, ROAD_OUTLINES } from "../../shared/roadBuildings";
import { bridgeOver, DECK_PIECE } from "../../shared/roadBridges";
import type { Junction, RoadsJson } from "../../shared/roads";
import { buildRoads, type OsmEl } from "./roads";
import { fitJunctions } from "./broadway";
import { osmToBuildings, type BuildingOut } from "./buildings";
import { osmToPaths, type PathOut } from "./paths";

const W = "public/world/";
const read = <T>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
const write = (f: string, v: unknown): void => writeFileSync(W + f, JSON.stringify(v));

type OnRoad = (x: number, z: number) => boolean;
/** Road ground: the chunks baked for it (tools/python/road_terrain.py), and the near end of the downtown bake, where Lower Broadway's own map starts further on. */
export function roadGround(): OnRoad {
  const chunks = new Set(read<{ chunks: { cx: number; cz: number; road?: true }[] }>(W + "terrain.json").chunks.filter((c) => c.road).map((c) => `${c.cx},${c.cz}`));
  return (x, z) => { const c = chunkOf({ x, z }), [u, w] = toStreet(x, z); return chunks.has(`${c.cx},${c.cz}`) || (downtown(x) && u < BROADWAY_STARTS && w > LOT_EDGE && w < EXTENT.w[1]); };
}
const BROADWAY_STARTS = -452; // where tools/build/broadway.ts has its first stretch of street, meters along it
const LOT_EDGE = -75; // north of this the demolition lot has the ground (shared/broadway/testLot.ts)

/** Each way cut to its runs over road ground, one node past each end so it meets its neighbors. The first run keeps the way's id. */
export function onRoadGround(els: readonly OsmEl[], onRoad: OnRoad): OsmEl[] {
  return els.flatMap((e): OsmEl[] => {
    if (e.type !== "way" || !(e.tags?.highway || e.tags?.railway) || !e.geometry) return [];
    const on = e.geometry.map((g) => { const { x, z } = toLocal(g); return onRoad(x, z); });
    const first = on.indexOf(true), end = on.lastIndexOf(true) + 2;
    if (first < 0) return [];
    const from = Math.max(0, first - 1);
    return [{ ...e, geometry: e.geometry.slice(from, end), nodes: e.nodes?.slice(from, end) }];
  });
}

/** What is left of a way the campus map cut off at its edge: the nodes past its last drawn point, on either side. Nothing for a way it moved or drew whole. */
export function restOfWay(e: OsmEl, drawn: readonly (readonly [number, number])[]): OsmEl[] {
  const pts = e.geometry!.map(toLocal), on = pts.map((p) => drawn.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.6)), first = on.indexOf(true), last = on.lastIndexOf(true);
  if (first < 0) return [];
  const cut = (from: number, to: number): OsmEl[] => (to - from > 1 ? [{ ...e, geometry: e.geometry!.slice(from, to), nodes: e.nodes?.slice(from, to) }] : []);
  return [...cut(0, first + 1), ...cut(last, pts.length)].slice(0, 1); // shortcut: one end only, enough while the campus edge crosses each street once
}

/** A footway along a deck, cut where the bridge begins and ends: the pieces on the deck are the bridge's to draw. */
export function deckPieces(p: PathOut): PathOut[] {
  if (!DECK_WALKS.has(p.id)) return [p];
  const line = p.points.flatMap((q, i) => { // a point each meter
    const o = p.points[i - 1];
    if (!o) return [q];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - o[0], q[1] - o[1])));
    return Array.from({ length: n }, (_, k): [number, number] => [o[0] + ((q[0] - o[0]) * (k + 1)) / n, o[1] + ((q[1] - o[1]) * (k + 1)) / n]);
  });
  const on = line.map(([x, z]) => bridgeOver(x, z) !== null);
  const out: PathOut[] = [];
  for (let i = 0; i < line.length;) {
    let end = i;
    while (end + 1 < line.length && on[end + 1] === on[i]) end++;
    const points = line.slice(Math.max(0, i - 1), end + 1);
    if (points.length > 1) out.push({ ...p, id: p.id + (out.length ? `~${out.length}` : "") + (on[i] ? DECK_PIECE : ""), points: [points[0]!, points[points.length - 1]!] }); // the sidewalks on both bridges are straight
    i = end + 1;
  }
  return out;
}
const DECK_WALKS = new Set(["way/735220188", "way/735220197", "way/733664639", "way/733664646"]); // the two sidewalks of each bridge

const FOOT = /^(footway|path|steps|cycleway|pedestrian)$/;
/** Mapped crosswalks, each with the heading of the street it crosses. */
export interface Zebra { x: number; z: number; yaw: number }
function zebras(els: readonly OsmEl[], nodes: readonly OsmEl[]): Zebra[] {
  const marked = new Set(nodes.filter((e) => e.type === "node" && e.tags?.highway === "crossing").map((e) => e.id));
  return els.filter((e) => e.nodes).flatMap((e) => e.nodes!.flatMap((n, i): Zebra[] => {
    if (!marked.has(n)) return [];
    const a = toLocal(e.geometry![Math.max(0, i - 1)]!), b = toLocal(e.geometry![Math.min(e.geometry!.length - 1, i + 1)]!);
    return [{ ...toLocal(e.geometry![i]!), yaw: Math.atan2(b.x - a.x, b.z - a.z) }];
  }));
}

/** Stop lines just behind the mapped crosswalks. An arm without one keeps the builder's guess. */
export function stopBehind(junctions: readonly Junction[], crossings: readonly Zebra[]): void {
  for (const j of junctions) {
    for (const a of j.arms) {
      const s = Math.sin(a.yaw), c = Math.cos(a.yaw), back = crossings.flatMap(({ x, z, yaw }) => { const dx = j.x - x, dz = j.z - z, d = dx * s + dz * c; return Math.abs(Math.sin(yaw - a.yaw)) < 0.5 && Math.abs(dx * c - dz * s) < a.half + 1 && d > 5 && d < MAX_BACK ? [d] : []; });
      if (back.length) a.line = +(Math.min(...back) + STOP_GAP).toFixed(2);
    }
    j.radius = Math.max(...j.arms.map((a) => a.line));
  }
}
const STOP_GAP = 2.7, MAX_BACK = 40; // meters behind the middle of a crosswalk, and the farthest one that can belong to a corner

/** West End Avenue and Broadway come into 16th Avenue side by side, close enough in heading that the builder makes one arm of them. Each has its own stop line on the aerial. */
export function splitWestEnd(junctions: readonly Junction[]): void {
  const j = junctions.find((q) => Math.hypot(q.x - 891, q.z - 675) < 12), i = j?.arms.findIndex((a) => a.name === "West End Avenue") ?? -1;
  if (!j || i < 0) return;
  const { mph } = j.arms[i]!;
  j.arms.splice(i, 1, { yaw: 1.222, line: 32, half: 8, lanes: 3, left: 0, mph, name: "West End Avenue" }, { yaw: 0.67, line: 39, half: 6.4, lanes: 2, left: 0, mph: 35, name: "Broadway" });
  j.radius = Math.max(...j.arms.map((a) => a.line));
}

/** Where a street gains or loses a lane between corners: asphalt that eases the wide part's curb over to the narrow part's. */
export function tapers(roads: readonly (PathOut & { name?: string })[]): PathOut[] {
  const key = (p: readonly [number, number]): string => p.join(), ends = new Map<string, { road: PathOut & { name?: string }; next: [number, number] }[]>();
  for (const road of roads) {
    const p = road.points, n = p.length;
    for (const [at, next] of [[p[0]!, p[1]!], [p[n - 1]!, p[n - 2]!]] as const) ends.set(key(at), [...ends.get(key(at)) ?? [], { road, next }]);
  }
  return [...ends].flatMap(([at, two], i): PathOut[] => {
    if (two.length !== 2 || !two[0]!.road.name || two[0]!.road.name !== two[1]!.road.name || two[0]!.road.width === two[1]!.road.width) return [];
    const [wide, thin] = [...two].sort((a, b) => b.road.width - a.road.width) as [typeof two[0], typeof two[0]], [x, z] = at.split(",").map(Number) as [number, number];
    const l = Math.hypot(thin.next[0] - x, thin.next[1] - z), dx = (thin.next[0] - x) / l, dz = (thin.next[1] - z) / l, run = Math.min(TAPER, l);
    const p = (s: number, w: number): [number, number] => [+(x + dx * s + dz * w).toFixed(2), +(z + dz * s - dx * w).toFixed(2)], a = wide.road.width / 2, b = thin.road.width / 2;
    return [{ id: `taper/${i}`, kind: "road", width: 0, area: true, points: [p(-0.3, -a), p(run, -b), p(run, b), p(-0.3, a)] }];
  });
}
const TAPER = 14; // meters a curb takes to ease over by one lane

/** The interstate and its ramps, with the shoulders the map leaves out. */
const freeway = (e: OsmEl): OsmEl => { const ramp = e.tags!.highway !== "motorway", lanes = parseInt(e.tags!.lanes ?? "", 10) || (ramp ? 1 : 3); return { ...e, tags: { ...e.tags, highway: "motorway", width: String(lanes * CONFIG.freeway.lane + 2 * CONFIG.freeway.shoulder), ...(ramp ? { maxspeed: "35" } : {}) } }; };

/** Every mapped building whose middle is on road ground. Heights: the lidar flight, or a guess for what was built after it. */
export function roadBuildings(onRoad: OnRoad = roadGround()): BuildingOut[] {
  const lidar = read<Record<string, { mid: number }>>("data/lidar/out/road-heights.json");
  return osmToBuildings(read<{ elements: Parameters<typeof osmToBuildings>[0] }>("data/osm/road.json").elements).flatMap((mapped): BuildingOut[] => {
    const b = { ...mapped, footprint: ROAD_OUTLINES[mapped.id] ?? mapped.footprint }, { x, z } = centroid(b.footprint), look = ROAD_LOOKS[b.id];
    if (!(onRoad(x, z) || ROAD_EDGE.has(b.id)) || ROAD_GONE.has(b.id)) return [];
    const name = look?.name ?? b.name, tops = look?.blocks.map((k) => k.top) ?? [];
    return [{ ...b, id: `road/${b.id}`, ...(name ? { name } : {}), height: look ? look.height ?? Math.max(...tops) : ROAD_NEW[b.id] ?? Math.max(3, lidar[b.id]?.mid ?? b.height) }];
  });
}

if (process.argv[1]?.endsWith("build/road.ts")) {
  const onRoad = roadGround(), mine = (id: string): boolean => id.startsWith("road/");
  const paths = read<PathOut[]>(W + "paths.json").filter((p) => !mine(p.id)), have = new Map(paths.map((p) => [p.id, p.points]));
  const mapped = onRoadGround(read<{ elements: OsmEl[] }>("data/osm/road.json").elements.filter((e) => !ROAD_GONE.has(`way/${e.id}`)), onRoad);
  const els = mapped.flatMap((e) => { const drawn = have.get(`way/${e.id}`), at = toLocal(e.geometry![0]!); return !drawn ? [e] : downtown(at.x) ? [] : restOfWay(e, drawn); });
  const added = osmToPaths(els as Parameters<typeof osmToPaths>[0]).filter((p) => p.points.length > 1);
  const wide = read<{ elements: OsmEl[] }>("data/osm/road-under.json").elements, under = onRoadGround(wide, onRoad).filter((e) => !have.has(`way/${e.id}`)), empty = { features: [] };
  const freeways = under.filter((e) => e.tags!.highway && e.tags!.bridge !== "yes").map(freeway), fast = osmToPaths(freeways as Parameters<typeof osmToPaths>[0]); // shortcut: ramps on bridges of their own are left out, until the ground can have more decks
  const lots = osmToPaths(wide.filter((e) => !e.tags?.highway && !e.tags?.railway) as Parameters<typeof osmToPaths>[0]).filter((p) => p.area && !have.has(p.id) && p.points.every(([x, z]) => onRoad(x, z)));
  const names = new Map(read<{ elements: OsmEl[] }>("data/osm/road.json").elements.map((e) => [`way/${e.id}`, e.tags?.name])), seam = WEST_END_LINE[0]!;
  const campusEnd = paths.filter((p) => names.get(p.id) === "West End Avenue" && p.points.some(([x, z]) => Math.hypot(x - seam[0], z - seam[1]) < 1)); // the campus pieces that meet there differ in width
  const rails = under.filter((e) => e.tags!.railway).map((e): PathOut => ({ id: `way/${e.id}`, kind: "rail", width: CONFIG.railYard.ballast, points: e.geometry!.map((g) => { const { x, z } = toLocal(g); return [+x.toFixed(2), +z.toFixed(2)]; }) }));
  write("paths.json", [...paths, ...[...added.flatMap(deckPieces), ...fast, ...rails, ...lots, ...tapers([...added.filter((p) => p.kind === "road" && !p.area), ...campusEnd].map((p) => ({ ...p, name: names.get(p.id) })))].map((p) => ({ ...p, id: `road/${p.id}` }))]);
  const streets = els.filter((e) => !FOOT.test(e.tags!.highway!)); // a footway through a corner would count as two more lanes
  const whole = mapped.filter((e) => !downtown(toLocal(e.geometry![0]!).x) && !FOOT.test(e.tags!.highway!) && !els.some((q) => q.id === e.id)); // campus streets that end on road ground: still an arm of the corner there
  const built = buildRoads([...streets, ...whole, ...wide.filter((e) => e.type !== "way")], empty, empty, new Set([...streets, ...whole].map((e) => `way/${e.id}`)), []);
  built.junctions = built.junctions.filter((j) => j.control === "signal" || j.arms.some((a) => a.name && a.half >= 3)); // as downtown: two alleys meeting have no stop lines
  splitWestEnd(built.junctions);
  stopBehind(built.junctions.filter((j) => !downtown(j.x)), zebras([...streets, ...whole], wide));
  fitJunctions(built.junctions.filter((j) => downtown(j.x)), [...paths, ...added]);
  const old = read<RoadsJson>(W + "roads.json");
  // Junction lists carry no ids, so a rerun drops what it added last time by place: everything on road ground.
  const off = (x: number, z: number): boolean => !onRoad(x, z);
  const spots = <T extends readonly [number, number]>(l: readonly T[]): T[] => l.filter((q) => off(q[0], q[1])), boxes = <T extends { x: number; z: number }>(l: readonly T[]): T[] => l.filter((q) => off(q.x, q.z));
  const fresh = <T extends readonly [number, number]>(l: readonly T[]): T[] => l.filter((q) => !off(q[0], q[1])), freshBoxes = <T extends { x: number; z: number }>(l: readonly T[]): T[] => l.filter((q) => !off(q.x, q.z));
  const drawn = new Set(added.filter((p) => p.kind === "road" && !p.area).map((p) => p.id)); // as downtown: no lanes for footways and squares
  for (const [id, w] of Object.entries(buildRoads(freeways, empty, empty, null, []).ways)) { built.ways[id] = { ...w, posted: undefined, freeway: true }; drawn.add(id); } // apart, so no ramp gets a stop sign
  write("roads.json", { ways: { ...Object.fromEntries(Object.entries(old.ways).filter(([id]) => !mine(id))), ...Object.fromEntries(Object.entries(built.ways).filter(([id]) => drawn.has(id)).map(([id, w]) => [`road/${id}`, w])) },
    junctions: [...boxes(old.junctions), ...freshBoxes(built.junctions)], turns: [...boxes(old.turns), ...freshBoxes(built.turns)],
    crossings: [...spots(old.crossings), ...fresh(built.crossings)], unpainted: [...spots(old.unpainted), ...fresh(built.unpainted)], buses: [...spots(old.buses), ...fresh(built.buses)] } satisfies RoadsJson);
  const buildings = read<BuildingOut[]>(W + "buildings.json").filter((b) => !mine(b.id)), taken = new Set(buildings.map((b) => `road/${b.id}`));
  const ours = roadBuildings(onRoad).filter((b) => !taken.has(b.id));
  write("buildings.json", [...buildings, ...ours]);
  console.log(`${ours.length} buildings, ${added.length} road paths, ${built.junctions.length} junctions`);
}

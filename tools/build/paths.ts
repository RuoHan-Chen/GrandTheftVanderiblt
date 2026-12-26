// OSM ways -> public/world/paths.json (local meters). Run: npm run build:paths
import { COMMONS_WALKS, COMMONS_WALK_WIDTH } from "../../shared/commonsWalks";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chunkName, chunkOf, toLocal } from "../../shared/coords";
import { CONFIG } from "../../src/core/config";
import { fitGreekRow } from "./greekRowPaths";
import { PARK_PATHS, RETIRED_PATHS } from "../../shared/centennialPark";
import { CORNER_PATHS, CORNER_RETIRED_PATHS } from "../../shared/midtownCorner";
import { correctPath } from "./pathCorrections";

export type PathKind = "road" | "sidewalk" | "steps" | "lawn" | "plaza" | "water" | "rail";
export interface PathOut { id: string; kind: PathKind; width: number; points: [number, number][]; holes?: [number, number][][]; area?: true; pavers?: true }
interface OsmWay { type: string; id: number; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[]; members?: { role?: string; geometry?: { lat: number; lon: number }[] }[] }

const ROADS = new Set(["motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "living_street", "service", "primary_link", "secondary_link"]);
const WALKS = new Set(["footway", "path", "pedestrian", "cycleway", "track"]);
const LAWN = new Set(["park", "garden", "dog_park"]);
const LAWN_LANDUSE = new Set(["grass", "recreation_ground", "meadow"]);
const PLAZA = new Set(["pitch", "playground"]);

const C = CONFIG.paths;

// Width: explicit OSM width, else lanes, else the per-highway default.
export function widthFor(tags: Record<string, string>): number {
  const w = parseFloat(tags.width ?? "");
  if (Number.isFinite(w) && w > 0) return w;
  const hw = tags.highway ?? "";
  const lanes = parseFloat(tags.lanes ?? "");
  if (ROADS.has(hw) && Number.isFinite(lanes) && lanes > 0) return lanes * C.laneWidth;
  return C.widths[hw] ?? (ROADS.has(hw) ? C.defaultRoadWidth : C.defaultPathWidth);
}

// Returns null for ways that should not be drawn (tunnels, buildings, unknown tags).
// Steps are a flat ribbon stub. shortcut: no stair geometry or slope, upgrade when terrain lands.
export function classify(tags: Record<string, string>, closed: boolean): { kind: PathKind; area: boolean } | null {
  const hw = tags.highway;
  if (hw) {
    if (tags.tunnel && tags.tunnel !== "no" && tags.tunnel !== "building_passage") return null;
    if (hw === "steps") return { kind: "steps", area: false };
    if (ROADS.has(hw)) return { kind: "road", area: false };
    if (WALKS.has(hw)) return { kind: "sidewalk", area: false };
    return null;
  }
  if (!closed) return null;
  if ((tags.leisure && LAWN.has(tags.leisure)) || (tags.landuse && LAWN_LANDUSE.has(tags.landuse))) return { kind: "lawn", area: true };
  if (tags.leisure && PLAZA.has(tags.leisure)) return { kind: "plaza", area: true };
  if (tags.natural === "water" && tags.water !== "basin" && tags.intermittent !== "yes") return { kind: "water", area: true };
  if (tags.amenity === "parking" && !tags.building && tags.parking !== "multi-storey") return { kind: "road", area: true };
  return null;
}

const PATH_WIDTHS: Record<number, number> = {
  750333729: 10.8, // Medical Center Drive runs three lanes between the two hospital fronts.
  // Centennial Park, measured on the satellite view. The promenades themselves are in shared/centennialPark.ts.
  544397748: 3.8, 957722220: 3.8, 957722221: 3.8,
  628209105: 3.2, 764080473: 3.2, 628234997: 3.2, 633809108: 4.8, 1442001874: 4.8, 1442001870: 4.8, 628221732: 4.8, 957699071: 1.8, // lake loop, Musicians Corner loop, the old lawn drive, garden path
};

/** Puts the retraced Ingram Commons walks in place of the mapped ones, and adds the ones the map leaves out. */
function retraceCommons(paths: PathOut[]): PathOut[] {
  const lines = (id: string): PathOut[] => COMMONS_WALKS[id]!.lines.map((points, i) => ({ id: i ? `${id}#${i}` : id, kind: COMMONS_WALKS[id]!.kind, width: COMMONS_WALK_WIDTH, points: points.map(([x, z]) => [x, z]) }));
  if (!paths.some((p) => p.id in COMMONS_WALKS)) return paths; // another map area, or a test's own ways
  const added = Object.keys(COMMONS_WALKS).filter((id) => !id.startsWith("way/")).flatMap(lines);
  return [...paths.flatMap((p) => p.id in COMMONS_WALKS ? lines(p.id) : [p]), ...added];
}

export function osmToPaths(els: OsmWay[]): PathOut[] {
  const out: PathOut[] = [];
  const toPts = (g: { lat: number; lon: number }[]) =>
    g.map((p) => { const l = toLocal(p); return [+l.x.toFixed(2), +l.z.toFixed(2)] as [number, number]; });
  for (const e of els) {
    if (!e.tags) continue;
    if (e.type === "relation" && e.tags.natural === "water" && e.members) {
      const outers = e.members.filter((m) => m.role === "outer" && (m.geometry?.length ?? 0) >= 4).map((m) => toPts(m.geometry!.slice(0, -1)));
      const inners = e.members.filter((m) => m.role === "inner" && (m.geometry?.length ?? 0) >= 4).map((m) => toPts(m.geometry!.slice(0, -1)));
      outers.forEach((points, i) => out.push({ id: outers.length > 1 ? `relation/${e.id}#${i}` : `relation/${e.id}`, kind: "water", width: 0, points, ...(inners.length ? { holes: inners } : {}), area: true }));
      continue;
    }
    if (e.type !== "way" || !e.geometry || e.geometry.length < 2) continue;
    if (CONFIG.replacedPaths.includes(`way/${e.id}`) || RETIRED_PATHS.has(`way/${e.id}`) || CORNER_RETIRED_PATHS.has(`way/${e.id}`)) continue; // replaced by fitted paving
    const g = e.geometry;
    const closed = g.length >= 4 && g[0]!.lat === g[g.length - 1]!.lat && g[0]!.lon === g[g.length - 1]!.lon;
    const c = classify(e.tags, closed);
    if (!c) continue;
    const points = correctPath(`way/${e.id}`, toPts(g));
    const width = PATH_WIDTHS[e.id] ?? +widthFor(e.tags).toFixed(2);
    out.push({ id: `way/${e.id}`, kind: c.kind, width: c.area ? 0 : width, points, ...(c.area ? { area: true as const } : {}) });
  }
  fitGreekRow(out);
  return retraceCommons(out);
}

/** Streets the campus download left out, from the wider road download: every named or numbered street with ground under it, cut a step past the edge of the ground.
 * Parking lanes and driveways are left out, since fitted landscaping stands on some of them. */
export function missingStreets(roads: OsmWay[], have: ReadonlySet<string>, onGround: (x: number, z: number) => boolean): PathOut[] {
  const streets = roads.filter((e) => e.tags?.highway && e.tags.highway !== "service" && !have.has(`way/${e.id}`));
  return osmToPaths(streets).filter((p) => p.kind === "road").flatMap((p) => {
    const on = p.points.map(([x, z]) => onGround(x, z)), first = on.indexOf(true);
    return first < 0 ? [] : [{ ...p, points: p.points.slice(Math.max(0, first - 1), on.lastIndexOf(true) + 2) }];
  });
}

if (process.argv[1]?.endsWith("paths.ts")) {
  const els = JSON.parse(readFileSync("data/osm/campus.json", "utf8")).elements as OsmWay[];
  if (!existsSync("data/roads/osm.json")) throw new Error("No road data yet, run npm run data:roads"); // without it the map would lose streets
  const roads = JSON.parse(readFileSync("data/roads/osm.json", "utf8")).elements as OsmWay[], mapped = osmToPaths(els);
  const streets = missingStreets(roads, new Set(mapped.map((p) => p.id)), (x, z) => existsSync(`public/world/${chunkName(chunkOf({ x, z }))}.terrain.bin`));
  const paths = [...mapped, ...streets, ...[...PARK_PATHS, ...CORNER_PATHS].map((p) => ({ ...p, points: p.points.map(([x, z]): [number, number] => [+x.toFixed(2), +z.toFixed(2)]) }))];
  mkdirSync("public/world", { recursive: true });
  writeFileSync("public/world/paths.json", JSON.stringify(paths));
  const counts: Record<string, number> = {};
  for (const p of paths) counts[p.kind] = (counts[p.kind] ?? 0) + 1;
  console.log(`${paths.length} paths written`, counts);
}

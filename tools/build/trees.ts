// Campus GIS tree inventory (data/gis/, gitignored, copied by hand) merged with lidar trees, plus OSM benches -> public/world/trees.json (local meters). Run: npm run build:trees
// shortcut: OSM natural=tree points are ignored (lidar already covers them), add them if lidar misses street trees.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { BuildingSpec } from "../../shared/buildingSpecs";
import { toLocal } from "../../shared/coords";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { inArea } from "../../src/world/groundCover";
import { KISSAM_FRONT_BENCHES, KISSAM_FRONT_PAVING, KISSAM_GRID, inKissamFront } from "../../shared/kissamFrontFit";
import { pavementLift } from "../../src/world/buildingPaving";
import { inPlayZone } from "../../shared/playZone";
import { fitChaffinTrees } from "./chaffinTrees";
import { offCommonsWalks } from "./commonsTrees";
import { moveOntoLawn } from "./lawn";
import { settle, worldSite } from "./settle";
import { isGone, mergeInventory, type InventoryTree, type TreeOut } from "./inventory";

interface OsmNode { type: string; lat?: number; lon?: number; tags?: Record<string, string> }
export interface BenchOut { x: number; z: number; yaw: number; lift?: number }

// Fit the LiDAR detections to the planted strip at Kissam and the beds beside Moore's entry.
const warrenMoorePlantings = new Map<string, TreeOut>([
  ["84.64,98.29", { x: 89.51, z: 102.38, height: 3.2, crownRadius: 1.05 }],
  ["54.64,129.29", { x: 52.65, z: 126.87, height: 5, crownRadius: 2.4 }],
  ["59.64,131.29", { x: 51.82, z: 123.61, height: 6, crownRadius: 2.5 }],
  ["58.64,133.29", { x: 59.3, z: 132.78, height: 5.7, crownRadius: 2.55 }],
]);

const MAYFIELD_TREE_PLACEMENTS = new Map([
  ["-295.36,-927.71", { x: -294.86, z: -929.21 }],
  ["-309.36,-933.71", { x: -308.36, z: -934.71 }],
]);

export function fitMayfieldTrees(trees: readonly TreeOut[]): TreeOut[] {
  return trees.map((tree) => {
    // Shift the modeled trunks from the brick walk into the adjacent planting strips.
    const position = MAYFIELD_TREE_PLACEMENTS.get(`${tree.x},${tree.z}`);
    return position ? { ...tree, ...position } : tree;
  });
}

interface TreeFeature {
  geometry: { coordinates: [number, number] };
  properties: { GENUS: string | null; DBH: number | null; CONDITION: string | null; STATUS: string | null };
}

function readInventory(): InventoryTree[] {
  const { trees } = JSON.parse(readFileSync("data/gis/vanderbilt_campus_geodata.json", "utf8")) as { trees: { features: TreeFeature[] } };
  return trees.features.map(({ geometry: { coordinates: [lon, lat] }, properties: p }) => {
    const genus = p.GENUS?.trim();
    return { ...toLocal({ lat, lon }), dbh: p.DBH ?? 0, ...(genus ? { genus } : {}), gone: isGone(p.CONDITION, p.STATUS) };
  }).filter(({ x, z }) => inPlayZone(x, z));
}

type Ring = [number, number][];
interface AreaFeature { geometry: { type: string; coordinates: unknown } | null; properties: { SURFTYPE: string | null } }

/** True on GIS lawn or planting, and not under a fitted building's patio, deck or plaza (those cover the lawn outline). */
function softGround(): { soft: (x: number, z: number) => boolean; onPaving: (x: number, z: number) => boolean } {
  const gis = JSON.parse(readFileSync("data/gis/vanderbilt_campus_geodata.json", "utf8")) as Record<string, { features: AreaFeature[] }>;
  const planted = new Set(["Mulch", "Planter", "Dirt"]);
  const areas = ["grass", "ground_cover", "other_landscape"].flatMap((layer) => gis[layer]!.features.flatMap(({ geometry: g, properties: p }) => {
    if (!g || (layer === "other_landscape" && !planted.has(p.SURFTYPE ?? ""))) return [];
    const polygons = (g.type === "Polygon" ? [g.coordinates] : g.coordinates) as [number, number][][][];
    return polygons.filter((rings) => rings[0]?.length).map((rings) => ({ kind: layer, rings: rings.map((r) => r.map(([lon, lat]): [number, number] => { const q = toLocal({ lat, lon }); return [q.x, q.z]; })) }));
  }));
  const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as BuildingSpec[];
  const paved = specs.flatMap(({ massing: m }) => !m ? [] : [
    ...(m.pavements ?? []).filter((p) => p.tone !== "lawn").map((p) => ({ kind: "paved", rings: [p.points.map(([u, w]) => gridPoint(m.grid, u, w))] })),
    ...(m.slabs ?? []).map(({ u, w }) => ({ kind: "paved", rings: [([[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]] as Ring).map(([a, b]) => gridPoint(m.grid, a, b))] })),
  ]);
  // Bounding boxes first: testing every outline for every sample spot takes many minutes.
  const boxed = (list: typeof areas) => list.map((a) => {
    const xs = a.rings[0]!.map((p) => p[0]), zs = a.rings[0]!.map((p) => p[1]);
    return { a, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  const inside = (list: ReturnType<typeof boxed>) => (x: number, z: number) => list.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inArea(x, z, b.a));
  const onPlanting = inside(boxed(areas)), onPaving = inside(boxed(paved));
  return { soft: (x, z) => onPlanting(x, z) && !onPaving(x, z), onPaving };
}

export function osmToBenches(els: OsmNode[]): BenchOut[] {
  const out: BenchOut[] = [];
  for (const e of els) {
    if (e.type !== "node" || e.tags?.amenity !== "bench" || e.lat === undefined || e.lon === undefined) continue;
    const p = toLocal({ lat: e.lat, lon: e.lon });
    const dir = parseFloat(e.tags.direction ?? ""); // compass degrees, bench faces this way; model faces +z (north)
    out.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: Number.isFinite(dir) ? +((dir * Math.PI) / 180).toFixed(3) : 0 });
  }
  return out;
}

if (process.argv[1]?.endsWith("trees.ts")) {
  const { trees: raw } = JSON.parse(readFileSync("data/lidar/out/trees.json", "utf8")) as { trees: TreeOut[] };
  const fitted = fitMayfieldTrees(raw.map((tree) => warrenMoorePlantings.get(`${tree.x},${tree.z}`) ?? tree));
  const merged = mergeInventory(fitted, readInventory(), new Set(fitted.filter((tree, i) => tree !== raw[i])));
  const { margin, maxMove, step } = CONFIG.trees.lawn, { soft, onPaving } = softGround();
  const moved = moveOntoLawn(merged, soft, margin, maxMove, step);
  // A trunk still on a fitted patio or deck has no lawn close enough, so it goes. Plain sidewalk trees stay.
  const trees = offCommonsWalks(moved.filter((t) => !onPaving(t.x, t.z)));
  console.log(`${moved.filter((t, i) => t !== merged[i]).length} trees moved onto lawn, ${moved.length - trees.length} removed from patios`);
  const benches = osmToBenches(JSON.parse(readFileSync("data/osm/campus.json", "utf8")).elements).filter(({ x, z }) => !inKissamFront(x, z));
  const lift = pavementLift(KISSAM_FRONT_PAVING[0]!);
  for (const bench of KISSAM_FRONT_BENCHES) {
    const [x, z] = gridPoint(KISSAM_GRID, bench.u, bench.w);
    benches.push({ x: +x.toFixed(2), z: +z.toFixed(2), yaw: +(bench.yaw * Math.PI / 180).toFixed(3), lift });
  }
  const settled = settle({ trees, benches }, worldSite());
  mkdirSync("public/world", { recursive: true });
  writeFileSync("public/world/trees.json", JSON.stringify({ trees: fitChaffinTrees(settled.trees), benches: settled.benches }));
  console.log(`${settled.trees.length} trees, ${settled.benches.length} benches written (${settled.moved} moved to open ground, ${settled.dropped} dropped)`);
}

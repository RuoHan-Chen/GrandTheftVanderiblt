// Parking lots round campus. tools/build/parkingOutlines.json holds the outlines OpenStreetMap has and data/osm/campus.json lacks (December 2026).
// They become asphalt in paths.json, and every lot that nobody has built by hand gets its stalls and cars in public/world/parking.json.
// Run after build:paths and build:specs, then tools/build/settle.ts: npm run build:parking. Safe to run again.
import { readFileSync, writeFileSync } from "node:fs";
import { layStalls, stallLines, type Stall } from "../../src/props/parkingLot";
import { buildSegIndex, clearance, pointInPolygon } from "../../src/props/streetProps";
import { fittedPaving } from "../../src/world/fittedPaving";
import type { PathJson } from "../../src/world/paths";
import { RETIRED_PATHS } from "../../shared/centennialPark";
import { CORNER_RETIRED_PATHS, LOTS } from "../../shared/midtownCorner";
import { CONFIG } from "../../src/core/config";
import { STRIPS, stripCars } from "../../shared/strips";

type Pt = [number, number];
const W = "public/world/", read = <T>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T, P = CONFIG.parkingLots;
const outlines = read<{ id: string; ring: Pt[] }[]>("tools/build/parkingOutlines.json"), homes = read<{ footprint: Pt[] }[]>(`${W}buildings.json`).map((b) => b.footprint), had = new Set(outlines.map((o) => o.id));
const box = (r: readonly Pt[]): [number, number, number, number] => [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))];
const within = (rings: readonly (readonly Pt[])[]): ((x: number, z: number) => boolean) => { const all = rings.map((r) => [box(r), r] as const); return (x, z) => all.some(([b, r]) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && pointInPolygon(x, z, r)); };
const inHome = within(homes), walls = buildSegIndex(homes.map((f) => ({ points: [...f, f[0]!], half: 0 })));
const fitted = fittedPaving(read<Parameters<typeof fittedPaving>[0] extends Iterable<infer S> ? S[] : never>(`${W}building-specs.json`)).filter((p) => p.area), inFitted = within(fitted.map((p) => p.points as Pt[]));
/** Share of a lot that something covers, by a grid of samples. */
const share = (ring: readonly Pt[], on: (x: number, z: number) => boolean): number => { const [x0, z0, x1, z1] = box(ring), step = Math.max(1.5, Math.hypot(x1 - x0, z1 - z0) / 40); let n = 0, k = 0; for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) if (pointInPolygon(x, z, ring)) { n++; if (on(x, z)) k++; } return n ? k / n : 1; };

const others = read<PathJson[]>(`${W}paths.json`).filter((p) => !had.has(p.id)), paved = within(others.filter((p) => p.kind === "road" && p.area).map((p) => p.points as Pt[]));
// not under a garage, not where a fit or an earlier lot already lays the ground, and not in a place that was built anew by hand
const redone = (id: string): boolean => RETIRED_PATHS.has(id) || CORNER_RETIRED_PATHS.has(id) || CONFIG.replacedPaths.includes(id)
  || id === "way/573984108"; // it would level the slope a back door on 18th Avenue is set into
const fresh = outlines.filter((o) => !redone(o.id) && share(o.ring, inHome) < 0.35 && share(o.ring, inFitted) < 0.4 && share(o.ring, paved) < 0.5);
const paths: PathJson[] = [...others, ...fresh.map((o): PathJson => ({ id: o.id, kind: "road", width: 0, area: true, points: o.ring }))];
writeFileSync(`${W}paths.json`, JSON.stringify(paths));

const lines = paths.filter((p) => !p.area), roads = lines.filter((p) => p.kind === "road"), streets = buildSegIndex(roads.filter((p) => p.width >= CONFIG.paths.streetWidth).map((p) => ({ points: p.points, half: p.width / 2 })));
const walks = buildSegIndex(lines.filter((p) => p.kind === "sidewalk").map((p) => ({ points: p.points, half: p.width / 2 }))), beds = within(read<{ rings: Pt[][] }[]>(`${W}ground.json`).map((g) => g.rings[0]!).filter(Boolean));
const parked = STRIPS.flatMap((s) => (s.cars ? stripCars(s) : [])), midtown = LOTS.length; // lots that have cars of their own stay as they are
const lots = paths.filter((p) => p.kind === "road" && p.area && p.points[0]![0] < 1700 && !p.id.startsWith("strip/")).flatMap((p) => {
  const ring = p.points as Pt[], [x0, z0, x1, z1] = box(ring);
  if (share(ring, inFitted) > 0.4 || parked.some((c) => pointInPolygon(c.x, c.z, ring))) return [];
  const lanes = roads.filter((r) => r.width < CONFIG.paths.streetWidth).flatMap((r) => { // the parts of the drives inside the lot
    const out: Pt[][] = []; let run: Pt[] = [];
    for (let i = 1; i < r.points.length; i++) { const a = r.points[i - 1]! as Pt, b = r.points[i]! as Pt, m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (m[0] > x0 - 1 && m[0] < x1 + 1 && m[1] > z0 - 1 && m[1] < z1 + 1 && pointInPolygon(...m, ring)) run.push(...(run.length ? [b] : [a, b])); else { if (run.length) out.push(run); run = []; } }
    return run.length ? [...out, run] : out;
  });
  const stalls = layStalls(ring, lanes, (x, z) => inHome(x, z) || clearance(walls, x, z) < P.clearWall || clearance(streets, x, z) < P.clearRoad || clearance(walks, x, z) < 0.2 || inFitted(x, z) || beds(x, z));
  if (!stalls.length) return [];
  const r2 = (v: number): number => +v.toFixed(2), cars = stalls.flatMap(({ x, z, yaw }: Stall, i): [number, number, number, number][] => { const roll = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; return roll < P.share ? [[r2(x), r2(z), r2(yaw + (i % 4 === 0 ? Math.PI : 0)), Math.floor(roll * 9973) % CONFIG.midtown.parked.variants.length]] : []; });
  return [{ id: p.id, ring, lines: stallLines(stalls).map(([a, b]) => [...a, ...b]), cars }];
});
writeFileSync(`${W}parking.json`, JSON.stringify(lots));
console.log(`${fresh.length} of ${outlines.length} new lots paved, ${lots.length} lots with ${lots.reduce((n, l) => n + l.lines.length, 0)} lines and ${lots.reduce((n, l) => n + l.cars.length, 0)} cars (${midtown} lots at 21st and Grand have their own)`);

// Moves the sidewalks that lie half on a road out to its curb, in public/world/paths.json. Safe to run again. Run after build:paths, then
// tools/build/settle.ts: npm run build:curbside.
import { readFileSync, writeFileSync } from "node:fs";
import { buildSegIndex, clearance, pointInPolygon } from "../../src/props/streetProps";
import { walksToCurb, type CurbWay } from "../../src/props/curbside";
import { taperRoads } from "../../src/props/roadTaper";

const W = "public/world/", ways = JSON.parse(readFileSync(`${W}paths.json`, "utf8")) as CurbWay[], homes = (JSON.parse(readFileSync(`${W}buildings.json`, "utf8")) as { footprint: [number, number][] }[]).map((b) => b.footprint);
const walls = buildSegIndex(homes.map((f) => ({ points: [...f, f[0]!], half: 0 })));
const byHand = new Set([...readFileSync("src/world/paths.ts", "utf8").matchAll(/"(way\/\d+)"/g)].map((m) => m[1]!)); // these get their lines in src/world/paths.ts
const inside = (x: number, z: number): boolean => homes.some((f) => Math.abs(f[0]![0] - x) < 200 && Math.abs(f[0]![1] - z) < 200 && pointInPolygon(x, z, f));
const tapered = taperRoads(ways), out = walksToCurb(tapered, (x, z, r) => clearance(walls, x, z) < r || inside(x, z), byHand);
writeFileSync(`${W}paths.json`, JSON.stringify(ways.map((w, i) => (w.kind === "sidewalk" ? { ...w, points: out.ways[i]!.points } : w))));
console.log(`${out.moved.length} sidewalks moved out to the curb`);

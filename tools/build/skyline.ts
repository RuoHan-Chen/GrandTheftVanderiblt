// data/osm/skyline.json -> public/world/skyline.json: tall buildings as footprint and height. Run: npx tsx tools/build/skyline.ts
import { readFileSync, writeFileSync } from "node:fs";
import { toLocal } from "../../shared/coords";
import type { SkylineJson } from "../../src/world/cityTiles";

type Geo = { lat: number; lon: number }[];
interface El { type: string; tags: Record<string, string>; geometry?: Geo; members?: { role: string; geometry?: Geo }[] }
const { elements } = JSON.parse(readFileSync("data/osm/skyline.json", "utf8")) as { elements: El[] };

const height = (t: Record<string, string>): number => parseFloat(t.height ?? "") || 3.8 * Number(t["building:levels"]);
const rings = elements.flatMap((e) => (e.geometry ? [e.geometry] : (e.members ?? []).filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry!))
  .filter((g) => g.length >= 4).map((g) => ({ part: !!e.tags["building:part"], h: height(e.tags), p: g.flatMap((q) => { const l = toLocal(q); return [Math.round(l.x), Math.round(l.z)]; }) })));

const inside = (x: number, z: number, p: number[]): boolean => {
  let hit = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1]! > z !== p[j + 1]! > z && x < p[i]! + ((z - p[i + 1]!) / (p[j + 1]! - p[i + 1]!)) * (p[j]! - p[i]!)) hit = !hit;
  return hit;
};
const parts = rings.filter((r) => r.part);
// A building drawn in parts (the AT&T spires) keeps a lower block under them, so the shape on top shows.
const towers = rings.map(({ p, h, part }) => ({ p, h: Math.round(!part && parts.some((q) => inside(q.p[0]!, q.p[1]!, p)) ? h * 0.7 : h) }));
const out: SkylineJson = { towers };
writeFileSync("public/world/skyline.json", JSON.stringify(out));
console.log(`${towers.length} towers, tallest ${Math.max(...towers.map((t) => t.h))} m`);

// Map data round the two roads to Lower Broadway (shared/broadwayRoad.ts), fetched once from Overpass: streets and buildings into data/osm/road.json,
// the interstate, its ramps, the railroad, parking lots, lawns, traffic lights, stop signs, crossings and turn rules into data/osm/road-under.json.
// Run: npx tsx tools/fetch/road.ts   (delete a file to refetch it). Then: npm run build:road
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const b = "36.149,-86.8006,36.163,-86.779";
const FILES = {
  "data/osm/road.json": `way["building"](${b});relation["building"](${b});way["highway"~"footway|path|pedestrian|steps|service|residential|tertiary|secondary|primary|cycleway|living_street"](${b});`,
  "data/osm/road-under.json": `way["highway"~"^motorway"](${b});way["railway"="rail"](${b});way["amenity"="parking"](${b});way["landuse"="grass"](${b});way["leisure"~"^(park|dog_park|garden)$"](${b});node["highway"~"^(traffic_signals|stop|crossing)$"](${b});relation["type"="restriction"](${b});`,
};

mkdirSync("data/osm", { recursive: true });
for (const [out, ways] of Object.entries(FILES)) {
  if (existsSync(out)) { console.log(`${out} exists, delete it to refetch`); continue; }
  const res = await fetch(process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: `[out:json][timeout:180];(${ways});out body geom;` }), headers: { "User-Agent": "campus-game-dev/0.1" } });
  if (!res.ok) throw new Error(`Overpass ${res.status}: ${(await res.text()).slice(0, 120)}`);
  const body = await res.text();
  JSON.parse(body); // never cache an HTML error page
  writeFileSync(out, body);
  console.log(`wrote ${out}, ${(body.length / 1e6).toFixed(1)} MB`);
}

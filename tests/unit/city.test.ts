import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CITY_CHUNKS, CITY_SPACING, TERRAIN_SPACING } from "../../shared/world";
import { CONFIG } from "../../src/core/config";
import { type ChunkLayer, ChunkManager } from "../../src/world/chunkManager";
import { CityGround, decodeCity } from "../../src/world/cityGround";
import { CityTiles, clipLine, Geometry, type CityInput } from "../../src/world/cityTiles";
import { levelAt } from "../../src/world/skyline";

/** Runs a build that comes in steps to its end. */
const done = <T>(steps: Generator<void, T>): T => { for (;;) { const r = steps.next(); if (r.done) return r.value; } };
const flat = { heightAt: () => 5, spacing: () => CITY_SPACING };
const square = (x: number, z: number, s: number): number[] => [x, z, x + s, z, x + s, z + s, x, z + s, x, z];
const input: CityInput = {
  context: { bounds: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 }, buildings: [square(-2000, -2000, 12)], roads: [{ p: [-2100, -1960, -1900, -1960], k: 1 }], parks: [], water: [], rails: [], labels: [] },
  skyline: { towers: [{ p: square(-1000, 1000, 30), h: 150 }, { p: square(10, 10, 10), h: 99 }] },
  buildings: [{ footprint: [[40, 40], [60, 40], [60, 60], [40, 60]], height: 30 }],
  baked: new Set(["0,0"]),
  ground: flat,
};
/** Every triangle as its corners and the way its winding faces, by Babylon's rule. */
const faces = (g: Geometry, indices = g.indices): { p: number[][]; n: number[] }[] => Array.from({ length: indices.length / 3 }, (_, t) => {
  const p = [0, 1, 2].map((k) => g.positions.slice(3 * indices[3 * t + k]!, 3 * indices[3 * t + k]! + 3)) as [number[], number[], number[]];
  const u = p[1].map((v, i) => v - p[0][i]!), v = p[2].map((q, i) => q - p[0][i]!);
  return { p, n: [u[2]! * v[1]! - u[1]! * v[2]!, u[0]! * v[2]! - u[2]! * v[0]!, u[1]! * v[0]! - u[0]! * v[1]!] };
});
const far = (tiles: CityTiles, cx: number, cz: number, level: 0 | 1 | 2): Geometry => { const g = new Geometry(); tiles.far(g, cx, cz, level); return g; };

describe("CityTiles", () => {
  const tiles = new CityTiles(input), house = done(tiles.near(-16, -16));

  it("faces walls out, roofs and ground up, so they stop the player", () => {
    const walls = faces(house.solid, house.solid.indices.slice(0, house.walls)), mid = [-1994, 0, -1994];
    expect(walls.length).toBe(4 * 2 + 2);
    for (const { p, n } of walls) {
      const out = p.reduce((a, q) => a + (q[0]! - mid[0]!) * n[0]! + (q[2]! - mid[2]!) * n[2]!, 0);
      expect(out > 0 || (n[1]! > 0 && p.every((q) => q[1]! > 5))).toBe(true);
    }
    for (const { n } of faces(done(tiles.ground(-16, -16))!)) expect(n[1]).toBeGreaterThan(0);
  });
  it("draws only what is not the game's own near the player, and stands in for it from afar", () => {
    expect(done(tiles.near(0, 0)).walls).toBe(0);
    expect(done(tiles.ground(0, 0))).toBeNull();
    expect(far(tiles, 0, 0, 0).positions).toContain(35); // 5 + 30: the game's own building
    expect(far(tiles, 0, 0, 0).positions).not.toContain(104); // the mapped tower inside the campus is left out
    expect(tiles.insideBlock(50, 50)).toBe(false);
    expect(tiles.insideBlock(-1994, -1994)).toBe(true);
  });
  it("keeps towers at every level, and drops houses first", () => {
    for (const level of [0, 1, 2] as const) expect(far(tiles, -8, 7, level).positions).toContain(155);
    expect(far(tiles, -16, -16, 1).indices.length).toBeLessThan(far(tiles, -16, -16, 0).indices.length);
  });
  it("turns tree crowns to face out", () => {
    const { solid } = done(new CityTiles({ ...input, context: { ...input.context, roads: [], buildings: [] } }).near(-20, 10)), crown = faces(solid).slice(0, 24), mid = [0, 1, 2].map((i) => crown.reduce((a, f) => a + f.p[0]![i]! + f.p[1]![i]! + f.p[2]![i]!, 0) / 72);
    for (const { p, n } of crown) expect(p[0]!.reduce((a, v, i) => a + (v - mid[i]!) * n[i]!, 0)).toBeGreaterThan(0);
  });
  it("lays streets flush on a slope", () => {
    const heightAt = (x: number, z: number): number => Math.abs((((x / CITY_SPACING) % 2) + 2) % 2 - 1) * 4 + z * 0;
    const { solid, walls } = done(new CityTiles({ ...input, ground: { ...flat, heightAt } }).near(-16, -16));
    const paved: number[] = [CONFIG.skyline.road, CONFIG.skyline.walk].map((c) => c[0]!), road = faces(solid, solid.indices.slice(walls).filter((_, i, all) => paved.includes(solid.colors[4 * all[i - (i % 3)]!]!)));
    expect(road.length).toBeGreaterThan(20);
    for (const { p } of road) { const x = (p[0]![0]! + p[1]![0]! + p[2]![0]!) / 3, y = (p[0]![1]! + p[1]![1]! + p[2]![1]!) / 3; expect(Math.abs(y - heightAt(x, 0))).toBeLessThan(0.1); }
  });
  it("finds the right hand lane of the street beside you, running your way", () => {
    const south = tiles.streetNear(-2000, -1964, 5)!, north = tiles.streetNear(-2000, -1956, 5)!; // the street runs west to east
    expect(south.yaw).toBeCloseTo(Math.PI / 2); expect(south.z).toBeCloseTo(-1962.5);
    expect(north.yaw).toBeCloseTo(-Math.PI / 2); expect(north.z).toBeCloseTo(-1957.5);
    expect(tiles.streetNear(-2000, -1900, 5)).toBeNull();
  });
  it("clips an outline to a line", () => {
    expect(clipLine([[0, 0], [2, 0], [2, 2], [0, 2]], 1, 0, 1)).toEqual([[0, 0], [1, 0], [1, 2], [0, 2]]);
    expect(clipLine([[0, 0], [2, 0], [2, 2]], 1, 0, -1)).toEqual([]);
  });
});

describe("levelAt", () => {
  it("shows less the farther a chunk is", () => { expect([0, 7, 8, 14, 15, 60].map(levelAt)).toEqual([0, 0, 1, 1, 2, 2]); });
});

const bytes = readFileSync("public/world/city.terrain.bin"), grid = decodeCity(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
describe("CityGround", () => {
  const ground = new CityGround(grid, new Set(["5,5"]), (x, z) => (x >= 640 && x < 768 && z >= 640 && z < 768 ? 100 : NaN));

  it("meets the real ground at its edge without a step, and leaves it behind", () => {
    for (const [x, z] of [[639.99, 700], [768.01, 700], [700, 639.99], [639.99, 639.99], [768.01, 768.01]] as const) expect(ground.heightAt(x, z)).toBeCloseTo(100, 0);
    expect(ground.heightAt(640 - CONFIG.skyline.easeM - 1, 700)).toBe(ground.coarse(640 - CONFIG.skyline.easeM - 1, 700));
    expect(ground.spacing(4, 5)).toBe(TERRAIN_SPACING);
    expect(ground.spacing(3, 5)).toBe(CITY_SPACING);
  });
  it("has a height everywhere, even past its edge", () => {
    const R = CITY_CHUNKS * 128;
    for (const [x, z] of [[-R, -R], [R, R], [R + 50, 0], [0, 0]] as const) expect(Number.isFinite(ground.heightAt(x, z))).toBe(true);
  });
});

/** The real city: what the user's triangle budget gets. */
describe("the far city", () => {
  const read = (f: string) => JSON.parse(readFileSync(`public/world/${f}`, "utf8"));
  const baked = new Set((read("terrain.json").chunks as { cx: number; cz: number }[]).map((c) => `${c.cx},${c.cz}`));
  const tiles = new CityTiles({ context: read("map-context.json"), skyline: read("skyline.json"), buildings: read("buildings.json"), baked, ground: new CityGround(grid, baked, (x, z) => (baked.has(`${Math.floor(x / 128)},${Math.floor(z / 128)}`) ? 0 : NaN)) });

  it("costs under 200,000 triangles in the widest view from anywhere", () => {
    const count = new Map<string, number[]>(), C = CITY_CHUNKS, n = CONFIG.skyline.region;
    for (let cx = -C; cx < C; cx++) for (let cz = -C; cz < C; cz++) count.set(`${cx},${cz}`, ([0, 1, 2] as const).map((level) => { const g = new Geometry(); tiles.far(g, cx, cz, level); return g.indices.length / 3; }));
    let worst = 0;
    for (const [px, pz] of [[0, 0], [5, 5], [16, 10], [-10, -10], [10, 0], [0, 15]] as const) for (let turn = 0; turn < 16; turn++) {
      const yaw = (turn / 16) * Math.PI * 2, half = Math.PI / 4; // 90 degrees across
      let total = 0;
      for (let rx = -C; rx < C; rx += n) for (let rz = -C; rz < C; rz += n) {
        const seen = [[0, 0], [n, 0], [0, n], [n, n], [n / 2, n / 2]].some(([i, j]) => { const a = Math.atan2(rx + i! - px, rz + j! - pz) - yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < half; }) || (px >= rx && px < rx + n && pz >= rz && pz < rz + n);
        if (seen) for (let cx = rx; cx < rx + n; cx++) for (let cz = rz; cz < rz + n; cz++) { const d = Math.max(Math.abs(cx - px), Math.abs(cz - pz)); if (d > 3) total += count.get(`${cx},${cz}`)![levelAt(d)]!; }
      }
      worst = Math.max(worst, total);
    }
    console.log("far city, widest view:", worst, "triangles");
    expect(worst).toBeLessThan(200_000);
  });
  it("keeps trees off the streets", () => {
    const { roads } = read("map-context.json") as CityInput["context"], highway = roads.filter((r) => r.k === 3);
    const cells = new Set(highway.flatMap((r) => Array.from({ length: r.p.length / 2 }, (_, i) => `${Math.floor(r.p[2 * i]! / 8)},${Math.floor(r.p[2 * i + 1]! / 8)}`)));
    expect([...tiles.trunks()].filter((t) => cells.has(`${Math.floor(t.x / 8)},${Math.floor(t.z / 8)}`)).length).toBe(0);
  });
  it("leaves no simple block standing on the game's own buildings", () => {
    const own = read("buildings.json") as { footprint: number[][] }[];
    const middle = (f: number[][]) => [f.reduce((a, p) => a + p[0]!, 0) / f.length, f.reduce((a, p) => a + p[1]!, 0) / f.length] as const;
    const onGround = own.filter((b) => { const [x, z] = middle(b.footprint); return baked.has(`${Math.floor(x / 128)},${Math.floor(z / 128)}`); });
    expect(onGround.length).toBeGreaterThan(1000);
    expect(onGround.filter((b) => tiles.insideBlock(...middle(b.footprint))).length).toBe(0);
  });
});

describe("ChunkManager past the real ground", () => {
  it("builds only the layers that know the heights there", () => {
    const built: string[] = [], layer = (name: string, anywhere?: true): ChunkLayer => ({ name, anywhere, load: (cx, cz) => { built.push(`${name} ${cx},${cz}`); }, unload: () => {} });
    const m = new ChunkManager(() => ({ x: 10, z: 10 }), new Set(["0,0", "1,0"]), [layer("roads"), layer("city", true)], () => true, new Set(["0,0"]));
    for (let i = 0; i < 10; i++) m.update();
    expect(built.sort()).toEqual(["city 0,0", "city 1,0", "roads 0,0"]);
  });
});

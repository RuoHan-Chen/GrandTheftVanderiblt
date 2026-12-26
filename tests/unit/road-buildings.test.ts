import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROAD_CANOPIES, ROAD_LOOKS, ROAD_NEW, roadMassing } from "../../shared/roadBuildings";
import { fromRoad, ROAD_LINE, WEST_END_LINE } from "../../shared/broadwayRoad";
import { gridPoint } from "../../shared/grid";
import { facadeKey } from "../../src/world/facadeKeys";
import { CityTiles, type CityInput } from "../../src/world/cityTiles";
import { stopBars } from "../../src/props/signalLayout";
import { toStreet } from "../../shared/broadway/frame";
import { roadBuildings } from "../../tools/build/road";

type P = [number, number];
const read = <T>(f: string): T => JSON.parse(readFileSync(`public/world/${f}`, "utf8")) as T;
const mine = roadBuildings(), inGame = read<{ id: string; footprint: P[] }[]>("buildings.json");
const paths = read<{ id: string; kind: string; width: number; area?: true; points: P[] }[]>("paths.json").filter((p) => p.kind === "road" && !p.area && p.width > 12 && p.points.every(([x]) => x > 330 && x < 1920));
const toLine = ([x, z]: P, [ax, az]: P, [bx, bz]: P): number => { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); };
const along = (r: P[]): P[] => r.flatMap(([ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2); return Array.from({ length: n }, (_, k): P => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]); });

describe("buildings on the road to Lower Broadway", () => {
  it("are all in the game once, with a spec", () => {
    const specs = new Set(read<{ id: string }[]>("building-specs.json").map((s) => s.id));
    expect(mine.length).toBeGreaterThan(80);
    for (const b of mine) { expect(inGame.filter((q) => q.id === b.id || q.id === b.id.replace("road/", "")), b.id).toHaveLength(1); expect(specs.has(b.id), b.id).toBe(true); }
  });
  it("use table rows and walls that exist", () => {
    const ids = new Set(mine.map((b) => b.id.replace("road/", "")));
    for (const id of [...Object.keys(ROAD_LOOKS), ...Object.keys(ROAD_CANOPIES), ...Object.keys(ROAD_NEW)]) expect(ids.has(id), id).toBe(true);
    for (const l of Object.values(ROAD_LOOKS)) for (const w of [l.wall, l.ground]) if (w) expect(facadeKey(w, "limestone").wall).toBe(w);
  });
  it("leave the wide streets clear", () => {
    expect(paths.length).toBeGreaterThan(5);
    for (const b of mine) {
      const look = ROAD_LOOKS[b.id.replace("road/", "")], m = look && roadMassing(look, b.footprint);
      const rings = [b.footprint, ...(m?.volumes ?? []).map((v): P[] => (v.outline ?? [[v.u[0], v.w[0]], [v.u[0], v.w[1]], [v.u[1], v.w[1]], [v.u[1], v.w[0]]] as P[]).map(([u, w]) => gridPoint(m!.grid, u, w)))];
      for (const p of paths) for (const q of rings.flatMap(along)) for (let i = 1; i < p.points.length; i++) expect(toLine(q, p.points[i - 1]!, p.points[i]!) > p.width / 2, `${b.id} on ${p.id}`).toBe(true);
    }
  });
  it("stand on a street that is paved from campus to Lower Broadway", () => {
    const all = read<typeof paths>("paths.json").filter((p) => p.kind === "road" && !p.area && p.width > 9);
    const bare = [ROAD_LINE, WEST_END_LINE].flatMap((line) => along(line.map(([x, z]): P => [x, z]))).filter((q) => fromRoad(...q) < 0.1 && !all.some((p) => p.points.some((b, i) => i > 0 && toLine(q, p.points[i - 1]!, b) < p.width / 2)));
    expect(bare).toEqual([]);
  });
  it("keep the campus streets as arms of the West End corners", () => {
    const { junctions } = read<{ junctions: { name: string; arms: { name: string }[] }[] }>("roads.json"), arms = (a: string, b: string): number | undefined => junctions.find((j) => j.name.includes(a) && j.name.includes(b))?.arms.length;
    expect(arms("West End Avenue", "19th Avenue South")).toBe(4);
    expect(arms("West End Avenue", "Lyle Avenue")).toBe(3);
  });
  it("meet Lower Broadway at a corner whose stop lines stay on the road", () => {
    const { junctions } = read<{ junctions: Parameters<typeof stopBars>[0] }>("roads.json"), corner = junctions.filter((j) => j.name.includes("Rosa L Parks") && j.name.startsWith("Broadway"));
    const half = Math.max(...paths.map((p) => p.width)) / 2, bars = corner.flatMap((j) => stopBars([{ ...j, arms: j.arms.filter((a) => a.name === "Broadway") }]));
    expect(bars).toHaveLength(2);
    for (const b of bars) expect(Math.abs(toStreet(b.x, b.z)[1]) + b.half).toBeLessThan(half);
  });
  it("have no far-city block left standing once their chunk is loaded", () => {
    const { chunks } = read<{ chunks: { cx: number; cz: number }[] }>("terrain.json"), baked = new Set(chunks.map((c) => `${c.cx},${c.cz}`));
    const tiles = new CityTiles({ context: { buildings: [], roads: [], water: [] } as unknown as CityInput["context"], skyline: { towers: [] }, buildings: mine, baked, ground: { heightAt: () => 0, spacing: () => 16 } });
    expect(chunks.filter((c) => { const steps = tiles.near(c.cx, c.cz); for (;;) { const r = steps.next(); if (r.done) return r.value.walls > 0; } })).toEqual([]);
  });
});

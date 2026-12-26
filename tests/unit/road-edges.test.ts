import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { walksToCurb, type CurbWay } from "../../src/props/curbside";
import { layStalls, stallLines } from "../../src/props/parkingLot";
import { pointInPolygon } from "../../src/props/streetProps";
import { roadTest } from "../../src/props/roadSurface";
import { taperRoads, widthAt, widthOf } from "../../src/props/roadTaper";
import { bufferPolyline } from "../../src/world/pathsGeometry";

const road = (id: string, width: number, points: [number, number][]): CurbWay => ({ id, kind: "road", width, points });
describe("a street whose pieces have different widths", () => {
  const [narrow, wide] = taperRoads([road("a", 12.8, [[0, 0], [0, 60]]), road("b", 16, [[0, 60], [0, 160]])]);
  it("narrows the wide piece to the narrow one at the joint", () => {
    expect(narrow!.tapers).toBeUndefined(); expect(widthAt(wide!, 0, 60)).toBeCloseTo(12.8); expect(widthAt(wide!, 0, 110)).toBe(16);
    const { left } = bufferPolyline(wide!.points, widthOf(wide!))!;
    for (let i = 1; i < left.length; i++) expect(Math.abs(Math.abs(left[i]![0]) - Math.abs(left[i - 1]![0]))).toBeLessThan(0.3); // the curb never steps
  });
  it("counts as road only as far as it is drawn", () => {
    const on = roadTest([wide!]); expect(on(7.5, 61)).toBe(false); expect(on(6.2, 61)).toBe(true); expect(on(7.5, 120)).toBe(true);
  });
  it("leaves equal pieces, side streets and drives alone", () => {
    expect(taperRoads([road("a", 8, [[0, 0], [0, 50]]), road("b", 8, [[0, 50], [0, 90]])]).every((r) => !r.tapers)).toBe(true);
    expect(taperRoads([road("a", 16, [[0, 0], [0, 50]]), road("b", 5, [[0, 50], [40, 50]])]).every((r) => !r.tapers)).toBe(true);
  });
});
describe("a sidewalk that lies on the road", () => {
  const street = road("r", 12, [[0, 0], [0, 100]]), walk: CurbWay = { id: "w", kind: "sidewalk", width: 2, points: [[5.5, 0], [5.5, 100]] };
  it("moves out to the curb, and what joins it comes along", () => {
    const across: CurbWay = { id: "c", kind: "sidewalk", width: 2, points: [[5.5, 0], [30, 0]] }, { ways, moved } = walksToCurb([street, walk, across], () => false);
    expect(moved).toEqual(["w"]); expect(ways[1]!.points.every((p) => Math.abs(p[0] - (7 + CONFIG.pathStyle.curbside.gap)) < 0.02)).toBe(true); expect(ways[2]!.points[0]).toEqual(ways[1]!.points[0]);
    expect(walksToCurb(ways, () => false).moved).toEqual([]);
  });
  it("stays where a wall is in the way, and crossings stay", () => {
    expect(walksToCurb([street, walk], () => true).moved).toEqual([]);
    expect(walksToCurb([street, { ...walk, points: [[-8, 50], [8, 50]] }], () => false).moved).toEqual([]);
  });
});
describe("the streets of the map", () => {
  const ways = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as CurbWay[], roads = taperRoads(ways).filter((w) => w.kind === "road" && !w.area);
  it("have no jump of the curb where two pieces meet", () => {
    const at = new Map<string, number[]>();
    for (const r of roads) for (const p of [r.points[0]!, r.points.at(-1)!]) { const k = `${p[0].toFixed(1)},${p[1].toFixed(1)}`; at.set(k, [...at.get(k) ?? [], widthAt(r, p[0], p[1])]); }
    const pairs = [...at.values()].filter((w) => w.length === 2), bad = pairs.filter(([a, b]) => Math.abs(a! - b!) > CONFIG.pathStyle.taper.least);
    expect(pairs.length).toBeGreaterThan(100); expect(bad.length).toBeLessThan(25); // what is left turns a corner
  });
});

describe("the parking lots", () => {
  const lots = JSON.parse(readFileSync("public/world/parking.json", "utf8")) as { id: string; ring: [number, number][]; lines: number[][]; cars: number[][] }[], ways = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as CurbWay[];
  const homes = (JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { footprint: [number, number][] }[]).map((b) => b.footprint), S = CONFIG.parkingLots.stall;
  it("are asphalt on the map and hold their cars, clear of buildings and streets", () => {
    const paved = new Set(ways.filter((w) => w.kind === "road" && w.area).map((w) => w.id)), street = roadTest(ways.filter((w) => w.kind === "road" && !w.area), CONFIG.paths.streetWidth);
    expect(lots.length).toBeGreaterThan(80);
    for (const lot of lots) { expect(paved.has(lot.id), lot.id).toBe(true); for (const [x, z] of lot.cars) { expect(pointInPolygon(x!, z!, lot.ring), lot.id).toBe(true); expect(street(x!, z!), `${lot.id} car on a street`).toBe(false); } }
    const near = homes.filter((f) => f[0]![0] < 1700); expect(lots.flatMap((l) => l.cars).filter(([x, z]) => near.some((f) => pointInPolygon(x!, z!, f)))).toEqual([]);
  });
  it("lay a plain lot out in rows with an aisle between them, no two stalls on each other", () => {
    const stalls = layStalls([[0, 0], [40, 0], [40, 17.2], [0, 17.2]], [], () => false); expect(stalls.length).toBeGreaterThan(24);
    for (const a of stalls) for (const b of stalls) if (a !== b) { const dx = Math.abs(a.x - b.x), dz = Math.abs(a.z - b.z); expect(dx > S.width - 0.1 || dz > S.length - 0.1).toBe(true); }
    expect(new Set(stalls.map((s) => s.z.toFixed(1))).size).toBe(2); expect(stallLines(stalls).length).toBe(stalls.length + 2);
  });
  it("leave the lanes free and nothing in a blocked corner", () => {
    const lane: [number, number][] = [[0, 9], [40, 9]], stalls = layStalls([[0, 0], [40, 0], [40, 18], [0, 18]], [lane], (x) => x > 30);
    expect(stalls.length).toBeGreaterThan(12); for (const s of stalls) { expect(Math.abs(s.z - 9)).toBeGreaterThan(CONFIG.parkingLots.aisle / 2 + 2); expect(s.x).toBeLessThan(30); }
  });
});

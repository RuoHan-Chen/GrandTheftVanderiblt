import { downtown } from "../../shared/broadway/frame";
// The demolition lot: buildings that stand until something is taken out of them, fall the way they should, and leave the rest alone.
import { readFileSync } from "node:fs";
import { VertexData } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { BUILDINGS, fromLot, inLot, LOT, PIECES, toLot, WAGONS } from "../../shared/broadway/testLot";
import { chunks } from "../support/broadwayScene";
import { CONFIG } from "../../src/core/config";
import { BreakSite } from "../../src/props/breakSite";
import { blast, makeBox, rayBox, Rubble, split } from "../../src/props/rubble";
import { crushed, failing, loads, strain, supportGraph, tipping, type Block } from "../../src/props/supportGraph";
import { stopNear } from "../../src/systems/shuttle";
import { solidMesh } from "../../src/systems/testLot";
import { groundUse } from "../../src/props/placement";
import { fittedTerracePaths, type PathJson } from "../../src/world/paths";

const onGroundTest = (x: number, z: number): boolean => chunks.some((c) => c.cx === Math.floor(x / 128) && c.cz === Math.floor(z / 128));
const read = <T>(f: string): T => JSON.parse(readFileSync(`public/world/${f}`, "utf8")) as T;
const block = (x: number, y: number, hx: number, hy: number, more: Partial<Block> = {}): Block => ({ x, y, z: 0, hx, hy, hz: 0.2, slack: 1.2, carries: true, bonds: true, ...more });
const site = (): BreakSite => new BreakSite(PIECES, () => 0, () => 0);
const run = (s: BreakSite, sec: number): void => { for (let i = 0; i < sec * 60 && !s.still; i++) s.update(1 / 60); };

describe("what holds a building up", () => {
  const beam = [block(-2, 1.5, 0.2, 1.5), block(2, 1.5, 0.2, 1.5), block(0, 3.2, 2.2, 0.2), block(2, 4.9, 0.2, 1.5)]; // two posts, a beam, a post on its right end
  it("costs nothing between two feet and grows past one", () => {
    const g = supportGraph(beam);
    expect(strain(g, () => true)[2]).toBeCloseTo(0, 3);
    const one = strain(g, (i) => i !== 1);
    expect(one[2]).toBeGreaterThan(1.5); expect(one[3]).toBeGreaterThan(one[2]!);
    expect(failing(g, (i) => i !== 1)).toEqual([2, 3]);
    expect(failing(g, () => true)).toEqual([]);
  });
  it("lets a wall bridge a small hole but not a wide one", () => {
    const wall = Array.from({ length: 27 }, (_, i): Block => block((i % 9) * 1.6, Math.floor(i / 9) + 0.5, 0.8, 0.5, { slack: 2 })), g = supportGraph(wall);
    expect(failing(g, (i) => i !== 4)).toEqual([]);
    const wide = failing(g, (i) => ![2, 3, 4, 5, 6].includes(i)); expect(wide.length).toBeGreaterThan(0); expect(wide).not.toContain(9); expect(wide).toContain(13);
  });
  it("holds nothing on glass, signs or thin air", () => {
    const g = supportGraph([block(0, 0.5, 1, 0.5, { carries: false }), block(0, 1.5, 1, 0.5)]);
    expect(strain(g, () => true)[1]).toBe(Infinity);
  });
});

describe("weight and balance", () => {
  const posts = Array.from({ length: 5 }, (_, i) => block(i * 4, 1.5, 0.2, 1.5, { mass: 300, strong: 2 })), decks = Array.from({ length: 4 }, (_, i) => block(i * 4 + 2, 3.2, 2, 0.2, { mass: 4000, strong: 9 })), g = supportGraph([...posts, ...decks]);
  it("goes down through the posts, all of it, and the middle ones carry the most", () => {
    const l = loads(g, () => true); expect(l[0]! + l[1]! + l[2]! + l[3]! + l[4]!).toBeCloseTo(5 * 300 + 4 * 4000, 3); expect(l[2]).toBeGreaterThan(l[0]!); expect(crushed(g, () => true)).toEqual([]);
  });
  it("crushes a post that has to take over too much, sooner when it is cracked", () => {
    const gone = (i: number): boolean => i !== 1 && i !== 2; expect(crushed(g, gone).length).toBeGreaterThan(0);
    const one = (i: number): boolean => i !== 2; expect(crushed(g, one).length).toBeLessThanOrEqual(crushed(g, one, () => 0.4).length); expect(crushed(g, one, () => 0.4).length).toBeGreaterThan(0);
  });
  it("tips over a part whose feet are all on one side", () => {
    const tower = supportGraph([block(0, 1.5, 0.3, 1.5, { mass: 300 }), block(4, 1.5, 0.3, 1.5, { mass: 300 }), block(2, 3.2, 2.4, 0.2, { mass: 3000 }), block(2, 4.4, 2.4, 1, { mass: 3000 }), block(2, 6.4, 2.4, 1, { mass: 3000 })]);
    expect(tipping(tower, () => true)).toEqual([]); const over = tipping(tower, (i) => i !== 1); expect(over).toHaveLength(1); expect(over[0]!.dx).toBeCloseTo(1, 5); expect(over[0]!.pieces).toHaveLength(4);
  });
});

describe("loose boxes", () => {
  const C = CONFIG.testLot.solver, world = (boxes: ReturnType<typeof makeBox>[]): Rubble => new Rubble({ boxes, ground: () => 0, knocked: () => undefined, landed: () => undefined }, C);
  it("fall, land flat on the ground and go to sleep", () => {
    const b = makeBox([0, 4, 0], [0.8, 0.4, 0.2], 1900, 5); b.phase = "loose"; b.w = [1, 0.4, 0.8]; const r = world([b]);
    for (let i = 0; i < 90 * 8 && b.phase === "loose"; i++) r.step(1 / 90);
    expect(b.phase).toBe("asleep"); expect(b.p[1]).toBeGreaterThan(0.17); expect(b.p[1]).toBeLessThan(0.85);
  });
  it("fall at the speed things fall", () => {
    const b = makeBox([0, 100, 0], [0.3, 0.3, 0.3], 1000, 5); b.phase = "loose"; const r = world([b]);
    for (let i = 0; i < 90; i++) r.step(1 / 90);
    expect(100 - b.p[1]).toBeCloseTo(C.gravity / 2, 0); expect(b.v[1]).toBeCloseTo(-C.gravity, 0); // less a little for the air
  });
  it("rest on each other instead of passing through", () => {
    const low = makeBox([0, 0.5, 0], [1, 0.5, 1], 1900, 99), b = makeBox([0.1, 3, 0], [0.4, 0.4, 0.4], 600, 5); b.phase = "loose"; const r = world([low, b]);
    for (let i = 0; i < 900 && b.phase === "loose"; i++) r.step(1 / 90);
    expect(b.p[1]).toBeCloseTo(1.4, 1);
  });
  it("are thrown less the heavier and the further they are", () => {
    const go = (d: number, density: number): number => { const b = makeBox([d, 1, 0], [0.4, 0.4, 0.4], density, 5); blast(b, 0, 1, 0, 3, 900, [0, 0, 0], 0, 99); return b.v[0]; };
    expect(go(1, 1000)).toBeGreaterThan(go(2, 1000)); expect(go(1, 1000)).toBeCloseTo(2 * go(1, 2000), 3); expect(go(4, 1000)).toBe(0);
  });
  it("split into four that weigh the same together", () => {
    const b = makeBox([0, 1, 0], [0.15, 0.4, 0.8], 1900, 5), four = split(b);
    expect(four.reduce((m, c) => m + c.mass, 0)).toBeCloseTo(b.mass, 3); expect(four.reduce((y, c) => y + c.p[1], 0) / 4).toBeCloseTo(1, 6);
  });
  it("are found by a ray", () => {
    const b = makeBox([5, 1, 0], [0.5, 1, 1], 1, 1, Math.PI / 2);
    expect(rayBox(b, [0, 1, 0], [1, 0, 0])).toBeCloseTo(4, 5); expect(rayBox(b, [0, 3, 0], [1, 0, 0])).toBe(Infinity);
  });
});

describe("the three buildings", () => {
  it("stand by themselves", () => {
    const s = site(); run(s, 2); expect([0, 1, 2].map((b) => s.standing(b))).toEqual([1, 1, 1]); expect(s.touched).toBe(false);
  });
  const shots: readonly (readonly [string, number, readonly [number, number, number]])[] = [["the insurance office, low on the front", 0, [4, 1.2, -24]], ["the insurance office, at a corner", 0, [4, 1, -26.8]], ["the tower, at a corner column", 1, [4, 1.5, 5.75]], ["the tower, third floor", 1, [4, 8, 0]], ["the saloon front", 2, [4.5, 1.5, 19]], ["the water tower's legs", 2, [1.35, 2, 28.4]]];
  it.each(shots)("lose a part to one fireball and keep the rest: %s", (_, b, at) => {
    const s = site(); s.hit(at, [-1, 0, 0]); run(s, 9);
    expect(s.standing(b)).toBeLessThan(0.92); expect(s.standing(b)).toBeGreaterThan(0.4);
    for (const o of [0, 1, 2]) if (o !== b) expect(s.standing(o)).toBeGreaterThan(0.97); // a brick may fly next door
    for (const q of s.boxes) if (q.phase !== "gone") { expect(q.p.every(Number.isFinite)).toBe(true); expect(q.p[1]).toBeGreaterThan(-0.1); }
  });
  it("bring down what stood on a corner column, up to the roof, and leave the far side", () => {
    const s = site(); s.hit([4, 1.5, 5.75], [-1, 0, 0]); run(s, 9);
    const stack = PIECES.flatMap((p, i) => (p.building === 1 && p.matter === "concrete" && p.t < 0.5 && Math.abs(p.x - 3.75) < 0.1 && Math.abs(p.z - 5.75) < 0.1 ? [i] : [])), far = PIECES.flatMap((p, i) => (p.building === 1 && p.z < -1 ? [i] : []));
    expect(stack).toHaveLength(4); for (const i of stack) expect(s.boxes[i]!.phase).not.toBe("stands");
    expect(far.filter((i) => s.boxes[i]!.phase === "stands").length / far.length).toBeGreaterThan(0.6);
  });
  it("come down altogether once their foot is gone", () => {
    const s = site(); for (const at of [[4, 1.5, 0], [4, 1.5, 5.75], [0, 1.5, 0]] as const) { s.hit(at, [-1, 0, 0]); run(s, 12); }
    expect(s.standing(1)).toBeLessThan(0.1); expect(s.standing(0)).toBeGreaterThan(0.9);
    const upper = PIECES.flatMap((p, i) => (p.building === 1 && p.y > 5 ? [i] : [])); expect(upper.filter((i) => s.boxes[i]!.phase === "stands")).toEqual([]);
  });
  it("burn up what already lies in the fire", () => {
    const s = site(); s.hit([4, 1.2, -24], [-1, 0, 0]); run(s, 9); const bits = (): number => s.boxes.filter((b, i) => i >= PIECES.length && b.phase !== "gone" && Math.hypot(b.p[0] - 4, b.p[2] + 24) < 2).length, before = bits();
    expect(before).toBeGreaterThan(0); s.hit([4, 0.3, -24], [0, -1, 0]); expect(bits()).toBeLessThan(before);
  });
  it("go back up as they were", () => {
    const s = site(), was = s.boxes.map((b) => [...b.p]); s.hit([4, 1.2, -24], [-1, 0, 0]); run(s, 3); s.reset(); s.update(1 / 60);
    expect(s.boxes.map((b) => [...b.p])).toEqual(was); expect(s.standing(0)).toBe(1); expect(s.touched).toBe(false);
  });
});

describe("what a player walks into", () => {
  it("faces out on every side, the way the engine reads it", () => {
    const { positions, indices, normals } = solidMesh([makeBox([0, 1, 0], [0.2, 0.5, 1], 1, 1, 0.7)]), made: number[] = [];
    VertexData.ComputeNormals(positions, indices, made);
    expect(indices).toHaveLength(36); made.forEach((v, i) => expect(v).toBeCloseTo(normals[i]!, 4));
  });
});

describe("the lot", () => {
  it("is empty ground downtown, clear of buildings and streets", () => {
    const paths = read<PathJson[]>("paths.json").filter((p) => downtown(p.points[0]![0]) && !p.id.startsWith("broadway/lots")), use = groundUse({ buildings: read("buildings.json"), fits: read("building-specs.json"), ways: paths.flatMap(fittedTerracePaths) });
    for (const b of BUILDINGS) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const [x, z] = fromLot(b.x + i * b.hx, b.z + j * b.hz); expect(use(x, z)).toBeNull(); expect(onGroundTest(x, z)).toBe(true); expect(inLot(x, z)).toBe(true); }
    expect(toLot(...fromLot(3, -7)).map((v) => +v.toFixed(3))).toEqual([3, -7]); expect(LOT.hz).toBeGreaterThan(30);
  });
  it("is one ride from Broadway and back", () => {
    for (const s of WAGONS) {
      expect(stopNear(s.at.x + 1, s.at.z, undefined, WAGONS)).toBe(s); expect(stopNear(s.arrive.x, s.arrive.z, undefined, WAGONS)).toBeUndefined(); expect(stopNear(s.at.x, s.at.z), "not the shuttle's own stop").toBeUndefined();
      expect(WAGONS.some((q) => q.id === s.to)).toBe(true); expect(onGroundTest(s.arrive.x, s.arrive.z)).toBe(true);
    }
  });
});

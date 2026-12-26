import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BRIDGE_CURB, BRIDGE_HALF, bridgeLength, bridgeOver, fromBridge, isDeckWay, onLevel, openAir, ROAD_BRIDGES, roadDeck, toBridge } from "../../shared/roadBridges";
import type { RoadsJson } from "../../shared/roads";
import { CONFIG } from "../../src/core/config";
import type { Road } from "../../src/props/roadMath";
import { TrafficSim } from "../../src/sim/trafficSim";
import { freightCars } from "../../src/world/railYard";
import { gore, medianLine, type RoadLine } from "../../src/world/roadBridges";
import { stopBehind, tapers } from "../../tools/build/road";
import { gameTerrain } from "../../tools/gameTerrain";

const read = <T>(f: string): T => JSON.parse(readFileSync(`public/world/${f}`, "utf8")) as T;
const lines = read<(RoadLine & { area?: true })[]>("paths.json"), roads = read<RoadsJson>("roads.json");
const terrain = gameTerrain(), ground = (x: number, z: number): number => terrain.heightAt(x, z), deck = roadDeck(ground);
const K = CONFIG.roadBridges, under = K.slab + K.beam;
/** Where roads and tracks pass under a bridge, in its frame. */
const below = lines.filter((l) => (l.kind === "road" || l.kind === "rail") && !l.area && !isDeckWay(l.id)).flatMap((l) => l.points.slice(1).flatMap((q, i) => {
  const p = l.points[i]!, n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]));
  return Array.from({ length: n + 1 }, (_, k): [number, number] => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]).flatMap(([x, z]) => {
    const b = bridgeOver(x, z);
    if (!b) return [];
    const [s, w] = toBridge(b, x, z);
    return s > 5 && s < bridgeLength(b) - 5 ? [{ id: l.id, kind: l.kind, half: l.width / 2, b, s, w, x, z }] : [];
  });
}));

describe("Broadway's bridges", () => {
  it("leave room for a truck under them wherever a road or a track goes", () => {
    expect(new Set(below.map((q) => q.b.name))).toEqual(new Set(["interstate", "gulch"]));
    expect(new Set(below.filter((q) => q.b.name === "interstate").map((q) => q.id)).size).toBe(4); // both directions of the interstate and a ramp on each side
    for (const q of below) expect(deck(q.x, q.z) - under - ground(q.x, q.z), `${q.id} at ${q.s.toFixed(0)}`).toBeGreaterThan(4.3);
  });
  it("stand on nothing that anybody drives on", () => {
    for (const q of below) {
      const lane = q.kind === "rail" ? 1.6 : q.half - (roads.ways[q.id]?.freeway ? 1.4 : 0);
      for (const s of q.b.piers) expect(Math.abs(s - q.s), `pier ${s} and ${q.id}`).toBeGreaterThan(lane + K.column / 2);
      expect(q.s - lane, q.id).toBeGreaterThan(q.b.open[0]);
      expect(q.s + lane, q.id).toBeLessThan(q.b.open[1]);
    }
  });
  it("meet the street at both ends, and no ground pokes through the deck", () => {
    for (const b of ROAD_BRIDGES) {
      const l = bridgeLength(b);
      for (const w of [-8, 0, 8]) for (const [on, off] of [[0.1, -1], [l - 0.1, l + 1]] as const) expect(Math.abs(deck(...fromBridge(b, on, w)) - ground(...fromBridge(b, off, w))), `${b.name} ${w} ${on}`).toBeLessThan(0.2);
      for (let s = 3; s < l - 3; s += 1) for (let w = -13; w <= 13; w += 1) expect(ground(...fromBridge(b, s, w)), `${b.name} ${s} ${w}`).toBeLessThan(deck(...fromBridge(b, s, w)));
      for (let s = 1; s < l - 1; s += 1) expect(Math.abs(deck(...fromBridge(b, s + 1, 0)) - deck(...fromBridge(b, s, 0)))).toBeLessThan(0.12);
    }
  });
  it("carry whoever is on them and leave whoever is below on the ground", () => {
    const at = onLevel(deck, ground), [x, z] = fromBridge(ROAD_BRIDGES[1]!, 80, 0), up = deck(x, z), down = ground(x, z);
    expect(at(x, z, up + 0.1)).toBe(up);
    expect(at(x, z, down + 0.1)).toBe(down);
    expect(at(x, z)).toBe(down);
    expect(deck(...fromBridge(ROAD_BRIDGES[1]!, 80, BRIDGE_CURB + 1)) - up).toBeCloseTo(0.15);
    expect(deck(...fromBridge(ROAD_BRIDGES[1]!, 80, BRIDGE_HALF + 1))).toBe(-Infinity);
  });
  it("cut the crowd's walks where they pass under", () => {
    const b = ROAD_BRIDGES[1]!, runs = openAir([fromBridge(b, 100, -60), fromBridge(b, 100, 60)]);
    expect(runs).toHaveLength(2);
    for (const [x, z] of runs.flat()) expect(bridgeOver(x, z)).toBeNull();
    const far: [number, number][] = [[0, 0], [10, 10]];
    expect(openAir(far)).toEqual([far]);
  });
});

describe("traffic on two levels", () => {
  const heights = (x: number, z: number, y = -Infinity): number => (Math.abs(x) < 20 && Math.abs(z) < 10 && y > 4 ? 7 : 0);
  const roads: Road[] = [{ id: "over", width: 12, points: [[-19, 0], [19, 0]], deck: true }, { id: "under", width: 12, points: [[0, -200], [0, 200]], lanes: [2, 0], freeway: true }];
  it("drives on under a car standing on the bridge, and past the light up there", () => {
    const j = { x: 0, z: 0, radius: 15, control: "signal" as const, axis: 0, name: "", source: "", arms: [{ yaw: 0, line: 12, half: 6, lanes: 1, left: 0, mph: 30 }], plan: { cycle: 10, offset: 0, phases: [{ side: 1 as const, left: false, start: 0, green: 5, yellow: 3, red: 2, walk: 0 }] } };
    const sim = new TrafficSim(roads, heights, () => true, [j], () => 0, 1), car = sim.cars[0]!;
    sim.park(2, 0, 0).y = 7;
    Object.assign(car, { active: true, spot: { road: 1, s: 150, dir: 1, lane: 0 }, next: null, x: 1.9, y: 0, z: -50, yaw: 0, speed: 12 });
    for (let t = 0; t < 12; t += 0.05) sim.update(0.05, [{ x: 0, y: 7, z: 2 }]);
    expect(car.z).toBeGreaterThan(20);
    expect(car.y).toBe(0);
  });
  it("puts a car on your own level", () => {
    const sim = new TrafficSim(roads, heights, () => true, [], () => 0, 1);
    expect(sim.summon(1, 1, 10, 7)!.y).toBe(7);
    expect(sim.summon(1, 1, 10, 0)!.y).toBe(0);
  });
});

describe("what lies below", () => {
  it("parks no freight car through another", () => {
    const cars = freightCars(lines);
    expect(cars.length).toBeGreaterThan(10);
    cars.forEach((a, i) => cars.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(CONFIG.railYard.cars.width)));
  });
  it("leave no interstate ramp climbing a filled bank", () => {
    for (const l of lines.filter((q) => roads.ways[q.id]?.freeway)) for (let i = 1; i < l.points.length; i++) {
      const [ax, az] = l.points[i - 1]!, [bx, bz] = l.points[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / 4);
      const hs = Array.from({ length: n + 1 }, (_, k) => ground(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n));
      for (let k = 1; k <= n; k++) if (!Number.isNaN(hs[k]! - hs[k - 1]!)) expect(Math.abs(hs[k]! - hs[k - 1]!) / 4, `${l.id} at ${ax | 0}, ${az | 0}`).toBeLessThan(0.15);
    }
  });
  it("has a barrier between the two directions and paved gores beside them", () => {
    expect(medianLine(lines).length).toBeGreaterThan(20);
    const way = (id: string): RoadLine => lines.find((l) => l.id === `road/way/${id}`)!;
    expect(gore(way("1007263379"), way("120905455")).length).toBeGreaterThan(10);
  });
});

describe("the streets along the way", () => {
  it("have the lights the map has", () => {
    const lit = roads.junctions.filter((j) => j.control === "signal" && j.arms.some((a) => a.name === "Broadway"));
    for (const [x, z] of [[675, 434], [791, 564], [892, 676], [1173, 828], [1253, 869], [1375, 936], [1662, 1088]] as const) expect(lit.some((j) => Math.hypot(j.x - x, j.z - z) < 12), `${x}, ${z}`).toBe(true);
  });
  it("stop behind the crosswalk of their own arm", () => {
    const arm = { yaw: 0, line: 30, half: 6, lanes: 2, left: 0, mph: 30 }, j = { x: 0, z: 0, radius: 30, control: "signal" as const, axis: 0, arms: [arm], name: "", source: "" };
    stopBehind([j], [{ x: 1, z: -10, yaw: Math.PI }, { x: 5, z: -7, yaw: Math.PI / 2 }]); // the second crosses the other street
    expect(arm.line).toBeCloseTo(12.7);
    expect(j.radius).toBe(arm.line);
  });
  it("ease from one width to the next", () => {
    const street = (id: string, width: number, points: [number, number][]) => ({ id, name: "Broadway", kind: "road" as const, width, points });
    const [t, ...more] = tapers([street("a", 20, [[0, 0], [0, 50]]), street("b", 12, [[0, 50], [0, 100]])]);
    expect(more).toEqual([]);
    expect(t!.points.map(([x, z]) => [Math.abs(x), Math.round(z)])).toEqual([[10, 50], [6, 64], [6, 64], [10, 50]]);
  });
});

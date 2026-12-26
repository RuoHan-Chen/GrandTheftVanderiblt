import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { TrafficSim, type Pt } from "../../src/sim/trafficSim";

const T = CONFIG.traffic;
// One long north-south road, 2 km, wide enough for traffic.
const road = { width: 10, points: [[0, 0], [0, 2000]] as [number, number][] };
const make = (count: number = T.count) => new TrafficSim([road], () => 0, () => true, [], () => 0, count);
const run = (sim: TrafficSim, players: Pt[], sec: number): void => { for (let t = 0; t < sec; t += 0.1) sim.update(0.1, players); };
const near = (sim: TrafficSim, p: Pt, r: number): number => sim.cars.filter((c) => c.active && Math.hypot(c.x - p.x, c.z - p.z) <= r).length;

describe("TrafficSim", () => {
  it("imports no engine, so a server can run it", () => {
    expect(readFileSync("src/sim/trafficSim.ts", "utf8")).not.toMatch(/@babylonjs/);
  });

  it("fills the road around one player and nowhere else", () => {
    const sim = make(), p = { x: 0, z: 1000 };
    run(sim, [p], 20);
    expect(near(sim, p, T.range)).toBeGreaterThan(4);
    expect(sim.cars.every((c) => !c.active || Math.hypot(c.x - p.x, c.z - p.z) <= T.recycleRange)).toBe(true);
  });

  it("populates around every player, so a far-away second player is not left with an empty road", () => {
    const sim = make(), a = { x: 0, z: 300 }, b = { x: 0, z: 1700 };
    run(sim, [a, b], 30);
    expect(near(sim, a, T.range)).toBeGreaterThan(1);
    expect(near(sim, b, T.range)).toBeGreaterThan(1);
  });

  it("never drives a car past the edge of the ground", () => {
    const edge = 400, sim = new TrafficSim([road], () => 0, (_x, z) => z < edge, [], () => 0, T.count);
    for (let t = 0; t < 60; t += 0.1) {
      sim.update(0.1, [{ x: 0, z: 300 }]);
      for (const c of sim.cars) if (c.active) expect(c.z).toBeLessThan(edge);
    }
  });

  it("recycles cars left behind when every player moves away", () => {
    const sim = make();
    run(sim, [{ x: 0, z: 200 }], 20);
    const moved = { x: 0, z: 1800 };
    run(sim, [moved], 30);
    expect(sim.cars.every((c) => !c.active || Math.hypot(c.x - moved.x, c.z - moved.z) <= T.recycleRange + 1)).toBe(true);
    expect(near(sim, moved, T.range)).toBeGreaterThan(1);
  });

  it("stops for a player standing in its lane", () => {
    const sim = make(), p = { x: 0, z: 1000 };
    run(sim, [p], 20);
    const car = sim.cars.find((c) => c.active && c.spot && c.speed > 1)!;
    expect(car).toBeDefined();
    const you = { x: car.x + Math.sin(car.yaw) * 6, z: car.z + Math.cos(car.yaw) * 6 }; // right in front of it
    run(sim, [you], 4);
    expect(car.speed).toBeLessThan(0.1);
  });

  it("never exceeds the car budget and keeps a driven car where its player put it", () => {
    const sim = make(5), p = { x: 0, z: 1000 };
    run(sim, [p], 20);
    expect(sim.cars).toHaveLength(5);
    const car = sim.cars.find((c) => c.active)!;
    sim.take(car);
    sim.drive(car, { x: 3, y: 1, z: 1010, yaw: 0.5 });
    run(sim, [p], 5);
    expect(car).toMatchObject({ x: 3, z: 1010, yaw: 0.5, driven: true });
  });

  it("calls onEject when a player takes a car that was in traffic", () => {
    const sim = make(), p = { x: 0, z: 1000 };
    run(sim, [p], 20);
    let ejected = 0;
    sim.onEject = () => { ejected++; };
    sim.take(sim.cars.find((c) => c.active && c.spot)!);
    expect(ejected).toBe(1);
  });

  it("ignores cars that are far above or below the player when y is checked", () => {
    const sim = make(3), p = { x: 0, z: 1000 };
    run(sim, [p], 20);
    const car = sim.cars.find((c) => c.active)!;
    expect(sim.nearest(car.x, car.z, 3, car.y)).toBe(car);
    expect(sim.nearest(car.x, car.z, 3, car.y + 15)).toBeNull();
    expect(sim.nearest(car.x, car.z, 3, car.y - 10)).toBeNull();
  });
});

it("never offers a shuttle waiting at its stop to a driver", () => {
  const sim = make(0), bus = sim.park(0, 0, 0);
  expect(sim.nearest(1, 0, 5)).toBe(bus);
  bus.fixed = true;
  expect(sim.nearest(1, 0, 5)).toBeNull();
});

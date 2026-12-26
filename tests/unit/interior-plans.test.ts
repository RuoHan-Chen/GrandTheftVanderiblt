// The shared checks, run on every interior in shared/interiors and on the made-up test building.
// INTERIOR=<slug> npx vitest run tests/unit/interior-plans.test.ts checks one building.
import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { describe, expect, it } from "vitest";
import { gridPoint, toGrid } from "../../shared/grid";
import { checkInterior, type CheckOptions } from "../../shared/interiorChecks";
import { layoutInterior, toPlanPx, toUw, type InteriorPlan, type PlanFrame, type Uw } from "../../shared/interiorPlan";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { LANDMARKS } from "../../shared/buildingSpecs";
import { CAMPUS_FITS_ACADEMIC } from "../../shared/campusFitsAcademic";
import { CHAFFIN_FITS } from "../../shared/chaffinFit";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { TEST_OUTSIDE, TEST_PLAN, TURNING_STAIR } from "../fixtures/testInterior";

const C = CONFIG.planInterior.check;
const S = { ...CONFIG.student, walk: CONFIG.avatar.gait.walkRef };
const OPTIONS: CheckOptions = { radius: S.radius, height: S.height, step: C.stepHeight, cell: C.cell, maxSlopeDeg: C.maxSlopeDeg, minStorey: C.minStorey, maxDoorGap: C.maxDoorGap };

/** The building's fitted outside doors that lead into this interior, on the plan's grid. */
function outsideDoors(plan: InteriorPlan): Uw[] | undefined {
  const massing = CAMPUS_FITS_ACADEMIC[plan.buildingId] ?? CHAFFIN_FITS[plan.buildingId] ?? (plan.landmark ? LANDMARKS[plan.landmark]?.massing : undefined);
  if (!massing) return undefined;
  const open = [...(massing.doors ?? []), ...(massing.archDoors ?? [])].filter((d) => !plan.entranceNames || ("name" in d && plan.entranceNames.includes(d.name ?? "")));
  return open.map((d) => toGrid(plan.grid, ...gridPoint(massing.grid, d.u, d.w)));
}

function world(plan: InteriorPlan): { walk: (startY: number, route: readonly Uw[]) => { y: number; stuck?: string }; dispose: () => void } {
  const engine = new NullEngine(), scene = new Scene(engine);
  const collider = (name: string, data: MeshData | undefined): void => {
    if (!data?.positions.length) return;
    const mesh = new Mesh(name, scene);
    const v = new VertexData();
    v.positions = data.positions;
    v.indices = data.indices;
    v.applyToMesh(mesh);
    mesh.checkCollisions = true;
    mesh.computeWorldMatrix(true);
  };
  const built = buildPlanInterior(plan);
  collider("walk", built.walk);
  collider("guardExtensions", built.guardExtensions);
  collider("clear", built.clear);
  collider("exteriorWindows", built.exteriorWindows);
  collider("tintedWindows", built.tintedWindows);
  [built, ...(built.storeys ?? [])].forEach((part, n) => {
    collider(`solid${n}`, part.solid);
    collider(`glass${n}`, part.glass);
  });
  const body = new Mesh("body", scene);
  body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);

  /** Walk toward each (u, w) point in turn with the walker's gravity rule; returns the feet height at the end. */
  const walk = (startY: number, route: readonly Uw[]): { y: number; stuck?: string } => {
    const [sx, sz] = gridPoint(plan.grid, ...route[0]!);
    body.position.set(sx, startY + S.height / 2 + 0.05, sz);
    body.computeWorldMatrix(true);
    const dt = 1 / 60;
    let vy = 0;
    const step = (dx: number, dz: number): void => {
      vy -= S.gravity * dt;
      const before = body.position.y;
      body.moveWithCollisions(new Vector3(dx, vy * dt, dz));
      if (body.position.y - before > vy * dt + 1e-4) vy = 0;
      body.computeWorldMatrix(true);
    };
    for (const [i, point] of route.entries()) {
      const [x, z] = gridPoint(plan.grid, ...point);
      let left = 900;
      while (Math.hypot(x - body.position.x, z - body.position.z) > 0.15) {
        if (!left--) return { y: body.position.y - S.height / 2, stuck: `waypoint ${i}` };
        const dx = x - body.position.x, dz = z - body.position.z, d = Math.hypot(dx, dz);
        step((dx / d) * S.walk * dt, (dz / d) * S.walk * dt);
      }
    }
    for (let i = 0; i < 30; i++) step(0, 0); // settle
    return { y: body.position.y - S.height / 2 };
  };
  return { walk, dispose: () => engine.dispose() };
}

for (const plan of [TEST_PLAN, ...INTERIOR_PLANS].filter((p) => !process.env.INTERIOR || p.slug === process.env.INTERIOR)) {
  describe(`${plan.slug} interior`, () => {
    const layout = layoutInterior(plan, PLAN_DIMS);

    it("has no plan mistakes, and every room and floor can be reached", () => {
      const outside = plan === TEST_PLAN ? TEST_OUTSIDE : outsideDoors(plan);
      expect(checkInterior(layout, { ...OPTIONS, outside })).toEqual([]);
    });

    for (const [i, s] of layout.stairs.entries()) {
      it(`walks up and down stair ${i + 1} from ${layout.floors[s.from]!.id} to ${layout.floors[s.to]!.id}`, () => {
        const scene = world(plan);
        const lo = layout.floors[s.from]!.y, hi = layout.floors[s.to]!.y;
        const name = `stair ${layout.floors[s.from]!.id} to ${layout.floors[s.to]!.id}`;
        const up = scene.walk(lo, s.path);
        expect(up.stuck, `${name} up, feet at ${up.y.toFixed(2)}`).toBeUndefined();
        expect(Math.abs(up.y - hi), `${name} up, feet at ${up.y.toFixed(2)}`).toBeLessThan(0.2);
        const down = scene.walk(hi, [...s.path].reverse());
        expect(down.stuck, `${name} down, feet at ${down.y.toFixed(2)}`).toBeUndefined();
        expect(Math.abs(down.y - lo), `${name} down, feet at ${down.y.toFixed(2)}`).toBeLessThan(0.2);
        scene.dispose();
      });
    }

    if (plan.slug === "stevenson") {
      const at = (x: number, y: number) => toUw(plan.frame, [x, y]);

      it("lines up both west doors and the east door with the fitted entrances", () => {
        const outside = outsideDoors(plan)!;
        expect(outside).toHaveLength(3);
        expect(layout.exits).toHaveLength(3);
        expect(checkInterior(layout, { ...OPTIONS, outside, maxDoorGap: 0.1 })).toEqual([]);
        const others = CAMPUS_FITS_ACADEMIC[plan.buildingId]!.doors!.filter((d) => d.name !== "Chemistry Building");
        expect(others.length).toBeGreaterThan(0);
      });

      it("walks through the lobby between the west and east doors along either side of the lifts", () => {
        const scene = world(plan);
        const routes = [[[1010, 60], [1010, 1000], [1015, 1570]], [[640, 60], [760, 90], [760, 460], [250, 560], [250, 1540], [1015, 1570]]] as const;
        try {
          for (const route of routes) {
            const path = route.map(([x, y]) => at(x, y));
            for (const way of [path, [...path].reverse()]) {
              const end = scene.walk(0, way);
              expect(end.stuck).toBeUndefined();
              expect(end.y).toBeCloseTo(0, 1);
            }
          }
        } finally {
          scene.dispose();
        }
      });

      it("climbs the open stair to the lifts on level 5 and comes back down, with the bay on the way", () => {
        const scene = world(plan), stair = layout.stairs[0]!, gallery = layout.floors[1]!.y;
        try {
          const path = [at(1010, 60), at(760, 311), ...stair.path, at(1020, 560), at(1090, 700), at(1090, 1080)];
          const up = scene.walk(0, path);
          expect(up.stuck, `feet at ${up.y.toFixed(2)}`).toBeUndefined();
          expect(up.y).toBeCloseTo(gallery, 1);
          const down = scene.walk(gallery, [...path].reverse());
          expect(down.stuck, `feet at ${down.y.toFixed(2)}`).toBeUndefined();
          expect(down.y).toBeCloseTo(0, 1);
          const bay = stair.runs![1]!.y1;
          const nook = scene.walk(bay, [at(800, 60), at(800, -120), at(1130, -120), at(560, -80)]);
          expect(nook.stuck).toBeUndefined();
          expect(nook.y).toBeCloseTo(bay, 1);
        } finally {
          scene.dispose();
        }
      });

      it("keeps people behind the balustrades and the glass", () => {
        const scene = world(plan), gallery = layout.floors[1]!.y;
        try {
          for (const [height, from, to] of [[gallery, [500, 520], [500, 300]], [gallery, [1150, 380], [1150, 200]], [0, [900, 1540], [500, 1800]], [0, [780, 80], [780, -150]]] as const) {
            expect(scene.walk(height, [at(from[0], from[1]), at(to[0], to[1])]).stuck, `${from} to ${to}`).toBeDefined();
          }
        } finally {
          scene.dispose();
        }
      });
    }

    if (plan.slug === "featheringill-hall") {
      it("pairs all nine entrances with distinct exterior doors within 1.25 m", () => {
        const outside = outsideDoors(plan)!;
        expect(outside).toHaveLength(9);
        expect(layout.exits).toHaveLength(outside.length);
        expect(checkInterior(layout, { ...OPTIONS, outside, maxDoorGap: 1.25 })).toEqual([]);
      });

      it("separates the exterior glazing from interior windows regardless of pane height", () => {
        const built = buildPlanInterior(plan);
        expect(built.exteriorWindows?.positions.length).toBeGreaterThan(0);
        expect(built.tintedWindows?.positions.length).toBeGreaterThan(0);
        const paneAt = (id: string, x: number, y: number, height = 1.5) => {
          const floor = layout.floors.find((f) => f.id === id)!;
          const [u, w] = toUw(floor.frame, [x, y]);
          return floor.pieces.find((p) => p.u[0] <= u && p.u[1] >= u && p.w[0] <= w && p.w[1] >= w
            && p.y <= height && p.y + p.h >= height)?.kind;
        };
        expect(paneAt("1", 480, 918)).toBe("exteriorWindow");
        expect(paneAt("1", 958, 485)).toBe("exteriorWindow");
        expect(paneAt("1", 480, 837)).toBe("glass");
        for (const [x, y] of [[428, 745], [380, 850], [393, 745], [357, 850]] as const) {
          expect(paneAt("2", x, y, 0.1)).toBe("glass");
          expect(paneAt("2", x, y, 4)).toBe("glass");
        }
        expect(paneAt("3", 428, 745, 0.1)).toBe("sill");
        for (const id of ["2", "3"]) {
          expect(paneAt(id, 428, 745)).toBe("glass");
          expect(paneAt(id, 808, 282)).toBe("exteriorWindow");
        }
      });

      it("walks from the tower doors through the atrium entrance to the café and north doors", () => {
        const scene = world(plan);
        try {
          const route = [
            [835, 871], [782, 866], [782, 832], [814, 832], [814, 866], [835, 871],
            [805, 832], [754, 832], [754, 789], [749, 730], [749, 617],
            [749, 602], [769, 602], [779, 602], [772, 587],
          ] as const;
          const end = scene.walk(0, route.map(([x, y]) => toUw(plan.frame, [x, y])));
          expect(end.stuck).toBeUndefined();
          expect(end.y).toBeCloseTo(0, 1);
        } finally {
          scene.dispose();
        }
      });

      it("walks both atrium approaches and the open fishbowl entrance", () => {
        const scene = world(plan);
        try {
          for (const lane of [816, 828]) {
            const route = [[753, lane], [661, lane], [646, 808], [533, 808], [533, 867]] as const;
            const path = route.map(([x, y]) => toUw(plan.frame, [x, y]));
            expect(scene.walk(0, path).stuck, String(lane)).toBeUndefined();
            expect(scene.walk(0, path.reverse()).stuck, String(lane)).toBeUndefined();
          }
        } finally {
          scene.dispose();
        }
      });

      it("fits the player through the teaching rooms and leaves each door approach clear", () => {
        const built = buildPlanInterior(plan);
        const doors = built.roomDoors!.filter((d) => ["134", "136", "138", "110", "132", "129", "172"].includes(d.name));
        const scene = world(plan);
        try {
          // Ready shows paired side entrances to 132 and 136 around the recessed auditorium.
          const locations = doors.map((d) => {
            const [x, y] = toPlanPx(plan.frame, toGrid(plan.grid, d.x, d.z));
            return [d.name, Math.round(x * 2) / 2, Math.round(y), d.leaves.length];
          });
          expect(locations.sort()).toEqual([
            ["132", 333, 740, 1], ["132", 442, 739, 1], ["136", 620, 739, 1], ["136", 732, 741, 1],
            ["134", 484.5, 727, 2], ["134", 578.5, 727, 2],
            ["138", 732, 625, 1], ["138", 732, 643, 1], ["110", 427, 837, 1], ["110", 327, 847, 1],
            ["129", 371, 632, 1], ["129", 444, 625, 1],
            ["172", 867, 74, 2], ["172", 867, 160, 2], ["172", 873, 184, 1],
          ].sort());
          for (const door of doors) {
            expect(door.height).toBeGreaterThan(S.height);
            expect(door.width / door.leaves.length).toBeGreaterThan(2 * S.radius);
            const approach = (offset: number) => toGrid(plan.grid, door.x - door.tz * offset, door.z + door.tx * offset);
            const through = scene.walk(0, [approach(-1.1), approach(1.1)]);
            expect(through.stuck, JSON.stringify([door.name, ...toPlanPx(plan.frame, approach(0))])).toBeUndefined();
          }
        } finally {
          scene.dispose();
        }
      });

      it("keeps the curved balcony walkable up to the rail on both gallery levels", () => {
        const scene = world(plan);
        try {
          for (const y of [4.25, 8.5]) {
            const route = [439, 462, 481].map((x) => toUw(plan.frame, [x, 802]));
            const end = scene.walk(y, route);
            expect(end.stuck).toBeUndefined();
            expect(end.y).toBeCloseTo(y, 1);
          }
        } finally {
          scene.dispose();
        }
      });

      it("provides seats in the atrium, tiered lecture hall and both galleries", () => {
        const built = buildPlanInterior(plan);
        const hall = built.seats!.filter((seat) => {
          const [a,b] = toPlanPx(plan.frame, toGrid(plan.grid,seat.x,seat.z));
          return a > 444 && a < 619 && b > 547 && b < 751;
        });
        expect(hall).toHaveLength(120);
        expect(new Set(hall.map((s) => s.y)).size).toBe(8);
        expect(built.seats?.some((seat) => seat.y > 1)).toBe(true);
        expect(built.seats?.some((seat) => seat.y === 0)).toBe(true);
        for (const id of ["2", "3"]) {
          const gallery = built.storeys?.find((f) => f.id === id);
          expect(gallery?.seats?.some((seat) => seat.y === gallery.y)).toBe(true);
        }
      });

      it("walks the lecture hall aisle from the rear doors to the screen", () => {
        const scene = world(plan);
        const at = (row: number) => toUw(plan.frame, [456, row]);
        try {
          const rear = scene.walk(0, [toUw(plan.frame, [484, 765]), toUw(plan.frame, [484, 699]), at(699)]);
          expect(rear.stuck).toBeUndefined();
          expect(rear.y).toBeCloseTo(1.085, 1);
          const front = scene.walk(rear.y, [at(699), at(685), toUw(plan.frame,[469,630]), toUw(plan.frame,[486,580])]);
          expect(front.stuck).toBeUndefined();
          expect(front.y).toBeCloseTo(0, 1);
        } finally {
          scene.dispose();
        }
      });
    }

    if (plan.slug === "memorialGym") {
      // Court meters (x east, y south) to grid; heights are over the court floor, 3 m below the ground floor.
      const [cu, cw] = plan.arena!.centre, court = plan.arena!.floor;
      const at = (path: readonly (readonly [number, number])[]): Uw[] => path.map(([x, y]) => [cu + x, cw + y]);
      const routes: [string, number, [number, number][], number][] = [
        ["north concourse, down the aisle and up onto the court", 3, [[-11.6, -36.5], [-11.6, -33], [-11.6, -13], [0, 0]], 0],
        ["court up the student side to its concourse", 0, [[0, 0], [8.8, 11], [8.8, 13.3], [11.6, 13.4], [11.6, 34], [11.6, 37]], 3],
        ["east tunnel to the end stand and the court", 3, [[47, 0], [34, 0], [31.95, 0], [31.95, 5.2], [21, 5.2], [15.5, 5.2]], 0],
        ["west tunnel up the benches", 3, [[-47, 0], [-34, 0], [-31.95, 0], [-31.95, -5.2], [-52.9, -5.2]], 11.43],
        ["second tier down to its rail", 8.6, [[4.1, -38.2], [4.1, -36], [4.1, -27]], 5.45],
        ["third tier down to its rail", 14.94, [[-4.1, 38.2], [-4.1, 36], [-4.1, 27]], 9.7],
        ["press level out to the gallery and along it", 14.94, [[21.9, -38.2], [21.9, -22.5], [19.5, -23.6], [10, -26.9], [0, -28.2], [-10, -26.9], [-19.5, -23.6], [-21.9, -22.5]], 14.94],
        ["behind the east balcony, through its tunnel and down the middle aisle", 14.94, [[54.5, -20], [54.5, 0], [45, 0], [37, 0]], 10.6],
        ["lobby to the student stand", 3, [[0, 47], [0, 37], [4.1, 36.5], [4.1, 33]], 2.8],
        ["upper lobby to the second tier", 8.6, [[0, 41.5], [0, 38.2], [4.1, 38.2], [4.1, 36]], 8.4],
      ];
      for (const [name, from, path, to] of routes) {
        it(`walks ${name}, both ways`, () => {
          const scene = world(plan);
          try {
            for (const [a, b, route] of [[from, to, path], [to, from, [...path].reverse()]] as const) {
              const end = scene.walk(a + court + 0.15, at(route));
              expect(end.stuck, `feet at ${(end.y - court).toFixed(2)}`).toBeUndefined();
              expect(Math.abs(end.y - court - b), `feet at ${(end.y - court).toFixed(2)}`).toBeLessThan(0.3);
            }
          } finally {
            scene.dispose();
          }
        });
      }

      it("stops at the balcony rail, the tunnel walls and the gallery rail", () => {
        const scene = world(plan);
        try {
          for (const [from, path] of [[5.45, [[0, -27.2], [0, -24]]], [14.94, [[0, -28.2], [0, -24]]], [14.94, [[48, 0], [48, 4]]], [3, [[-7, 36.5], [-7, 32]]]] as const) {
            const end = scene.walk(from + court + 0.15, at(path));
            expect(end.stuck, `${String(path)}, feet at ${(end.y - court).toFixed(2)}`).toBeDefined();
          }
        } finally {
          scene.dispose();
        }
      });

      it("draws no stair rail inside the wall of the next flight up", () => {
        for (const f of layout.floors) {
          const walls = f.pieces.filter((p) => p.kind === "wall");
          for (const r of f.pieces.filter((p) => p.kind === "rail")) for (const w of walls) {
            const u = Math.min(r.u[1], w.u[1]) - Math.max(r.u[0], w.u[0]), v = Math.min(r.w[1], w.w[1]) - Math.max(r.w[0], w.w[0]);
            expect(Math.max(u, v) > 0.5 && Math.min(u, v) > 0.07, `floor ${f.id}`).toBe(false);
          }
        }
      });

      it("seats the rows of the seating chart, and keeps every outline opening", () => {
        const rows = Object.fromEntries(plan.arena!.tiers.map((t) => [t.name, t.rows]));
        expect(rows).toMatchObject({ "north lower": 23, "south lower": 23, "north second": 14, "south second": 14, "north third": 12, "east chairs": 11, "west benches": 26, "west balcony": 22 });
        for (const f of plan.floors) expect(f.walls.flatMap((w) => w.openings ?? []).filter((o) => o.kind === "open").length, f.id).toBe({ 1: 4, 2: 0, 3: 2, 4: 6 }[f.id]);
        expect(layout.exits).toHaveLength(4);
      });
    }

    it("stands the player on the floor inside every exit and elevator", () => {
      const built = buildPlanInterior(plan), scene = world(plan);
      for (const door of [...built.exits, ...(built.elevators ?? []).map((e) => ({ ...e, ...e.arrive, nx: 0, nz: 0, name: e.name }))]) {
        const at = toGrid(plan.grid, door.x + door.nx, door.z + door.nz);
        const feet = scene.walk(door.y - plan.elevation, [at]);
        expect(Math.abs(feet.y - (door.y - plan.elevation)), `${door.name}, feet at ${feet.y.toFixed(2)}`).toBeLessThan(0.2);
      }
      scene.dispose();
    });
  });
}

describe("plan frames and checks", () => {
  it("maps pixels to the grid and back for every heading", () => {
    for (const top of ["+u", "+w", "-u", "-w"] as const) {
      const frame: PlanFrame = { px: [30, 40], uw: [5, -2], pxPerM: 8, top };
      const [x, y] = toPlanPx(frame, toUw(frame, [110, 8]));
      expect(x).toBeCloseTo(110);
      expect(y).toBeCloseTo(8);
    }
    // Top facing south: a pixel to the right is then to the west.
    expect(toUw({ px: [0, 0], uw: [0, 0], pxPerM: 10, top: "-u" }, [10, 0])[1]).toBeCloseTo(-1);
  });

  const problems = (change: (plan: InteriorPlan) => InteriorPlan): string[] => checkInterior(layoutInterior(change(TEST_PLAN), PLAN_DIMS), OPTIONS);

  it("builds tall headers and dividers that stop short of the ceiling", () => {
    const [basement] = layoutInterior(TEST_PLAN, PLAN_DIMS).floors;
    expect(basement!.pieces.some((p) => p.y === 3)).toBe(true);
    expect(basement!.pieces.some((p) => p.y === 0 && p.h === 2.2)).toBe(true);
  });

  it("leaves the atrium open up to the canopy and keeps solid furniture in the walk checks", () => {
    const built = buildPlanInterior(TEST_PLAN);
    expect(built.isolateLights).toBe(true);
    const scene = world(TEST_PLAN);
    try {
      // Drop from just above gallery height, over the middle of the hole.
      const at = toUw(TEST_PLAN.frame, [60, 36]);
      expect(scene.walk(4.25, [at]).y).toBeLessThan(4);
      expect(scene.walk(8.45, [at]).y).toBeCloseTo(8.4, 1);
      expect(scene.walk(0.75, [at]).y).toBeCloseTo(0.7, 1);
    } finally {
      scene.dispose();
    }
    expect(problems((p) => ({ ...p, floors: p.floors.map((f) => f.id === "1"
      ? { ...f, rooms: [{ name: "table", at: [60, 36] }] } : f) }))).toContainEqual(expect.stringContaining("inside a wall"));
  });

  it("lays out a turning stair with skewed flights that can be walked both ways", () => {
    const plan: InteriorPlan = { ...TEST_PLAN, stairs: [TEST_PLAN.stairs![0]!, TURNING_STAIR] };
    const layout = layoutInterior(plan, PLAN_DIMS), [low, high] = [layout.floors[1]!, layout.floors[2]!];
    const stair = layout.stairs[1]!;
    expect(layout.problems).toEqual([]);
    // Each flight rises by its share of the steps, and the last one ends on the upper floor.
    expect(stair.runs!.map((r) => Number((r.y1 - low.y).toFixed(3)))).toEqual([2.1, 4.2]);
    const scene = world(plan);
    try {
      const up = scene.walk(low.y, stair.path);
      expect(up.stuck, `feet at ${up.y.toFixed(2)}`).toBeUndefined();
      expect(Math.abs(up.y - high.y)).toBeLessThan(0.2);
      const down = scene.walk(high.y, [...stair.path].reverse());
      expect(down.stuck, `feet at ${down.y.toFixed(2)}`).toBeUndefined();
      expect(Math.abs(down.y - low.y)).toBeLessThan(0.2);
    } finally {
      scene.dispose();
    }
  });

  it("rejects turning flights with no steps, no length or no landing between them, and ones that are too steep", () => {
    const [first, second] = TURNING_STAIR.runs;
    const withRuns = (...runs: (typeof TURNING_STAIR)["runs"]) => problems((p) => ({ ...p, stairs: [p.stairs![0]!, { ...TURNING_STAIR, runs }] }));
    const invalid = expect.stringContaining("invalid flights or missing landing");
    expect(withRuns()).toContainEqual(invalid);
    expect(withRuns({ ...first!, steps: 0 }, second!)).toContainEqual(invalid);
    expect(withRuns({ ...first!, steps: 2.5 }, second!)).toContainEqual(invalid);
    expect(withRuns({ ...first!, landing: undefined }, second!)).toContainEqual(invalid);
    expect(withRuns(first!, { ...second!, end: second!.start })).toContainEqual(invalid);
    expect(withRuns(second!)).toContainEqual(expect.stringContaining("turning flight is too steep"));
  });

  it("leaves a glazed exit clear above the door leaf and draws the backdrop as its own mesh", () => {
    const glazed: InteriorPlan = {
      ...TEST_PLAN,
      floors: TEST_PLAN.floors.map((f) => (f.id !== "1" ? f : { ...f, walls: f.walls.map((w) => ({ ...w, openings: w.openings?.map((o) => (o.kind === "exit" ? { ...o, glazed: true } : o)) })) })),
      backdrop: { sun: [0, 0, 1], shade: 0.5, boxes: [{ rect: [0, 200, 180, 200], y: 0, h: 1, color: [0.8, 0.6, 0.4, 1] }] },
    };
    const layout = layoutInterior(glazed, PLAN_DIMS), ground = layout.floors[1]!;
    expect(ground.pieces.filter((p) => p.fullHeightGlass)).toHaveLength(2);
    expect(ground.pieces.some((p) => p.kind === "door")).toBe(false);
    const { backdrop } = buildPlanInterior(glazed);
    const lit = backdrop!.colors.filter((_, i) => i % 4 === 0);
    expect(Math.max(...lit)).toBeCloseTo(0.8);
    expect(Math.min(...lit)).toBeCloseTo(0.4);
    expect(buildPlanInterior(TEST_PLAN).backdrop).toBeUndefined();
  });

  it("reports a room with no way in", () => {
    const sealed = (plan: InteriorPlan): InteriorPlan => ({
      ...plan,
      floors: plan.floors.map((f) => (f.id !== "2" ? f : { ...f, walls: f.walls.map((w) => (w.at === 90 && w.dir === "x" ? { ...w, openings: w.openings!.slice(1) } : w)) })),
    });
    expect(problems(sealed)).toContainEqual(expect.stringContaining("room \"bedroom\" on floor 2 cannot be reached"));
  });

  it("reports a floor left without stairs or elevator, and a stair that is too steep", () => {
    expect(problems((p) => ({ ...p, stairs: p.stairs!.slice(0, 1), elevators: [] }))).toContain("floor 2 cannot be reached");
    expect(problems((p) => ({ ...p, stairs: [{ ...p.stairs![0]!, rect: [160, 190, 104, 126] }] }))).toContainEqual(expect.stringContaining("too steep"));
  });
});

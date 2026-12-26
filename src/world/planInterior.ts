// Draws any interior written as a plan (shared/interiorPlan.ts). A building needs data only, no code here.
import { addBox } from "./buildingParts";
import { gridPoint, toGrid } from "../../shared/grid";
import { toUw, dirOf, layoutInterior, rectUw, type GuardFinish, type InteriorDims, type InteriorPlan, type LayoutStair, type PlanPoint3, type Uw, type UwRect } from "../../shared/interiorPlan";
import { CONFIG } from "../core/config";
import { rectMinus, ramp } from "./alumniFloors";
import { buildArena } from "./arenaPart";
import { appendMesh, emptyMesh, tri, vert, type MeshData } from "./buildingGeometry";
import type { BuildingEntrance } from "./buildingEntrances";
import { gridSeat, tableSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { addElevator } from "./elevatorPart";
import { addBar } from "./buildingSculpture";
import { addBeam, addPrism, addPolygon, uwBox, type GridPoint3, type InteriorBuild, type InteriorElevator, type InteriorStorey } from "./interiorParts";

const P = CONFIG.planInterior;
const E = CONFIG.elevator;

export const PLAN_DIMS: InteriorDims = { ...P, elevatorHeight: E.doorHeight, elevatorDepth: E.depth, elevatorMargin: E.carMargin };

type Box = (m: MeshData, r: UwRect, y: number, h: number, c: readonly number[]) => void;

/** A quad that collides from the side it faces only. With both sides in one place, someone can be pushed through. */
function addSurface(m: MeshData, grid: number, quad: readonly GridPoint3[], facing: readonly [number, number, number]): void {
  const n: [number, number, number] = [...facing];
  const ids = quad.map(([u, w, y]) => {
    const [x, z] = gridPoint(grid, u, w);
    return vert(m, [x, y, z], n, [0, 0], [1, 1, 1, 1]);
  });
  tri(m, ids[0]!, ids[1]!, ids[2]!, n);
  tri(m, ids[0]!, ids[2]!, ids[3]!, n);
}

/** Invisible walls under the lowest flights, so nobody walks into the underside of a stair. */
function underStair(walk: MeshData, grid: number, s: LayoutStair, floorY: number): void {
  const axis = s.flights[0]!.axis;
  const point = (a: number, c: number, y: number): GridPoint3 => (axis === "u" ? [a, c, y] : [c, a, y]);
  const across = s.well[axis === "u" ? "w" : "u"];
  const wall = (c: number, a0: number, y0: number, a1: number, y1: number): void =>
    addPolygon(walk, grid, [point(a0, c, floorY), point(a1, c, floorY), point(a1, c, y1), point(a0, c, y0)], [1, 1, 1, 1]);
  const first = s.flights[0]!;
  const end = s.landing ? (first.a1 > first.a0 ? s.well[axis][1] : s.well[axis][0]) : first.a1;
  if (s.landing) {
    for (const f of s.flights) {
      const c = Math.abs(f.across[0] - across[0]) < 0.01 ? across[0] : across[1];
      wall(c, f.a0, f.y0, f.a1, f.y1);
      wall(c, first.a1, first.y1, end, first.y1);
    }
  } else for (const c of across) wall(c, first.a0, first.y0, first.a1, first.y1);
  addPolygon(walk, grid, [point(end, across[0], floorY), point(end, across[1], floorY), point(end, across[1], first.y1), point(end, across[0], first.y1)], [1, 1, 1, 1]);
}

export interface PlanInteriorBuild extends InteriorBuild {
  /** Unlit scenery seen through clear glass. */
  backdrop?: MeshData;
  /** Collision above the handrails for the player only. */
  guardExtensions?: MeshData;
  /** Optional collision mesh kept solid only while driving a kart, so spectators can walk onto the track on foot. */
  trackGuard?: MeshData;
}

/** Boxes and prisms outside the glass, with the daylight painted into their colors. */
function buildBackdrop(plan: InteriorPlan): MeshData | undefined {
  if (!plan.backdrop) return undefined;
  const { boxes, prisms = [], beams = [], sun, shade } = plan.backdrop;
  const { grid, frame } = plan, m = emptyMesh();
  for (const b of boxes) {
    const { u, w } = rectUw(frame, b.rect);
    uwBox(m, grid, u[0], u[1], w[0], w[1], b.y, b.h, b.color);
  }
  for (const p of prisms) addPrism(m, grid, p.points.map((point) => toUw(frame, point)), p.y, p.y + p.h, p.color);
  for (const { from, to, size, color } of beams) {
    addBeam(m, grid, [...toUw(frame, [from[0], from[1]]), from[2]], [...toUw(frame, [to[0], to[1]]), to[2]], size[0], size[1], color);
  }
  const right = dirOf(frame, "right"), down = dirOf(frame, "bottom");
  const [x, z] = gridPoint(grid, right[0] * sun[0] + down[0] * sun[1], right[1] * sun[0] + down[1] * sun[1]);
  const length = Math.hypot(x, sun[2], z);
  for (let i = 0; i * 3 < m.normals.length; i++) {
    const facing = (m.normals[i * 3]! * x + m.normals[i * 3 + 1]! * sun[2] + m.normals[i * 3 + 2]! * z) / length;
    const light = shade + (1 - shade) * Math.max(0, facing);
    for (let c = 0; c < 3; c++) m.colors[i * 4 + c]! *= light;
  }
  return m;
}

export function buildPlanInterior(plan: InteriorPlan): PlanInteriorBuild {
  const layout = layoutInterior(plan, PLAN_DIMS);
  if (layout.problems.length) console.warn(`${plan.slug} interior: ${layout.problems.join("; ")}`);
  const colors = { ...P.colors, ...plan.finish };
  const { grid, elevation } = plan;
  const walk = emptyMesh(), guardExtensions = emptyMesh(), tintedWindows = emptyMesh(), exteriorWindows = emptyMesh();
  const box: Box = (m, r, y, h, c) => uwBox(m, grid, r.u[0], r.u[1], r.w[0], r.w[1], y, h, c);
  const world = (at: Uw): { x: number; z: number } => {
    const [x, z] = gridPoint(grid, at[0], at[1]);
    return { x, z };
  };

  function guard(detail: MeshData, a: GridPoint3, b: GridPoint3, style: GuardFinish, drop = 0) {
    const point = (t: number, rise: number): GridPoint3 => [
      a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2]) + rise,
    ];
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const count = Math.ceil(length / P.balusterPitch);
    const beam = (h: number, w: number, d: number, color: readonly number[]) =>
      addBeam(detail, grid, point(0, h), point(1, h), w, d, color);
    // Continue the face above the rail to stop sprint step-up, but let the
    // camera pass over the handrail while still colliding with the rail itself.
    for (const side of [1, -1] as const) {
      const du = -side * (b[1] - a[1]) / length * P.railThickness / 2, dw = side * (b[0] - a[0]) / length * P.railThickness / 2;
      const shift = ([u, w, y]: GridPoint3): GridPoint3 => [u + du, w + dw, y];
      const [x, z] = gridPoint(grid, du, dw);
      const left = point(0, P.rail), right = point(1, P.rail);
      addSurface(walk, grid, [a, b, right, left].map(shift), [x, 0, z]);
      const height = CONFIG.student.height;
      if (height > P.rail) addSurface(guardExtensions, grid, [left, right, point(1, height), point(0, height)].map(shift), [x, 0, z]);
    }
    beam(-0.12 - drop, 0.21, 0.24, style.band);
    if (a[2] === b[2] && style.apron) beam(-0.51, 0.18, 0.54, style.apron);
    beam(0.09, 0.055, 0.065, style.post);
    beam(P.rail - 0.08, 0.055, 0.07, style.post);
    beam(P.rail, style.grip ?? 0.105, Math.min(P.handrailDepth, style.grip ?? Infinity), style.cap);
    for (let i = 0; i <= count; i++) {
      const w = i % 8 && i !== count ? P.balusterWidth : P.railThickness;
      addBeam(detail, grid, point(i / count, 0), point(i / count, P.rail), w, w, style.post);
    }
  }
  const floors = layout.floors.map((floor, n) => {
    const m = { solid: emptyMesh(), detail: emptyMesh(), glow: emptyMesh(), glass: emptyMesh() };
    const spec = plan.floors.find((f) => f.id === floor.id)!;
    for (const p of spec.prisms ?? []) {
      const poly = p.points.map((point) => toUw(floor.frame, point));
      const target = p.glass ? tintedWindows : p.solid ? m.solid : m.detail;
      if (p.h === 0) addPolygon(target, grid, poly.map(([u,w]) => [u,w,floor.y+p.y]), p.color);
      else addPrism(target, grid, poly, floor.y+p.y, floor.y+p.y+p.h, p.color);
    }
    for (const style of spec.guards ?? []) {
      const path = style.points.map((pt): GridPoint3 => [...toUw(floor.frame, pt), floor.y + style.y]);
      for (let i = 1; i < path.length; i++) guard(m.detail, path[i-1]!, path[i]!, style, style.drop);
    }
    for (const b of spec.beams ?? []) {
      const end = ([x, y, h]: PlanPoint3): GridPoint3 => [...toUw(floor.frame, [x, y]), floor.y + h];
      addBeam(b.glow ? m.glow : b.glass ? tintedWindows : m.detail, grid, end(b.from), end(b.to), b.size[0], b.size[1], b.color);
    }
    for (const t of spec.tubes ?? []) {
      const end = ([x, y, h]: PlanPoint3): [number, number, number] => { const at = world(toUw(floor.frame, [x, y])); return [at.x, floor.y + h, at.z]; };
      addBar(t.glow ? m.glow : m.detail, end(t.from), end(t.to), t.radius, t.color, t.endRadius);
    }
    const holes = layout.stairs.filter((s) => s.to === n).map((s) => s.well);
    for (const slab of floor.slabs) {
      // Two layers: the underside is the ceiling of the floor below.
      for (const p of rectMinus(slab, holes)) {
        const r: UwRect = { u: [...p.u], w: [...p.w] };
        box(m.solid, r, floor.y - P.slab, P.slab / 2, n ? colors.ceiling : colors.floor);
        box(m.solid, r, floor.y - P.slab / 2, P.slab / 2, colors.floor);
      }
    }
    // The floor above is this floor's ceiling; only what it does not cover needs its own.
    const above = [...(layout.floors[n + 1]?.slabs ?? []), ...floor.openAbove];
    for (const slab of floor.slabs) {
      for (const p of rectMinus(slab, above)) box(m.solid, { u: [...p.u], w: [...p.w] }, floor.y + floor.height - P.slab, P.slab, colors.ceiling);
    }
    for (const span of floor.canopy) box(m.solid, span, floor.y + floor.height - P.slab, P.slab, colors.ceiling);
    const seats: FurnitureSeat[] = [];
    for (const p of floor.trim) {
      if (p.surface === "exteriorWindow" || p.surface === "glass") {
        box(p.surface === "glass" ? tintedWindows : exteriorWindows, p, floor.y + p.y, p.h, p.color);
        continue;
      }
      if (p.uphill) {
        const [du, dw] = dirOf(floor.frame, p.uphill);
        const axis = du ? "u" : "w";
        const [a, b] = p[axis];
        const positive = du + dw > 0;
        const base = floor.y + p.y;
        ramp(m.solid, { axis }, positive ? a : b, base, positive ? b : a, base + p.h,
          du ? p.w : p.u, [...p.color], grid);
        continue;
      }
      if (p.seat) {
        const [du, dw] = dirOf(floor.frame, p.seat.faces);
        const seat = gridSeat(grid, (p.u[0]+p.u[1])/2, (p.w[0]+p.w[1])/2,
          floor.y + p.seat.rise, du, dw, p.y + p.h - p.seat.rise), desk = p.seat.table;
        seats.push(desk ? tableSeat(seat, desk.ahead, desk.top) : seat);
      }
      box(p.surface === "platform" ? m.solid : p.surface === "glow" ? m.glow : m.detail, p, floor.y + p.y, p.h, p.color);
    }
    for (const d of floor.hinged) {
      const along = d.axis, cross = along === "u" ? "w" : "u";
      const centre = d.centre[along === "u" ? 0 : 1], at = d.centre[along === "u" ? 1 : 0];
      const start = centre - d.width/2, end = centre + d.width/2;
      const frame: UwRect = { u:[0,0], w:[0,0], [cross]:[at-P.casing*1.4,at+P.casing*1.4] };
      const depth = P.casing;
      for (const a of [start-depth,end]) box(m.detail,{...frame,[along]:[a,a+depth]},floor.y,d.height,colors.rail);
      box(m.detail,{...frame,[along]:[start-depth,end+depth]},floor.y+d.height,depth,colors.rail);
    }
    for (const p of floor.pieces) {
      if (p.kind === "rail") {
        // The whole guard collides, even between the narrow visible uprights.
        box(walk, p, floor.y, p.h, colors.rail);
        box(m.detail, p, floor.y + p.h - P.handrailDepth, P.handrailDepth, colors.rail);
        box(m.detail, p, floor.y, P.handrailDepth, colors.stair);
        const axis = p.u[1] - p.u[0] > p.w[1] - p.w[0] ? "u" : "w";
        const [start,end] = p[axis];
        const count = Math.ceil((end-start) / P.balusterPitch);
        for (let i=0; i<count; i++) {
          const a = start + (i+0.5)*(end-start)/count;
          box(m.detail, { ...p, [axis]: [a-P.balusterWidth/2,a+P.balusterWidth/2] }, floor.y, p.h, colors.stair);
        }
        continue;
      }
      const pane = p.kind === "glass" || p.kind === "exteriorWindow";
      if (p.kind === "door" || pane) {
        const along = p.u[1] - p.u[0] > p.w[1] - p.w[0] ? "u" : "w";
        const cross = along === "u" ? "w" : "u";
        const [start,end] = p[along];
        const d = P.casing;
        const frame: UwRect = { u: p.u, w: p.w, [cross]: [p[cross][0]-d, p[cross][1]+d] };
        const storefront = p.fullHeightGlass;
        const panels = storefront ? Math.max(1, Math.round((end - start) / P.glazedPanelWidth))
          : pane || end - start > P.doubleDoor ? 2 : 1;
        for (let i = 0; i <= panels; i++) {
          const a = start + (end - start) * i / panels;
          box(m.detail, { ...frame, [along]: [a-d/2,a+d/2] }, floor.y+p.y, p.h, colors.rail);
        }
        box(m.detail, frame, floor.y+p.y+p.h-d, d, colors.rail);
        if (p.kind === "door") {
          box(m.detail, { ...frame, [along]: [end-3*d,end-2*d] }, floor.y+P.handle, d, colors.stair);
        } else if (storefront) {
          box(m.detail, frame, floor.y, d, colors.rail);
        } else {
          box(m.detail, frame, floor.y+p.y+p.h*P.transom, d, colors.rail);
        }
      }
      const target = p.kind === "glass" ? tintedWindows : p.kind === "exteriorWindow" ? exteriorWindows : m.solid;
      const color = p.kind === "door" ? colors.door : pane ? colors.glass : colors.wall;
      box(target, p, floor.y + p.y, p.h, p.color ?? color);
    }
    const lights = floor.lights.map(({ at, height = floor.height - P.slab }) => {
      const half = P.lampSize / 2;
      if (!spec.hideLamps) box(m.glow, { u: [at[0] - half, at[0] + half], w: [at[1] - half, at[1] + half] }, floor.y + height - 0.04, 0.03, colors.lamp);
      return { ...world(at), y: elevation + floor.y + height + P.slab - P.lightDrop, range: plan.lightRange ?? P.lightRange, intensity: P.lightIntensity };
    });
    return { ...m, seats, lights, id: floor.id, y: floor.y };
  });

  for (const s of layout.stairs) {
    const low = floors[s.from]!;
    for (const run of s.runs ?? []) {
      const { start, end, y0, y1, steps, landing } = run;
      const rise = (y1 - y0) / steps;
      const drop = s.cheek ?? 0;
      const depth = rise * 1.53 + drop; // the soffit clears the back of every step
      const point = (side: 0 | 1, t: number): Uw => [
        start[side][0] + t * (end[side][0] - start[side][0]),
        start[side][1] + t * (end[side][1] - start[side][1]),
      ];
      const face = (drop: number): GridPoint3[] => [
        [...start[0], y0 - drop], [...start[1], y0 - drop], [...end[1], y1 - drop], [...end[0], y1 - drop],
      ];
      // The ramp starts a step early, inside the landing: feet can slip through a seam where two edges only touch.
      const foot = (side: 0 | 1): GridPoint3 => [...point(side, -1 / steps), y0 - rise];
      addSurface(walk, grid, [foot(0), foot(1), [...end[1], y1], [...end[0], y1]], [0, 1, 0]);
      addSurface(walk, grid, face(depth), [0, -1, 0]);
      addPolygon(low.detail, grid, face(depth), colors.ceiling);
      for (const side of [0, 1] as const) {
        if (s.openSteel) guard(low.detail, [...start[side], y0], [...end[side], y1], s.openSteel, drop);
        if (drop) addPolygon(low.detail, grid, [[...start[side], y0], [...end[side], y1], [...end[side], y1 - drop - rise / 2], [...start[side], y0 - drop - rise / 2]], colors.stair);
      }
      for (let i = 0; i < steps; i++) {
        const a = i / steps, b = (i + 1) / steps;
        const top = y0 + (i + 0.5) * rise;
        addPrism(low.detail, grid, [point(0,a), point(1,a), point(1,b), point(0,b)], top - rise, top, colors.stair);
        if (!s.runner) continue;
        // Tread and riser covering between the stone ends.
        const lip = 0.02 / steps, { color, inset, thickness } = s.runner;
        const across = (t: number): [Uw, Uw] => {
          const [p, q] = [point(0, t), point(1, t)];
          const at = (f: number): Uw => [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])];
          return [at(inset), at(1 - inset)];
        };
        const [c, d] = across(a - lip), [e, f] = across(b - lip);
        addPrism(low.detail, grid, [c, d, f, e], top - rise + thickness, top, s.runner.riser);
        addPrism(low.detail, grid, [c, d, f, e], top, top + thickness, color);
      }
      if (landing) {
        if (s.runner) addPrism(low.detail, grid, landing.outline, y1, y1 + s.runner.thickness, s.runner.color);
        addPrism(low.solid, grid, landing.outline, y1 - P.slab / 2, y1, colors.stair);
        addPrism(low.solid, grid, landing.outline, y1 - Math.max(depth, P.slab), y1 - P.slab / 2, colors.ceiling);
      }
    }
    for (const f of s.flights) {
      ramp(walk, { axis: f.axis }, f.a0, f.y0, f.a1, f.y1, f.across, [...colors.stair], grid);
      // Visible steps under the invisible ramp. The lowest flight is filled to the floor, the rest are open.
      const count = Math.max(1, Math.ceil(Math.abs(f.y1 - f.y0) / P.riser));
      if (s.openSteel) {
        const style = s.openSteel;
        for (const c of f.across) {
          const point = (along: number, y: number): GridPoint3 => f.axis === "u" ? [along,c,y] : [c,along,y];
          guard(low.detail, point(f.a0,f.y0), point(f.a1,f.y1), style);
        }
      }
      const solid = !s.openSteel && s.closed && f === s.flights[0];
      for (let t = 0; t < count; t++) {
        const a = f.a0 + ((f.a1 - f.a0) * t) / count, b = f.a0 + ((f.a1 - f.a0) * (t + 1)) / count;
        const along: [number, number] = [Math.min(a, b), Math.max(a, b)];
        const rise = (f.y1 - f.y0) / count, top = f.y0 + rise * (t + 0.5);
        const base = solid ? f.y0 : top - rise;
        box(low.detail, f.axis === "u" ? { u: along, w: f.across } : { u: f.across, w: along }, base, top - base, colors.stair);
      }
    }
    if (s.landing) {
      const { rect, y } = s.landing;
      box(low.solid, rect, y - P.slab, P.slab, colors.stair);
    }
    if (s.closed) underStair(walk, grid, s, layout.floors[s.from]!.y);
  }

  const elevators: InteriorElevator[] = [];
  for (const e of layout.elevators) {
    // The elevator part faces -u on its own grid, so turn that grid until -u points out of the doors.
    const [ox, oz] = gridPoint(grid, e.out[0], e.out[1]);
    const liftGrid = (Math.atan2(-ox, -oz) * 180) / Math.PI;
    const { x, z } = world(e.at);
    const [u, w] = toGrid(liftGrid, x, z);
    for (const n of e.floors) {
      const floor = floors[n]!;
      const cabin = addElevator(floor, liftGrid, u, w, floor.y, e.width);
      const y = elevation + floor.y;
      const door = { x: x + ox * 0.1, y, z: z + oz * 0.1 };
      elevators.push({
        building: plan.buildingId, name: `Elevator (floor ${floor.id})`, car: e.car, floor: floor.id, cabin, yaw: (liftGrid * Math.PI) / 180,
        ...door, nx: ox, nz: oz, width: e.width, height: E.doorHeight,
        arrive: { x: door.x + ox, y, z: door.z + oz, yaw: Math.atan2(ox, oz) },
      });
    }
  }

  const exits: BuildingEntrance[] = layout.exits.map((e) => {
    const { x, z } = world(e.at);
    const [nx, nz] = gridPoint(grid, e.inward[0], e.inward[1]);
    return { building: plan.buildingId, name: `Exit: ${e.name}`, x: x + nx * e.face, y: elevation + layout.floors[e.floor]!.y + e.rise, z: z + nz * e.face, nx, nz, width: e.width, height: P.doorHeight };
  });

  const slabs = layout.floors.flatMap((f) => f.slabs);
  const us = slabs.flatMap((r) => r.u), ws = slabs.flatMap((r) => r.w);
  const lowest = plan.arena ? plan.arena.floor + (plan.arena.hall?.pit ?? 0) : 0;
  const bottom = Math.min(layout.floors[0]!.y, lowest) - P.groundDrop;
  ramp(walk, { axis: "u" }, Math.min(...us) - P.groundMargin, bottom, Math.max(...us) + P.groundMargin, bottom,
    [Math.min(...ws) - P.groundMargin, Math.max(...ws) + P.groundMargin], [1, 1, 1, 1], grid);

  const nearest = (to: Pick<BuildingEntrance, "x" | "z">, from: readonly BuildingEntrance[]): BuildingEntrance | undefined => {
    const far = (d: BuildingEntrance): number => Math.hypot(d.x - to.x, d.z - to.z);
    return [...from].sort((a, b) => far(a) - far(b))[0];
  };
  // The floor at height 0 is the base part; the others are storeys.
  const ground = floors.find((f) => f.y === 0) ?? floors[0]!;
  const storeys: InteriorStorey[] = floors.filter((f) => f !== ground);
  const arena = plan.arena && buildArena(plan.arena, grid, elevation);
  if (arena) {
    storeys.push(...arena.storeys);
    appendMesh(walk, arena.walk);
    // A flat black box round the whole building, so no gap ever shows the sky.
    const shell = emptyMesh(), m = P.shellMargin, roof = plan.arena!.floor + (plan.arena!.hall?.roof ?? 0) + m;
    uwBox(shell, grid, Math.min(...us) - m, Math.max(...us) + m, Math.min(...ws) - m, Math.max(...ws) + m, bottom, roof - bottom, [0, 0, 0, 1]);
    shell.indices.reverse(); // seen from inside
    appendMesh(arena.storeys[0]!.detail, shell);
  }
  return {
    ...ground,
    roomDoors: layout.floors.flatMap((floor) => floor.hinged.map(({ name, centre, axis, width, height }) => {
      const [tx, tz] = axis === "u" ? gridPoint(grid, 1, 0) : gridPoint(grid, 0, 1);
      const sides = width >= P.doubleDoor ? [1, -1] : [1];
      const span = width / sides.length;
      const leaves = sides.map((side) => {
        const data = emptyMesh();
        const cx = side * span / 2;
        addBox(data, cx, 0, 0, span, height, P.leafDepth, 0, colors.door);
        for (const face of [-1, 1]) {
          const z = face * P.leafDepth / 2;
          addBox(data, cx, 0, z, span, P.casing, 0.01, 0, colors.stair);
          addBox(data, side * (span - 0.13), P.handle, 2 * z, 0.16, 0.04, P.leafDepth, 0, colors.stair);
          addBox(data, side * (span - 0.02), 0, z, 0.025, height, 0.01, 0, colors.rail);
        }
        return { data, side };
      });
      return { ...world(centre), y: floor.y + elevation, tx, tz, width, height, name, leaves };
    })),
    isolateLights: arena !== undefined || layout.floors.some((f) => f.openAbove.length > 0),
    decals: arena?.decals,
    screens: arena?.screens,
    walk,
    guardExtensions: guardExtensions.positions.length ? guardExtensions : undefined,
    tintedWindows: tintedWindows.positions.length ? tintedWindows : undefined,
    exteriorWindows: exteriorWindows.positions.length ? exteriorWindows : undefined,
    backdrop: buildBackdrop(plan),
    exits,
    elevators,
    storeys,
    outsideFor: (exit, doors) => nearest(exit, doors),
    spawn: (outside) => {
      const exit = nearest(outside, exits)!, step = plan.spawnStep ?? P.spawnStep;
      return { x: exit.x + exit.nx * step, y: exit.y, z: exit.z + exit.nz * step, yaw: Math.atan2(exit.nx, exit.nz) };
    },
  };
}

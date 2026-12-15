import { gridPoint } from "../../shared/grid";
import { passageDoor } from "../../shared/buildingPassage";
import type { FittedDoor, Massing } from "../../shared/buildingSpecs";
import { CONFIG } from "../core/config";
import type { HeightAt } from "./buildingBase";
import { signedArea, type GablePlan, type Pt, type RoofSlope } from "./buildingGeometry";
import { stairBase } from "./buildingMassing";
import { frontOf } from "./buildingParts";
import { stairProfile } from "./buildingParts2";
import { doorStyle } from "./buildingParts3";

const E = CONFIG.entrances;
const C = E.siting;

export interface BuildingEntrance {
  building: string;
  name?: string;
  x: number;
  z: number;
  y: number;
  nx: number;
  nz: number;
  width: number;
  height: number;
  arch?: number;
  pointed?: boolean;
  paint?: "green" | "navy";
  glazed?: boolean;
  storefront?: true | "ivory" | "green" | "halfGlazed";
  dividedLights?: true;
  sidelight?: number;
  sidelightWidth?: number;
  paleGlass?: true;
  painted?: true;
  wood?: true;
  fanTransom?: true;
  fanlight?: true;
  fanRows?: number;
  fanColumns?: number;
  iron?: boolean;
  hood?: boolean;
  visual?: false;
  travel?: { x: number; y: number; z: number; yaw: number; prompt: string };
}

export interface EntranceWall {
  ring: readonly Pt[];
  holes?: readonly (readonly Pt[])[];
  foot: number;
  top: number;
  slope?: RoofSlope;
}

interface EntranceBuilding {
  id: string;
  name?: string;
  family?: string;
  massing?: Massing;
}

function fittedEntrance(b: EntranceBuilding, grid: number, baseY: number, door: FittedDoor): BuildingEntrance {
  const [x, z] = gridPoint(grid, door.u, door.w);
  const sign = door.flip ? -1 : 1;
  const bearing = grid + (door.turn ?? 0);
  const [nx, nz] = door.axis === "w" ? gridPoint(bearing, 0, sign) : gridPoint(bearing, sign, 0);
  const t = door.travel;
  const destination = t ? gridPoint(grid, t.u, t.w) : undefined;
  return { building: b.id, name: door.name ?? b.name, x, z, y: baseY + door.y, nx, nz, width: door.width, height: door.height,
    paint: door.paint, arch: door.arch, pointed: door.pointed, glazed: door.glazed, storefront: door.storefront, dividedLights: door.dividedLights, sidelight: door.sidelight, sidelightWidth: door.sidelightWidth, paleGlass: door.paleGlass, painted: door.painted, wood: door.wood, fanTransom: door.fanTransom, fanlight: door.fanlight, fanRows: door.fanRows, fanColumns: door.fanColumns, iron: door.iron, hood: door.hood, visual: door.visual,
    travel: t && destination ? { x: destination[0], y: baseY + t.y, z: destination[1], yaw: (grid + t.turn) * Math.PI / 180, prompt: t.prompt } : undefined };
}

function inside(x: number, z: number, polygon: readonly Pt[]): boolean {
  let contained = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i]!, [xj, zj] = polygon[j]!;
    if ((zi > z) !== (zj > z) && x < xi + (xj - xi) * (z - zi) / (zj - zi)) contained = !contained;
  }
  return contained;
}

export function entranceWallContains(wall: EntranceWall, x: number, z: number, y: number): boolean {
  return y >= wall.foot && y < wall.top + (wall.slope?.offset(x, z) ?? 0) &&
    inside(x, z, wall.ring) && !wall.holes?.some((hole) => inside(x, z, hole));
}

export interface EntranceApproach { x: number; z: number; nx: number; nz: number; y: number }

/** Author-specified doors come first. Else select an exposed, walkable wall at the actual local grade. */
export function planBuildingEntrances(
  b: EntranceBuilding,
  baseY: number,
  walls: readonly EntranceWall[],
  groundAt: HeightAt,
  preferred?: EntranceApproach,
  neighborAt?: (x: number, z: number, y: number) => boolean,
): BuildingEntrance[] {
  const mass = b.massing;
  const doors: BuildingEntrance[] = [];
  if (mass) {
    for (const door of mass.doors ?? []) doors.push(fittedEntrance(b, mass.grid, baseY, door));
    for (const passage of mass.passages ?? []) for (const recess of passage.recesses) {
      doors.push(fittedEntrance(b, mass.grid + (passage.bearingOffset ?? 0), baseY, passageDoor(passage, recess)));
    }
    for (const door of mass.archDoors ?? []) doors.push(fittedEntrance(b, mass.grid, baseY, { ...door, visual: false }));
    if (mass.portal && mass.stair) {
      const stair = mass.stair;
      const profile = stairProfile(stair.rise ?? CONFIG.landmarkParts.plinthH, stair.y0 !== undefined, stair.risers);
      const y = stairBase(mass.grid, stair, baseY, groundAt) - baseY + profile.top;
      const portal = CONFIG.landmarkParts2.portal;
      doors.push(fittedEntrance(b, mass.grid, baseY, { ...stair, y, width: portal.openW, height: portal.openApex, visual: false }));
    }
  }
  if (doors.length) return doors;

  const house = doorStyle(b.family) === "house";
  const wanted = house ? E.door.houseW : E.door.w;
  let best: { door: BuildingEntrance; score: number; clear: boolean } | undefined;
  for (const wall of walls) {
    const sign = signedArea(wall.ring) > 0 ? 1 : -1;
    for (let i = 0; i < wall.ring.length; i++) {
      const [x0, z0] = wall.ring[i]!, [x1, z1] = wall.ring[(i + 1) % wall.ring.length]!;
      const dx = x1 - x0, dz = z1 - z0, length = Math.hypot(dx, dz);
      const width = Math.min(wanted, length - C.jambMargin * 2);
      if (width < C.minimumWidth) continue;
      const nx = sign * dz / length, nz = -sign * dx / length;
      const project = preferred ? ((preferred.x - x0) * dx + (preferred.z - z0) * dz) / (length * length) : -1;
      const aligns = !!preferred && project > 0 && project < 1 &&
        Math.abs((preferred.x - x0) * nx + (preferred.z - z0) * nz) < C.alignment &&
        preferred.nx * nx + preferred.nz * nz > 0.99;
      const room = (width / 2 + C.jambMargin) / length;
      const centers = aligns ? [project, 0.5, 0.25, 0.75] : [0.5, 0.25, 0.75];
      for (const t of centers) {
        if (t + 1e-6 < room || t - 1e-6 > 1 - room) continue;
        const x = x0 + t * dx, z = z0 + t * dz;
        const near = groundAt(x + nx * C.approach, z + nz * C.approach);
        const far = groundAt(x + nx * C.approachFar, z + nz * C.approachFar);
        const sideHeights = [-width / 2, width / 2].map((side) => groundAt(x - nz * side, z + nx * side));
        const useStair = aligns && t === project;
        const sill = Math.max(groundAt(x, z), ...sideHeights, useStair ? preferred.y : near);
        const roof = wall.top + (wall.slope?.offset(x, z) ?? 0);
        const height = Math.min(house ? E.door.houseH : E.door.h, roof - C.lintelMargin - sill);
        if (sill + E.interaction.heightReach < wall.foot || height < C.minimumHeight) continue;
        const clear = [C.alignment, C.approach, C.approachFar].every((distance) => [0, -CONFIG.student.radius, CONFIG.student.radius].every((side) => {
          const px = x + nx * distance - nz * side, pz = z + nz * distance + nx * side, y = sill + height / 2;
          return !neighborAt?.(px, pz, y) && !walls.some((other) => other !== wall && entranceWallContains(other, px, pz, y));
        }));
        const slope = Math.max(Math.abs(near - far), useStair ? 0 : Math.abs(near - sill));
        const score = width + height + Math.log1p(length) - C.slopeCost * slope + (useStair ? 10 : 0);
        if (!best || (clear !== best.clear ? clear : score > best.score)) {
          best = { score, clear, door: { building: b.id, name: b.name, x, z, y: sill, nx, nz, width, height } };
        }
      }
    }
  }
  return best ? [best.door] : [];
}

export function entranceApproach(plan: GablePlan, y: number): EntranceApproach {
  const { cx: x, cz: z, nx, nz } = frontOf(plan);
  return { x, z, nx, nz, y };
}

export function walkingDoor(doors: readonly BuildingEntrance[], p: { x: number; y: number; z: number }): BuildingEntrance | undefined {
  const options = E.interaction;
  let best: BuildingEntrance | undefined, distance = Infinity;
  for (const door of doors) {
    if (Math.abs(p.y - door.y) > options.heightReach) continue;
    const x = p.x - door.x, z = p.z - door.z;
    const front = x * door.nx + z * door.nz;
    const side = Math.abs(x * door.nz - z * door.nx);
    if (front < 0 || front > options.reach || side > door.width / 2 + options.sideReach) continue;
    const d = Math.hypot(x, z, p.y - door.y);
    if (d < distance) { best = door; distance = d; }
  }
  return best;
}

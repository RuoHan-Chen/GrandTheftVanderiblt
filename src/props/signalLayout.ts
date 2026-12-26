// Pure: where the poles, lights, walk signals and stop signs of each junction stand.
import type { Arm, Junction, RoadInfo } from "../../shared/roads";
import { CONFIG } from "../core/config";
import type { RoadRef, StopMark } from "../world/pathsStyle";
import type { Crossing } from "./junctions";

const J = CONFIG.junctions;
export interface Place { x: number; z: number; yaw: number } // yaw: the heading of whoever reads it
/** side: meters from the pole toward the middle of the road (0 is on the pole itself). */
export interface Head { side: number; left: boolean }
export interface Mast extends Place { j: Crossing; arm: Arm; reach: number; heads: Head[] }
export interface WalkPost extends Place { j: Crossing }
export interface Layout { masts: Mast[]; walks: WalkPost[]; stops: (Place & { allWay: boolean })[] }

/** A point `ahead` meters past the junction's middle and `side` meters right of it, for a driver heading yaw. */
export const beside = (j: { x: number; z: number }, yaw: number, ahead: number, side: number): { x: number; z: number } =>
  ({ x: j.x + Math.sin(yaw) * ahead + Math.cos(yaw) * side, z: j.z + Math.cos(yaw) * ahead - Math.sin(yaw) * side });

/** Middle of each lane arriving, from the curb inward, as meters right of the junction's middle. */
export const laneSides = (arm: Arm): number[] => {
  const w = Math.min(CONFIG.paths.laneWidth, (2 * arm.half) / arm.lanes);
  return Array.from({ length: arm.lanes }, (_, k) => arm.half - w * (k + 0.5));
};

export function layoutSignals(junctions: readonly Crossing[], taken: (x: number, z: number) => boolean): Layout {
  const out: Layout = { masts: [], walks: [], stops: [] };
  /** Steps away from the road until the spot is free: first sideways, then sideways and forward. */
  const free = (j: Crossing, yaw: number, ahead: number, side: number, step = 0.5): { x: number; z: number; side: number } | null => {
    for (const lean of [0, 1, -1]) for (let k = 0; Math.abs(k) <= J.pole.maxOut; k += step) {
      const p = beside(j, yaw, ahead + lean * Math.abs(k), side + k);
      if (!taken(p.x, p.z)) return { ...p, side: side + k };
    }
    return null;
  };
  for (const j of junctions) for (const arm of j.arms) {
    if (j.control === "signal") {
      const at = free(j, arm.yaw, arm.line - CONFIG.roadBuild.setback + J.farSide, arm.half + 1);
      if (at) {
        const heads = laneSides(arm).slice(-J.maxHeads).map((s, k, all): Head => ({ side: at.side - s, left: k >= all.length - arm.left }));
        if (heads.filter((h) => !h.left).length < 2) heads.unshift({ side: 0, left: false }); // through traffic always sees two
        out.masts.push({ x: at.x, z: at.z, yaw: arm.yaw, j, arm, reach: Math.max(...heads.map((h) => h.side)) + J.pole.reach, heads });
      }
      for (const dir of [1, -1]) { // each end of the crosswalk, facing whoever walks toward it
        const w = free(j, arm.yaw, J.walkIn - arm.line, dir * (arm.half + 1), 0.5 * dir);
        if (w) out.walks.push({ x: w.x, z: w.z, yaw: arm.yaw + dir * Math.PI / 2, j });
      }
    } else if (arm.stops) {
      const at = free(j, arm.yaw, -arm.line, arm.half + 1);
      if (at) out.stops.push({ x: at.x, z: at.z, yaw: arm.yaw, allWay: j.control === "allWay" });
    }
  }
  return out;
}

/** What is painted on a road: its lanes, and lines only on through streets. A road with no entry is an alley or a parking aisle. */
export const paintOf = (w: RoadInfo | undefined): Pick<RoadRef, "lanes" | "center" | "major" | "plain" | "freeway"> =>
  w?.freeway ? { lanes: w.lanes, freeway: true } : w?.name ? { lanes: w.lanes, ...(w.center && { center: w.center }), major: !!w.cars || w.mph >= 30 } : { plain: true };

/** Stop bars at every light and stop sign. */
export const stopBars = (junctions: readonly Junction[]): StopMark[] => junctions.flatMap((j) => j.arms.filter((a) => j.control === "signal" || a.stops).map((a) => {
  const sides = laneSides(a), lane = Math.abs((sides[0] ?? 0) - a.half) * 2, half = (a.lanes * lane) / 2 - 0.2, mid = a.half - (a.lanes * lane) / 2;
  return { ...beside(j, a.yaw, -a.line, mid), dx: Math.sin(a.yaw), dz: Math.cos(a.yaw), half, left: sides.slice(sides.length - a.left).map((s) => s - mid) };
}));

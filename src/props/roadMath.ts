// Pure road-following math for traffic: where a car is on a road polyline and where it goes at the end.
import { CONFIG } from "../core/config";

export interface Road {
  width: number; points: readonly (readonly [number, number])[];
  id?: string;
  lanes?: readonly [number, number]; // along the points, and against them (0: one-way). One each way if not given.
  center?: true; // a turn lane in the middle that nobody drives along
  mph?: number; cars?: number; // limit, and vehicles a day
  freeway?: true; // lanes lie between two shoulders
  deck?: true; // on a bridge, over whatever is below (shared/roadBridges.ts)
}
/** Turns that are not allowed, or (only) the one that is. */
export interface Turns { from: string; to: string; x: number; z: number; only?: true }
interface Line extends Road { at: number[]; length: number }
/** A place on the network: road index, meters along it, travel direction, and the lane counted from the curb (0 if not given). */
export interface Spot { road: number; s: number; dir: 1 | -1; lane?: number }
export interface RoadNet { lines: Line[]; joints: Map<string, { road: number; s: number }[]>; turns: readonly Turns[] }

const key = (p: readonly [number, number]): string => `${Math.round(p[0])},${Math.round(p[1])}`;

export function buildRoadNet(roads: readonly Road[], turns: readonly Turns[] = []): RoadNet {
  const joints: RoadNet["joints"] = new Map();
  const lines = roads.map((r, road) => {
    const { points } = r;
    const at = [0];
    for (let i = 1; i < points.length; i++) at.push(at[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
    points.forEach((p, i) => {
      const list = joints.get(key(p)) ?? [];
      list.push({ road, s: at[i]! });
      joints.set(key(p), list);
    });
    return { ...r, points, at, length: at[at.length - 1]! };
  });
  return { lines, joints, turns };
}

/** Lanes a driver going this way may use. */
export const lanesFor = (l: Road, dir: 1 | -1): number => (l.lanes ?? [1, 1])[dir > 0 ? 0 : 1];

/** World position and heading (0 is north, positive toward east), in the middle of the spot's lane on the right-hand side. */
export function lanePose(net: RoadNet, { road, s, dir, lane = 0 }: Spot): { x: number; z: number; yaw: number } {
  const l = net.lines[road]!;
  let i = 1;
  while (i < l.points.length - 1 && l.at[i]! < s) i++;
  const [ax, az] = l.points[i - 1]!, [bx, bz] = l.points[i]!;
  const t = (s - l.at[i - 1]!) / Math.max(l.at[i]! - l.at[i - 1]!, 1e-6);
  const [f, b] = l.lanes ?? [1, 1], width = l.width - (l.freeway ? 2 * CONFIG.freeway.shoulder : 0), laneWidth = width / Math.max(1, f + b + (l.center ? 1 : 0));
  const yaw = Math.atan2((bx - ax) * dir, (bz - az) * dir), side = width / 2 - laneWidth * (Math.min(lane, Math.max(0, lanesFor(l, dir) - 1)) + 0.5);
  return { x: ax + (bx - ax) * t + Math.cos(yaw) * side, z: az + (bz - az) * t - Math.sin(yaw) * side, yaw };
}

/** The roads a driver may take at the end of the one they are on: no wrong way, no banned turn. Empty at a dead end. */
export function exitsFrom(net: RoadNet, spot: Spot): Spot[] {
  const l = net.lines[spot.road]!, end = spot.dir > 0 ? l.points[l.points.length - 1]! : l.points[0]!;
  const exits: Spot[] = [];
  for (const j of net.joints.get(key(end)) ?? []) {
    if (j.road === spot.road) continue;
    const to = net.lines[j.road]!;
    if (j.s < to.length - 1 && lanesFor(to, 1)) exits.push({ road: j.road, s: j.s, dir: 1 });
    if (j.s > 1 && lanesFor(to, -1)) exits.push({ road: j.road, s: j.s, dir: -1 });
  }
  const rules = net.turns.filter((t) => t.from === l.id && Math.hypot(t.x - end[0], t.z - end[1]) < 2);
  if (!rules.length) return exits;
  const only = rules.filter((t) => t.only).map((t) => t.to), banned = rules.filter((t) => !t.only).map((t) => t.to);
  return exits.filter((e) => { const id = net.lines[e.road]!.id ?? ""; return !banned.includes(id) && (!only.length || only.includes(id)); });
}

/** Drive d meters. At the end of a road take `next` if it was settled earlier, else any allowed road; at a dead end turn round, or on a one-way road stay at its end. */
export function advance(net: RoadNet, spot: Spot, d: number, rand: () => number, next?: Spot | null): Spot {
  const l = net.lines[spot.road]!, s = spot.s + spot.dir * d;
  if (s >= 0 && s <= l.length) return { ...spot, s };
  const exits = next ? [next] : exitsFrom(net, spot), end = Math.min(l.length, Math.max(0, spot.s));
  const exit = exits[Math.floor(rand() * exits.length)];
  if (exit) return exit;
  const back = spot.dir > 0 ? -1 : 1;
  return lanesFor(l, back) ? { road: spot.road, s: end, dir: back } : { ...spot, s: spot.dir > 0 ? l.length : 0 };
}

/** True if (x, z) lies in the box `reach` meters ahead of the car and `half` meters to each side. */
export function inPath(car: { x: number; z: number; yaw: number }, x: number, z: number, reach: number, half: number): boolean {
  const dx = x - car.x, dz = z - car.z, s = Math.sin(car.yaw), c = Math.cos(car.yaw);
  const ahead = dx * s + dz * c;
  return ahead > 0 && ahead < reach && Math.abs(dx * c - dz * s) < half;
}

// The railroad through the Gulch: rails and ties on the mapped tracks, and the freight cars that always seem to be standing there.
import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { vertexColorMaterial } from "../player/avatar";
import { emptyMesh, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { addBox, seeded } from "./buildingParts";
import { cumulative, pointAt } from "./pathsStyle";
import { materialize } from "./peabodyBridge";
import type { RoadLine } from "./roadBridges";

const K = CONFIG.railYard, UP: V = [0, 1, 0];
type HeightAt = (x: number, z: number) => number;
export interface FreightCar { x: number; z: number; yaw: number; pick: number }

/** Where freight cars stand: end to end along the tracks that hold them, with some places empty, and never one car through another. */
export function freightCars(lines: readonly RoadLine[]): FreightCar[] {
  const F = K.cars, out: FreightCar[] = [];
  for (const id of F.tracks) {
    const line = lines.find((l) => l.kind === "rail" && l.id === `road/way/${id}`);
    if (!line) continue;
    const at = cumulative(line.points), total = at[at.length - 1]!, roll = seeded(id);
    for (let s = F.gap; s + F.length < total; s += F.length + F.gap) {
      const a = pointAt(line.points, at, s), b = pointAt(line.points, at, s + F.length), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, take = roll() < F.share, pick = roll();
      if (take && out.every((o) => Math.hypot(o.x - x, o.z - z) > F.length + F.gap / 2 || Math.abs((o.x - x) * Math.cos(o.yaw) - (o.z - z) * Math.sin(o.yaw)) > F.clear)) out.push({ x, z, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), pick });
    }
  }
  return out;
}

export function buildRailYard(scene: Scene, ground: HeightAt, lines: readonly RoadLine[]): void {
  const track = emptyMesh(), cars = emptyMesh(), mat = vertexColorMaterial(scene, "railYard");
  for (const { points } of lines.filter((l) => l.kind === "rail")) {
    const at = cumulative(points), total = at[at.length - 1]!;
    /** A flat strip across the track's own line, between two places along it. */
    const strip = (s0: number, s1: number, w0: number, w1: number, up: number, color: readonly number[]): void => {
      const a = pointAt(points, at, s0), b = pointAt(points, at, s1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = (b[1] - a[1]) / l, rz = -(b[0] - a[0]) / l;
      const p = (q: readonly [number, number], w: number): V => [q[0] + rx * w, ground(...q) + up, q[1] + rz * w];
      face(track, [p(a, w0), p(a, w1), p(b, w1), p(b, w0)], UP, [...color, 1]);
    };
    for (let s = 0; s < total; s += K.step) for (const k of [-1, 1]) {
      const w = (k * K.gauge) / 2, e = Math.min(total, s + K.step);
      strip(s, e, w - K.rail / 2, w + K.rail / 2, K.railTop, K.rust);
      strip(s, e, w - K.rail, w + K.rail, K.railTop - 0.05, K.cars.dark); // the web and base, seen from above as a shadow line
    }
    for (let s = K.tieEvery / 2; s < total; s += K.tieEvery) strip(s - K.tie[1] / 2, s + K.tie[1] / 2, -K.tie[0] / 2, K.tie[0] / 2, 0.07, K.tieColor);
  }
  if (!track.indices.length) return;
  materialize(scene, "railTracks", track, mat, false);
  const F = K.cars, dark = [...F.dark, 1];
  for (const { x, z, yaw, pick } of freightCars(lines)) {
    const y = ground(x, z) + K.railTop, c = [...F.colors[Math.floor(pick * F.colors.length)]!, 1], ribs = c.map((v, i) => (i < 3 ? v * 0.86 : v)), s = Math.sin(yaw), q = Math.cos(yaw);
    addBox(cars, x, y + F.floor, z, F.width, F.height - F.floor, F.length, yaw, c);
    addBox(cars, x, y + F.floor - 0.25, z, F.width - 0.5, 0.25, F.length + 0.7, yaw, dark);
    for (let k = -4; k <= 4; k++) addBox(cars, x + s * k * 2.1, y + F.floor + 0.1, z + q * k * 2.1, F.width + 0.12, F.height - F.floor - 0.3, 0.16, yaw, ribs);
    for (const k of [-0.36, 0.36]) addBox(cars, x + s * k * F.length, y, z + q * k * F.length, 1.7, F.floor - 0.25, 2.6, yaw, dark);
  }
  materialize(scene, "freightCars", cars, mat, true);
}

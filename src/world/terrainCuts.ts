// Levels sunken courts where the lidar ground is smeared by trees and structures.
import { openUnder } from "../../shared/roadBridges";
import { CONFIG } from "../core/config";
import { pointInRing } from "./buildingParts";
import type { TerrainHeights } from "./terrainMath";

type Point = readonly [number, number];

function distToSegment(pu: number, pw: number, a: Point, b: Point): number {
  const du = b[0] - a[0], dw = b[1] - a[1], len2 = du * du + dw * dw;
  if (len2 === 0) return Math.hypot(pu - a[0], pw - a[1]);
  const t = Math.max(0, Math.min(1, ((pu - a[0]) * du + (pw - a[1]) * dw) / len2));
  return Math.hypot(pu - (a[0] + t * du), pw - (a[1] + t * dw));
}

function distToPolygon(u: number, w: number, poly: readonly Point[]): number {
  if (pointInRing(u, w, poly)) return 0;
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    best = Math.min(best, distToSegment(u, w, poly[j]!, poly[i]!));
  }
  return best;
}

export function applyTerrainCuts(heights: TerrainHeights): void {
  for (const cut of CONFIG.terrain.cuts) {
    const t = (cut.grid * Math.PI) / 180, s = Math.sin(t), c = Math.cos(t);
    const pad = cut.ease ?? 0;
    const uSpan = [cut.u[0] - pad, cut.u[1] + pad] as const;
    const wSpan = [cut.w[0] - pad, cut.w[1] + pad] as const;
    const corners = uSpan.flatMap((u) => wSpan.map((w) => [u * s + w * c, u * c - w * s] as const));
    const xs = corners.map((p) => p[0]), zs = corners.map((p) => p[1]);
    heights.adjust(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (x, z, h) => {
      const u = x * s + z * c, w = x * c - z * s;
      const frac = Math.max(0, Math.min(1, (u - cut.u[0]) / (cut.u[1] - cut.u[0])));
      const y = cut.y1 === undefined ? cut.y : cut.y + (cut.y1 - cut.y) * frac; // y1: a ramp along u under a stair flight
      if (cut.lowerOnly && h <= y) return h;
      const d = cut.polygon
        ? distToPolygon(u, w, cut.polygon)
        : Math.hypot(Math.max(cut.u[0] - u, 0, u - cut.u[1]), Math.max(cut.w[0] - w, 0, w - cut.w[1]));
      if (d === 0) return y;
      if (!pad || d >= pad) return h;
      const k = d / pad;
      return y + (h - y) * k * k * (3 - 2 * k);
    });
  }
  openUnder(heights, 0.15); // again: grading the streets at the ends spills in under the decks
}

const pavedCuts = CONFIG.terrain.cuts.filter((cut) => cut.paved).map((cut) => { // asked for every terrain vertex
  const t = (cut.grid * Math.PI) / 180;
  return { cut, sin: Math.sin(t), cos: Math.cos(t) };
});

/** True where a cut flagged paved covers the point: those landings and ramps are drawn as concrete, not as grass or bare rock. */
export function cutPaved(x: number, z: number): boolean {
  return pavedCuts.some(({ cut, sin, cos }) => {
    const u = x * sin + z * cos, w = x * cos - z * sin;
    return u >= cut.u[0] - 1 && u <= cut.u[1] + 1 && w >= cut.w[0] - 1 && w <= cut.w[1] + 1; // 1 m reach so the corner vertices of the edge cells carry the tint
  });
}

import { widthOf, type Taper } from "../props/roadTaper";
import { CONFIG } from "../core/config";
import { bufferPolyline, dedupe, type MeshData, type Pt } from "./pathsGeometry";

// Pure helpers for road markings, crosswalks and vertex-colored strips. No Babylon imports so all of it is unit tested.
type RGB = readonly [number, number, number];
type HeightAt = (x: number, z: number) => number;

export interface Col { t: number; mul: number } // t: -1 left edge .. 1 right edge; mul: brightness factor
export interface Strip { cols: readonly Col[]; step: number; joint: number; jointHalf: number; jointMul: number; tint: number }
/** lanes: along the points and against them. major: a through street with painted lines. plain: a driveway or alley, no paint. All from roads.json; without them the width decides. */
export interface RoadRef { points: Pt[]; width: number; tapers?: readonly Taper[]; lanes?: readonly [number, number]; center?: true; major?: boolean; plain?: true; freeway?: true }
export interface Crossing { x: number; z: number; dx: number; dz: number; width: number } // (dx,dz): unit road direction
export interface CrossOpts { minRoad: number; maxCos: number; tol: number; dedupe: number }
export interface ZebraOpts { bar: number; pitch: number; depth: number; margin: number }
export interface MarkOpts {
  edgeMinWidth: number; centerMinWidth: number; laneMinWidth: number; edgeInset: number;
  dash: number; gap: number; edgeLen: number; clear: number; zebraDepth: number; doubleGap: number;
}
export interface Markings { white: Pt[][]; yellow: Pt[][] }

const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function cumulative(pts: Pt[]): number[] {
  const c = [0];
  for (let i = 1; i < pts.length; i++) c.push(c[i - 1]! + dist(pts[i - 1]!, pts[i]!));
  return c;
}

// Point at arc length s (clamped to the polyline).
export function pointAt(pts: Pt[], cum: number[], s: number): Pt {
  let i = 1;
  while (i < pts.length - 1 && cum[i]! < s) i++;
  const a = pts[i - 1]!, b = pts[i]!, l = cum[i]! - cum[i - 1]!;
  const t = l > 0 ? Math.min(1, Math.max(0, (s - cum[i - 1]!) / l)) : 0;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function sliceAlong(pts: Pt[], cum: number[], a: number, b: number): Pt[] {
  const out: Pt[] = [pointAt(pts, cum, a)];
  for (let i = 1; i < pts.length - 1; i++) if (cum[i]! > a && cum[i]! < b) out.push(pts[i]!);
  out.push(pointAt(pts, cum, b));
  return out;
}

// Dash pieces along a polyline. Pattern starts half a gap in so a dash never butts a chunk boundary. gap 0 gives contiguous pieces.
export function dashSegments(points: Pt[], dash: number, gap: number, minLen = 0.3): Pt[][] {
  const p = dedupe(points);
  if (p.length < 2 || dash <= 0) return [];
  const cum = cumulative(p), L = cum[cum.length - 1]!, out: Pt[][] = [];
  for (let a = gap / 2; a < L; a += dash + gap) {
    const b = Math.min(a + dash, L);
    if (b - a >= minLen) out.push(sliceAlong(p, cum, a, b));
  }
  return out;
}

export function nearestOnPolyline(p: Pt, pts: Pt[]): { x: number; z: number; dist: number; dx: number; dz: number } {
  let best = { x: pts[0]![0], z: pts[0]![1], dist: Infinity, dx: 1, dz: 0 };
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!, ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
    if (l2 === 0) continue;
    const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / l2));
    const x = a[0] + ex * t, z = a[1] + ez * t, d = Math.hypot(p[0] - x, p[1] - z);
    if (d < best.dist) { const l = Math.sqrt(l2); best = { x, z, dist: d, dx: ex / l, dz: ez / l }; }
  }
  return best;
}

function segIntersect(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + rz * t] : null;
}

// Where footways cross a road, or end on its centerline (OSM splits ways at junctions). Only near-perpendicular meetings count.
export function findCrossings(foot: Pt[][], roads: RoadRef[], o: CrossOpts): Crossing[] {
  const out: Crossing[] = [];
  const push = (x: number, z: number, rdx: number, rdz: number, fdx: number, fdz: number, width: number) => {
    if (Math.abs(rdx * fdx + rdz * fdz) > o.maxCos) return; // walking along the road, not across
    if (out.some((c) => Math.hypot(c.x - x, c.z - z) < o.dedupe)) return;
    out.push({ x, z, dx: rdx, dz: rdz, width });
  };
  for (const raw of foot) {
    const f = dedupe(raw);
    if (f.length < 2) continue;
    for (const r of roads) {
      if (r.width < o.minRoad) continue;
      const q = dedupe(r.points);
      for (let i = 0; i + 1 < f.length; i++) {
        const fl = dist(f[i]!, f[i + 1]!), fdx = (f[i + 1]![0] - f[i]![0]) / fl, fdz = (f[i + 1]![1] - f[i]![1]) / fl;
        for (let j = 0; j + 1 < q.length; j++) {
          const hit = segIntersect(f[i]!, f[i + 1]!, q[j]!, q[j + 1]!);
          if (!hit) continue;
          const rl = dist(q[j]!, q[j + 1]!);
          push(hit[0], hit[1], (q[j + 1]![0] - q[j]![0]) / rl, (q[j + 1]![1] - q[j]![1]) / rl, fdx, fdz, r.width);
        }
      }
      for (const [e, k] of [[f[0]!, 0], [f[f.length - 1]!, f.length - 2]] as const) {
        const n = nearestOnPolyline(e, q);
        if (n.dist > o.tol) continue;
        const fl = dist(f[k]!, f[k + 1]!);
        push(n.x, n.z, n.dx, n.dz, (f[k + 1]![0] - f[k]![0]) / fl, (f[k + 1]![1] - f[k]![1]) / fl, r.width);
      }
    }
  }
  return out;
}

// Zebra bars parallel to traffic, side by side across the road. Flat quads at height y.
export function zebraMesh(c: Crossing, o: ZebraOpts, y: number, heightAt?: HeightAt): MeshData {
  const m: MeshData = { positions: [], indices: [] };
  const span = c.width - 2 * o.margin;
  if (span <= 0) return m;
  const nx = -c.dz, nz = c.dx, bars = Math.floor(span / o.pitch) + 1, hb = o.bar / 2, hd = o.depth / 2;
  for (let k = 0; k < bars; k++) {
    const s = -span / 2 + k * o.pitch, base = m.positions.length / 3;
    for (const [a, b] of [[-hd, s - hb], [hd, s - hb], [hd, s + hb], [-hd, s + hb]] as const) {
      const x = c.x + c.dx * a + nx * b, z = c.z + c.dz * a + nz * b;
      m.positions.push(x, y + (heightAt ? heightAt(x, z) : 0), z);
    }
    m.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return m;
}

// Cross-section columns: darker edge, optional lighter worn center. Distances in meters, converted to t units (span 2).
export function crossSection(width: number, inset: number, edgeMul: number, wornHalf = 0, wornMul = 1, maxGap = Infinity): Col[] {
  const e = Math.min(2 * inset / width, 0.4), cols: Col[] = [{ t: -1, mul: edgeMul }, { t: -1 + e, mul: 1 }];
  if (wornHalf > 0) {
    const w = Math.min(2 * wornHalf / width, 0.3);
    cols.push({ t: -w, mul: 1 }, { t: 0, mul: wornMul }, { t: w, mul: 1 });
  }
  cols.push({ t: 1 - e, mul: 1 }, { t: 1, mul: edgeMul });
  // Wide strips need vertices across them too, or the terrain bulges through the middle.
  return cols.flatMap((c, i) => {
    const next = cols[i + 1], n = next ? Math.max(1, Math.ceil((next.t - c.t) * width / 2 / maxGap)) : 1;
    return Array.from({ length: n }, (_, k) => (k ? { t: c.t + (next!.t - c.t) * k / n, mul: c.mul + (next!.mul - c.mul) * k / n } : c));
  });
}

// Deterministic per-position brightness factor in [1 - amp, 1 + amp]. Quantised so chunk-boundary points agree.
export function tintAt(x: number, z: number, amp: number): number {
  const h = Math.sin(Math.round(x * 10) * 12.9898 + Math.round(z * 10) * 78.233) * 43758.5453;
  return 1 + amp * (2 * (h - Math.floor(h)) - 1);
}

// Inserts rings along the polyline: every `step` m (tint variation) and thin dark bands every `joint` m (3 rings each).
export function densify(points: Pt[], s: Pick<Strip, "step" | "joint" | "jointHalf" | "jointMul">): { pts: Pt[]; mul: number[] } {
  const p = dedupe(points, 1e-4);
  if (p.length < 2) return { pts: p, mul: p.map(() => 1) };
  const cum = cumulative(p), L = cum[cum.length - 1]!;
  const stops = cum.map((v) => ({ s: v, mul: 1 }));
  if (s.step > 0) for (let v = s.step; v < L; v += s.step) stops.push({ s: v, mul: 1 });
  if (s.joint > 0) for (let v = s.joint; v + s.jointHalf < L; v += s.joint) if (v - s.jointHalf > 0) stops.push({ s: v - s.jointHalf, mul: 1 }, { s: v, mul: s.jointMul }, { s: v + s.jointHalf, mul: 1 });
  stops.sort((a, b) => a.s - b.s);
  const merged: { s: number; mul: number }[] = [];
  for (const q of stops) {
    const last = merged[merged.length - 1];
    if (last && q.s - last.s < 1e-4) last.mul = Math.min(last.mul, q.mul); else merged.push({ ...q });
  }
  return { pts: merged.map((q) => pointAt(p, cum, q.s)), mul: merged.map((q) => q.mul) };
}

// Ribbon with several vertex columns and per-ring brightness (tint plus joint bands). One layer, so no z-fighting.
export function styledStrip(points: Pt[], width: number, maxMitre: number, s: Strip, base: RGB, y: number, heightAt?: HeightAt): { mesh: MeshData; colors: number[] } | null {
  const d = densify(points, s);
  const r = d.pts.length >= 2 ? bufferPolyline(d.pts, width, maxMitre) : null;
  if (!r || r.left.length !== d.pts.length) return null;
  const mesh: MeshData = { positions: [], indices: [] }, colors: number[] = [], n = s.cols.length;
  for (let i = 0; i < d.pts.length; i++) {
    const k = d.mul[i]! * tintAt(d.pts[i]![0], d.pts[i]![1], s.tint), l = r.left[i]!, rr = r.right[i]!;
    for (const c of s.cols) {
      const u = (c.t + 1) / 2, x = l[0] + (rr[0] - l[0]) * u, z = l[1] + (rr[1] - l[1]) * u, m = c.mul * k;
      mesh.positions.push(x, y + (heightAt ? heightAt(x, z) : 0), z);
      colors.push(Math.min(1, base[0] * m), Math.min(1, base[1] * m), Math.min(1, base[2] * m), 1);
    }
    if (i > 0) for (let j = 0; j < n - 1; j++) { const a = (i - 1) * n + j, c = i * n + j; mesh.indices.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  return { mesh, colors };
}

// Known lanes: a double yellow line between directions (or a turn lane between two), white dashes between lanes, and nothing on small streets.
// Otherwise by width: center line (yellow dashes), lane lines (white dashes) and edge lines (white). Pieces over side roads or crosswalks are dropped.
export function roadMarkings(road: RoadRef, roads: RoadRef[], cross: Crossing[], o: MarkOpts): Markings {
  const out: Markings = { white: [], yellow: [] };
  const w = road.width - (road.freeway ? 2 * CONFIG.freeway.shoulder : 0);
  const free = (seg: Pt[], noCross: boolean) => {
    const p = dedupe(seg);
    const cum = cumulative(p), probes = [p[0]!, pointAt(p, cum, cum[cum.length - 1]! / 2), p[p.length - 1]!];
    return probes.every((q) =>
      roads.every((r) => r === road || nearestOnPolyline(q, r.points).dist > r.width / 2 + o.clear) &&
      (!noCross || cross.every((c) => Math.hypot(q[0] - c.x, q[1] - c.z) > o.zebraDepth / 2 + o.clear)));
  };
  const lay = (line: Pt[], dash: number, gap: number, noCross: boolean, into: Pt[][]) => {
    for (const seg of dashSegments(line, dash, gap)) if (free(seg, noCross)) into.push(seg);
  };
  if (road.plain) return out;
  if (road.lanes) {
    const [f, b] = road.lanes, mid = road.center ? 1 : 0, lane = w / (f + b + mid);
    /** The line this far to the right of the middle (negative: left). */
    const at = (side: number): Pt[] => { if (Math.abs(side) < 0.01) return road.points; const r = bufferPolyline(road.points, 2 * Math.abs(side), 3); return r ? (side > 0 ? r.right : r.left) : []; };
    if (f && b && !road.major) return out;
    for (let k = 1; k < f; k++) lay(at(w / 2 - k * lane), o.dash, o.gap, true, out.white);
    for (let k = 1; k < b; k++) lay(at(k * lane - w / 2), o.dash, o.gap, true, out.white);
    if (road.freeway) { // solid lines beside the shoulders, yellow on the driver's left
      lay(at(w / 2), o.edgeLen, 0, false, f ? out.white : out.yellow);
      lay(at(-w / 2), o.edgeLen, 0, false, f ? out.yellow : out.white);
    }
    if (!f || !b) return out;
    const right = w / 2 - f * lane, left = b * lane - w / 2;
    lay(at(right + o.doubleGap), o.edgeLen, 0, true, out.yellow);
    lay(at(left - o.doubleGap), o.edgeLen, 0, true, out.yellow);
    if (mid) { lay(at(right - o.doubleGap), o.dash, o.gap, true, out.yellow); lay(at(left + o.doubleGap), o.dash, o.gap, true, out.yellow); } // cross the broken line into the turn lane
    return out;
  }
  if (w >= o.edgeMinWidth) {
    const e = bufferPolyline(road.points, widthOf(road, 2 * o.edgeInset), 3);
    if (e) { lay(e.left, o.edgeLen, 0, false, out.white); lay(e.right, o.edgeLen, 0, false, out.white); }
  }
  if (w >= o.centerMinWidth) lay(road.points, o.dash, o.gap, true, out.yellow);
  if (w >= o.laneMinWidth) {
    const l = bufferPolyline(road.points, w / 2, 3);
    if (l) { lay(l.left, o.dash, o.gap, true, out.white); lay(l.right, o.dash, o.gap, true, out.white); }
  }
  return out;
}

/** Where one arm of a junction stops: x, z is the middle of the bar, (dx, dz) the way the driver goes, half its half width. left: its left turn lanes, as meters right of the bar's middle. */
export interface StopMark { x: number; z: number; dx: number; dz: number; half: number; left: number[] }
export interface BarOpts { depth: number; clear: number; arrowBack: number; arrow: number }

/** Stop bars and left turn arrows, as polygons. A bar that would lie on a crosswalk moves back behind it. */
export function stopMarks(marks: readonly StopMark[], cross: readonly Crossing[], o: BarOpts): Pt[][] {
  return marks.flatMap(({ x, z, dx, dz, half, left }) => {
    const at = (ahead: number, side: number): Pt => [x + dx * ahead + dz * side, z + dz * ahead - dx * side];
    let back = 0;
    for (const c of cross) {
      const ahead = (c.x - x) * dx + (c.z - z) * dz, side = Math.abs((c.x - x) * dz - (c.z - z) * dx);
      if (Math.abs(c.dx * dx + c.dz * dz) > 0.8 && side < c.width && Math.abs(ahead) < o.clear) back = Math.min(back, ahead - o.clear);
    }
    const d = o.depth / 2, tail = back - o.arrowBack, L = o.arrow;
    return [[at(back - d, -half), at(back - d, half), at(back + d, half), at(back + d, -half)],
      ...left.map((s) => [[0, 0.1], [L * 0.7, 0.1], [L * 0.7, -0.45], [L * 0.55, -0.45], [L * 0.8, -1], [L * 1.05, -0.45], [L * 0.9, -0.45], [L * 0.9, 0.3], [0, 0.3]].map(([a, b]) => at(tail + a!, s + b!)))];
  });
}

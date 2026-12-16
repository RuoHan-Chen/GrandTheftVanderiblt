// Pure boulder mesh generation: seeded, faceted rocks for landscape gardens. No Babylon imports.
// Axes: +x east, +y up, +z north. Yaw turns clockwise seen from above (toward +x from +z).
import { CONFIG } from "../core/config";
import type { MeshData, V } from "./buildingGeometry";
import { tri, vert } from "./buildingGeometry";

export type BoulderKind = "granite" | "karst" | "dark" | "sandstone" | "limestone" | "slab" | "shrub" | "copper" | "hedge";
type Rgb = readonly [number, number, number];

export interface BoulderSpec {
  x: number; y: number; z: number; // base centre, y is the ground under the rock
  size: readonly [number, number, number]; // full width (local x), height, depth (local z) in meters
  yaw: number; // radians
  kind: BoulderKind;
  seed: number;
}

/** Small deterministic generator (mulberry32) so a rock looks the same every load. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Unit icosphere: 12 icosahedron corners, each edge split `level` times by midpoint subdivision. */
export function icosphere(level: number): { points: V[]; faces: [number, number, number][] } {
  const t = (1 + Math.sqrt(5)) / 2;
  const raw: V[] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  const points: V[] = raw.map(norm);
  let faces: [number, number, number][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  for (let l = 0; l < level; l++) {
    const cache = new Map<string, number>();
    const mid = (a: number, b: number): number => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      const hit = cache.get(key);
      if (hit !== undefined) return hit;
      const pa = points[a]!, pb = points[b]!;
      points.push(norm([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2]));
      cache.set(key, points.length - 1);
      return points.length - 1;
    };
    faces = faces.flatMap(([a, b, c]): [number, number, number][] => {
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]];
    });
  }
  return { points, faces };
}

function norm(p: V): V {
  const l = Math.hypot(p[0], p[1], p[2]) || 1;
  return [p[0] / l, p[1] / l, p[2] / l];
}

/** Radial scale of a unit direction for one rock kind: a few broad lumps, then kind-specific pits or flutes. */
export function rockRadius(dir: V, kind: BoulderKind, bumps: readonly { d: V; amp: number; width: number }[], cuts: readonly { n: V; d: number }[] = []): number {
  const R = CONFIG.boulders;
  let r = 1;
  for (const b of bumps) {
    const dot = dir[0] * b.d[0] + dir[1] * b.d[1] + dir[2] * b.d[2];
    r += b.amp * Math.exp((dot - 1) / b.width);
  }
  if (kind === "karst") { // water-worn pillar: vertical flutes and deep pits
    const a = Math.atan2(dir[0], dir[2]);
    r -= R.karstFlute * Math.max(0, Math.sin(a * R.karstFlutes + dir[1] * 3));
  }
  if (kind === "sandstone" || kind === "limestone") r -= R.ledge * Math.abs(Math.sin(dir[1] * R.ledges * Math.PI)); // bedding ledges
  for (const cut of cuts) { // broken faces: a plane at distance d along n trims the lump flat
    const dot = dir[0] * cut.n[0] + dir[1] * cut.n[1] + dir[2] * cut.n[2];
    if (dot > 1e-3) r = Math.min(r, cut.d / dot);
  }
  return Math.max(R.minRadius, r);
}

const KIND_COLOR = (): Record<BoulderKind, Rgb> => CONFIG.boulders.colors;

/**
 * One boulder as flat-shaded faces with per-face colour variation. The bottom is cut flat at the ground plane and pushed
 * a little below it so the rock looks bedded in rather than set on top.
 */
export function addBoulder(m: MeshData, b: BoulderSpec): void {
  const R = CONFIG.boulders;
  const rand = rng(b.seed);
  const level = b.kind === "slab" || b.kind === "shrub" ? 1 : b.kind === "karst" ? 3 : 2;
  const { points, faces } = icosphere(level);
  const bumps = Array.from({ length: R.bumps }, () => {
    const d = norm([rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1]);
    return { d, amp: (rand() * 2 - 1) * R.bumpAmp * (b.kind === "karst" ? 1.6 : b.kind === "hedge" || b.kind === "shrub" ? 0.45 : 1), width: R.bumpWidth * (0.5 + rand()) };
  });
  const pits = b.kind === "karst" ? Array.from({ length: R.karstPits }, () => ({ d: norm([rand() * 2 - 1, rand() * 1.6 - 0.8, rand() * 2 - 1]), amp: -R.karstPitDepth * (0.4 + rand()), width: R.karstPitWidth })) : [];
  const cuts = Array.from({ length: R.cuts[b.kind] }, () => ({
    n: norm([rand() * 2 - 1, rand() * 1.4 - 0.2, rand() * 2 - 1]), d: R.cutMin + rand() * (R.cutMax - R.cutMin),
  }));
  const flatTop = b.kind === "slab" || b.kind === "sandstone" || b.kind === "hedge" || b.kind === "shrub";
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw);
  const [sx, sy, sz] = b.size;
  const sink = R.sink * sy;
  const local: V[] = points.map((p) => {
    const rr = rockRadius(p, b.kind, [...bumps, ...pits], cuts);
    let y = p[1] * rr;
    const clipTop = b.kind === "hedge" ? 0.35 : b.kind === "shrub" ? 0.55 : R.flatTop;
    if (flatTop && y > clipTop) y = clipTop + (y - clipTop) * 0.25;
    // Map the unit shape so the widest part sits low: rocks settle with mass at the bottom.
    const yy = (y + 1) / 2; // 0 at the bottom, 1 at the top
    const spread = 1 + R.settle * (1 - yy);
    const sway = b.kind === "karst" ? R.karstSway * Math.sin(yy * Math.PI * 1.5 + b.seed) : 0; // pillars lean and kink
    return [(p[0] * rr * spread + sway) * sx / 2, Math.max(0, yy) * (sy + sink) - sink, (p[2] * rr * spread + sway * 0.6) * sz / 2];
  });
  const world = local.map(([lx, ly, lz]): V => [b.x + lx * c + lz * s, b.y + Math.max(-sink, ly), b.z - lx * s + lz * c]);
  const base = KIND_COLOR()[b.kind];
  for (const [ia, ib, ic] of faces) {
    const pa = world[ia]!, pb = world[ib]!, pc = world[ic]!;
    if (pa[1] <= b.y - sink + 1e-4 && pb[1] <= b.y - sink + 1e-4 && pc[1] <= b.y - sink + 1e-4) continue; // buried underside
    const ux = pb[0] - pa[0], uy = pb[1] - pa[1], uz = pb[2] - pa[2];
    const vx = pc[0] - pa[0], vy = pc[1] - pa[1], vz = pc[2] - pa[2];
    // Icosphere faces wind outward and the rock transform keeps handedness, so the cross product is the outward normal
    // even where a deep pit folds the surface over.
    const raw: V = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (Math.hypot(raw[0], raw[1], raw[2]) < 1e-9) continue; // flattened to nothing at the ground cut
    const n = norm(raw);
    const cy = (pa[1] + pb[1] + pc[1]) / 3 - b.y;
    const h = Math.min(1, Math.max(0, cy / Math.max(0.01, sy)));
    let shade = 1 - R.faceJitter / 2 + rand() * R.faceJitter; // weathered, uneven surface
    shade *= R.baseDark + (1 - R.baseDark) * Math.min(1, h * 2.5); // damp, darker foot where mulch touches it
    if (b.kind === "sandstone" || b.kind === "limestone") shade *= 1 - R.bandDark * (Math.floor(h * R.ledges * 2) % 2); // bedding stripes
    if (b.kind === "karst" && n[1] < R.karstCrevice) shade *= R.karstCreviceDark; // shadowed pits under overhangs
    const lichen = rand() < R.lichen ? R.lichenTint : [1, 1, 1];
    const rgba = [base[0] * shade * lichen[0]!, base[1] * shade * lichen[1]!, base[2] * shade * lichen[2]!, 1];
    const a = vert(m, pa, n, [0, 0], rgba), bb = vert(m, pb, n, [0, 0], rgba), cc = vert(m, pc, n, [0, 0], rgba);
    tri(m, a, bb, cc, n);
  }
}

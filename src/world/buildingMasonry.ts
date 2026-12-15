// Stone crown and passage geometry for the Zeppos massing.
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { addBand, addBox, addParapet, addPyramid } from "./buildingParts";
import { addFlatRoof, signedArea, tri, vert, type Earcut, type MeshData, type Pt, type V } from "./buildingGeometry";

const S = CONFIG.massing.tones;
const K = CONFIG.massing.masonry;
const RAD = Math.PI / 180;

export function face(mesh: MeshData, points: readonly V[], normal: V, color?: readonly number[], uv?: (p: V) => [number, number], shadeNormal?: V): void {
  const lit = shadeNormal ?? normal;
  const ids = points.map((p) => vert(mesh, p, lit, uv?.(p) ?? [0, 0], color));
  for (let i = 1; i + 1 < ids.length; i++) tri(mesh, ids[0]!, ids[i]!, ids[i + 1]!, normal);
}

/** Normalized height on a two-center pointed arch. */
export function gothicArch(t: number): number {
  const r = (1 + Math.abs(t)) / 2;
  return Math.sqrt(Math.max(0, (1 - r * r) / 0.75));
}

/** Low continuous stone coping around a flat roof. */
export function addRoofCoping(mesh: MeshData, ring: Pt[], deck: number, earcut: Earcut, widthOrSlim?: number | boolean): void {
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const cz = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  const slim = widthOrSlim === true, width = typeof widthOrSlim === "number" ? widthOrSlim : undefined;
  const shortest = Math.min(...ring.map((p, i) => Math.hypot(ring[(i + 1) % ring.length]![0] - p[0], ring[(i + 1) % ring.length]![1] - p[1])));
  const inset = slim ? 0.022 : width === undefined ? K.copingInset : Math.min(0.45, width / Math.max(1, shortest));
  const height = slim ? 0.08 : K.copingHeight, tone = slim ? S.towerConcrete : S.stone;
  const inner = ring.map(([x, z]): Pt => [x + (cx - x) * inset, z + (cz - z) * inset]).reverse();
  const cap = deck + height;
  addBand(mesh, ring, deck, cap, 0, tone);
  addBand(mesh, inner, deck, cap, 0, tone);
  addFlatRoof(mesh, ring, [inner], cap, tone, earcut);
}

export function addStoneCrown(mesh: MeshData, ring: Pt[], base: number, top: number, earcut: Earcut): void {
  const height = top - base, sign = Math.sign(signedArea(ring));
  addBand(mesh, ring, base, top, 0, S.stone);
  addBand(mesh, ring, top - K.capDepth, top, K.capDepth, S.white);
  addParapet(mesh, ring, top, S.stone);
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const cz = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  const well = ring.map(([x, z]): Pt => [x + (cx - x) * K.crownInset, z + (cz - z) * K.crownInset]);
  const deck = top - K.crownRecess;
  addFlatRoof(mesh, ring, [[...well].reverse()], top, S.stone, earcut);
  addFlatRoof(mesh, well, [], deck, S.iron, earcut);
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i]!, [ex, ez] = ring[(i + 1) % ring.length]!;
    const dx = ex - x, dz = ez - z, len = Math.hypot(dx, dz);
    const normal: V = [sign * dz / len, 0, -sign * dx / len];
    const at = (t: number, y: number, depth: number): V => [x + dx * t + normal[0] * depth, y, z + dz * t + normal[2] * depth];
    const window = (mid: number, half: number, low: number, shoulder: number, tip: number, out: number, color: readonly number[]): void =>
      face(mesh, [at(mid - half, low, out), at(mid + half, low, out), at(mid + half, shoulder, out), at(mid, tip, out), at(mid - half, shoulder, out)], normal, color);
    for (const mid of [1 / 3, 2 / 3]) {
      window(mid, 0.135, base + height * 0.12, top - height * 0.33, top - height * 0.16, K.trimOut, S.white);
      window(mid, 0.095, base + height * 0.17, top - height * 0.36, top - height * 0.22, K.trimOut * 2, S.iron);
    }
    const [ix, iz] = well[i]!, [jx, jz] = well[(i + 1) % well.length]!;
    face(mesh, [[ix, deck, iz], [jx, deck, jz], [jx, top, jz], [ix, top, iz]],
      [-normal[0], 0, -normal[2]], S.stone);
    const previous = ring[(i + ring.length - 1) % ring.length]!;
    const px = x + (ex + previous[0] - 2 * x) * K.pinnacleInset;
    const pz = z + (ez + previous[1] - 2 * z) * K.pinnacleInset;
    const size = height * K.pinnacleScale;
    const yaw = Math.atan2(dx, dz);
    addBox(mesh, px, top - size, pz, size, 2 * size, size, yaw, S.stone);
    addPyramid(mesh, px, top + size, pz, size / 2, size, yaw, S.white);
  }
}

/** Solid projecting strips on either side of a masonry face. */
export function addStoneRibs(mesh: MeshData, ring: readonly Pt[], bottom: number, top: number): void {
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i]!, [ex, ez] = ring[(i + 1) % ring.length]!;
    const dx = ex - x, dz = ez - z;
    const yaw = Math.atan2(dx, dz);
    for (const t of [0.08, 0.92]) {
      addBox(mesh, x + dx * t, bottom, z + dz * t, K.ribDepth, top - bottom, K.ribWidth, yaw, S.stone);
    }
  }
}

/** Open passage under a raised wing with solid jambs and a pointed soffit. */
export function addPassage(mesh: MeshData, grid: number, u: [number, number], w: [number, number], base: number, top: number, arcade = false, trim: number = arcade ? K.arcadeTrim : K.gateTrim, stone = false, cloister = false): void {
  const color = stone ? S.stone : S.brick;
  const frameColor = stone && !cloister ? S.white : S.stone;
  const centerU = (u[0] + u[1]) / 2;
  const halfOpening = (u[1] - u[0]) * (arcade ? K.arcadeOpening : K.gateOpening) / 2;
  const left = centerU - halfOpening, right = centerU + halfOpening;
  const [fx, fz] = gridPoint(grid, 0, 1);
  const [tx, tz] = gridPoint(grid, 1, 0);
  for (const [lo, hi] of [[u[0], left], [right, u[1]]] as const) {
    const [x, z] = gridPoint(grid, (lo + hi) / 2, (w[0] + w[1]) / 2);
    addBox(mesh, x, base, z, w[1] - w[0], top - base, hi - lo, grid * RAD, color);
  }
  const springFraction = cloister ? K.cloisterSpring : arcade ? K.arcadeSpring : K.archSpring;
  const spring = base + (top - base) * springFraction;
  const rise = (top - base) * (K.archTip - springFraction);
  // Two circular arcs meet at the center. A vertical tangent joins each jamb.
  const arch = Array.from({ length: K.archSegments + 1 }, (_, i): [number, number] => {
    const t = 2 * i / K.archSegments - 1;
    return [centerU + halfOpening * t, spring + rise * gothicArch(t)];
  });
  const pt = (across: number, y: number, depth: number): V => {
    const [x, z] = gridPoint(grid, across, depth);
    return [x, y, z];
  };
  arch.slice(0, -1).forEach(([a, ya], i) => {
    const [b, yb] = arch[i + 1]!;
    const dy = yb - ya, run = b - a, length = Math.hypot(dy, run);
    face(mesh, [pt(a, ya, w[0]), pt(a, ya, w[1]), pt(b, yb, w[1]), pt(b, yb, w[0])],
      [tx * dy / length, -run / length, tz * dy / length], S.stone);
    for (const sign of [-1, 1]) {
      const depth = sign < 0 ? w[0] : w[1];
      face(mesh, [pt(a, ya, depth), pt(b, yb, depth), pt(b, top, depth), pt(a, top, depth)],
        [fx * sign, 0, fz * sign], color);
      const d = depth + sign * K.trimOut;
      const outer = (v: number) => centerU + (v - centerU) * (1 + trim / halfOpening);
      face(mesh, [pt(a, ya, d), pt(b, yb, d), pt(outer(b), yb + trim, d), pt(outer(a), ya + trim, d)],
        [fx * sign, 0, fz * sign], frameColor);
      for (const jamb of [left, right]) {
        if (a !== jamb && b !== jamb) continue;
        face(mesh, [pt(jamb, base, d), pt(outer(jamb), base, d), pt(outer(jamb), spring + trim, d), pt(jamb, spring, d)],
          [fx * sign, 0, fz * sign], frameColor);
      }
    }
  });
}

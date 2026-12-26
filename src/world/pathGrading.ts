// Terraforming: levels the terrain across each path so grass never rises above a sidewalk or road, and people on the path never sink into a bank.
import { toGrid } from "../../shared/grid";
import type { TerrainHeights } from "./terrainMath";
import { TERRAIN_SPACING } from "../../shared/world";

export interface GradePath { id: string; kind: string; width: number; points: [number, number][] }
export interface GradeOptions {
  row?: { grid: number; u: readonly [number, number]; w: readonly [number, number]; feather: number; rawWeight: number };
  /** Blocks whose walks step up and down by flights and walls: the surveyed ground stays, easing in over `feather` meters. */
  surveyed?: readonly { grid: number; u: readonly [number, number]; w: readonly [number, number]; feather: number }[];
  sampleStep: number; shoulder: number; edgeMargin: number; smoothWindow: number; straightLen: number; maxDev: number; kinds: readonly string[]; skip: (id: string) => boolean;
}

const smoothstep = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Centerline samples every step meters along a polyline, as [x, z]. */
export function sampleLine(points: readonly [number, number][], step: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i]!, [bx, bz] = points[i + 1]!;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  if (points.length) out.push(points[points.length - 1]!);
  return out;
}

/** Moving average with a clamped window. Steps keep their own slope, so a window of 0 leaves values alone. */
export function smoothValues(v: readonly number[], window: number): number[] {
  return v.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - window); k <= Math.min(v.length - 1, i + window); k++) { s += v[k]!; n++; } return s / n; });
}

/** Least squares line through values taken at equal spacing, so a short path gets one constant grade. */
export function fitLine(v: readonly number[]): number[] {
  const n = v.length;
  if (n < 3) return [...v];
  const mx = (n - 1) / 2, my = v.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0;
  v.forEach((y, i) => { sxy += (i - mx) * (y - my); sxx += (i - mx) ** 2; });
  return v.map((_, i) => my + (sxy / sxx) * (i - mx));
}

export function gradeToPaths(heights: TerrainHeights, paths: readonly GradePath[], o: GradeOptions): void {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, widest = 0;
  for (const p of paths) {
    widest = Math.max(widest, p.width);
    for (const [x, z] of p.points) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  }
  if (x0 > x1) return;
  // Every vertex's nearest path, as flat grids: there are hundreds of thousands, and this runs on the loading screen.
  const margin = 20, pad = Math.max(margin, widest / 2 + o.edgeMargin + o.shoulder) + 3 * TERRAIN_SPACING; // 3 vertices: the smoothing kernel reads 2 past the box
  const i0 = Math.floor((x0 - pad) / TERRAIN_SPACING), j0 = Math.floor((z0 - pad) / TERRAIN_SPACING);
  const cols = Math.ceil((z1 + pad) / TERRAIN_SPACING) - j0 + 1, size = (Math.ceil((x1 + pad) / TERRAIN_SPACING) - i0 + 1) * cols;
  const bestD = new Float64Array(size).fill(Infinity), bestH = new Float64Array(size), bestCore = new Float64Array(size);
  const at = (i: number, j: number): number => (i - i0) * cols + j - j0;
  let any = false;
  for (const p of paths) {
    if (!o.kinds.includes(p.kind) || o.skip(p.id)) continue;
    const line = sampleLine(p.points, o.sampleStep);
    const raw = line.map(([x, z]) => heights.heightAt(x, z));
    if (raw.some(Number.isNaN)) continue;
    // Short paths get one straight grade, long ones a wide moving average; never more than maxDev from the old ground, so hills are not carved away.
    const flat = line.length <= o.straightLen ? fitLine(raw) : smoothValues(raw, o.smoothWindow);
    const hs = flat.map((y, i) => Math.min(raw[i]! + o.maxDev, Math.max(raw[i]! - o.maxDev, y)));
    const core = p.width / 2 + o.edgeMargin, reach = core + o.shoulder;
    line.forEach(([x, z], s) => {
      for (let i = Math.ceil((x - reach) / TERRAIN_SPACING); i <= Math.floor((x + reach) / TERRAIN_SPACING); i++)
        for (let j = Math.ceil((z - reach) / TERRAIN_SPACING); j <= Math.floor((z + reach) / TERRAIN_SPACING); j++) {
          const d = Math.hypot(i * TERRAIN_SPACING - x, j * TERRAIN_SPACING - z);
          if (d > reach) continue;
          const k = at(i, j);
          if (d < bestD[k]!) { bestD[k] = d; bestH[k] = hs[s]!; bestCore[k] = core; any = true; }
        }
    });
  }
  if (!any) return;
  const target = (i: number, j: number, h: number) => {
    const k = at(i, j), d = bestD[k]!;
    return d < Infinity ? bestH[k]! + (h - bestH[k]!) * smoothstep((d - bestCore[k]!) / o.shoulder) : h;
  };
  // Parallel garden walks and service drives have different grades. Averaging
  // their targets across the junction avoids a step at the nearest-way seam.
  // The baked ground keeps the longer hill profile and the terrace banks.
  const kernel = [1, 4, 6, 4, 1];
  heights.adjust(x0 - margin, z0 - margin, x1 + margin, z1 + margin, (x, z, h) => {
    const i = Math.round(x / TERRAIN_SPACING), j = Math.round(z / TERRAIN_SPACING);
    let grade = target(i, j, h);
    for (const block of o.surveyed ?? []) {
      const [u, w] = toGrid(block.grid, x, z), inside = Math.min(u - block.u[0], block.u[1] - u, w - block.w[0], block.w[1] - w);
      if (inside > 0) grade += (h - grade) * smoothstep(inside / block.feather);
    }
    const row = o.row;
    if (!row || bestD[at(i, j)] === Infinity) return grade;
    const [u, w] = toGrid(row.grid, x, z);
    const edge = Math.min(u - row.u[0], row.u[1] - u, w - row.w[0], row.w[1] - w);
    if (edge <= 0) return grade;
    let sum = 0, weight = 0;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const raw = heights.heightAt(x + a * TERRAIN_SPACING, z + b * TERRAIN_SPACING);
      if (!Number.isFinite(raw)) continue;
      const k = kernel[a + 2]! * kernel[b + 2]!;
      sum += k * (row.rawWeight * raw + (1 - row.rawWeight) * target(i + a, j + b, raw));
      weight += k;
    }
    return weight ? grade + (sum / weight - grade) * smoothstep(edge / row.feather) : grade;
  });
}

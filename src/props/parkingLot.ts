// Where the stalls of a parking lot lie, worked out from its outline: a row on either side of every lane that runs through it, or, where the map has
// no lane, rows along its long side. Pure, no Babylon imports.
import { CONFIG } from "../core/config";
import { pointInPolygon } from "./streetProps";

type Pt = readonly [number, number];
/** Middle of a stall and the compass heading of its open end, radians. */
export interface Stall { x: number; z: number; yaw: number }
const P = CONFIG.parkingLots;

/** Length, width and heading of the longest side's direction, and the middle of the lot. */
function frame(ring: readonly Pt[]): { dx: number; dz: number; a0: number; a1: number; b0: number; b1: number } {
  let best = 0, dx = 1, dz = 0;
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; dx = (q[0] - p[0]) / l; dz = (q[1] - p[1]) / l; } });
  const a = ring.map(([x, z]) => x * dx + z * dz), b = ring.map(([x, z]) => -x * dz + z * dx);
  return { dx, dz, a0: Math.min(...a), a1: Math.max(...a), b0: Math.min(...b), b1: Math.max(...b) };
}
/** Points round and inside a stall, to try it against things. */
export function stallPoints({ x, z, yaw }: Stall, grow = 0): Pt[] {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), out: Pt[] = [], l = P.stall.length / 2 + grow, w = P.stall.width / 2 + grow;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) out.push([x + fx * l * i + fz * w * j, z + fz * l * i - fx * w * j]);
  return out;
}

/** blocked(x, z): a wall, a street, a planted bed or something else no car can stand on. */
export function layStalls(ring: readonly Pt[], lanes: readonly (readonly Pt[])[], blocked: (x: number, z: number) => boolean): Stall[] {
  const out: Stall[] = [], taken = new Map<string, Pt[]>(), cell = (x: number, z: number): string => `${Math.floor(x / 6)},${Math.floor(z / 6)}`;
  const f = frame(ring), rows: (readonly Pt[])[] = [...lanes];
  const laneGap = (x: number, z: number, lines: readonly (readonly Pt[])[]): number => {
    let best = Infinity;
    for (const line of lines) for (let i = 1; i < line.length; i++) { const a = line[i - 1]!, b = line[i]!, ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1))); best = Math.min(best, Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t)); }
    return best;
  };
  const fits = (s: Stall, lines: readonly (readonly Pt[])[]): boolean => {
    const pts = stallPoints(s, -0.06);
    if (!pts.every(([x, z]) => pointInPolygon(x, z, ring) && !blocked(x, z) && laneGap(x, z, lines) > P.aisle / 2 - 0.35)) return false;
    for (const [cx, cz] of pts) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const q of taken.get(cell(cx + i * 6, cz + j * 6)) ?? []) {
      const [ox, oz, yaw] = q as unknown as [number, number, number], ax = cx - ox, az = cz - oz, along = ax * Math.sin(yaw) + az * Math.cos(yaw), across = ax * Math.cos(yaw) - az * Math.sin(yaw);
      if (Math.abs(along) < P.stall.length / 2 - 0.05 && Math.abs(across) < P.stall.width / 2 - 0.05) return false;
    }
    return true;
  };
  const beside = (lines: readonly (readonly Pt[])[], all: readonly (readonly Pt[])[]): void => {
    for (const line of lines) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < P.stall.width * 2) continue;
      const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, n = Math.floor(l / P.stall.width), start = (l - n * P.stall.width) / 2;
      for (const side of [1, -1]) for (let k = 0; k < n; k++) {
        const s = start + (k + 0.5) * P.stall.width, off = P.aisle / 2 + P.stall.length / 2, nx = -uz * side, nz = ux * side, stall = { x: a[0] + ux * s + nx * off, z: a[1] + uz * s + nz * off, yaw: Math.atan2(-nx, -nz) };
        if (!fits(stall, all)) continue;
        out.push(stall); const c = cell(stall.x, stall.z), had = taken.get(c), q = [stall.x, stall.z, stall.yaw] as unknown as Pt; if (had) had.push(q); else taken.set(c, [q]);
      }
    }
  };
  beside(lanes, rows);
  // no lanes, or lanes that leave most of the lot empty: rows of our own along its long side
  const area = Math.abs(ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]!; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  if (out.length * P.stall.length * P.stall.width < area * P.sparse) {
    const deep = f.b1 - f.b0, module = P.stall.length * 2 + P.aisle, n = Math.max(1, Math.floor((deep + 0.8) / module)), own: Pt[][] = [];
    for (let k = 0; k < n; k++) { const b = deep < module ? f.b0 + Math.min(deep / 2, P.stall.length + P.aisle / 2) : f.b0 + ((k + 0.5) * deep) / n; own.push([[f.a0 * f.dx - b * f.dz, f.a0 * f.dz + b * f.dx], [f.a1 * f.dx - b * f.dz, f.a1 * f.dz + b * f.dx]]); }
    beside(own, [...rows, ...own]);
  }
  return out;
}

/** The painted lines between stalls, without the open end; a line two stalls share is painted once. */
export function stallLines(stalls: readonly Stall[]): [Pt, Pt][] {
  const seen = new Set<string>(), out: [Pt, Pt][] = [];
  for (const { x, z, yaw } of stalls) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), l = P.stall.length / 2, w = P.stall.width / 2, at = (i: number, j: number): Pt => [+(x + fx * l * i + fz * w * j).toFixed(2), +(z + fz * l * i - fx * w * j).toFixed(2)];
    for (const [a, b] of [[at(-1, -1), at(1, -1)], [at(-1, 1), at(1, 1)]] as const) { const k = `${Math.round((a[0] + b[0]) * 2)},${Math.round((a[1] + b[1]) * 2)}`; if (!seen.has(k)) { seen.add(k); out.push([a, b]); } }
  }
  return out;
}

// Sidewalks of a street stand beside its curb. The map gives a road a width and a walk a line, and where the road came out wide the walk lay half on
// it. This moves such a walk out to the curb. Points that walks share move together, so nothing comes apart. Pure, no Babylon imports.
import { CONFIG } from "../core/config";
import { widthAt, type Taper } from "./roadTaper";

type Pt = [number, number];
export interface CurbWay { id: string; kind: string; width: number; points: Pt[]; area?: boolean; tapers?: readonly Taper[] }
const K = CONFIG.pathStyle.curbside, CELL = 20;

/** blocked(x, z, r): something solid within r meters. skip: walks that are placed by hand. Returns the ways with the moved walks, and how many moved. */
export function walksToCurb<W extends CurbWay>(ways: readonly W[], blocked: (x: number, z: number, r: number) => boolean, skip: ReadonlySet<string> = new Set()): { ways: W[]; moved: string[] } {
  const roads = ways.filter((w) => w.kind === "road" && !w.area), cells = new Map<string, { road: W; a: Pt; b: Pt }[]>(), cell = (x: number, z: number): string => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  for (const road of roads) for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1]!, b = road.points[i]!, r = road.width / 2 + K.reach;
    for (let x = Math.floor((Math.min(a[0], b[0]) - r) / CELL); x <= Math.floor((Math.max(a[0], b[0]) + r) / CELL); x++) for (let z = Math.floor((Math.min(a[1], b[1]) - r) / CELL); z <= Math.floor((Math.max(a[1], b[1]) + r) / CELL); z++) {
      const k = `${x},${z}`, had = cells.get(k); if (had) had.push({ road, a, b }); else cells.set(k, [{ road, a, b }]);
    }
  }
  /** How far a point of a walk that runs along (dx, dz) has to go, or null when no road beside it is in its way. */
  const shift = (p: Pt, dx: number, dz: number, half: number): Pt | null => {
    let best: Pt | null = null, far = 0;
    for (const { road, a, b } of cells.get(cell(p[0], p[1])) ?? []) {
      const ux = b[0] - a[0], uz = b[1] - a[1], l = Math.hypot(ux, uz); if (l < 0.5 || Math.abs((ux * dx + uz * dz) / l) < K.along) continue; // only a road that runs the same way
      const t = ((p[0] - a[0]) * ux + (p[1] - a[1]) * uz) / (l * l); if (t < 0 || t > 1) continue;
      const qx = a[0] + ux * t, qz = a[1] + uz * t, ox = p[0] - qx, oz = p[1] - qz, d = Math.hypot(ox, oz), want = widthAt(road, qx, qz) / 2 + half + K.gap;
      if (d < K.middle * road.width || d >= want - 0.05 || want - d > K.most || want - d <= far) continue;
      far = want - d; best = [(ox / d) * far, (oz / d) * far];
    }
    return best;
  };
  const key = (p: Pt): string => `${p[0].toFixed(2)},${p[1].toFixed(2)}`, moves = new Map<string, Pt>(), moved = new Set<string>();
  const dense = ways.map((w) => {
    if (w.kind !== "sidewalk" || w.area || skip.has(w.id) || w.points.length < 2) return null;
    const out: { p: Pt; own: boolean }[] = [{ p: w.points[0]!, own: true }];
    for (let i = 1; i < w.points.length; i++) { const a = w.points[i - 1]!, b = w.points[i]!, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / K.step)); for (let k = 1; k <= n; k++) out.push({ p: k === n ? b : [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], own: k === n }); }
    out.forEach(({ p }, i) => {
      const a = out[Math.max(0, i - 1)]!.p, b = out[Math.min(out.length - 1, i + 1)]!.p, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = shift(p, (b[0] - a[0]) / l, (b[1] - a[1]) / l, w.width / 2);
      if (!s || blocked(p[0] + s[0], p[1] + s[1], w.width / 2 - 0.2)) return;
      const k = key(p), had = moves.get(k); if (!had || Math.hypot(...had) < Math.hypot(...s)) moves.set(k, s);
      moved.add(w.id);
    });
    return out;
  });
  return { moved: [...moved], ways: ways.map((w, i) => {
    const line = dense[i];
    if (!line || !line.some(({ p }) => moves.has(key(p)))) return w;
    // points added in between stay only where the walk moved
    const points = line.flatMap(({ p, own }, j): Pt[] => { const m = moves.get(key(p)), beside = moves.has(key(line[Math.max(0, j - 1)]!.p)) || moves.has(key(line[Math.min(line.length - 1, j + 1)]!.p)); return m ? [[+(p[0] + m[0]).toFixed(2), +(p[1] + m[1]).toFixed(2)]] : own || beside ? [p] : []; });
    return { ...w, points };
  }) };
}

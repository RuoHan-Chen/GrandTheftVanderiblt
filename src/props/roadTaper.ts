// The map cuts a street into pieces, and each piece has one width. Where a wide piece meets a narrow one the edge of the road would jump by a meter
// or two and break its curb, so the wide piece narrows toward the joint. Pure, no Babylon imports.
import { CONFIG } from "../core/config";

type Pt = readonly [number, number];
/** The road is `width` wide at (x, z) and has its own width again `over` meters away. */
export interface Taper { x: number; z: number; width: number; over: number }
interface Piece { width: number; points: readonly Pt[]; kind?: string; area?: boolean; tapers?: readonly Taper[] }

const T = CONFIG.pathStyle.taper;

/** Width of a road at a point of its middle line. */
export function widthAt(road: Pick<Piece, "width" | "tapers">, x: number, z: number): number {
  let w = road.width;
  for (const t of road.tapers ?? []) {
    const k = Math.min(1, Math.hypot(x - t.x, z - t.z) / t.over);
    w = Math.min(w, t.width + (road.width - t.width) * k * k * (3 - 2 * k));
  }
  return w;
}
/** The width to hand to bufferPolyline: a number, or a function of the point where the road changes. less: taken off all along. */
export const widthOf = (road: Pick<Piece, "width" | "tapers">, less = 0): number | ((p: Pt) => number) => (road.tapers ? (p) => widthAt(road, p[0], p[1]) - less : road.width - less);

/** Roads that go on into a narrower piece get a taper there, and points close enough together to draw it. */
export function taperRoads<R extends Piece>(roads: readonly R[]): (R & { tapers?: readonly Taper[] })[] {
  const ends = new Map<string, { road: number; at: Pt; toward: number }[]>(), key = (p: Pt): string => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const found = roads.map((): Taper[] => []), length = (r: Piece): number => r.points.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - r.points[i - 1]![0], p[1] - r.points[i - 1]![1]) : 0), 0);
  roads.forEach((r, road) => {
    if (r.area || (r.kind !== undefined && r.kind !== "road") || r.points.length < 2) return;
    for (const [a, b] of [[r.points[0]!, r.points[1]!], [r.points.at(-1)!, r.points.at(-2)!]] as const) {
      const k = key(a), end = { road, at: a, toward: Math.atan2(b[1] - a[1], b[0] - a[0]) }, had = ends.get(k);
      if (had) had.push(end); else ends.set(k, [end]);
    }
  });
  for (const meet of ends.values()) for (const a of meet) {
    const wide = roads[a.road]!;
    // the piece that carries straight on
    const on = meet.filter((b) => b.road !== a.road && Math.abs(Math.abs(Math.atan2(Math.sin(a.toward - b.toward), Math.cos(a.toward - b.toward))) - Math.PI) < T.bend).map((b) => roads[b.road]!.width);
    if (!on.length) continue;
    const width = Math.max(...on), drop = wide.width - width;
    if (drop < T.least) continue;
    found[a.road]!.push({ x: a.at[0], z: a.at[1], width, over: Math.min(length(wide) * T.share, Math.max(T.short, drop * T.perMeter)) });
  }
  return roads.map((r, i) => {
    const tapers = found[i]!;
    if (!tapers.length) return r;
    const points: Pt[] = [r.points[0]!];
    for (let j = 1; j < r.points.length; j++) {
      const a = r.points[j - 1]!, b = r.points[j]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / T.step));
      for (let k = 1; k <= n; k++) { const p: Pt = k === n ? b : [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; if (k === n || tapers.some((t) => Math.hypot(p[0] - t.x, p[1] - t.z) < t.over + T.step)) points.push(p); }
    }
    return { ...r, points, tapers };
  });
}

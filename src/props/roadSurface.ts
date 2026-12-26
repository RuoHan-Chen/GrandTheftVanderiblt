// Pure: where the road surface is, and which parts of a line lie on it.
import { CONFIG } from "../core/config";
import type { Road } from "./roadMath";
import { widthAt, type Taper } from "./roadTaper";

type Pt = [number, number];
const CELL = 24;

/** onRoad(x, z, margin): inside any road at least minWidth wide, grown by margin meters (negative shrinks it). */
export function roadTest(roads: readonly (Road & { tapers?: readonly Taper[] })[], minWidth = 0): (x: number, z: number, margin?: number) => boolean {
  const key = (cx: number, cz: number): number => cx * 100003 + cz;
  const cells = new Map<number, { ax: number; az: number; bx: number; bz: number; half: number; grow: number }[]>();
  for (const r of roads) {
    if (r.width < minWidth) continue;
    const half = r.width / 2;
    for (let i = 1; i < r.points.length; i++) {
      const [ax, az] = r.points[i - 1]!, [bx, bz] = r.points[i]!;
      for (let cx = Math.floor((Math.min(ax, bx) - half - 2) / CELL); cx <= Math.floor((Math.max(ax, bx) + half + 2) / CELL); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - half - 2) / CELL); cz <= Math.floor((Math.max(az, bz) + half + 2) / CELL); cz++) {
          const k = key(cx, cz);
          (cells.get(k) ?? cells.set(k, []).get(k)!).push({ ax, az, bx, bz, half: widthAt(r, ax, az) / 2, grow: (widthAt(r, bx, bz) - widthAt(r, ax, az)) / 2 });
        }
    }
  }
  return (x, z, margin = 0) => { // everyone on foot asks this every frame, so it makes no garbage
    const near = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (near) for (let i = 0; i < near.length; i++) {
      const { ax, az, bx, bz, half, grow } = near[i]!, dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), ox = x - ax - dx * t, oz = z - az - dz * t, reach = half + grow * t + margin;
      if (reach > 0 && ox * ox + oz * oz < reach * reach) return true;
    }
    return false;
  };
}

/** The pieces of a polyline that are not on the road, sampled every `step` meters. */
export function offRoad(points: readonly Pt[], on: (x: number, z: number) => boolean, step = 0.4): Pt[][] {
  const runs: Pt[][] = [];
  let run: Pt[] = [], last: Pt | null = null; // last: newest off-road sample not yet in the run
  const close = (): void => { if (last) run.push(last); if (run.length > 1) runs.push(run); run = []; last = null; };
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1]!, [bx, bz] = points[i]!;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p: Pt = [ax + (bx - ax) * k / n, az + (bz - az) * k / n];
      if (on(p[0], p[1])) close();
      else if (!run.length || k === n) { run.push(p); last = null; } // keep run starts and original vertices only
      else last = p;
    }
  }
  close();
  return runs;
}

/** Height of the pavement drawn at (x, z), or -Infinity on bare ground. Pavement sits above the terrain and does not collide,
 * so anything on foot is drawn standing on this. Areas such as plazas are not covered. */
export function pavedTop(ways: readonly (Road & { kind: string; area?: boolean })[], heightAt: (x: number, z: number) => number, onOutline: (x: number, z: number) => boolean = () => false): (x: number, z: number) => number {
  const lines = (kind: string) => roadTest(ways.filter((w) => w.kind === kind && !w.area));
  const road = lines("road"), walk = lines("sidewalk"), H = CONFIG.paths.heights;
  return (x, z) => (road(x, z) ? heightAt(x, z) + H.road : walk(x, z) || onOutline(x, z) ? heightAt(x, z) + H.sidewalk : -Infinity);
}

// Planting areas from the campus GIS (ground.json), meshed into the per-chunk path meshes.
import earcut from "earcut";
import { GARDEN_BEDS, PARK_BEDS } from "../../shared/centennialPark";
import { toGrid } from "../../shared/grid";
import { bufferPolyline, type MeshData, type Pt } from "./pathsGeometry";
import { pointInPolygon, rand01, type PropPoint } from "../props/streetProps";

type Rgba = readonly [number, number, number, number];

export interface GroundArea { kind: string; rings: Pt[][]; planted?: true; open?: true; lot?: true } // outer ring first, then holes. lot: asphalt that other roads run across without a curb. open: shrubs stand further apart
export interface RemovedGroundBox { readonly grid: number; readonly u: readonly [number, number]; readonly w: readonly [number, number] }

/** True if every vertex of a planting ring falls inside one of the suppressed ground-cover grid boxes. */
export function isRemovedGroundArea(ring: readonly Pt[], boxes: readonly RemovedGroundBox[]): boolean {
  return boxes.some(({ grid, u, w }) => ring.every(([x, z]) => {
    const [pu, pw] = toGrid(grid, x, z);
    return pu >= u[0] && pu <= u[1] && pw >= w[0] && pw <= w[1];
  }));
}

/** Soil of the Centennial Park beds. Their plants are placed by props/parkPlanting.ts. */
export const parkGround = (): GroundArea[] => [...GARDEN_BEDS, ...PARK_BEDS].map(({ ring }) => ({ kind: "mulch", rings: [ring as Pt[]] }));

export const inArea = (x: number, z: number, { rings }: GroundArea): boolean => {
  if (!pointInPolygon(x, z, rings[0]!)) return false;
  for (let i = 1; i < rings.length; i++) if (pointInPolygon(x, z, rings[i]!)) return false;
  return true;
};

/** Triangulate with holes, then split long edges so the surface follows the terrain. */
export function areaMesh(rings: readonly Pt[][], y: number, maxEdge: number, heightAt: (x: number, z: number) => number = () => 0): MeshData {
  const points = rings.flat();
  let hole = 0;
  const holes = rings.slice(0, -1).map((r) => (hole += r.length));
  const out: MeshData = { positions: [], indices: [] };
  const emit = (a: Pt, b: Pt, c: Pt): void => {
    const len = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const ab = len(a, b), bc = len(b, c), ca = len(c, a), longest = Math.max(ab, bc, ca);
    if (longest > maxEdge) {
      const [p, q, r] = longest === ab ? [a, b, c] : longest === bc ? [b, c, a] : [c, a, b];
      const m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      emit(p, m, r); emit(m, q, r);
      return;
    }
    for (const [x, z] of [a, b, c]) { out.indices.push(out.indices.length); out.positions.push(x, y + heightAt(x, z), z); }
  };
  const tris = earcut(points.flat(), holes);
  for (let i = 0; i < tris.length; i += 3) emit(points[tris[i]!]!, points[tris[i + 1]!]!, points[tris[i + 2]!]!);
  return out;
}

/** One jittered shrub per grid step inside each planted bed. `open`: only the beds with that mark, or only those without. Same inputs always give the same plants. */
export function bedPlants(areas: readonly GroundArea[], spacing: number, seed: number, open = false): PropPoint[] {
  const out: PropPoint[] = [], taken = new Set<string>(); // beds overlap in the source, one plant per grid step
  for (const a of areas) {
    if (!a.planted || !!a.open !== open) continue;
    const xs = a.rings[0]!.map((p) => p[0]), zs = a.rings[0]!.map((p) => p[1]);
    for (let i = Math.floor(Math.min(...xs) / spacing); i * spacing <= Math.max(...xs); i++)
      for (let j = Math.floor(Math.min(...zs) / spacing); j * spacing <= Math.max(...zs); j++) {
        const k = (i * 73856093) ^ (j * 19349663);
        const x = (i + 0.15 + 0.7 * rand01(seed, k)) * spacing, z = (j + 0.15 + 0.7 * rand01(seed + 1, k)) * spacing;
        if (taken.has(`${i},${j}`) || !inArea(x, z, a)) continue;
        taken.add(`${i},${j}`);
        out.push({ x, z, yaw: rand01(seed + 2, k) * Math.PI * 2, t: rand01(seed + 3, k) });
      }
  }
  return out;
}

/** A band just outside every ring, fading from the area color into the lawn so beds have no hard outline. */
export function featherMesh(rings: readonly Pt[][], y: number, width: number, maxEdge: number, inner: Rgba, outer: (x: number, z: number) => Rgba, heightAt: (x: number, z: number) => number = () => 0): MeshData & { colors: number[] } {
  const out = { positions: [] as number[], indices: [] as number[], colors: [] as number[] };
  const area: GroundArea = { kind: "", rings: [...rings] };
  for (const ring of rings) {
    // Closed and densified so the band drapes over the terrain like the fill does.
    const closed: Pt[] = ring.flatMap((a, i) => {
      const b = ring[(i + 1) % ring.length]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / maxEdge);
      return Array.from({ length: n }, (_, k): Pt => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    });
    const sides = bufferPolyline([...closed, closed[0]!], width * 2, 1.5);
    if (!sides) continue;
    // Whichever offset side leaves the area is the outer one; the ring winding is the same all the way round.
    const leftOutside = sides.left.filter(([x, z]) => !inArea(x, z, area)).length > sides.right.filter(([x, z]) => !inArea(x, z, area)).length;
    const far = leftOutside ? sides.left : sides.right, base = out.positions.length / 3;
    far.forEach(([fx, fz], i) => {
      const [x, z] = closed[i % closed.length]!;
      out.positions.push(x, y + heightAt(x, z), z, fx, y + heightAt(fx, fz), fz);
      out.colors.push(...inner, ...outer(fx, fz));
      const a = base + 2 * (i - 1);
      if (i) out.indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    });
  }
  return out;
}

/** Round every corner: resample the closed ring every `step` m, then average each point with `reach` neighbours each side. */
export function roundRing(ring: readonly Pt[], step: number, reach: number): Pt[] {
  const even: Pt[] = ring.flatMap((a, i) => {
    const b = ring[(i + 1) % ring.length]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    return Array.from({ length: n }, (_, k): Pt => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  });
  const N = even.length, r = Math.min(reach, Math.floor(N / 8)); // small beds are smoothed less so they do not vanish
  if (r < 1) return [...ring];
  let out = even;
  for (let pass = 0; pass < 2; pass++) out = out.map((_, i): Pt => {
    let x = 0, z = 0;
    for (let k = -r; k <= r; k++) { const p = out[(i + k + N) % N]!; x += p[0]; z += p[1]; }
    return [x / (2 * r + 1), z / (2 * r + 1)];
  });
  return out.filter((_, i) => i % 2 === 0).map(([x, z]): Pt => [+x.toFixed(2), +z.toFixed(2)]);
}

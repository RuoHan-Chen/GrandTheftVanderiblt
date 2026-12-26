import earcut from "earcut";

export type Pt = [number, number]; // [x, z] local meters
export interface Ribbon { left: Pt[]; right: Pt[] }
export interface MeshData { positions: number[]; indices: number[] }

// Drops consecutive duplicates (within eps) so zero-length segments never produce NaN normals.
export function dedupe(points: Pt[], eps = 1e-6): Pt[] {
  const out: Pt[] = [];
  for (const p of points) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > eps) out.push(p);
  }
  return out;
}

// Left of travel seen from above (+x east, +z north): forward north gives west.
const leftNormal = (a: Pt, b: Pt): Pt => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
  return [-dz / l, dx / l];
};

// Offsets a polyline to both sides by width/2 with mitred joins (length capped at maxMitre half widths).
// Returns null when fewer than two distinct points remain.
/** width: one number, or the width at each point of the line. */
export function bufferPolyline(points: Pt[], width: number | ((p: Pt) => number), maxMitre = 3): Ribbon | null {
  const p = dedupe(points);
  if (p.length < 2) return null;
  const left: Pt[] = [], right: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const nPrev = i > 0 ? leftNormal(p[i - 1]!, p[i]!) : null;
    const nNext = i < p.length - 1 ? leftNormal(p[i]!, p[i + 1]!) : null;
    let n = (nPrev ?? nNext)!;
    let scale = 1;
    if (nPrev && nNext) {
      const sx = nPrev[0] + nNext[0], sz = nPrev[1] + nNext[1], sl = Math.hypot(sx, sz);
      if (sl > 1e-9) {
        n = [sx / sl, sz / sl];
        scale = Math.min(maxMitre, 1 / Math.max(n[0] * nPrev[0] + n[1] * nPrev[1], 1e-9));
      } else n = nPrev; // 180 degree reversal
    }
    const o = (typeof width === "number" ? width : width(p[i]!)) / 2 * scale;
    left.push([p[i]![0] + n[0] * o, p[i]![1] + n[1] * o]);
    right.push([p[i]![0] - n[0] * o, p[i]![1] - n[1] * o]);
  }
  return { left, right };
}

// Triangle strip between left and right edges at height y (heightAt is added for terrain draping).
export function ribbonMesh(r: Ribbon, y: number, heightAt?: (x: number, z: number) => number): MeshData {
  const positions: number[] = [], indices: number[] = [];
  const yy = (x: number, z: number) => y + (heightAt ? heightAt(x, z) : 0);
  for (let i = 0; i < r.left.length; i++) {
    const [lx, lz] = r.left[i]!, [rx, rz] = r.right[i]!;
    positions.push(lx, yy(lx, lz), lz, rx, yy(rx, rz), rz);
    if (i > 0) { const a = 2 * (i - 1); indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  return { positions, indices };
}

// Fills a polygon (outer ring only) with earcut. Returns empty data for degenerate rings.
export function polygonMesh(ring: Pt[], y: number, heightAt?: (x: number, z: number) => number): MeshData {
  const p = dedupe(ring);
  if (p.length > 1 && p[0]![0] === p[p.length - 1]![0] && p[0]![1] === p[p.length - 1]![1]) p.pop();
  if (p.length < 3) return { positions: [], indices: [] };
  const positions: number[] = [];
  for (const [x, z] of p) positions.push(x, y + (heightAt ? heightAt(x, z) : 0), z);
  return { positions, indices: earcut(p.flat()) };
}

// Appends b to a (indices rebased) so one kind becomes one mesh.
export function appendMesh(a: MeshData, b: MeshData): void {
  const base = a.positions.length / 3;
  for (const v of b.positions) a.positions.push(v);
  for (const i of b.indices) a.indices.push(i + base);
}

export interface ChunkPiece { cx: number; cz: number; points: Pt[] }

// Splits a polyline at chunk boundaries (size S). Cut points are exact, so neighbours share the same end point and
// the offset ribbons meet edge to edge. A segment lying on a boundary goes to the higher chunk (floor rule).
export function clipPolylineToChunks(points: Pt[], S: number): ChunkPiece[] {
  const out: ChunkPiece[] = [];
  let cur: ChunkPiece | null = null;
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i]!, [bx, bz] = points[i + 1]!;
    const ts = [0, 1];
    for (const [a, b] of [[ax, bx], [az, bz]] as const) {
      if (a === b) continue;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      for (let k = Math.floor(lo / S) + 1; k * S < hi; k++) ts.push((k * S - a) / (b - a));
    }
    ts.sort((p, q) => p - q);
    let prev: Pt = [ax, az];
    for (let j = 1; j < ts.length; j++) {
      if (ts[j]! <= ts[j - 1]!) continue;
      const t = ts[j]!;
      let nx = ax + (bx - ax) * t, nz = az + (bz - az) * t;
      if (t === 1) { nx = bx; nz = bz; }
      else { // snap the crossed axis to the exact boundary
        const rx = Math.round(nx / S) * S, rz = Math.round(nz / S) * S;
        if (Math.abs(nx - rx) < 1e-9 * Math.max(1, Math.abs(rx))) nx = rx;
        if (Math.abs(nz - rz) < 1e-9 * Math.max(1, Math.abs(rz))) nz = rz;
      }
      const cx = Math.floor((prev[0] + nx) / 2 / S), cz = Math.floor((prev[1] + nz) / 2 / S);
      if (!cur || cur.cx !== cx || cur.cz !== cz) { cur = { cx, cz, points: [prev] }; out.push(cur); }
      cur.points.push([nx, nz]);
      prev = [nx, nz];
    }
  }
  return out;
}

// Sutherland-Hodgman against the chunk square. Open ring in, open ring out (empty if fully outside).
// shortcut: concave polygons can leave zero-width bridges along the cut, harmless for area and earcut.
export function clipPolygonToChunk(ring: Pt[], cx: number, cz: number, S: number): Pt[] {
  let p = dedupe(ring);
  if (p.length > 1 && p[0]![0] === p[p.length - 1]![0] && p[0]![1] === p[p.length - 1]![1]) p.pop();
  const x0 = cx * S, z0 = cz * S;
  const edges: { in: (q: Pt) => boolean; at: (a: Pt, b: Pt) => Pt }[] = [
    { in: (q) => q[0] >= x0, at: (a, b) => [x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0])] },
    { in: (q) => q[0] <= x0 + S, at: (a, b) => [x0 + S, a[1] + (b[1] - a[1]) * (x0 + S - a[0]) / (b[0] - a[0])] },
    { in: (q) => q[1] >= z0, at: (a, b) => [a[0] + (b[0] - a[0]) * (z0 - a[1]) / (b[1] - a[1]), z0] },
    { in: (q) => q[1] <= z0 + S, at: (a, b) => [a[0] + (b[0] - a[0]) * (z0 + S - a[1]) / (b[1] - a[1]), z0 + S] },
  ];
  for (const e of edges) {
    const next: Pt[] = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i]!, b = p[(i + 1) % p.length]!;
      if (e.in(b)) { if (!e.in(a)) next.push(e.at(a, b)); next.push(b); }
      else if (e.in(a)) next.push(e.at(a, b));
    }
    p = next;
    if (!p.length) break;
  }
  return p.length >= 3 ? p : [];
}

/** Splits long segments so a ribbon draped on the terrain follows its bumps instead of cutting a straight chord through them. */
export function densify(points: readonly Pt[], maxLen: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i]!, [bx, bz] = points[i + 1]!, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / maxLen));
    for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  if (points.length) out.push(points[points.length - 1]!);
  return out;
}

// Geometry of the simple city past the game's own buildings, one tile per chunk. A tile has two forms: `near`, solid and drawn while the
// chunk is loaded, and `far`, the stand-in for a chunk that is not, in three levels that leave out more the farther off it is.
// The far form also stands in for the game's own chunks. Pure, tested in tests/unit/city.test.ts.
import earcut from "earcut";
import { downtown, onBroadway } from "../../shared/broadway/frame";
import { fromRoad, ROAD_MARGIN } from "../../shared/broadwayRoad";
import { chunkOf } from "../../shared/coords";
import { CHUNK_SIZE } from "../../shared/world";
import { CONFIG } from "../core/config";
import type { MapContextJson } from "../ui/mapContextTypes";
import { chunkKey } from "./chunkStreamer";
import { lawnDirtNoise, lawnTint } from "./terrainMath";

const K = CONFIG.skyline;
type P2 = readonly [number, number];
type V3 = readonly [number, number, number];
type Rgb = readonly number[];

export interface SkylineJson { towers: { p: number[]; h: number }[] } // p: flat [x, z, ...] in meters, h: meters
export interface CityInput {
  context: MapContextJson;
  skyline: SkylineJson;
  buildings: { footprint: number[][]; height: number }[]; // the game's own, for stand-ins
  baked: ReadonlySet<string>; // chunks with real ground
  ground: { heightAt: (x: number, z: number) => number; spacing: (cx: number, cz: number) => number };
}

/** A repeatable 0..1 value for a pair of integers. */
const hash = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Triangles being collected. Vertices are shared inside a face, never between faces, so everything is flat shaded. */
export class Geometry {
  positions: number[] = []; normals: number[] = []; colors: number[] = []; uvs: number[] = []; indices: number[] = [];
  vertex(p: V3, n: V3, rgb: Rgb, u: number = K.plainUv, v: number = K.plainUv): number {
    this.positions.push(p[0], p[1], p[2]); this.normals.push(n[0], n[1], n[2]); this.colors.push(rgb[0]!, rgb[1]!, rgb[2]!, 1); this.uvs.push(u, v);
    return this.positions.length / 3 - 1;
  }
  triangle(a: number, b: number, c: number): void { this.indices.push(a, b, c); }
}

interface Block { ring: P2[]; h: number; rgb: Rgb; ours: boolean; wide: number }
interface Street { a: P2; b: P2; k: number; ours: boolean }
interface Tree { x: number; z: number; size: number; rank: number }
interface Tile { blocks: Block[]; streets: Street[]; water: P2[][]; trees: Tree[] }

type Steps<T = void> = Generator<void, T>;
const UP: V3 = [0, 1, 0];
const middle = (ring: readonly (readonly number[])[]): P2 => [ring.reduce((a, p) => a + p[0]!, 0) / ring.length, ring.reduce((a, p) => a + p[1]!, 0) / ring.length];
const within = (x: number, z: number, ring: readonly (readonly number[])[]): boolean => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[i]![0]!, az = ring[i]![1]!, bx = ring[j]![0]!, bz = ring[j]![1]!;
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) hit = !hit;
  }
  return hit;
};
const points = (flat: readonly number[]): P2[] => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i]!, flat[2 * i + 1]!]);

/** The part of a convex outline on the inner side of a line: keep where nx * x + nz * z <= d. */
export function clipLine(ring: readonly P2[], nx: number, nz: number, d: number): P2[] {
  const out: P2[] = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]!, a = nx * p[0] + nz * p[1] - d, b = nx * q[0] + nz * q[1] - d;
    if (a <= 0) out.push(p);
    if (a < 0 !== b < 0 && a !== b) { const t = a / (a - b); if (t > 0 && t < 1) out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
}

export class CityTiles {
  private readonly tiles = new Map<string, Tile>();
  private readonly shares = new Map<string, number>(); // built share of each K.pavedCellM square

  constructor(private readonly input: CityInput) {
    const { context, skyline, buildings } = input, reach = K.reachM, near = (x: number, z: number): boolean => Math.abs(x) < reach && Math.abs(z) < reach;
    const taken = new Set<string>(), cell = (x: number, z: number): string => `${Math.floor(x / 16)},${Math.floor(z / 16)}`; // 16 m squares kept clear of trees
    const add = (raw: P2[], h: number, palette: readonly Rgb[], ours: boolean): void => {
      const last = raw[raw.length - 1]!, ring = raw.length > 1 && last[0] === raw[0]![0] && last[1] === raw[0]![1] ? raw.slice(0, -1) : raw, [cx, cz] = middle(ring);
      if (ring.length < 3 || !near(cx, cz) || (!ours && this.isOurs(cx, cz))) return;
      for (const [x, z] of [...ring, [cx, cz] as P2]) taken.add(cell(x, z));
      let area = 0;
      ring.forEach(([x, z], i) => { const [nx, nz] = ring[(i + 1) % ring.length]!; area += x * nz - nx * z; });
      if (area < 0) ring.reverse(); // counter clockwise seen with north up, so a wall's outside is on its right
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), wide = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
      const lot = `${Math.floor(cx / K.pavedCellM)},${Math.floor(cz / K.pavedCellM)}`;
      if (wide >= K.pavedByM) this.shares.set(lot, (this.shares.get(lot) ?? 0) + Math.abs(area) / 2 / K.pavedCellM ** 2);
      this.tile(cx, cz).blocks.push({ ring, h, wide, rgb: palette[Math.floor(hash(Math.round(cx), Math.round(cz)) * palette.length)]!, ours });
    };
    const own = new Map<string, number[][][]>(); // game footprints by the chunk of their middle
    for (const b of buildings) {
      const c = chunkOf(at(middle(b.footprint))), key = chunkKey(c.cx, c.cz), list = own.get(key);
      if (list) list.push(b.footprint); else own.set(key, [b.footprint]);
      add(b.footprint as unknown as P2[], b.height, K.walls, input.baked.has(key)); // off the real ground it is one of the city's
    }
    // A mapped building or tower the game has modelled itself is left to the game.
    const modelled = (ring: P2[]): boolean => {
      const [x, z] = middle(ring), c = chunkOf({ x, z });
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const f of own.get(chunkKey(c.cx + dx, c.cz + dz)) ?? []) if (within(x, z, f) || within(...middle(f), ring)) return true;
      return false;
    };
    const towers = skyline.towers.map((t) => ({ ring: points(t.p), h: t.h })).filter((t) => t.ring.length > 2);
    for (const flat of context.buildings) { // no heights in the map data: a repeatable guess, taller for big footprints
      const ring = points(flat), r = hash(flat[0]!, flat[1]!), xs = ring.map((p) => p[0]), wide = Math.max(...xs) - Math.min(...xs), [x, z] = middle(ring);
      if (!modelled(ring) && !towers.some((t) => Math.abs(t.ring[0]![0] - x) < 150 && Math.abs(t.ring[0]![1] - z) < 150 && within(x, z, t.ring))) add(ring, wide > 45 ? 9 + r * 10 : 4.5 + r * 6, K.walls, false);
    }
    for (const t of towers) if (!modelled(t.ring)) add(t.ring, t.h, K.glass, false);

    for (const road of context.roads) points(road.p).forEach((b, i, all) => {
      const a = all[i - 1];
      if (!a) return;
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / K.streetPieceM)), on = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      for (let k = 0; k < n; k++) {
        const p = on(k / n), q = on((k + 1) / n), x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2;
        if (near(x, z)) { this.tile(x, z).streets.push({ a: p, b: q, k: road.k, ours: this.isOurs(x, z) }); }
      }
    });
    for (const flat of context.water) { // open ones are creeks, too thin to see
      const ring = points(flat), last = ring[ring.length - 1]!;
      if (ring.length < 4 || last[0] !== ring[0]![0] || last[1] !== ring[0]![1] || !ring.some((p) => near(...p))) continue;
      this.spread(ring.slice(0, -1));
    }
    // One tree per K.treeM square, jittered, off buildings, streets and water, and off the baked ground, which has its own.
    for (let x = -reach; x < reach; x += K.treeM) for (let z = -reach; z < reach; z += K.treeM) {
      const i = Math.round(x), j = Math.round(z), px = x + hash(i, j) * K.treeM, pz = z + hash(j, i) * K.treeM, c = chunkOf({ x: px, z: pz });
      if (!near(px, pz) || taken.has(cell(px, pz)) || input.baked.has(chunkKey(c.cx, c.cz)) || this.paved(px, pz) > hash(i + 3, j + 11)) continue;
      const tile = this.tile(px, pz);
      if (!tile.water.some((w) => within(px, pz, w)) && !this.streetNear(px, pz, K.walkM + 1)) tile.trees.push({ x: px, z: pz, size: 3 + hash(i + 7, j + 3) * 4, rank: hash(i + 5, j + 1) });
    }
  }

  private tile(x: number, z: number): Tile {
    const c = chunkOf({ x, z }), key = chunkKey(c.cx, c.cz);
    let t = this.tiles.get(key);
    if (!t) this.tiles.set(key, (t = { blocks: [], streets: [], water: [], trees: [] }));
    return t;
  }

  /** The closest of the city's own streets whose pavement is within range: the middle of its right lane there, and the way that lane runs. */
  streetNear(x: number, z: number, range: number): { x: number; z: number; yaw: number } | null {
    const c = chunkOf({ x, z });
    let best: { x: number; z: number; yaw: number } | null = null, bestD = range;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const s of this.tiles.get(chunkKey(c.cx + dx, c.cz + dz))?.streets ?? []) {
      if (s.ours) continue;
      const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / (ex * ex + ez * ez || 1)));
      const px = s.a[0] + ex * t, pz = s.a[1] + ez * t, d = Math.hypot(x - px, z - pz) - K.roadM[s.k]! / 2;
      if (d >= bestD) continue;
      const turn = (x - px) * ez - (z - pz) * ex >= 0 ? 1 : -1, yaw = Math.atan2(ex * turn, ez * turn), lane = K.roadM[s.k]! / 4; // the side the player is on, driving on the right
      best = { x: px + Math.cos(yaw) * lane, z: pz - Math.sin(yaw) * lane, yaw }; bestD = d;
    }
    return best;
  }

  /** Water cut into the chunks it covers: the river is one shape kilometers long. */
  private spread(ring: P2[]): void {
    const cut = earcut(ring.flat()), S = CHUNK_SIZE, R = K.reachM / S;
    for (let i = 0; i < cut.length; i += 3) {
      const tri = [ring[cut[i]!]!, ring[cut[i + 1]!]!, ring[cut[i + 2]!]!], c = tri.map((p) => chunkOf(at(p)));
      for (let cx = Math.max(-R, Math.min(...c.map((q) => q.cx))); cx <= Math.min(R - 1, Math.max(...c.map((q) => q.cx))); cx++)
        for (let cz = Math.max(-R, Math.min(...c.map((q) => q.cz))); cz <= Math.min(R - 1, Math.max(...c.map((q) => q.cz))); cz++) {
          const piece = clipLine(clipLine(clipLine(clipLine(tri, 1, 0, (cx + 1) * S), -1, 0, -cx * S), 0, 1, (cz + 1) * S), 0, -1, -cz * S);
          if (piece.length > 2 && !this.input.baked.has(chunkKey(cx, cz))) this.tile((cx + 0.5) * S, (cz + 0.5) * S).water.push(piece);
        }
    }
  }

  /** Where the game has its own buildings and streets: campus, along the roads to Broadway, and Lower Broadway itself. */
  private isOurs(x: number, z: number): boolean {
    const c = chunkOf({ x, z }), { campus } = K;
    if (!this.input.baked.has(chunkKey(c.cx, c.cz))) return false;
    if (downtown(x)) return onBroadway(x, z);
    return (x > campus.minX && x < campus.maxX && z > campus.minZ && z < campus.maxZ)
      || fromRoad((c.cx + 0.5) * CHUNK_SIZE, (c.cz + 0.5) * CHUNK_SIZE) < ROAD_MARGIN * Math.SQRT2 + CHUNK_SIZE * Math.SQRT1_2; // every chunk the road bake covers: it takes a square of ROAD_MARGIN round the line
  }

  /** How paved the ground is, 0 lawn to 1 city: by how much of it large buildings take, smoothed. */
  paved(x: number, z: number): number {
    const S = K.pavedCellM, gx = x / S - 0.5, gz = z / S - 0.5, i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, at = (a: number, b: number): number => this.shares.get(`${a},${b}`) ?? 0;
    const share = (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    return Math.min(1, Math.max(0, (share - K.pavedFrom) / (K.pavedTo - K.pavedFrom)));
  }

  /** Is (x, z) inside one of the city's own simple buildings? */
  insideBlock(x: number, z: number): boolean {
    const c = chunkOf({ x, z });
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const b of this.tiles.get(chunkKey(c.cx + dx, c.cz + dz))?.blocks ?? []) if (!b.ours && within(x, z, b.ring)) return true;
    return false;
  }

  /** Every tree of the city, for its trunk to stop the player. */
  *trunks(): Generator<{ x: number; z: number; r: number; y0: number; h: number; tree: true }> {
    for (const t of this.tiles.values()) for (const { x, z, size } of t.trees) yield { x, z, r: size * K.trunk, y0: this.input.ground.heightAt(x, z), h: size * 2, tree: true };
  }

  private lawn(x: number, z: number): Rgb {
    const paved = this.paved(x, z), T = CONFIG.terrain;
    return lawnTint(x, z, 1, lawnDirtNoise(x, z)).map((v, i) => v + (T.pavedColor[i]! / T.color[i]! - v) * paved); // the same tints the terrain's grass and pavement get
  }

  /** The chunk's ground as a grid of `cells` a side with shared, smooth vertices. far: in plain color, with walls down from its edges that hide the cracks between levels. */
  private *groundGrid(to: Geometry, cx: number, cz: number, cells: number, far: boolean): Steps {
    const S = CHUNK_SIZE / cells, { heightAt } = this.input.ground, x0 = cx * CHUNK_SIZE, z0 = cz * CHUNK_SIZE, tile = CONFIG.ground.grassTile, from = to.positions.length / 3, w = cells + 3;
    const h = new Float64Array(w * w); // one more all round, for the slopes
    for (let k = 0; k < h.length; k++) { if (k % (w * 4) === 0) yield; h[k] = heightAt(x0 + ((k % w) - 1) * S, z0 + (Math.floor(k / w) - 1) * S); }
    const vertex = (i: number, j: number, down: number): number => {
      const k = (j + 1) * w + i + 1, nx = h[k - 1]! - h[k + 1]!, nz = h[k - w]! - h[k + w]!, len = Math.hypot(nx, 2 * S, nz), x = x0 + i * S, z = z0 + j * S;
      return to.vertex([x, h[k]! - down, z], [nx / len, (2 * S) / len, nz / len], far ? this.lawn(x, z).map((v, c) => Math.min(1, v * CONFIG.terrain.color[c]!)) : this.lawn(x, z), far ? K.plainUv : x / tile, far ? K.plainUv : z / tile);
    };
    for (let j = 0; j <= cells; j++) { if (j % 8 === 7) yield; for (let i = 0; i <= cells; i++) vertex(i, j, 0); }
    const id = (i: number, j: number): number => from + j * (cells + 1) + i;
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) { to.triangle(id(i, j), id(i + 1, j), id(i, j + 1)); to.triangle(id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)); }
    if (far) for (const [ax, az, dx, dz] of [[0, 0, 0, 1], [cells, cells, 0, -1], [cells, 0, -1, 0], [0, cells, 1, 0]] as const) { // turned to face out
      const low = Array.from({ length: cells + 1 }, (_, k) => vertex(ax + dx * k, az + dz * k, K.skirtM));
      for (let k = 0; k < cells; k++) { const a = id(ax + dx * k, az + dz * k), b = id(ax + dx * (k + 1), az + dz * (k + 1)); to.triangle(a, b, low[k + 1]!); to.triangle(a, low[k + 1]!, low[k]!); }
    }
  }

  private block(to: Geometry, b: Block, windows: boolean): void {
    const { heightAt } = this.input.ground, base = Math.min(...b.ring.map((p) => heightAt(...p))), top = base + b.h, { bayM, floorM } = K.windows;
    const floors = windows ? Math.max(1, Math.round(b.h / floorM)) / K.windows.bays : 0;
    b.ring.forEach(([ax, az], i) => {
      const [bx, bz] = b.ring[(i + 1) % b.ring.length]!, len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05) return;
      const n: V3 = [(bz - az) / len, 0, (ax - bx) / len], bays = Math.floor(len / bayM) / K.windows.bays, w = windows && bays > 0, u = w ? bays : K.plainUv, p = w ? 0 : K.plainUv, v = w ? floors : K.plainUv;
      const q = [to.vertex([ax, base, az], n, b.rgb, p, p), to.vertex([bx, base, bz], n, b.rgb, u, p), to.vertex([bx, top, bz], n, b.rgb, u, v), to.vertex([ax, top, az], n, b.rgb, p, v)] as const;
      to.triangle(q[0], q[1], q[2]); to.triangle(q[0], q[2], q[3]);
    });
    const roof = b.rgb.map((c) => c * 0.75), from = to.positions.length / 3;
    for (const [x, z] of b.ring) to.vertex([x, top, z], UP, roof);
    this.fan(to, earcut(b.ring.flat() as number[]), from);
  }
  /** Triangles of a flat outline, turned to face up. */
  private fan(to: Geometry, cut: readonly number[], from: number): void {
    const P = to.positions;
    for (let i = 0; i < cut.length; i += 3) {
      const [a, b, c] = [from + cut[i]!, from + cut[i + 1]!, from + cut[i + 2]!];
      const turn = (P[3 * b]! - P[3 * a]!) * (P[3 * c + 2]! - P[3 * a + 2]!) - (P[3 * c]! - P[3 * a]!) * (P[3 * b + 2]! - P[3 * a + 2]!);
      if (turn > 0) to.triangle(a, b, c); else to.triangle(a, c, b);
    }
  }

  private tree(to: Geometry, t: Tree, scale: number, trunk: boolean): void {
    const y = this.input.ground.heightAt(t.x, t.z), s = t.size * scale, mid = y + t.size * (trunk ? 1.25 : 0.6), from = to.positions.length / 3;
    const n = trunk ? 6 : 4, rings = trunk ? [[-0.42, 0.78], [0.3, 0.92]] as const : [[0, 1]] as const; // rounder up close
    const top = to.vertex([t.x, mid + s * (trunk ? 1.05 : 1.3), t.z], UP, K.tree), low = to.vertex([t.x, mid - s * (trunk ? 0.8 : 0.3), t.z], [0, -1, 0], K.tree);
    for (const [dy, r] of rings) for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + t.rank * 6 + dy, dx = Math.cos(a) * r, dz = Math.sin(a) * r, len = Math.hypot(dx, dy, dz); to.vertex([t.x + dx * s, mid + dy * s, t.z + dz * s], [dx / len, dy / len, dz / len], K.tree); }
    const id = (ring: number, k: number): number => from + 2 + ring * n + (k % n), last = rings.length - 1;
    for (let k = 0; k < n; k++) {
      to.triangle(id(last, k), id(last, k + 1), top); to.triangle(id(0, k + 1), id(0, k), low);
      for (let q = 0; q < last; q++) { to.triangle(id(q, k), id(q, k + 1), id(q + 1, k)); to.triangle(id(q, k + 1), id(q + 1, k + 1), id(q + 1, k)); }
    }
    if (!trunk) return;
    const r = t.size * K.trunk, foot = [[r, 0], [-r / 2, r * 0.87], [-r / 2, -r * 0.87]] as const;
    const v = foot.flatMap(([dx, dz]) => [to.vertex([t.x + dx, y - 0.3, t.z + dz], [dx / r, 0, dz / r], K.bark), to.vertex([t.x + dx, mid, t.z + dz], [dx / r, 0, dz / r], K.bark)]);
    for (let i = 0; i < 3; i++) { const a = v[2 * i]!, b = v[2 * i + 1]!, c = v[(2 * i + 2) % 6]!, d = v[(2 * i + 3) % 6]!; to.triangle(a, b, c); to.triangle(c, b, d); }
  }

  /** A convex outline laid on the ground, cut along the ground's own triangles so it neither floats nor sinks. */
  private lay(to: Geometry, ring: readonly P2[], lift: number, rgb: Rgb): void {
    const { heightAt, spacing } = this.input.ground, c = chunkOf(at(middle(ring))), S = spacing(c.cx, c.cz);
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    for (let i = Math.floor(Math.min(...xs) / S); i * S < Math.max(...xs); i++) {
      const strip = clipLine(clipLine(ring, 1, 0, (i + 1) * S), -1, 0, -i * S);
      if (strip.length > 2) for (let j = Math.floor(Math.min(...zs) / S); j * S < Math.max(...zs); j++) {
        const square = clipLine(clipLine(strip, 0, 1, (j + 1) * S), 0, -1, -j * S), diagonal = (i + j + 1) * S;
        if (square.length > 2) for (const piece of [clipLine(square, 1, 1, diagonal), clipLine(square, -1, -1, -diagonal)]) {
          if (piece.length < 3) continue;
          const from = to.positions.length / 3;
          for (const [x, z] of piece) to.vertex([x, heightAt(x, z) + lift, z], UP, rgb);
          this.fan(to, Array.from({ length: (piece.length - 2) * 3 }, (_, k) => (k % 3 ? Math.floor(k / 3) + (k % 3) : 0)), from);
        }
      }
    }
  }

  /** A loaded chunk's ground, in steps: each yield is a safe place to stop for the frame. None on baked chunks, which have the real one. */
  *ground(cx: number, cz: number): Steps<Geometry | null> {
    if (this.input.baked.has(chunkKey(cx, cz))) return null;
    const g = new Geometry();
    yield* this.groundGrid(g, cx, cz, CHUNK_SIZE / this.input.ground.spacing(cx, cz), false);
    return g;
  }

  /** What stands on it: solid buildings, `walls` indices of them, then everything you walk over or through. */
  *near(cx: number, cz: number): Steps<{ solid: Geometry; walls: number }> {
    const t = this.tiles.get(chunkKey(cx, cz)), solid = new Geometry();
    for (const b of t?.blocks ?? []) if (!b.ours) this.block(solid, b, true);
    const walls = solid.indices.length;
    for (const w of t?.water ?? []) { this.lay(solid, w, 0.05, K.water); yield; }
    const streets = (t?.streets ?? []).filter((s) => !s.ours);
    for (const [wider, lift, rgb] of [[K.walkM, 0.03, K.walk], [0, 0.06, K.road]] as const) for (const s of streets) {
      const half = K.roadM[s.k]! / 2 + (s.k === 3 ? 0 : wider), len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      if (len < 0.01 || (wider && s.k === 3)) continue;
      const ux = (s.b[0] - s.a[0]) / len, uz = (s.b[1] - s.a[1]) / len, ox = -uz * half, oz = ux * half, cut = half * 0.41; // both ends cut like half an octagon, which rounds the bends
      this.lay(solid, [[s.a[0] + ox, s.a[1] + oz], [s.a[0] - ux * half - uz * cut, s.a[1] - uz * half + ux * cut], [s.a[0] - ux * half + uz * cut, s.a[1] - uz * half - ux * cut], [s.a[0] - ox, s.a[1] - oz],
        [s.b[0] - ox, s.b[1] - oz], [s.b[0] + ux * half + uz * cut, s.b[1] + uz * half - ux * cut], [s.b[0] + ux * half - uz * cut, s.b[1] + uz * half + ux * cut], [s.b[0] + ox, s.b[1] + oz]], lift, rgb);
      yield;
    }
    for (const r of t?.trees ?? []) this.tree(solid, r, 1, true);
    return { solid, walls };
  }

  /** The stand-in for a chunk at a level: 0 whole, 1 and 2 with less and less. */
  far(solid: Geometry, cx: number, cz: number, level: 0 | 1 | 2): void {
    const t = this.tiles.get(chunkKey(cx, cz)), L = K.levels[level]!;
    for (const _ of this.groundGrid(solid, cx, cz, L.cells, true));
    if (!t) return;
    for (const b of t.blocks) if (b.wide >= L.wideM || b.h >= L.tallM) this.block(solid, b, false);
    const { heightAt } = this.input.ground;
    for (const w of t.water) { const from = solid.positions.length / 3; for (const [x, z] of w) solid.vertex([x, heightAt(x, z) + K.farLiftM, z], UP, K.water); this.fan(solid, earcut(w.flat() as number[]), from); }
    for (const s of t.streets) {
      if (s.k < L.road) continue;
      const half = K.roadM[s.k]! / 2, len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1, ox = (-(s.b[1] - s.a[1]) / len) * half, oz = ((s.b[0] - s.a[0]) / len) * half, from = solid.positions.length / 3;
      for (const [x, z] of [[s.a[0] + ox, s.a[1] + oz], [s.b[0] + ox, s.b[1] + oz], [s.b[0] - ox, s.b[1] - oz], [s.a[0] - ox, s.a[1] - oz]] as const) solid.vertex([x, heightAt(x, z) + K.farLiftM, z], UP, K.road);
      this.fan(solid, [0, 1, 2, 0, 2, 3], from);
    }
    for (const r of t.trees) if (r.rank < L.trees) this.tree(solid, r, Math.min(1.8, 1 / Math.sqrt(L.trees)), false); // fewer, but bigger
  }
}
const at = ([x, z]: P2): { x: number; z: number } => ({ x, z });

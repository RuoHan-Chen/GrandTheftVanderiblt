// Ground of the open city round the baked areas: one height every CITY_SPACING meters (tools/python/city_terrain.py), eased into the
// real ground where they meet. Pure, tested in tests/unit/city.test.ts.
import { CITY_CHUNKS, CHUNK_SIZE, CITY_SPACING, TERRAIN_SPACING } from "../../shared/world";
import { CONFIG } from "../core/config";
import { chunkKey } from "./chunkStreamer";

const HALF = CITY_CHUNKS * CHUNK_SIZE, SIDE = (2 * HALF) / CITY_SPACING + 1;

/** Bin layout: float32 min, then SIDE*SIDE uint16 in 1 cm steps above it, row by row from the south west. */
export function decodeCity(buf: ArrayBuffer): Float32Array {
  const min = new DataView(buf).getFloat32(0, true), u = new Uint16Array(buf.slice(4));
  if (u.length !== SIDE * SIDE) throw new Error(`city ground has ${u.length} heights, expected ${SIDE * SIDE}`);
  return Float32Array.from(u, (v) => min + v / 100);
}

/** Every chunk of the city square, baked or not. */
export function cityChunks(): Set<string> {
  const all = new Set<string>();
  for (let cx = -CITY_CHUNKS; cx < CITY_CHUNKS; cx++) for (let cz = -CITY_CHUNKS; cz < CITY_CHUNKS; cz++) all.add(chunkKey(cx, cz));
  return all;
}

export class CityGround {
  /** real: height of the baked ground, NaN off it. */
  constructor(private readonly grid: Float32Array, private readonly baked: ReadonlySet<string>, private readonly real: (x: number, z: number) => number) {}

  private beside = new Map<number, readonly { x: number; z: number }[]>();
  /** South west corners of the baked chunks that touch this one. */
  private neighbors(cx: number, cz: number): readonly { x: number; z: number }[] {
    const k = cx * 4096 + cz;
    let list = this.beside.get(k);
    if (!list) {
      const found: { x: number; z: number }[] = [];
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if ((dx || dz) && this.baked.has(chunkKey(cx + dx, cz + dz))) found.push({ x: (cx + dx) * CHUNK_SIZE, z: (cz + dz) * CHUNK_SIZE });
      this.beside.set(k, (list = found));
    }
    return list;
  }

  /** Meters between the ground's vertices in a chunk: as fine as the real ground on it and beside it, so the seam closes. */
  readonly spacing = (cx: number, cz: number): number => (this.baked.has(chunkKey(cx, cz)) || this.neighbors(cx, cz).length ? TERRAIN_SPACING : CITY_SPACING);

  /** The coarse ground alone, flat between vertices with the same diagonal as the terrain mesh. */
  coarse(x: number, z: number): number {
    const gx = Math.min(SIDE - 1.001, Math.max(0, (x + HALF) / CITY_SPACING)), gz = Math.min(SIDE - 1.001, Math.max(0, (z + HALF) / CITY_SPACING));
    const i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, o = j * SIDE + i, g = this.grid;
    return u + v <= 1 ? g[o]! * (1 - u - v) + g[o + 1]! * u + g[o + SIDE]! * v : g[o + SIDE + 1]! * (u + v - 1) + g[o + 1]! * (1 - v) + g[o + SIDE]! * (1 - u);
  }

  readonly heightAt = (x: number, z: number): number => {
    const known = this.real(x, z);
    if (!Number.isNaN(known)) return known;
    const h = this.coarse(x, z), ease = CONFIG.skyline.easeM;
    let sum = 0, weight = 0, near = Infinity;
    for (const b of this.neighbors(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE))) {
      const px = Math.min(b.x + CHUNK_SIZE - 1e-3, Math.max(b.x, x)), pz = Math.min(b.z + CHUNK_SIZE - 1e-3, Math.max(b.z, z)), d = Math.hypot(px - x, pz - z);
      if (d >= ease) continue;
      const w = (1 - d / ease) / (d * d + 1e-6); // the closest edge wins, and none counts any more where it stops reaching
      sum += w * (this.real(px, pz) - this.coarse(px, pz)); weight += w; near = Math.min(near, d);
    }
    if (!weight) return h;
    const t = 1 - near / ease;
    return h + (sum / weight) * t * t * (3 - 2 * t);
   };
}

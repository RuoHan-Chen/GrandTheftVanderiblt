import { gridPoint, toGrid } from "../../shared/grid";
import type { Pavement } from "../../shared/buildingSpecs";
import { TERRAIN_SPACING } from "../../shared/world";
import { CONFIG } from "../core/config";
import { signedArea, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { clipPolygonToChunk, polygonMesh, type Pt } from "./pathsGeometry";

interface Pavers { length: number; width: number; variation: readonly number[] }

export function pavementLift({ y, tone, foundation, layer }: Pavement): number {
  if (foundation) return 0;
  const { plazaLift, checkerH, groundPaint } = CONFIG.massing;
  const order = (layer ?? 0) * groundPaint.step;
  return (y === undefined ? plazaLift - (tone === "plaza" ? 0 : checkerH) : checkerH) + order;
}

function* paverFaces(patch: Pt[], rgba: readonly number[], style?: Pavers): Iterable<{ outline: Pt[]; color: readonly number[] }> {
  if (!style) { yield { outline: patch, color: rgba }; return; }
  const xs = patch.map(([x]) => x), zs = patch.map(([, z]) => z);
  for (let r = Math.floor(Math.min(...zs) / style.width); r < Math.ceil(Math.max(...zs) / style.width); r++) {
    const shift = Math.abs(r % 2) / 2;
    const scaled = patch.map(([x, z]): Pt => [x / style.length - shift, z / style.width]);
    for (let c = Math.floor(Math.min(...xs) / style.length - shift); c < Math.ceil(Math.max(...xs) / style.length - shift); c++) {
      const paver = clipPolygonToChunk(scaled, c, r, 1);
      if (paver.length < 3) continue;
      const outline = paver.map(([x, z]): Pt => [(x + shift) * style.length, z * style.width]);
      const tint = style.variation[Math.abs(Math.imul(c, 13) ^ Math.imul(r, 17)) % style.variation.length]!;
      yield { outline, color: rgba.map((v, i) => i < 3 ? v * tint : v) };
    }
  }
}

function clipTerrainHalf(ring: readonly Pt[], diagonal: number, side: number): Pt[] {
  const result: Pt[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    const da = (a[0] + a[1] - diagonal) * side, db = (b[0] + b[1] - diagonal) * side;
    if (da <= 0) result.push(a);
    if (da * db < 0) {
      const t = da / (da - db);
      result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return result;
}

/** Align paving to the terrain's triangle planes so colored inlays cannot cut through one another or the ground. */
export function addGroundPavement(mesh: MeshData, ring: Pt[], lift: number, rgba: readonly number[], groundAt: (x: number, z: number) => number, style?: Pavers, bearing?: number): void {
  const { positions, indices } = polygonMesh(ring, 0);
  const point = (i: number): Pt => [positions[i * 3]!, positions[i * 3 + 2]!];
  const step = TERRAIN_SPACING;
  const normal: V = [0, 1, 0];
  for (let i = 0; i < indices.length; i += 3) {
    const face = [point(indices[i]!), point(indices[i + 1]!), point(indices[i + 2]!)];
    const xs = face.map(([x]) => x), zs = face.map(([, z]) => z);
    const minX = Math.floor(Math.min(...xs) / step), maxX = Math.ceil(Math.max(...xs) / step);
    const minZ = Math.floor(Math.min(...zs) / step), maxZ = Math.ceil(Math.max(...zs) / step);
    for (let ix = minX; ix < maxX; ix++) for (let iz = minZ; iz < maxZ; iz++) {
      const cell = clipPolygonToChunk(face, ix, iz, step);
      if (cell.length < 3) continue;
      const x0 = ix * step, z0 = iz * step;
      const h00 = groundAt(x0, z0), h01 = groundAt(x0, z0 + step);
      const h10 = groundAt(x0 + step, z0), h11 = groundAt(x0 + step, z0 + step);
      for (const side of [1, -1]) {
        const patch = clipTerrainHalf(cell, x0 + z0 + step, side);
        if (patch.length < 3 || Math.abs(signedArea(patch)) < 1e-8) continue;
        const local = bearing === undefined ? patch : patch.map(([x, z]) => toGrid(bearing, x, z));
        for (const paver of paverFaces(local, rgba, style)) {
          const { color } = paver;
          const outline = bearing === undefined ? paver.outline : paver.outline.map(([u, w]) => gridPoint(bearing, u, w));
          if (Math.abs(signedArea(outline)) < 1e-8) continue;
          const vertices = outline.map(([x, z]) => {
            const u = (x - x0) / step, v = (z - z0) / step;
            const h = side > 0
              ? h00 + (h10 - h00) * u + (h01 - h00) * v
              : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
            return vert(mesh, [x, h + lift, z], normal, [0, 0], color);
          });
          for (let j = 1; j < vertices.length - 1; j++) {
            if (Math.abs(signedArea([outline[0]!, outline[j]!, outline[j + 1]!])) > 1e-8) {
              tri(mesh, vertices[0]!, vertices[j]!, vertices[j + 1]!, normal);
            }
          }
        }
      }
    }
  }
}

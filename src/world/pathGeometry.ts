import { packColors, packNormals } from "./packedVertices";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { pavementMesh } from "./pavementMesh";
import { surfaceLayout } from "./surfaceLayout";
import { buildSegIndex, clearance, pointInPolygon } from "../props/streetProps";
import { offRoad, roadTest } from "../props/roadSurface";
import { widthOf } from "../props/roadTaper";
import { drapeOnTerrain } from "./drape";
import { FITTED, fittedColor, LAID } from "./fittedPaving";
import { inArea, type GroundArea } from "./groundCover";
import { lawnDirtNoise, lawnTint } from "./terrainMath";
import { toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { appendMesh, bufferPolyline, polygonMesh, ribbonMesh, type MeshData } from "./pathsGeometry";
import { findCrossings, roadMarkings, stopMarks, styledStrip, zebraMesh, type RoadRef, type StopMark, type Strip } from "./pathsStyle";
const C = CONFIG.paths;
const S = CONFIG.pathStyle;
export interface Item extends RoadRef { kind: string; street?: true }

/** stops and unpainted: stop bars, and crossings without paint, in this chunk. */
export interface PathJob { stops?: StopMark[]; unpainted?: [number, number][]; /** Parking lots in this chunk, and the lines between their stalls. */ parking?: [number, number][][]; stalls?: [number, number, number, number][]; items: Item[]; ground: GroundArea[]; cx: number; cz: number }
type Sampler = (x: number, z: number) => number;
export function pathGeometry({ items, ground, cx, cz, stops = [], unpainted = [], parking = [], stalls = [] }: PathJob, onRoad: ReturnType<typeof roadTest>, terrain?: { heightAt: Sampler; meshHeightAt: Sampler }) {
  // Tiers (ground cover, road, footway, steps/curbs, markings) are merged into one draw call per chunk with tiny vertical lifts so they stack cleanly.
  const d: MeshData[] = TIERS.map(() => ({ positions: [], indices: [] }));
  const pavers: MeshData = { positions: [], indices: [] };
  const brick: MeshData = { positions: [], indices: [] };
  const aggregate: MeshData = { positions: [], indices: [] };
  const colorsT: number[][] = TIERS.map(() => []);
  let tier = 0;
  const add = (kind: string, m: MeshData) => {
    const [r, g, b] = C.colors[kind] ?? [1, 0, 1];
    for (let i = 0; i < m.positions.length / 3; i++) colorsT[tier]!.push(r, g, b, 1);
    appendMesh(d[tier]!, m);
  };
  const addColors = (m: MeshData, c: number[]) => { appendMesh(d[tier]!, m); for (const v of c) colorsT[tier]!.push(v); };
  const flat = (m: MeshData, [r, g, b]: readonly [number, number, number]) => { for (let i = 0; i < m.positions.length / 3; i++) colorsT[tier]!.push(r, g, b, 1); appendMesh(d[tier]!, m); };
  const heightAt = terrain?.heightAt;
  const strip = (p: Item, y: number, s: Strip): boolean => {
    const st = styledStrip(p.points, p.width, C.maxMitre, s, C.colors[p.kind] ?? [1, 0, 1], y, heightAt);
    if (st) addColors(st.mesh, st.colors);
    return !!st;
  };
  const cover = CONFIG.ground.cover;
  // The grass edge is a hair wide and has many points, so points close together share one lawn color.
  const lawns = new Map<number, [number, number, number]>();
  const lawn = (px: number, pz: number): [number, number, number] => {
    const i = Math.round(px / C.grassEdge.colorStep), j = Math.round(pz / C.grassEdge.colorStep), key = i * 65536 + j;
    let color = lawns.get(key);
    if (!color) {
      const x = i * C.grassEdge.colorStep, z = j * C.grassEdge.colorStep, tint = lawnTint(x, z, 1, lawnDirtNoise(x, z));
      lawns.set(key, color = [0, 1, 2].map((k) => CONFIG.terrain.color[k]! * tint[k]!) as [number, number, number]);
    }
    return color;
  };
  const { result, boundaries } = surfaceLayout(ground, cx, cz);
  const edge = C.grassEdge;
  const colorOf = (kind: string) => kind.startsWith(FITTED) ? fittedColor(kind) : cover.colors[kind] ?? C.colors[kind];
  const borders = Array.from(boundaries, ([kind, rings]) => ({
    color: kind === "pavers" ? C.colors.edging! : colorOf(kind) ?? C.colors.sidewalk!,
    index: buildSegIndex(rings.map(points => ({ points, half: 0 })), edge.width),
  }));
  for (const a of result) {
    const m = pavementMesh(a.rings, C.heights.road, terrain?.meshHeightAt ?? (() => 0));
    if (a.kind === "pavers") appendMesh(pavers, m);
    else if (a.kind === "brick") appendMesh(brick, m);
    else if (a.kind === "aggregate") appendMesh(aggregate, m);
    else if (a.kind === "edge") {
      const colors: number[] = [];
      for (let i = 0; i < m.positions.length; i += 3) {
        const x = m.positions[i]!, z = m.positions[i+2]!;
        const wave = Math.sin(x * edge.frequency) * Math.cos(z * edge.frequency);
        let distance: number = edge.width, color = C.colors.sidewalk!;
        for (const border of borders) {
          const d = clearance(border.index, x, z);
          if (d < distance) { distance = d; color = border.color; }
        }
        const fraction = distance / edge.width;
        const t = fraction + edge.wave * wave * fraction * (1 - fraction);
        m.positions[i+1]! -= C.heights.road * (distance / edge.width);
        const grass = lawn(x, z);
        for (let j = 0; j < 3; j++) colors.push(color[j]! * (1 - t) + grass[j]! * t);
        colors.push(1);
      }
      addColors(m, colors);
    } else flat(m, colorOf(a.kind)!);
  }
  const roads = items.filter(p => p.kind === "road");
  const plazas = ground.filter(a => a.kind === LAID || a.kind.startsWith(FITTED));
  // The curbs and paint of a drive stop at a fitted plaza, those of a street only where a building lays brick over it.
  const lots = ground.filter(a => a.lot);
  const onFitted = (x: number, z: number, { street }: Item): boolean => plazas.some(a => (!street || a.kind === LAID) && inArea(x, z, a));
  /** The drives of a parking lot are part of its asphalt: no curb and no paint of their own. */
  const inLot = (x: number, z: number, { street }: Item): boolean => !street && parking.some((ring) => pointInPolygon(x, z, ring));
  const foot = items.filter(p => p.kind === "sidewalk").map(p => p.points);
  const cross = findCrossings(foot, roads, S.cross);
  const atCrossing = (x: number, z: number) => cross.some(c =>
    Math.abs((x-c.x)*c.dx + (z-c.z)*c.dz) <= S.zebra.depth / 2 &&
    Math.hypot(x-c.x,z-c.z) <= c.width / 2 + S.zebra.depth / 2);
  for (const p of items) {
    tier = TIER_OF[p.kind] ?? 0;
    const y = C.heights[p.kind as keyof typeof C.heights] ?? 0;
    if (p.kind === "sidewalk" || p.kind === "rail" || p.freeway) continue; // no curbs on the last two
    const r = bufferPolyline(p.points, widthOf(p), C.maxMitre);
    if (!r) continue;
    if (p.kind === "steps") {
      const T = S.steps;
      const done = strip(p, y, { step: 0, tint: 0, joint: T.joint, jointHalf: T.jointHalf, jointMul: T.jointMul, cols: [{ t: -1, mul: 1 }, { t: 1, mul: 1 }] });
      if (!done) add(p.kind, ribbonMesh(r, y, heightAt));
      continue;
    }
    for (const edge of [r.left, r.right]) {
      for (const run of offRoad(edge, (x, z) => onRoad(x, z, -0.3) || atCrossing(x, z) || onFitted(x, z, p) || lots.some(a => inArea(x, z, a)) || inLot(x, z, p))) { // no curb across a junction or crosswalk
        const c = bufferPolyline(run, C.curbWidth, C.maxMitre);
        if (c) { tier = TIER_OF.curb!; add("curb", ribbonMesh(c, C.heights.curb, heightAt)); tier = TIER_OF.road!; }
      }
    }
  }
  // Markings and crosswalks (flat quads above the road layer, same mesh).
  tier = TIER_OF.marks!;
  const painted = cross.filter((c) => !unpainted.some((u) => Math.hypot(u[0] - c.x, u[1] - c.z) < S.cross.dedupe));
  for (const ring of stopMarks(stops, painted, S.stopBar)) flat(polygonMesh(ring, S.markY, heightAt), S.white);
  for (const c of painted) flat(zebraMesh(c, S.zebra, S.crosswalkY, heightAt), S.white);
  for (const road of roads) {
    const m = roadMarkings(road, roads, painted, S.marks);
    for (const [pieces, col] of [[m.white, S.white], [m.yellow, S.yellow]] as const)
      for (const seg of pieces.flatMap((piece) => offRoad(piece, (x, z) => onFitted(x, z, road) || inLot(x, z, road)))) { const b = bufferPolyline(seg, S.lineWidth, C.maxMitre); if (b) flat(ribbonMesh(b, S.markY, heightAt), col); }
  }
  for (const [ax, az, bx, bz] of stalls) { const b = bufferPolyline([[ax, az], [bx, bz]], CONFIG.parkingLots.line); if (b) flat(ribbonMesh(b, S.markY, heightAt), S.white); }
  const merged: MeshData = { positions: [], indices: [] };
  const mergedColors: number[] = [];
  for (const t of TIERS) {
    const part = d[t]!;
    if (!part.indices.length) continue;
    const lift = t * C.tierLift;
    if (lift) for (let i = 1; i < part.positions.length; i += 3) part.positions[i]! += lift;
    // Area meshes already match the terrain grid. Draping is still needed for raised details.
    const draped = t > 0 && heightAt
      ? drapeOnTerrain(part.positions, part.indices, colorsT[t]!, heightAt, C.drapeMargin)
      : { ...part, colors: colorsT[t]! };
    appendMesh(merged, draped);
    for (const c of draped.colors) mergedColors.push(c);
  }
  return { t: pack(merged, false, mergedColors), pavers: pack(pavers, true), brick: pack(brick, false), aggregate: pack(aggregate, false, undefined, CONFIG.ground.aggregateWalk.tile) };
}

const TIERS = [0, 1, 2, 3, 4] as const;
// Draw layer of each kind, higher wins: ground cover and plazas, roads, footways, steps and curbs, markings.
const TIER_OF: Record<string, number> = { lawn: 0, plaza: 0, road: 1, sidewalk: 2, steps: 3, curb: 3, marks: 4 };

function pack(d: MeshData, promenade: boolean, colors?: number[], size?: number) {
  const uvs = new Float32Array(d.positions.length / 3 * 2);
  const tile = size ?? (colors ? CONFIG.ground.speckleTile : CONFIG.ground.brickWalk.tile);
  for (let i = 0, j = 0; i < d.positions.length; i += 3, j += 2) {
    const x = d.positions[i]! / tile, z = d.positions[i + 2]! / tile;
    if (colors) { uvs[j] = x; uvs[j + 1] = z; }
    else if (promenade) uvs.set(toGrid(CONFIG.ground.promenade.grid, x, z), j);
    else { uvs[j] = (x + z) * Math.SQRT1_2; uvs[j + 1] = (z - x) * Math.SQRT1_2; }
  }
  const normals = new Float32Array(d.positions.length);
  VertexData.ComputeNormals(d.positions, d.indices, normals);
  return { positions: new Float32Array(d.positions), indices: new Uint32Array(d.indices), normals: packNormals(normals), uvs,
    colors: colors && packColors(colors) };
}

export type PathGeometry = ReturnType<typeof pathGeometry>;

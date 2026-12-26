import { downtown, onLawn } from "../../shared/broadway/frame";
import { fromRoad } from "../../shared/broadwayRoad";
import { isDeckWay, openUnder } from "../../shared/roadBridges";
import { worldJson } from "../core/worldJson";
import { isPeabodyBridgeWay, repairPeabodyTerrainChunk } from "./peabodyBridgeLayout";
import { normalOf } from "./proceduralNormals";
import { grassTexture } from "./groundTextures";
import { Color3, Mesh, type Scene, StandardMaterial, VertexData } from "@babylonjs/core";
import { CHUNK_SIZE, TERRAIN_SPACING } from "../../shared/world";
import { chunkName } from "../../shared/coords";
import { CONFIG } from "../core/config";
import type { ChunkLayer } from "./chunkManager";
import { chunkKey } from "./chunkStreamer";
import { CityGround, decodeCity } from "./cityGround";
import { collisionTwin } from "./collisionTwin";
import { gradeToPaths, type GradePath } from "./pathGrading";
import { carveLake, type WaterArea } from "./lake";
import { applyTerrainCuts, cutPaved } from "./terrainCuts";
import { configuredHoles, cutHoles, type TerrainHole } from "./terrainHoles";
import { CELLS, decodeChunk, lawnDirtNoise, lawnTint, TerrainHeights, VERTS } from "./terrainMath";

interface Manifest { chunks: { cx: number; cz: number }[] }

export interface Terrain {
  grids: Map<string, Float32Array>;
  /** The coarse ground round the baked area, or null if its file is missing. */
  city: CityGround | null;
  /** Meters above origin ground, off the baked area the city's. Height grids are all in memory (about 4 MB), only meshes stream. */
  heightAt(x: number, z: number): number;
  meshHeightAt(x: number, z: number): number;
  keepFullDetail(key: string): void;
  /** Keys ("cx,cz") of every baked chunk, the extent of the world. */
  available: ReadonlySet<string>;
  /** Builds a chunk's ground mesh on load and disposes it on unload. */
  layer: ChunkLayer;
}

// Loads every height grid up front (small) so heightAt works everywhere, meshes are built per chunk by the layer. Returns null if the bake is missing, so the caller keeps its placeholder.
export async function loadTerrain(scene: Scene): Promise<Terrain | null> {
  let manifest: Manifest, cityBytes: ArrayBuffer | null;
  const heights = new TerrainHeights();
  try {
    const [m, pack, wide] = await Promise.all([worldJson<Manifest>("terrain.json"), fetch("/world/terrain.bin"), fetch("/world/city.terrain.bin").then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)]); // the pack is made in vite.config.ts
    manifest = m;
    cityBytes = wide;
    if (!pack.ok || !pack.body) throw new Error(`terrain.bin: ${pack.status}`);
    const grids = await new Response(pack.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const bytes = grids.byteLength / manifest.chunks.length;
    manifest.chunks.forEach((c, i) => heights.set(c.cx, c.cz, repairPeabodyTerrainChunk(c.cx, c.cz, decodeChunk(grids.slice(i * bytes, (i + 1) * bytes)))));
  } catch (e) {
    console.warn("terrain missing, run npm run data:terrain", e); // missing data must never blank the screen
    return null;
  }
  openUnder(heights); // before the grading, so the streets below do not climb the filled banks
  let ways: (GradePath & WaterArea)[] = [];
  try {
    ways = await worldJson<typeof ways>("paths.json");
    gradeToPaths(heights, ways, { ...CONFIG.terrain.pathGrade, skip: (id) => isPeabodyBridgeWay(id) || isDeckWay(id) });
  } catch (e) {
    console.warn("paths.json missing, terrain keeps its raw slopes", e);
  }
  applyTerrainCuts(heights); // after the path grading, so sunken courts and ramps win
  carveLake(heights, ways);
  const mat = new StandardMaterial("terrainMat", scene);
  const grass = grassTexture(scene, CONFIG.terrain.color);
  mat.diffuseTexture = grass;
  mat.bumpTexture = normalOf(grass);
  mat.diffuseColor = Color3.White();
  mat.specularColor = Color3.Black();
  const meshes = new Map<string, Mesh>();
  const fullDetail = new Set<string>();
  const holes = configuredHoles();
  function* steps(cx: number, cz: number): Generator<void> {
    const k = chunkKey(cx, cz);
    if (meshes.has(k) || !available.has(k)) return;
    meshes.set(k, yield* buildChunk(scene, heights, cx, cz, mat, holes, fullDetail.has(k)));
  }
  const layer: ChunkLayer = {
    name: "terrain",
    load: (cx, cz) => { for (const _ of steps(cx, cz)); },
    loadSteps: steps,
    unload: (cx, cz) => {
      const k = chunkKey(cx, cz);
      meshes.get(k)?.dispose(); // frees the vertex buffers too
      meshes.delete(k);
    },
  };
  const available = new Set(manifest.chunks.map((c) => chunkKey(c.cx, c.cz)));
  const city = cityBytes && new CityGround(decodeCity(cityBytes), available, (x, z) => heights.heightAt(x, z));
  return { grids: heights.chunks, city, heightAt: (x, z) => { const h = heights.heightAt(x, z); return Number.isNaN(h) ? city?.heightAt(x, z) ?? 0 : h; }, meshHeightAt: (x, z) => heights.meshHeightAt(x, z),
    keepFullDetail: (key) => { fullDetail.add(key); }, available, layer };
}

const CITY_WIDE = 160; // meters to each side of the road
const CITY_FROM = 640; // east of here Broadway runs through downtown lots, west of it through the neighborhood by campus
const CITY_NORTH = 384; // north of here, the edge of the campus ground, West End Avenue runs through lots too
const CITY_EASE = 24; // meters the lawns take to give way to them

function* buildChunk(scene: Scene, heights: TerrainHeights, cx: number, cz: number, mat: StandardMaterial, holes: readonly TerrainHole[], fullDetail: boolean): Generator<void, Mesh> {
  const x0 = cx * CHUNK_SIZE, z0 = cz * CHUNK_SIZE, d = TERRAIN_SPACING;
  const positions = new Float32Array(VERTS * VERTS * 3);
  const normals = new Float32Array(VERTS * VERTS * 3);
  const uvs = new Float32Array(VERTS * VERTS * 2);
  const colors = new Float32Array(VERTS * VERTS * 4);
  for (let iz = 0; iz < VERTS; iz++) for (let ix = 0; ix < VERTS; ix++) {
    if (ix === 0 && iz > 0) yield;
    const x = x0 + ix * d, z = z0 + iz * d, o = (iz * VERTS + ix) * 3, h0 = heights.meshHeightAt(x, z);
    positions.set([x, h0, z], o);
    const vi = iz * VERTS + ix;
    uvs.set([x / CONFIG.ground.grassTile, z / CONFIG.ground.grassTile], vi * 2);
    // Normals from the global sampler so lighting is continuous across chunk seams.
    const nx = heights.heightAt(x - d, z) - heights.heightAt(x + d, z);
    const nz = heights.heightAt(x, z - d) - heights.heightAt(x, z + d);
    const len = Math.hypot(nx, 2 * d, nz);
    const ny = Number.isNaN(len) ? 1 : (2 * d) / len;
    const city = downtown(x) && ny > CONFIG.broadway.pavedSlope && !onLawn(x, z), bed = city && heights.heightAt(x, z) < CONFIG.broadway.waterLine; // no lawns downtown, only the river bank is green
    const lots = !city && (x > CITY_FROM || z > CITY_NORTH) ? (x > CITY_FROM ? 1 : Math.min(1, (z - CITY_NORTH) / CITY_EASE)) * Math.min(1, Math.max(0, (CITY_WIDE - fromRoad(x, z)) / 40)) * Math.min(1, Math.max(0, (ny - 0.82) / 0.1)) : 0; // no lawns between the lots along the two roads either
    const tint = city || cutPaved(x, z) ? (bed ? CONFIG.broadway.bedColor : CONFIG.terrain.pavedColor).map((c, i) => c / CONFIG.terrain.color[i]!) : lawnTint(x, z, ny, lawnDirtNoise(x, z)).map((v, i) => v + ((CONFIG.terrain.pavedColor[i]! / CONFIG.terrain.color[i]!) - v) * lots);
    colors.set([...tint, 1], vi * 4);
    normals.set(Number.isNaN(len) ? [0, 1, 0] : [nx / len, ny, nz / len], o);
  }
  const indices = new Uint32Array(CELLS * CELLS * 6);
  let k = 0;
  for (let iz = 0; iz < CELLS; iz++) for (let ix = 0; ix < CELLS; ix++) {
    const a = iz * VERTS + ix, b = a + 1, c = a + VERTS, e = c + 1;
    indices.set([a, b, c, b, e, c], k); // faces up in Babylon, checked in terrain.test.ts
    k += 6;
  }
  // Far away the ground drops to every other vertex: a quarter of the triangles, same vertices so the seams stay put.
  const STEP = 2, coarse = new Uint32Array(fullDetail ? 0 : (CELLS / STEP) * (CELLS / STEP) * 6);
  k = 0;
  if (!fullDetail) for (let iz = 0; iz < CELLS; iz += STEP) for (let ix = 0; ix < CELLS; ix += STEP) {
    const a = iz * VERTS + ix, b = a + STEP, c = a + STEP * VERTS, e = c + STEP;
    coarse.set([a, b, c, b, e, c], k);
    k += 6;
  }
  // Opt-in holes (CONFIG.terrain.holes) are clipped out of both levels; the clipped pieces share the appended vertices.
  const cut = cutHoles({ positions, normals, uvs, colors }, fullDetail ? [indices] : [indices, coarse], holes);
  const mesh = new Mesh(chunkName({ cx, cz }) + "_terrain", scene);
  const vd = new VertexData();
  vd.positions = cut.mesh.positions; vd.normals = cut.mesh.normals; vd.indices = cut.lists[0]!; vd.uvs = cut.mesh.uvs; vd.colors = cut.mesh.colors;
  vd.applyToMesh(mesh);
  mesh.material = mat;
  const twin = collisionTwin(mesh, cx, cz, chunkName({ cx, cz }) + "_pick_terrain"); // the name keeps the "_terrain" ending that marks ground
  twin.freezeWorldMatrix();
  mesh.freezeWorldMatrix();
  mesh.onDisposeObservable.addOnce(() => twin.dispose());
  if (fullDetail) return mesh;
  const far = new Mesh(chunkName({ cx, cz }) + "_lod_terrain", scene), fv = new VertexData();
  fv.positions = cut.mesh.positions; fv.normals = cut.mesh.normals; fv.indices = cut.lists[1]!; fv.uvs = cut.mesh.uvs; fv.colors = cut.mesh.colors;
  fv.applyToMesh(far);
  far.material = mat;
  far.isPickable = false;
  far.freezeWorldMatrix();
  mesh.addLODLevel(CONFIG.terrain.lodFarM, far);
  mesh.onDisposeObservable.addOnce(() => far.dispose());
  return mesh;
}

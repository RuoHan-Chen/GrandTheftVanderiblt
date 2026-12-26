// The open city round campus and Lower Broadway: simple solid buildings, streets and trees out to a ring of hills. Near the player it is
// built chunk by chunk (cityTiles.ts, near). Everything farther is drawn from regions of CONFIG.skyline.region chunks a side, so what
// is behind the camera costs nothing, and each chunk in them shows less the farther off it is.
import { Color3, Mesh, RawTexture, type Scene, StandardMaterial, Texture, VertexData } from "@babylonjs/core";
import { chunkOf } from "../../shared/coords";
import { CITY_CHUNKS } from "../../shared/world";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { worldJson } from "../core/worldJson";
import type { Colliders } from "../props/colliders";
import type { MapContextJson } from "../ui/mapContextTypes";
import type { ChunkLayer } from "./chunkManager";
import { chunkKey } from "./chunkStreamer";
import { CityTiles, Geometry, type CityInput, type SkylineJson } from "./cityTiles";
import { collisionTwin, indexCollisionTwin } from "./collisionTwin";
import { applyPacked } from "./packedMesh";
import { packColors, packNormals } from "./packedVertices";
import type { Terrain } from "./terrain";

const K = CONFIG.skyline;
type Level = 0 | 1 | 2;

/** The level a chunk this many chunks away is drawn at. */
export const levelAt = (chunks: number): Level => K.levels.findIndex((l) => chunks <= l.to) as Level;

/** One wall panel of K.windows.bays windows a side, white so the wall's own color shows, dark where the glass is. */
function windowTexture(scene: Scene): RawTexture {
  const { bays, px } = K.windows, n = bays * px, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x % px) / px, v = (y % px) / px, glass = u > 0.27 && u < 0.73 && v > 0.25 && v < 0.78, o = (y * n + x) * 4;
    data.set(glass ? [70, 82, 98, 255] : [255, 255, 255, 255], o);
  }
  const t = RawTexture.CreateRGBATexture(data, n, n, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 4;
  return t;
}

/** The ring of hills at the end of the ground. */
export function hills(to: Geometry): void {
  const N = 180, R = K.reachM * 0.99; // a little inside the ground's edge
  const at = (i: number, out: number, high: number): [number, number, number] => {
    const a = ((i % N) / N) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), r = R / Math.max(Math.abs(s), Math.abs(c)) + out, wave = 0.55 + 0.25 * Math.sin(a * 5 + 1.3) + 0.2 * Math.sin(a * 13 + 4); // round a square
    return [s * r, high * wave - K.skirtM * 4, c * r];
  };
  for (let i = 0; i < N; i++) for (const [o0, h0, o1, h1] of [[0, 0, 300, K.hillM], [300, K.hillM, 600, 0]] as const) {
    const n = [0, 0.8, 0] as const, [a, b, c, d] = [at(i, o0, h0), at(i + 1, o0, h0), at(i + 1, o1, h1), at(i, o1, h1)].map((p) => to.vertex(p, n, K.hill)) as [number, number, number, number];
    to.triangle(a, b, c); to.triangle(a, c, d);
  }
}

export interface City extends ChunkLayer, System {
  /** Is (x, z) inside one of the city's simple buildings? */
  insideBlock(x: number, z: number): boolean;
  /** The lane of the closest city street within range. */
  streetNear: CityTiles["streetNear"];
}

/** Loads the map data and builds the far city. The terrain must already be loaded: its grass material and heights are shared. */
export async function loadSkyline(scene: Scene, terrain: Terrain, colliders: Colliders, player: () => { x: number; z: number }, hide: () => boolean): Promise<City> {
  const [context, skyline, buildings] = await Promise.all([worldJson<MapContextJson>("map-context.json"), worldJson<SkylineJson>("skyline.json"), worldJson<CityInput["buildings"]>("buildings.json")]);
  if (!terrain.city) throw new Error("no city ground");
  const tiles = new CityTiles({ context, skyline, buildings, baked: terrain.available, ground: terrain.city });
  for (const t of tiles.trunks()) colliders.add(t);

  const grassMat = scene.getMaterialByName("terrainMat")!, cityMat = new StandardMaterial("city", scene);
  cityMat.specularColor = Color3.Black(); cityMat.backFaceCulling = false; cityMat.diffuseTexture = windowTexture(scene);
  const make = (name: string, g: Geometry, mat: StandardMaterial | typeof grassMat): Mesh => {
    const mesh = new Mesh(name, scene);
    applyPacked(mesh, { positions: new Float32Array(g.positions), normals: packNormals(g.normals), colors: packColors(g.colors), uvs: new Float32Array(g.uvs), indices: new Uint32Array(g.indices) });
    mesh.material = mat; mesh.isPickable = false;
    mesh.freezeWorldMatrix();
    return mesh;
  };

  // Far away: every chunk at every level lies in its region's one mesh, and the index buffer says which are drawn.
  interface Region { chunks: { key: string; cx: number; cz: number; lists: Uint32Array[] }[]; mesh: Mesh; empty: boolean; levels: string }
  const regions: Region[] = [], of = new Map<string, Region>();
  const loaded = new Set<string>(), n = K.region;
  for (let rx = -CITY_CHUNKS; rx < CITY_CHUNKS; rx += n) for (let rz = -CITY_CHUNKS; rz < CITY_CHUNKS; rz += n) {
    const geo = new Geometry(), chunks: Region["chunks"] = [];
    for (let cx = rx; cx < rx + n; cx++) for (let cz = rz; cz < rz + n; cz++) {
      const lists = ([0, 1, 2] as const).map((level) => { const from = geo.indices.length; tiles.far(geo, cx, cz, level); return Uint32Array.from(geo.indices.slice(from)); });
      chunks.push({ key: chunkKey(cx, cz), cx, cz, lists });
    }
    const region: Region = { chunks, mesh: make(`cityFar_${rx}_${rz}`, geo, cityMat), empty: false, levels: "" };
    for (const c of chunks) of.set(c.key, region);
    regions.push(region);
    if (regions.length % 4 === 0) await new Promise((r) => setTimeout(r)); // let the loading screen move
  }
  const ring = new Geometry();
  hills(ring);
  const edge = make("cityHills", ring, cityMat);

  const near = new Map<string, Mesh[]>(), dirty = new Set<Region>();
  /** The levels a region should be drawn at from where the player is, a digit for each chunk, "-" for one that is loaded. */
  const wanted = (r: Region, at: { cx: number; cz: number }): string => r.chunks.map((c) => (loaded.has(c.key) ? "-" : levelAt(Math.max(Math.abs(c.cx - at.cx), Math.abs(c.cz - at.cz))))).join("");
  const index = (r: Region, levels: string): void => {
    r.levels = levels;
    const lists = r.chunks.flatMap((c, i) => (levels[i] === "-" ? [] : [c.lists[Number(levels[i])]!])), out = new Uint32Array(lists.reduce((a, l) => a + l.length, 0));
    let o = 0;
    for (const l of lists) { out.set(l, o); o += l.length; }
    r.empty = !out.length;
    r.mesh.setEnabled(!hidden && !r.empty);
    if (!r.empty) r.mesh.setIndices(out);
  };
  const shown = (on: boolean): void => { scene.metadata = { ...(scene.metadata as object | null), skyline: on }; }; // Lighting moves the haze out to match
  let hidden = false, turn = 0;
  shown(true);
  const start = chunkOf(player());
  for (const r of regions) index(r, wanted(r, start));

  function* steps(cx: number, cz: number): Generator<void> {
    const key = chunkKey(cx, cz), made: Mesh[] = [];
    loaded.add(key); dirty.add(of.get(key)!);
    if (near.has(key)) return;
    near.set(key, made);
    const ground = yield* tiles.ground(cx, cz);
    yield;
    if (ground) {
      const mesh = make(`city_${cx}_${cz}_terrain`, ground, grassMat); // the names end like the real ground's, which marks it as ground
      made.push(mesh, collisionTwin(mesh, cx, cz, `city_${cx}_${cz}_pick_terrain`));
    }
    yield;
    const { solid, walls } = yield* tiles.near(cx, cz);
    yield;
    if (solid.indices.length) made.push(make(`city_${cx}_${cz}`, solid, cityMat));
    if (walls) { // only the buildings stop you: streets and crowns are in the same mesh
      const stop = new Mesh(`city_${cx}_${cz}_pick`, scene), v = new VertexData();
      v.positions = solid.positions; v.indices = solid.indices.slice(0, walls);
      v.applyToMesh(stop);
      stop.isVisible = false; stop.layerMask = 0;
      stop.metadata = { collidableChunk: { cx, cz, prepare: () => indexCollisionTwin(stop) } };
      made.push(stop);
    }
    for (const m of made) m.freezeWorldMatrix();
  }

  return {
    name: "city",
    anywhere: true,
    insideBlock: (x, z) => tiles.insideBlock(x, z),
    streetNear: (x, z, range) => tiles.streetNear(x, z, range),
    load: (cx, cz) => { for (const _ of steps(cx, cz)); },
    loadSteps: steps,
    unload: (cx, cz) => {
      const key = chunkKey(cx, cz);
      loaded.delete(key); dirty.add(of.get(key)!);
      for (const m of near.get(key) ?? []) m.dispose();
      near.delete(key);
    },
    update: () => {
      const at = chunkOf(player());
      for (const r of dirty) index(r, wanted(r, at));
      dirty.clear();
      const r = regions[turn++ % regions.length]!, levels = wanted(r, at); // the rest take turns, one a frame
      if (levels !== r.levels) index(r, levels);
      if (hide() !== hidden) {
        hidden = hide(); shown(!hidden);
        edge.setEnabled(!hidden);
        for (const q of regions) q.mesh.setEnabled(!hidden && !q.empty);
      }
    },
  };
}

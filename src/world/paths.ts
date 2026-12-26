import { taperRoads } from "../props/roadTaper";
import { loadParking } from "./parkingData";
import { isHyper, tagSurface } from "./hyperMaterial";
import { normalOf } from "./proceduralNormals";
import { COMMONS_FITTED } from "../../shared/commonsWalks";
import { COURT_WALKS, COURT_BENCHES } from "../../shared/warrenCourtFit";
import { dropCpuCopy, isLite } from "../core/gpuMemory";
import { watchdog } from "../core/watchdog";
import { worldJson } from "../core/worldJson";
import { pathGeometry, type Item, type PathGeometry } from "./pathGeometry";
import type { SpecJson } from "./buildings";
import { inGreekRow } from "../props/greekRow";
import type { Terrain } from "./terrain";
import { fittedPaving, isStreet } from "./fittedPaving";
import { NO_WALKS, outlines, strips, type Walks } from "./walkShapes";
import { indexSurfaces, surfaceClearance } from "./surfaceLayout";
import { roadTest } from "../props/roadSurface";
import { isDeckWay } from "../../shared/roadBridges";
import { isPeabodyBridgeWay } from "./peabodyBridgeLayout";
import { aggregateTexture, brickWalkTexture, speckleTexture } from "./groundTextures";
import { isRemovedGroundArea, parkGround, type GroundArea } from "./groundCover";
import { applyPacked } from "./packedMesh";
import { Color3, Mesh, type Scene, StandardMaterial } from "@babylonjs/core";
import { CARMICHAEL_PROMENADE_END, CARMICHAEL_PROMENADE_SIDEWALK } from "../../shared/carmichaelFit";
import { KISSAM_GRID } from "../../shared/kissamFrontFit";
import { CHUNK_SIZE } from "../../shared/world";
import { chunkOf } from "../../shared/coords";
import type { RoadsJson } from "../../shared/roads";
import { paintOf, stopBars } from "../props/signalLayout";
import type { RoadRef, StopMark } from "./pathsStyle";
import { gridPoint } from "../../shared/grid";
import { LIBRARY_WALK } from "../../shared/libraryPlaza";
import { CONFIG } from "../core/config";
import type { ChunkLayer } from "./chunkManager";
import { chunkKey } from "./chunkStreamer";
import { clipPolylineToChunks, densify, type Pt } from "./pathsGeometry";

export interface PathJson extends RoadRef { id: string; kind: string; holes?: Pt[][]; area?: true; brick?: true; pavers?: true; aggregate?: true }
type HeightAt = (x: number, z: number) => number;
const garland = (u: number, w: number): Pt => gridPoint(6.6, u, w);

const C = CONFIG.paths;
const S = CONFIG.pathStyle;


export function fittedTerracePaths(path: PathJson): PathJson[] {
  if (path.points.length < 2) return [path];
  if (COMMONS_FITTED.has(path.id)) return []; // stairs and the ramp have their own surfaces
  const at = (u: number, w: number): Pt => gridPoint(59, u, w);
  if (path.id === "way/766471510" && path.kind === "sidewalk" && path.points.length === 4) {
    // On Alumni Lawn this footway connects through the raised terrace's two side stairs.
    const [north, bend, , south] = path.points;
    return [
      { ...path, id: path.id + "#north", points: [north!, bend!, at(-68.9, -18.2), at(-66.85, -13.45)] },
      { ...path, id: path.id + "#south", points: [at(-69.1, 10), at(-70, 15), south!] },
    ];
  }
  if (path.id === "way/766471505" && path.kind === "sidewalk" && path.points.length === 3) {
    return [{ ...path, points: [at(-72.8, -1.4), ...path.points.slice(1)] }];
  }
  // Rand’s fitted service court supplies the surface for its short loading spur.
  if (path.id === "way/1120485797" && path.kind === "road") return [];
  const kissam = (u: number, w: number): Pt => gridPoint(KISSAM_GRID, u, w);
  const walk = COURT_WALKS[path.id];
  if (walk && path.kind === "sidewalk") {
    const fitted = (id: string): PathJson => ({ ...path, id, points: COURT_WALKS[id]!.map(([u,w])=>kissam(u,w)) });
    if (path.id !== "way/1050096517") return [fitted(path.id)];
    // The two short pulls off the walk in each pair are poured to match the path.
    const pads = COURT_BENCHES.map(([grid,u,w,facing],i): PathJson => {
      const [cx,cz] = gridPoint(grid,u,w);
      const points = [[-1.11,-0.51],[1.11,-0.51],[1.11,0.95],[-1.11,0.95]].map(([right,front]): Pt => {
        const [dx,dz]=gridPoint(facing,front!,right!);
        return [cx+dx,cz+dz];
      });
      return {id:"court/pad"+i,kind:"sidewalk",width:0,area:true,points};
    });
    return [fitted(path.id),fitted("court/moore"),...pads];
  }
  switch (path.id) {
    // The bookstore lot and arcade (shared/fitBookstore.ts) are paved by the fit: the mapped drive keeps its two ends, the arcade walk
    // goes, and the crossing to 25th Avenue starts at the seat walls.
    case "way/711603879":
      return path.points.length === 11
        ? [{ ...path, points: path.points.slice(0, 2) }, { ...path, id: path.id + "#25th", points: [gridPoint(58.7, -514, -104), path.points[10]!] }] : [path];
    case "way/711603880": // the lane behind the shop is part of its paved rear lot
      return path.points.length === 4 ? [{ ...path, points: path.points.slice(1) }] : [path];
    case "way/722828048":
      return [{ ...path, points: [gridPoint(58.7, -653.6, -111), path.points[path.points.length - 1]!] }];
    case "way/722828049":
    case "way/722828045":
    case "way/1417142486":
      return [];
    case "way/722828046":
      return [{ ...path, points: [gridPoint(58.7, -511.8, -104.8), path.points[path.points.length - 1]!] }];
    // Pi Beta Phi's raised terrace replaces the bend and front spur. End the east walk at its steps.
    case "way/1053160448":
      return path.kind === "sidewalk" && path.points.length === 11
        ? [{ ...path, points: [...path.points.slice(0, 3), gridPoint(59.3, -372.69, -18.95), gridPoint(59.3, -372.76, -16.49), gridPoint(59.3, -373.42, -16.49)] }] : [path];
    // ZBT-001 and IMG_6112 show a continuous stone wall. The west stairs connect to the crosswalk.
    case "way/1053160451":
      return path.kind === "sidewalk" && path.points.length === 3 ? [] : [path];
    // The elevated MRB gallery supplies the remaining paved surface through the building.
    case "way/203006128":
      return path.kind === "sidewalk" && path.points.length === 9
        ? [{ ...path, points: path.points.slice(0, 6) }] : [path];
    // The center spur is paved by Cole's brick forecourt. Its two diagonal walks meet the side edges.
    case "way/1053160433":
      return path.kind === "sidewalk" ? [] : [path];
    case "way/1053160431":
    case "way/1053160432": {
      if (path.kind !== "sidewalk" || path.points.length !== 2) return [path];
      const edge = path.id === "way/1053160431" ? gridPoint(58.4, -205.95, 92.75) : gridPoint(58.4, -206.8, 87.95);
      return [{ ...path, points: [path.points[0]!, edge] }];
    }
    // End the mapped Kissam walk strokes at the fitted paving so they do not cut across the stairs or beds.
    case "way/351759892":
      return [
        { ...path, id: path.id + "#campus", points: path.points.slice(0, 2) },
        { ...path, id: path.id + "#moore", points: path.points.slice(6) },
      ];
    case "way/351759893":
      return [{ ...path, points: path.points.slice(3) }];
    case "way/1050096512":
      return [];
    case "way/1050096514":
      return [{ ...path, points: [...path.points.slice(0, 7), kissam(108.26, -44.64)] }];
    // Garland Hall's rock garden walk (shared/garlandGarden/hardscape.ts) replaces the mapped stroke from the south sidewalk to the
    // junction north of the plaza. What is left joins the walk's north end, with a spur to the plaza.
    case "way/259997583":
      return path.points.length === 7
        ? [{ ...path, points: [...path.points.slice(0, 2), garland(-129.8, 143.2), garland(-134.2, 152.4)] },
          { ...path, id: path.id + "#plaza", points: [garland(-129.8, 143.2), garland(-137.4, 143.6)] }]
        : [path];
    // The walk between the "Condition of Man" bed and Benson's lawn, which the map leaves out.
    case "way/259811256":
      return [path, { ...path, id: path.id + "#statue", width: CONFIG.conditionOfMan.walk.width, points: CONFIG.conditionOfMan.walk.points.map(([u, w]) => gridPoint(CONFIG.conditionOfMan.grid, u, w)) }];
    // The path north of the Divinity School meets the walk south of its mapped line, along the triangle bed.
    case "way/259997586":
      return path.points.length > 4
        ? [{ ...path, id: path.id + "#garland", width: 2.8, points: [[-135.4, 154], [-136.9, 158], [-138, 163.7], [-138.1, 170], [-136.8, 177], [-133.4, 186]].map(([u, w]) => garland(u!, w!)) },
          { ...path, points: [garland(-133.4, 186), ...path.points.slice(3)] }]
        : [path];
    // Library Lawn's walks are brown pebble aggregate (photos from the walk, 2026-12; widths and edges off the overhead). The straight
    // one past the round plaza to Benton Chapel is an outline of its own: it narrows from the plaza to the chapel forecourt.
    case "way/259811254":
      return path.points.length > 4
        ? [{ ...path, id: path.id + "#walk", width: 0, area: true, aggregate: true, points: LIBRARY_WALK.map(([u, w]) => gridPoint(5.4, u, w)) },
          { ...path, points: path.points.slice(3) }]
        : [path];
    case "way/766472013":
    case "way/722827980":
      return path.kind === "sidewalk" ? [{ ...path, aggregate: true, width: CONFIG.ground.aggregateWalk.width }] : [path];
    case "way/285022972":
      return [{ ...path, points: [garland(-137, 164.4), ...path.points] }];
    // The walk's curve past Garland's north-east corner replaces these two short strokes through the triangle bed.
    case "way/259997619":
    case "way/285022968":
      return [];
    // End the other fitted approaches at their aprons.
    case "way/1120485749":
      // Carmichael's fitted site supplies the paved greenway up to West End.
      if (path.points.length !== 4) return [path];
      // The two grids meet at an angle. Carry the lower brick surface
      // under the stone threshold far enough to cover both corners.
      return [{ ...path, points: [path.points[0]!, CARMICHAEL_PROMENADE_END] }];
    case "way/1456064658":
      // The continuous entrance paving spans the center of the sidewalk junction.
      return path.kind === "sidewalk" && path.points.length === 3
        ? [{ ...path, points: [path.points[0]!, CARMICHAEL_PROMENADE_SIDEWALK] }] : [path];
    case "way/711248725":
      return path.points.length === 8 ? [{ ...path, points: [...path.points.slice(0, 6), at(-30.64, -11.28)] }] : [path];
    case "way/722827989":
      return [{ ...path, points: [path.points[0]!, at(-31.08, 14.64)] }];
    case "way/722827990":
      return path.points.length === 6 ? [{ ...path, points: [...path.points.slice(0, 5), at(-36.04, -18.11)] }] : [path];
    case "way/722827991":
      return [{ ...path, points: [at(-43.60, 23.68), path.points.at(-1)!] }];
    // Brick paths wrap the Mayfield lawn and connect the lodge approaches.
    case "way/544413663":
    case "way/544413668":
      return path.kind === "sidewalk" ? [{ ...path, brick: true, width: CONFIG.ground.brickWalk.courtWidth }] : [path];
    case "way/544413664":
    case "way/544413669":
    case "way/544413670":
    case "way/544413671":
    case "way/544413672":
    case "way/544413673":
    case "way/544413674":
      return path.kind === "sidewalk" ? [{ ...path, brick: true }] : [path];
    case "way/544413695":
      // Morgan's fitted ramp supplies the last section of this sidewalk.
      return path.kind === "sidewalk" && path.points.length === 5
        ? [{ ...path, points: [...path.points.slice(0, 3), gridPoint(7.34, -851.45, -223.28)] }] : [path];
    // The Recreation Center's fitted fields (shared/fitRecFields.ts) replace these pitches' plaza fill: track infield, practice
    // fields, soccer field, the two fields south of the street, and the old Purdy Field (now the east lawn and plant yard).
    case "way/647890100":
    case "way/544597211":
    case "way/544658955":
    case "way/544658954":
    case "way/544658952":
    case "way/544658953":
    case "way/544597214":
      return [];
    // The walk to the McGugin Center ran on through its glass front. It stops at the paving by the door.
    case "way/724179524":
      return [{ ...path, points: [[-522.0, -612.6], ...path.points.slice(1)] }];
    // Hawkins Field's painted turf, clay and track (shared/fitHawkinsField.ts) replace the diamond's plaza fill.
    case "way/133565762":
    case "way/1291882248":
    // The service lane behind the old right field bleachers is under the new building and walk.
    case "way/1119505700":
    // The rebuilt outdoor tennis courts (shared/fitTennis.ts) replace the ten old courts.
    case "way/1011040836":
    case "way/1011040837":
    case "way/1011040838":
    case "way/1011040839":
    case "way/1011040840":
    case "way/1011040841":
    case "way/1011040842":
    case "way/1011040843":
    case "way/1011040844":
    case "way/1011040845":
      return [];
    // FirstBank Stadium's fitted turf deck replaces the overlapping Dudley Field plaza and lawn layers.
    case "way/185562957":
    case "way/1119505699":
      return [];
    default:
      return [path];
  }
}

/** The chunks a ring reaches into. */
function chunksUnder(ring: readonly Pt[]): string[] {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), a = chunkOf({ x: Math.min(...xs), z: Math.min(...zs) }), b = chunkOf({ x: Math.max(...xs), z: Math.max(...zs) }), out: string[] = [];
  for (let cx = a.cx; cx <= b.cx; cx++) for (let cz = a.cz; cz <= b.cz; cz++) out.push(chunkKey(cx, cz));
  return out;
}

// Clips every way into per-chunk items once at load (about 1500 ways, cheap).
function indexByChunk(data: PathJson[]): Map<string, Item[]> {
  const map = new Map<string, Item[]>();
  const put = (cx: number, cz: number, it: Item) => { const k = chunkKey(cx, cz); (map.get(k) ?? map.set(k, []).get(k)!).push(it); };
  for (const p of data) {
    if (!p.area && p.kind !== "lawn" && p.kind !== "plaza") for (const s of clipPolylineToChunks(p.points, CHUNK_SIZE)) {
      const { lanes, center, major, plain, tapers, freeway } = p;
      put(s.cx, s.cz, { kind: p.kind, width: p.width, points: s.points, ...(lanes && { lanes }), ...(center && { center }), ...(major && { major }), ...(plain && { plain }), ...(tapers && { tapers }), ...(freeway && { freeway }), ...(isStreet(p) && { street: true as const }) });
    }
  }
  return map;
}

export async function loadPathChunks(scene: Scene, terrain?: Terrain, sharedSpecs?: Promise<Map<string, SpecJson>>):
  Promise<(ChunkLayer & { grassClearance: HeightAt }) | null> {
  let fitted: PathJson[];
  const walks = await worldJson<Walks>("walks.json").catch(() => NO_WALKS); // without it every walk is a plain strip
  const parking = await loadParking(); // without it a lot is bare asphalt
  const lotRings = new Map<string, Pt[][]>(), stalls = new Map<string, [number, number, number, number][]>();
  let byChunk: Map<string, Item[]>;
  let roads: PathJson[];
  const stops = new Map<string, StopMark[]>(), unpainted = new Map<string, [number, number][]>();
  try {
    const [raw, info] = await Promise.all([worldJson<PathJson[]>("paths.json"), worldJson<RoadsJson>("roads.json").catch(() => null)]); // without it the width decides the lines
    const paths = taperRoads(info ? raw.map((p) => p.kind === "road" && !p.area && /^(road\/)?way\//.test(p.id) ? { ...p, ...paintOf(info.ways[p.id]) } : p) : raw);
    const put = <T>(map: Map<string, T[]>, x: number, z: number, v: T): void => { const { cx, cz } = chunkOf({ x, z }), k = chunkKey(cx, cz); map.set(k, [...map.get(k) ?? [], v]); };
    for (const s of info ? stopBars(info.junctions) : []) put(stops, s.x, s.z, s);
    for (const lot of parking) {
      for (const k of chunksUnder(lot.ring)) lotRings.set(k, [...lotRings.get(k) ?? [], lot.ring]);
      for (const l of lot.lines) put(stalls, (l[0] + l[2]) / 2, (l[1] + l[3]) / 2, l);
    }
    for (const u of info?.unpainted ?? []) put(unpainted, u[0], u[1], u);
    // The bridges supply their own elevated decks and do not create a street-level crosswalk.
    const wet = isHyper(scene); // water.ts draws real water there, over the bare banks
    const visible = terrain ? paths.filter(path => !isPeabodyBridgeWay(path.id) && !isDeckWay(path.id) && !(wet && path.kind === "water")) : paths;
    fitted = visible.flatMap(fittedTerracePaths);
    const lines = fitted.map((p) => terrain && !p.area ? { ...p, points: densify(p.points, C.maxSegment) } : p);
    roads = fitted.filter(q => q.kind === "road" && !q.area);
    byChunk = indexByChunk(lines);
  } catch (e) {
    console.warn("paths.json missing, run npx tsx tools/build/paths.ts", e); // missing data must never blank the screen
    return null;
  }
  const beds: GroundArea[] = [];
  try {
    for (const a of await worldJson<GroundArea[]>("ground.json")) {
      if (!a.rings[0] || isRemovedGroundArea(a.rings[0], CONFIG.ground.cover.removed)) continue;
      beds.push(a);
    }
    beds.push(...parkGround());
  } catch (e) {
    console.warn("ground.json missing, run npm run build:ground", e);
  }
  const grassReach = CONFIG.grass.pavingSearchRadius;
  // Keep routing and crosswalk detection on the original centerlines.
  const surfaces = strips(fitted, walks).map(p => p.kind === "sidewalk" && !p.pavers && !p.brick && !p.aggregate &&
    (p.id in COURT_WALKS || p.id.startsWith("park/promenade") || p.id.startsWith("court/pad") || p.id === "way/764482822" || p.points.some(([x,z]) => inGreekRow(x,z)))
    ? { ...p, kind: "concrete" } : p);
  surfaces.push(...outlines(walks));
  if (sharedSpecs) surfaces.push(...fittedPaving((await sharedSpecs).values()));
  const ground = indexSurfaces(surfaces, beds, grassReach);
  // Distant terrain in these chunks must use the same triangles as the pavement.
  for (const key of ground.keys()) terrain?.keepFullDetail(key);
  const grassClearance = surfaceClearance(ground, grassReach);
  const pathMaterial = (name: string, texture: ReturnType<typeof speckleTexture>): StandardMaterial => {
    const material = new StandardMaterial(name, scene);
    material.diffuseTexture = texture;
    material.bumpTexture = normalOf(texture);
    material.diffuseColor = Color3.White();
    material.specularColor = Color3.Black();
    // Polygon offset keeps thin pavement layers visible over the terrain at distance.
    material.zOffset = -1;
    material.zOffsetUnits = -C.zOffsetUnits;
    material.backFaceCulling = false;
    return material;
  };
  const pathMat = pathMaterial("paths", speckleTexture(scene));
  const paverMat = pathMaterial("promenadePaths", brickWalkTexture(scene, true));
  const brickMat = pathMaterial("brickPaths", brickWalkTexture(scene));
  const aggregateMat = pathMaterial("aggregatePaths", aggregateTexture(scene));
  const meshes = new Map<string, Mesh[]>();
  const job = (cx: number, cz: number) => {
    const k = chunkKey(cx, cz);
    return { items: byChunk.get(k) ?? [], ground: ground.get(k) ?? [], stops: stops.get(k) ?? [], unpainted: unpainted.get(k) ?? [], parking: lotRings.get(k) ?? [], stalls: stalls.get(k) ?? [], cx, cz };
  };
  let onRoad: ReturnType<typeof roadTest> | undefined;
  let worker: Worker | undefined, broken = !terrain || typeof Worker === "undefined", idle: ReturnType<typeof setTimeout> | undefined;
  const completed = new Map<string, PathGeometry>(), waiting = new Map<string, () => void>();
  const stop = () => {
    dog.stop();
    worker?.terminate();
    worker = undefined;
    for (const finish of waiting.values()) finish();
    waiting.clear();
  };
  const giveUp = () => {
    console.warn("Path worker unavailable, building paths locally");
    broken = true;
    stop();
  };
  const dog = watchdog(CONFIG.streaming.workerSilentMs, giveUp); // phones can kill a worker without a word
  const start = () => {
    if (worker || broken) return;
    try {
      worker = new Worker(new URL("./pathWorker.ts", import.meta.url), { type: "module" });
      worker.onerror = worker.onmessageerror = giveUp;
      worker.onmessage = ({ data }: MessageEvent<{ cx: number; cz: number; geometry: PathGeometry }>) => {
        const k = chunkKey(data.cx, data.cz), finish = waiting.get(k);
        if (waiting.size > (finish ? 1 : 0)) dog.feed();
        else dog.stop();
        if (!finish) return;
        completed.set(k, data.geometry);
        waiting.delete(k);
        finish();
        clearTimeout(idle);
        if (!waiting.size) idle = setTimeout(stop, isLite(scene) ? CONFIG.lite.workerIdleMs : CONFIG.streaming.workerIdleMs); // it holds 80 MB, and starts again in no time
      };
      worker.postMessage({ grids: terrain!.grids, roads });
    } catch { giveUp(); }
  };
  scene.onDisposeObservable.addOnce(() => { broken = true; clearTimeout(idle); stop(); });
  start();
  function* steps(cx: number, cz: number): Generator<void> {
    const k = chunkKey(cx, cz);
    const data = completed.get(k);
    completed.delete(k);
    if (meshes.has(k) || (!byChunk.has(k) && !ground.has(k))) return;
    const geometry = data ?? pathGeometry(job(cx, cz), onRoad ??= roadTest(roads, S.cross.minRoad), terrain);
    const made: Mesh[] = [];
    meshes.set(k, made);
    for (const [kind, mat] of [["t", pathMat], ["pavers", paverMat], ["brick", brickMat], ["aggregate", aggregateMat]] as const) {
      const buffers = geometry[kind];
      if (!buffers.indices.length) continue;
      const mesh = new Mesh(`paths_${cx}_${cz}_${kind}`, scene);
      made.push(mesh);
      applyPacked(mesh, buffers);
      if (kind === "t") tagSurface(mesh, buffers.colors);
      dropCpuCopy(mesh);
      mesh.material = mat;
      mesh.checkCollisions = false;
      mesh.freezeWorldMatrix();
      mesh.isPickable = false;
      yield;
    }
  }
  return {
    name: "paths",
    grassClearance,
    prepare(cx, cz) {
      const k = chunkKey(cx, cz);
      if (!byChunk.has(k) && !ground.has(k)) return;
      start();
      const active = worker;
      if (!active) return;
      clearTimeout(idle);
      return new Promise<void>(resolve => {
        waiting.set(k, resolve);
        dog.feed();
        try { active.postMessage(job(cx, cz)); } catch { giveUp(); }
      });
    },
    load: (cx, cz) => { for (const _ of steps(cx, cz)); },
    loadSteps: steps,
    unload: (cx, cz) => {
      const k = chunkKey(cx, cz);
      waiting.get(k)?.();
      waiting.delete(k); // left before it was built: drop the geometry when it arrives
      completed.delete(k);
      meshes.get(k)?.forEach((m) => m.dispose());
      meshes.delete(k);
    },
  };
}

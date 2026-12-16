import { BETA } from "../../shared/offcampus/beta-theta-pi";
import { KD, KD_PLANTERS } from "../../shared/offcampus/kappa-delta";
import { TRI_DELTA } from "../../shared/offcampus/tri-delta";
import { PHI_PSI } from "../../shared/offcampus/phi-psi";
import { distanceToPeabodyBridge } from "./peabodyBridgeLayout";
import type { Colliders } from "../props/colliders";
import { CAMPUS_FITS_COMMONS } from "../../shared/campusFitsCommons";
import { WYATT_CENTER } from "../../shared/wyattCenterFit";
import { COMMONS_CENTER } from "../../shared/commonsCenterFit";
import { CAMPUS_FITS_CORE } from "../../shared/campusFitsCore";
import { CARMICHAEL, CARMICHAEL_SHRUBS } from "../../shared/carmichaelFit";
import { gridPoint, toGrid } from "../../shared/grid";
import { BEN_SCHULMAN_CENTER_FOR_JEWISH_LIFE } from "../../shared/fitBenSchulmanCenterForJewishLife";
import { MEDICAL_CENTER_NORTH } from "../../shared/fitMedicalCenterNorth";
import { ZERFOSS_HEALTH_CENTER } from "../../shared/fitZerfossHealthCenter";
import { KISSAM_BIKE_RACKS, inKissamFront } from "../../shared/kissamFrontFit";
import { inPlayZone } from "../../shared/playZone";
import { ZEPPOS } from "../../shared/zepposFit";
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3, VertexBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet } from "../props/instanceSet";
import { massingKeepOuts } from "../props/massingKeepOut";
import { makeGroundTest, placeStreetProps, rand01, type PropPoint } from "../props/streetProps";
import { pointInRing } from "./buildingParts";
import { buildingBase } from "./buildingBase";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import { fittedTerracePaths, type PathJson } from "./paths";
import { bedPlants, type GroundArea } from "./groundCover";
import { createFoliageMaterial } from "./foliageMaterial";
import { LEAF, shrubLevels } from "./trees";
import { inTreeClearing } from "../props/treeClearings";
import { roadTest } from "../props/roadSurface";

const S = CONFIG.streetProps;
// Fits whose shrubs are planted here, so they use the same leaf bundles as every other bush.
const SHRUB_FITS = [BETA.massing, KD.massing, TRI_DELTA.massing, PHI_PSI.massing, CAMPUS_FITS_CORE["way/1465205768"]!, CAMPUS_FITS_CORE["way/1465205624"]!, BEN_SCHULMAN_CENTER_FOR_JEWISH_LIFE, ZERFOSS_HEALTH_CENTER, MEDICAL_CENTER_NORTH];
type HeightAt = (x: number, z: number) => number;
type Rgb = readonly [number, number, number];

function paint(m: Mesh, [r, g, b]: Rgb): Mesh {
  const c: number[] = [];
  for (let i = 0; i < m.getTotalVertices(); i++) c.push(r, g, b, 1);
  m.setVerticesData(VertexBuffer.ColorKind, c);
  return m;
}

function merged(name: string, parts: Mesh[]): Mesh {
  const m = Mesh.MergeMeshes(parts, true, true, undefined, false, false) as Mesh;
  m.name = name;
  return m;
}

// Unit meshes sit on y=0.
// Flower heads scattered from the crown to near the ground of a unit shrub (centre y 0.4, half width 0.5, half height 0.38), tinted per instance.
function flowerLevels(scene: Scene): Mesh[] {
  const F = CONFIG.ground.cover.shrubs.flowers;
  return [F.count, Math.ceil(F.count / 3)].map((count, level) => merged(`street_flower_${level}`, Array.from({ length: count }, (_, i) => {
    // Even steps in height with a golden-angle turn, jittered so no ring or spiral shows.
    const up = 0.95 - (i + rand01(1, i) * 0.8) / count * 1.45, ring = Math.sqrt(1 - up * up), turn = i * 2.39996 + rand01(2, i);
    const head = MeshBuilder.CreateSphere("f", { diameter: F.size * (0.8 + 0.4 * rand01(3, i)) * (level ? 1.5 : 1), segments: level ? 2 : 4 }, scene);
    head.position.set(Math.cos(turn) * ring * (0.5 + F.lift), 0.4 + up * (0.38 + F.lift), Math.sin(turn) * ring * (0.5 + F.lift));
    head.bakeCurrentTransformIntoVertices();
    return paint(head, [1, 1, 1]);
  })));
}

// Bins and bollards: one cylinder tinted per instance.
function postLevels(scene: Scene): Mesh[] {
  return [10, 5].map((tess, k) => {
    const c = MeshBuilder.CreateCylinder("p", { height: 1, diameter: 1, tessellation: tess }, scene);
    c.position.y = 0.5; c.bakeCurrentTransformIntoVertices();
    return merged(`street_post_${k}`, [paint(c, [1, 1, 1])]);
  });
}

// Bike rack: three hoops close up, one slab far away.
function rackLevels(scene: Scene): Mesh[] {
  const metal: Rgb = [0.55, 0.57, 0.6];
  const box = (w: number, h: number, d: number, x: number, y: number) => {
    const b = MeshBuilder.CreateBox("r", { width: w, height: h, depth: d }, scene);
    b.position.set(x, y, 0); b.bakeCurrentTransformIntoVertices();
    return paint(b, metal);
  };
  const near: Mesh[] = [];
  for (const x of [-0.4, 0, 0.4]) near.push(box(0.04, 0.7, 0.04, x, 0.35), box(0.04, 0.04, 0.5, x, 0.7));
  near.push(box(1, 0.03, 0.03, 0, 0.35));
  return [merged("street_rack_0", near), merged("street_rack_1", [box(1, 0.7, 0.05, 0, 0.35)])];
}

function kissamRackLevels(scene: Scene): Mesh[] {
  const { size: [width, height, depth], collarRadius, collar } = S.kissamRack;
  const [r, g, b] = CONFIG.massing.tones.iron;
  const metal: Rgb = [r, g, b];
  return [true, false].map((close, level) => {
    const post = MeshBuilder.CreateBox("rackPost", { width, height, depth }, scene);
    post.position.y = height / 2;
    post.bakeCurrentTransformIntoVertices();
    const parts = [post];
    if (close) for (const side of [-1, 1]) {
      const path = collar.map(([x, y]) => new Vector3(side * x, y, 0));
      parts.push(MeshBuilder.CreateTube("rackCollar", { path, radius: collarRadius, tessellation: 6 }, scene));
    }
    return merged(`street_kissamRack_${level}`, parts.map((part) => paint(part, metal)));
  });
}

const FLOWER: readonly Rgb[] = [[0.9, 0.2, 0.3], [0.95, 0.8, 0.2], [0.95, 0.95, 0.9]];
const BIN: Rgb = [0.12, 0.25, 0.18], BOLLARD: Rgb = [0.35, 0.36, 0.38];

interface Item { p: PropPoint; y?: number; size: readonly number[]; color: Rgb }

function makeSet(scene: Scene, levels: Mesh[], items: Item[], heightAt: HeightAt, mat: StandardMaterial): InstanceSet | null {
  if (!items.length) { levels.forEach((l) => l.dispose()); return null; }
  const m = new Float32Array(items.length * 16), col = new Float32Array(items.length * 4);
  items.forEach(({ p, y, size, color }, i) => {
    writeMatrix(m, i, p.x, y ?? heightAt(p.x, p.z), p.z, p.yaw, size[0]!, size[1]!, size[2]!);
    col.set([color[0], color[1], color[2], 1], i * 4);
  });
  levels.forEach((l) => (l.material = mat));
  return new InstanceSet(scene, levels, m, col, { farDist: S.lodFar, nearRadius: CONFIG.props.nearRadius, cosHalf: CONFIG.props.cosHalf, refillSec: CONFIG.props.refillSec });
}

const vary = (size: readonly number[], t: number): readonly number[] => size.map((v) => v * (0.8 + 0.4 * t));
const pick = <T>(a: readonly T[], t: number): T => a[Math.min(a.length - 1, Math.floor(t * a.length))]!;


/** Where a parked bike or scooter can stand. */
export interface Rack { x: number; z: number; yaw: number; y?: number } // y: only where paving is raised above the terrain
export async function loadStreetProps(scene: Scene, heightAt: HeightAt = () => 0, colliders?: Colliders): Promise<(System & { racks: Rack[]; bins: { x: number; y: number; z: number }[] }) | null> {
  let paths: PathJson[], buildings: { id: string; footprint: [number, number][] }[];
  try {
    const [pr, br] = await Promise.all([fetch("/world/paths.json"), fetch("/world/buildings.json")]);
    if (!pr.ok || !br.ok) throw new Error("missing world data");
    paths = await pr.json(); buildings = await br.json();
  } catch {
    return null; // optional data, no street props without it
  }
  const raw = placeStreetProps(buildings.map((b) => b.footprint), paths.flatMap(fittedTerracePaths), S);
  const rand = CAMPUS_FITS_CORE["way/1465205768"];
  const sarratt = CAMPUS_FITS_CORE["way/1465205624"]; // same grid as Rand
  const deck = rand?.slabs?.filter((slab) => slab.facadeGrade) ?? [];
  const zepposGround = makeGroundTest([], massingKeepOuts(ZEPPOS), S.pathMargin);
  const commons = [...Object.values(CAMPUS_FITS_COMMONS), ...Object.values(COMMONS_CENTER), ...Object.values(WYATT_CENTER)];
  const commonsPaving = commons.flatMap((fit) => fit?.pavements?.map(({ points }) =>
    points.map(([u, w]) => gridPoint(fit.grid, u, w))) ?? []);
  const commonsDecks = commons.flatMap((fit) => fit?.slabs?.filter((slab) => slab.facadeGrade).map(({ u, w }) => ({
    minU: u[0], maxU: u[1], minW: w[0], maxW: w[1], grid: fit.grid,
  })) ?? []);
  const onRoad = roadTest(paths.filter((q) => q.kind === "road" && !q.area));
  const keep = <T extends { x: number; z: number }>(list: readonly T[]) => list.filter((p) => {
    if (!inPlayZone(p.x, p.z) || onRoad(p.x, p.z) || distanceToPeabodyBridge(p.x, p.z) <= CONFIG.peabodyBridge.vegetationClearance || !zepposGround.free(p.x, p.z)) return false;
    const lewis = S.lewisApproach;
    if (Math.hypot(p.x - lewis.x, p.z - lewis.z) < lewis.clearRadius) return false;
    if (commonsPaving.some((ring) => pointInRing(p.x, p.z, ring))) return false;
    if (commonsDecks.some(({ minU, maxU, minW, maxW, grid }) => {
      const [u, w] = toGrid(grid, p.x, p.z);
      return u >= minU && u <= maxU && w >= minW && w <= maxW;
    })) return false;
    if (!rand) return true;
    const [u, w] = toGrid(rand.grid, p.x, p.z);
    if ([rand, sarratt].some((fit) => fit?.pavements?.some((p) => (p.foundation || p.tone === "yardBrick") && pointInRing(u, w, p.points)))) return false;
    return !deck.some((slab) => u >= slab.u[0] && u <= slab.u[1] && w >= slab.w[0] && w <= slab.w[1]);
  });
  const r = { ...raw, hedges: keep(raw.hedges), flowers: keep(raw.flowers), bins: keep(raw.bins), bollards: keep(raw.bollards), racks: keep(raw.racks).filter(({ x, z }) => !inKissamFront(x, z)) };
  const CC = CONFIG.colliders;
  for (const [list, rad, h] of [[r.bins, CC.binR, S.binSize[1]], [r.bollards, CC.bollardR, S.bollardSize[1]], [r.racks, CC.rackR, S.rackSize[1]]] as const)
    for (const q of list) colliders?.add({ x: q.x, z: q.z, r: rad, y0: heightAt(q.x, q.z), h });
  let ground: GroundArea[] = [];
  try { const gr = await fetch("/world/ground.json"); if (gr.ok) ground = await gr.json(); } catch { /* optional, beds then stay bare */ }
  const B = CONFIG.ground.cover.shrubs;
  const open = makeGroundTest(buildings.map((b) => b.footprint), paths.flatMap(fittedTerracePaths), S.pathMargin);
  const shrubs: Item[] = keep(bedPlants(ground, B.spacing, B.seed)).filter((p) => open.free(p.x, p.z)).map((p) => {
    const q = (p.t * 7.31) % 1; // second draw, so size and color vary independently of the kind
    return { p, size: vary(p.t > 1 - B.leafyFrac ? B.leafy : B.size, q), color: pick(LEAF, q) }; // the same greens as the trees
  });
  const foliage = createFoliageMaterial(scene, "shrubFoliage", false); // the camera is never inside a bush
  let clock = 0;
  const mat = new StandardMaterial("streetProps", scene);
  mat.specularColor = Color3.Black();
  const campusShrubs: Item[] = [];
  const kd = buildings.find((building) => building.id === "way/856050859");
  if (kd) {
    const { baseY } = buildingBase(kd.footprint, heightAt);
    KD_PLANTERS.forEach((plant, i) => {
      const [x, z] = gridPoint(KD.massing.grid, plant.u, plant.w);
      const t = i % LEAF.length / LEAF.length;
      campusShrubs.push({ p: { x, z, t, yaw: i * 2.4 }, y: baseY + plant.y, size: [1.38, 0.95, 1.29], color: pick(LEAF, t) });
    });
  }
  const carmichael = buildings.find((building) => building.id === "relation/19167610");
  if (carmichael) {
    const { baseY } = buildingBase(carmichael.footprint, heightAt);
    CARMICHAEL_SHRUBS.forEach((shrub, i) => {
      const [x, z] = gridPoint(CARMICHAEL.grid, shrub.u, shrub.w);
      const t = i % LEAF.length / LEAF.length;
      campusShrubs.push({ p: { x, z, t, yaw: 0 }, y: baseY + shrub.y, size: vary(S.hedgeSize, t), color: pick(LEAF, t) });
    });
  }
  for (const fit of SHRUB_FITS) (fit.shrubs ?? []).forEach(({ u, w, size }, i) => {
    const [x, z] = gridPoint(fit.grid, u, w);
    const t = i % LEAF.length / LEAF.length;
    campusShrubs.push({ p: { x, z, t, yaw: i * 2.4 }, size, color: pick(LEAF, t) });
  });
  const hedges: Item[] = [
    ...campusShrubs,
    ...r.hedges.map((p) => ({ p, size: vary(S.hedgeSize, p.t), color: pick(LEAF, p.t) })),
    ...r.flowers.map((p) => ({ p, size: B.size, color: pick(LEAF, p.t) })), // full bush shape: a flattened one buries its flowers
  ];
  // Blooming shrubs are ordinary green ones with flower heads in the same transform.
  const blooms: Item[] = [
    ...hedges.slice(hedges.length - r.flowers.length),
    ...shrubs.filter(({ p }) => p.t < B.bloomFrac),
  ].map((item) => ({ ...item, color: pick(FLOWER, (item.p.t * 13.7) % 1) }));
  const posts: Item[] = [
    ...r.bins.map((p) => ({ p, size: S.binSize, color: BIN })),
    ...r.bollards.map((p) => ({ p, size: S.bollardSize, color: BOLLARD })),
  ];
  const racks: Item[] = r.racks.map((p) => ({ p, size: S.rackSize, color: [1, 1, 1] as Rgb }));
  const kissamRacks: Item[] = KISSAM_BIKE_RACKS.map((p) => {
    const { x, z } = p;
    const y = terrainSurfaceAt(heightAt, x, z) + CONFIG.massing.plazaLift - CONFIG.massing.checkerH;
    colliders?.add({ x, z, r: S.kissamRack.collisionRadius, y0: y, h: S.kissamRack.size[1] });
    return { p, y, size: [1, 1, 1], color: [1, 1, 1] };
  });
  const sets = [
    makeSet(scene, shrubLevels(scene, foliage.mat), [...hedges, ...shrubs].filter(({ p }) => !inTreeClearing(p.x, p.z) && Math.hypot(p.x - CONFIG.sculpture.x, p.z - CONFIG.sculpture.z) > CONFIG.sculpture.clearR), heightAt, foliage.mat),
    makeSet(scene, flowerLevels(scene), blooms.filter(({ p }) => Math.hypot(p.x - CONFIG.sculpture.x, p.z - CONFIG.sculpture.z) > CONFIG.sculpture.clearR), heightAt, mat),
    makeSet(scene, postLevels(scene), posts, heightAt, mat),
    makeSet(scene, rackLevels(scene), racks, heightAt, mat),
    makeSet(scene, kissamRackLevels(scene), kissamRacks, heightAt, mat),
  ].filter((s): s is InstanceSet => s !== null);
  const rideRacks: Rack[] = [...r.racks, ...kissamRacks.filter((_, i) => i % CONFIG.rides.kissamEvery === 0).map(({ p, y }) => ({ ...p, y }))];
  const bins = r.bins.map(({ x, z }) => ({ x, y: heightAt(x, z), z }));
  return { bins, racks: rideRacks, update: (dt) => { clock += dt; foliage.setTime(clock); sets.forEach((s) => s.update(dt)); }, dispose: () => { sets.forEach((s) => s.dispose()); mat.dispose(); foliage.mat.dispose(); } };
}

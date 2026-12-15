import { benchSeats, type FurnitureSeat } from "../props/furnitureSeats";
import type { Road } from "../props/roadMath";
import { roadTest } from "../props/roadSurface";
import { distanceToPeabodyBridge } from "./peabodyBridgeLayout";
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import type { System } from "../core/game";
import { CONFIG } from "../core/config";
import { InstanceSet } from "../props/instanceSet";
import { writeMatrix } from "../props/instanceLod";
import { inTreeClearing, plantedBenches, plantedTrees } from "../props/treeClearings";
import { treeHitsBuilding } from "../props/treeClearance";
import type { Colliders } from "../props/colliders";
import { inPlayZone } from "../../shared/playZone";
import { createFoliageMaterial } from "./foliageMaterial";
import { terrainSurfaceAt } from "./buildingFacadeGrade";

export interface TreesJson {
  trees: { x: number; z: number; height: number; crownRadius: number; genus?: string }[];
  benches: { x: number; z: number; yaw: number; lift?: number }[];
}
type HeightAt = (x: number, z: number) => number;

const TRUNK: [number, number, number] = [0.36, 0.28, 0.22];
export const LEAF: [number, number, number][] = [[0.2, 0.5, 0.18], [0.24, 0.55, 0.2], [0.18, 0.45, 0.17], [0.27, 0.55, 0.18]]; // color variants, kept close in red so tinting does not turn trunks red
const CONIFER: [number, number, number] = [0.1, 0.34, 0.17];
// Instance color multipliers relative to LEAF[0] (spring light, deep dark) picked by deterministic hash. Autumn colors are separate meshes.
const SPECIAL: [number, number, number][] = [[1.25, 1.2, 1.1], [0.7, 0.75, 0.8]];
type Rgb = [number, number, number];
const AUTUMN: Record<Exclude<Variant, "green">, Rgb> = { yellow: [0.72, 0.64, 0.16], gold: [0.62, 0.5, 0.14], orange: [0.7, 0.36, 0.1], red: [0.6, 0.2, 0.13] }; // baked into separate meshes so trunks stay brown
const WOOD: [number, number, number] = [0.5, 0.36, 0.2];

const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Meshes are built unit sized (tree: height 1, crown radius 1) and scaled per instance.
let uid = 0;
function paint(m: Mesh, [r, g, b]: Rgb, alpha = 1): Mesh {
  const n = m.getTotalVertices();
  const c: number[] = [];
  for (let i = 0; i < n; i++) c.push(r, g, b, alpha);
  m.setVerticesData(VertexBuffer.ColorKind, c);
  return m;
}
function merged(parts: Mesh[], name: string, mat: StandardMaterial, preserveNormalsFor?: Mesh): Mesh {
  if (CONFIG.trees.flat && preserveNormalsFor) {
    for (const part of parts) {
      if (part !== preserveNormalsFor) part.convertToFlatShadedMesh();
    }
  }
  const m = Mesh.MergeMeshes(parts, true, true, undefined, false, false) as Mesh;
  m.name = name + uid++;
  m.material = mat;
  if (CONFIG.trees.flat && !preserveNormalsFor) m.convertToFlatShadedMesh();
  return m;
}
function levelMaterial(scene: Scene): StandardMaterial {
  const mat = new StandardMaterial("propLod" + uid++, scene);
  mat.specularColor = Color3.Black();
  return mat; // diffuse stays white: vertex color times instance color gives the final tint
}

/** Fallback rounded crown using small, fixed leaf cards. */
function leafCrown(scene: Scene, n: number, per: number, seed: number, leaf: Rgb, volume: CrownVolume): Mesh {
  const K = CONFIG.trees.clumps, Lf = CONFIG.trees.leaves;
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const ny = ((i + 0.5) / n) * 2 - 1, ring = Math.sqrt(1 - ny * ny), phi = i * 2.39996 + seed, f = 0.4 + 0.6 * hash(seed + i * 7.3);
    const cx = Math.cos(phi) * ring * K.rx * f, cz = Math.sin(phi) * ring * K.rx * f, cy = K.cy + ny * K.ry * f;
    const size = Lf.len * (0.6 + 1.1 * hash(seed + i * 3.1) ** 1.4); // different size per cluster
    const normal = crownNormal(cx, cy, cz, volume);
    const m = Math.max(4, per);
    for (let j = 0; j < m; j++) {
      // Leaves radiate over a ball (not a flat fan): directions spiral over the sphere, upper hemisphere weighted, so each cluster reads as a round lump.
      const yy = -0.35 + 1.35 * ((j + 0.5) / m), ring2 = Math.sqrt(Math.max(0, 1 - yy * yy)), th = j * 2.39996 + hash(seed + i * 13 + j) * 0.9 + hash(seed + i * 31.7) * 6.2832; // each clump spins by its own random yaw
      const dx = Math.cos(th) * ring2, dy = yy, dz = Math.sin(th) * ring2;
      const hl = Math.hypot(dx, dz) || 1, w0x = -dz / hl, w0z = dx / hl; // base width axis: horizontal, perpendicular to the leaf direction
      const roll = (hash(seed + i * 41 + j * 17) - 0.5) * 2 * Lf.roll, cr = Math.cos(roll), sr = Math.sin(roll); // random roll about the leaf axis tilts the card out of the horizontal
      const wx = cr * w0x + sr * (-dy * w0z), wy = sr * (dz * w0x - dx * w0z), wz = cr * w0z + sr * (dy * w0x); // w = cr*w0 + sr*(d x w0)
      const s = (0.85 + 0.3 * hash(seed + i * 19 + j * 7)) * size, ys = Lf.squash; // ys: the tree is stretched vertically at draw time, so squash the ball to stay round
      const base = pos.length / 3;
      for (const [u, v] of [[0, 0], [0.28, -0.5], [0.28, 0.5], [0.72, -0.5], [0.72, 0.5], [1, 0]] as const) {
        pos.push(cx + dx * u * s + wx * v * s, cy + (dy * u * s + wy * v * s) * ys, cz + dz * u * s + wz * v * s);
        col.push(...leaf, CONFIG.foliage.staticLeafAlpha);
        nor.push(...normal);
      }
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4, base + 3, base + 5, base + 4);
    }
  }
  const mesh = new Mesh("leafCrown", scene), vd = new VertexData();
  vd.positions = pos; vd.colors = col; vd.normals = nor; vd.indices = idx; vd.uvs = new Array((pos.length / 3) * 2).fill(0.5); // same attributes as the trunk cylinders so the parts merge
  vd.applyToMesh(mesh);
  return mesh;
}

type ClumpPoint = [number, number];

function bundleCard(detailed: boolean) {
  const A = CONFIG.trees.clumps.atlas;
  const rim = detailed ? A.rim : A.midRim;
  const outer = Array.from({ length: rim }, (_, i): ClumpPoint => {
    const angle = i * 2 * Math.PI / rim;
    return [Math.cos(angle), Math.sin(angle)];
  });
  const vertices: ClumpPoint[] = [[0, 0]];
  if (detailed) {
    for (const [x, y] of outer) vertices.push([x * A.innerRing, y * A.innerRing]);
  }
  vertices.push(...outer);
  const indices: number[] = [];
  for (let i = 0; i < rim; i++) {
    const a = 1 + i, b = 1 + (i + 1) % rim;
    indices.push(0, a, b);
    if (detailed) indices.push(a, a + rim, b + rim, a, b + rim, b);
  }
  return { vertices, indices };
}

/** Even directions for the groups within a lobe and the clumps around each group. */
function crownDirection(i: number, count: number, spin: number): [number, number, number] {
  const y = ((i + 0.5) / count) * 2 - 1;
  const ring = Math.sqrt(1 - y * y), angle = i * 2.39996 + spin;
  return [Math.cos(angle) * ring, y, Math.sin(angle) * ring];
}

function mainLimbTip(x: number, y: number, z: number): Vector3 {
  const reach = CONFIG.trees.trunk.lobeReach;
  return new Vector3(x * reach, y, z * reach);
}

/** Enlarge the bundles beside their supporting limb and trunk. */
export function barkClumpScale(x: number, y: number, z: number, trunkHeight: number, tip: { x: number; y: number; z: number }): number {
  const K = CONFIG.trees.clumps;
  const branchY = tip.y - trunkHeight, heightFromFork = y - trunkHeight;
  const lengthSquared = tip.x ** 2 + branchY ** 2 + tip.z ** 2;
  const fraction = lengthSquared > 0 ? (x * tip.x + heightFromFork * branchY + z * tip.z) / lengthSquared : 0;
  const along = Math.min(1, Math.max(0, fraction));
  const limbDistance = Math.hypot(x - along * tip.x, heightFromFork - along * branchY, z - along * tip.z);
  const trunkDistance = Math.hypot(x, y - Math.min(trunkHeight, Math.max(0, y)), z);
  const fill = Math.max(0, 1 - Math.min(limbDistance, trunkDistance) / K.barkFillRadius);
  return 1 + K.barkFillBoost * fill * fill * (3 - 2 * fill);
}

/** A crown is a set of camera-facing clumps, with the radius in color alpha and offsets in UV. */
function billboardCrown(scene: Scene, seed: number, leaf: Rgb, shape: TreeShape, volume: CrownVolume, detailed: boolean, clumps?: number): Mesh {
  const K = CONFIG.trees.clumps;
  const n = clumps ?? (detailed ? K.near : K.mid);
  const { uvTilePadding, variants } = K.atlas;
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [], uv: number[] = [];
  const { vertices, indices } = bundleCard(detailed);
  const total = shape.lobes.reduce((a, l) => a + l[3] * l[3] * l[4], 0);
  shape.lobes.forEach(([lx, ly, lz, rx, ry], j) => {
    const share = rx * rx * ry / total, lobeSeed = seed + j * 101;
    const tip = mainLimbTip(lx, ly, lz);
    const count = Math.max(10, Math.round(n * share));
    const groupCount = Math.max(K.minGroups, Math.round(K.groups * share));
    const [minReach, maxReach] = K.groupReach;
    const groups = Array.from({ length: groupCount }, (_, group) => {
      const key = lobeSeed + group * 71;
      const [x, y, z] = crownDirection(group, groupCount, lobeSeed);
      const reach = group === 0 ? 0 : minReach + (maxReach - minReach) * hash(key + 5);
      return { x: x * reach, y: y * reach, z: z * reach };
    });
    for (let i = 0; i < count; i++) {
      const groupIndex = i % groupCount, group = groups[groupIndex]!;
      const member = Math.floor(i / groupCount), key = lobeSeed + i * 31.7;
      const members = Math.ceil((count - groupIndex) / groupCount);
      const [dx, dy, dz] = crownDirection(member, members, lobeSeed + groupIndex * 7);
      const spread = K.groupSpread * Math.cbrt(hash(key + 7));
      const ny = group.y + dy * spread;
      const cx = lx + (group.x + dx * spread) * rx;
      const cy = ly + ny * ry;
      const cz = lz + (group.z + dz * spread) * rx;
      const [minSize, maxSize] = K.sizeRange;
      const barkScale = barkClumpScale(cx, cy, cz, shape.trunkH, tip);
      const size = (minSize + (maxSize - minSize) * hash(key + 3)) * barkScale * (detailed ? 1 : K.midSizeMul);
      const normal = crownNormal(cx, cy, cz, volume);
      const tile = Math.floor(hash(key + 41) * variants);
      const base = pos.length / 3;
      for (const [ox, oy] of vertices) {
        pos.push(cx + ox * size, cy + oy * size, cz);
        nor.push(...normal);
        // The integer part selects the atlas tile while the fraction locates the vertex in the bundle.
        const u = uvTilePadding + (0.5 + ox * 0.5) * (1 - 2 * uvTilePadding);
        uv.push(tile + u, 0.5 + oy * 0.5);
        col.push(...leaf, size);
      }
      for (const offset of indices) idx.push(base + offset);
    }
  });
  const mesh = new Mesh("leafCrown", scene), vd = new VertexData();
  vd.positions = pos; vd.colors = col; vd.normals = nor; vd.indices = idx; vd.uvs = uv;
  vd.applyToMesh(mesh);
  return mesh;
}

/** A tapered cylinder from point a to point b, painted bark, ready to merge. */
function limb(scene: Scene, a: Vector3, b: Vector3, d0: number, d1: number, tess: number): Mesh {
  const d = b.subtract(a), len = d.length(), c = MeshBuilder.CreateCylinder("b", { height: len, diameterTop: d1, diameterBottom: d0, tessellation: tess }, scene);
  c.rotation.set(Math.acos(Math.min(1, Math.max(-1, d.y / len))), Math.atan2(d.x, d.z), 0); // tilt from vertical, then yaw toward the target
  c.position.copyFrom(a.add(b).scale(0.5)); c.bakeCurrentTransformIntoVertices();
  return paint(c, TRUNK);
}

/** Keep one main limb per lobe, adding twigs at close range. */
function branchedTrunk(scene: Scene, shape: TreeShape, detailed = true): Mesh[] {
  const T = CONFIG.trees.trunk, top = new Vector3(0, shape.trunkH, 0);
  const tess = detailed ? 7 : CONFIG.trees.proxy.midTrunkSides;
  const trunk = trunkMesh(scene, shape.trunkH, tess);
  const out = [detailed ? paintBark(trunk) : paint(trunk, TRUNK)];
  shape.lobes.forEach(([lx, ly, lz, rx], j) => {
    const end = mainLimbTip(lx, ly, lz);
    out.push(limb(scene, top, end, T.limb, T.limb * 0.35, tess));
    if (!detailed) return;
    for (let k = 0; k < 2; k++) {
      const a = hash(j * 17 + k * 5 + shape.trunkH * 50) * Math.PI * 2, from = Vector3.Lerp(top, end, 0.55 + 0.1 * k);
      out.push(limb(scene, from, new Vector3(lx + Math.cos(a) * rx * 0.55, ly + 0.05 * (k ? 1 : -1), lz + Math.sin(a) * rx * 0.55), T.limb * 0.5, T.limb * 0.15, 4));
    }
  });
  return out;
}

/** Bark: vertical ridge stripes in bands along the trunk, darker toward the root. */
function paintBark(m: Mesh): Mesh {
  const pos = m.getVerticesData(VertexBuffer.PositionKind)!, col: number[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const ridge = Math.round((Math.atan2(pos[i + 2]!, pos[i]!) + Math.PI) * 2), band = Math.floor(pos[i + 1]! * 14);
    const k = (0.88 + 0.12 * hash(ridge * 13 + band * 7)) * (0.8 + 0.3 * Math.min(1, pos[i + 1]! / 0.3));
    col.push(TRUNK[0] * k, TRUNK[1] * k, TRUNK[2] * k, 1);
  }
  m.setVerticesData(VertexBuffer.ColorKind, col);
  return m;
}

/** A cone tier with a baked light-to-dark gradient from tip to rim. */
function coneTier(scene: Scene, baseY: number, h: number, d: number, tess: number, [r, g, b]: [number, number, number]): Mesh {
  const c = MeshBuilder.CreateCylinder("k", { height: h, diameterTop: 0, diameterBottom: d, tessellation: tess }, scene);
  c.position.y = baseY + h / 2; c.bakeCurrentTransformIntoVertices();
  const pos = c.getVerticesData(VertexBuffer.PositionKind)!, col: number[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const u = Math.min(1, Math.max(0, (pos[i + 1]! - baseY) / h)), k = CONFIG.trees.flat ? (u > 0.5 ? 1.08 : 0.78) : 0.55 + 0.55 * u;
    col.push(r * k, g * k, b * k, CONFIG.foliage.staticLeafAlpha);
  }
  c.setVerticesData(VertexBuffer.ColorKind, col);
  return c;
}

// Conifers are unit sized like broadleaf (height 1, crown radius 1), tiers stacked from trunk top to a tip at y = 1.
function coniferLevels(scene: Scene, mat: StandardMaterial): Mesh[] {
  const trunk = (tess: number) => {
    const t = MeshBuilder.CreateCylinder("t", { height: 0.3, diameterTop: 0.04, diameterBottom: 0.07, tessellation: tess, subdivisions: 2 }, scene);
    t.position.y = 0.15; t.bakeCurrentTransformIntoVertices();
    return t;
  };
  const tiers = (n: number, tess: number) =>
    Array.from({ length: n }, (_, i) => coneTier(scene, 0.1 + (i * 0.8) / n / 1.15, 0.9 / n * 1.7, 2 * (1 - (i * 0.8) / n), tess, CONIFER));
  return [
    merged([paintBark(trunk(6)), ...tiers(5, 7)], "coniferL0_", mat),
    merged([paint(trunk(4), TRUNK), ...tiers(3, 5)], "coniferL1_", mat),
    merged([coneTier(scene, 0.1, 0.9, 1.7, 5, CONIFER)], "coniferL2_", mat),
  ];
}

interface CrownVolume {
  center: Rgb;
  radii: Rgb;
}

function crownVolume(shape: TreeShape): CrownVolume {
  const { reach, radiusPad, heightPad } = CONFIG.trees.proxy;
  const { lobes } = shape;
  const xs = lobes.map(([x, , , radius]) => [x - radius * reach, x + radius * reach] as const);
  const ys = lobes.map(([, y, , , radius]) => [y - radius * reach, y + radius * reach] as const);
  const zs = lobes.map(([, , z, radius]) => [z - radius * reach, z + radius * reach] as const);
  const fit = (intervals: readonly (readonly [number, number])[], padding: number) => {
    const lo = Math.min(...intervals.map(([min]) => min)), hi = Math.max(...intervals.map(([, max]) => max));
    return [(lo + hi) / 2, (hi - lo) / 2 + padding] as const;
  };
  const [x, rx] = fit(xs, radiusPad), [y, ry] = fit(ys, heightPad), [z, rz] = fit(zs, radiusPad);
  return { center: [x, y, z], radii: [rx, ry, rz] };
}

/** Sample the same ellipsoid normal for close bundles and the solid canopy. */
function crownNormal(x: number, y: number, z: number, volume: CrownVolume): Rgb {
  const [cx, cy, cz] = volume.center, [rx, ry, rz] = volume.radii;
  return [(x - cx) / (rx * rx), (y - cy) / (ry * ry) + CONFIG.trees.proxy.lightLift / ry, (z - cz) / (rz * rz)];
}

function solidCrown(scene: Scene, shape: TreeShape, volume: CrownVolume, subdivisions: number, seed: number, leaf: Rgb, fuzzy = false): Mesh {
  const mesh = MeshBuilder.CreateIcoSphere("crown", { radius: 1, subdivisions, flat: false }, scene);
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  const nor = mesh.getVerticesData(VertexBuffer.NormalKind)!;
  const [cx, cy, cz] = volume.center, [rx, ry, rz] = volume.radii;
  const P = CONFIG.trees.proxy;
  const lobes = shape.lobes.map(([lx, ly, lz, width, height]) => {
    const horizontal = width * P.reach + P.radiusPad, vertical = height * P.reach + P.heightPad;
    const tx = (cx - lx) / horizontal, ty = (cy - ly) / vertical, tz = (cz - lz) / horizontal;
    return { horizontal, vertical, tx, ty, tz, c: tx * tx + ty * ty + tz * tz - 1 };
  });
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i]!, y = pos[i + 1]!, z = pos[i + 2]!;
    const vx = x * rx, vy = y * ry, vz = z * rz;
    // A single connected shell follows the outer reach of the overlapping lobes.
    let reach: number = P.coreRadius;
    for (const { horizontal, vertical, tx, ty, tz, c } of lobes) {
      const u = vx / horizontal, v = vy / vertical, w = vz / horizontal;
      const a = u * u + v * v + w * w, b = u * tx + v * ty + w * tz;
      const discriminant = b * b - a * c;
      if (discriminant >= 0) reach = Math.max(reach, (-b + Math.sqrt(discriminant)) / a);
    }
    const wave = Math.sin(4 * x + 3 * z + seed) * Math.sin(5 * y - 2 * z);
    const scale = 1 + (reach - 1) * P.lobeBlend + P.roughness * wave;
    pos[i] = cx + vx * scale;
    pos[i + 1] = cy + vy * scale * P.heightScale;
    pos[i + 2] = cz + vz * scale;
    const [nx, ny, nz] = crownNormal(pos[i]!, cy + vy * scale, pos[i + 2]!, volume);
    nor[i] = nx;
    nor[i + 1] = ny;
    nor[i + 2] = nz;
  }
  mesh.setVerticesData(VertexBuffer.PositionKind, pos);
  mesh.setVerticesData(VertexBuffer.NormalKind, nor);
  return paint(mesh, leaf, fuzzy ? CONFIG.foliage.proxyLeafAlpha : CONFIG.foliage.staticLeafAlpha);
}

function trunkMesh(scene: Scene, height: number, tessellation: number): Mesh {
  const { top, bottom } = CONFIG.trees.trunk;
  const mesh = MeshBuilder.CreateCylinder("t", { height, diameterTop: top, diameterBottom: bottom, tessellation }, scene);
  mesh.position.y = height / 2;
  mesh.bakeCurrentTransformIntoVertices();
  return mesh;
}

/** A flat jagged disc standing where the crown is, turned to the camera each refill. Normals point up so it is lit like a canopy top. */
function blobMesh(scene: Scene, name: string, mat: StandardMaterial, volume: CrownVolume, radius: number, leaf: Rgb, seed: number): Mesh {
  const n = CONFIG.props.treeBlobSides, cy = volume.center[1];
  const positions = [0, cy, 0], indices: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = 0.8 + 0.3 * hash(seed + i * 7);
    positions.push(Math.cos(a) * radius * r, cy + Math.sin(a) * (1 - cy) * r, 0);
    const j = 1 + ((i + 1) % n);
    indices.push(0, i + 1, j, 0, j, i + 1); // both windings, so culling never hides it
  }
  const mesh = new Mesh(name, scene);
  Object.assign(new VertexData(), { positions, indices, normals: Array.from({ length: n + 1 }, () => [0, 1, 0]).flat(), uvs: new Array((n + 1) * 2).fill(0.5) }).applyToMesh(mesh); // the foliage shader reads uv
  paint(mesh, leaf, CONFIG.foliage.staticLeafAlpha);
  mesh.material = mat;
  return mesh;
}

export function treeLevels(scene: Scene, mat: StandardMaterial, variant: Variant = "green", tag = "", shapeIdx = 0): Mesh[] {
  const T = CONFIG.trees, K = T.clumps;
  const raw = T.shapes[shapeIdx]!, W = T.crownWide, H = T.crownTall;
  // Wider and taller crowns only: lobes spread out in x and z, grow in half height, and keep their bottom edge so the trunk and its first branches stay as they were.
  const shape: TreeShape = { ...raw, lobes: raw.lobes.map(([x, y, z, r, hh]) => [x * W, y + hh * (H - 1), z * W, r * W, hh * H] as const) };
  const volume = crownVolume(shape);
  const seed = tag.length * 5 + 1 + shapeIdx * 17;
  const dry = variant === "green" ? K.brownFrac * K.brownMix * hash(seed + 28) : 0;
  const base = variant === "green" ? LEAF[0]! : AUTUMN[variant];
  const leaf = base.map((channel, i) => channel + (K.brown[i]! - channel) * dry) as Rgb;
  const crown = (detailed: boolean) => {
    const subdivisions = detailed ? T.proxy.closeSubdivisions : T.proxy.midSubdivisions;
    if (!T.flat) return solidCrown(scene, shape, volume, subdivisions, seed, leaf);
    if (T.billboard) return billboardCrown(scene, seed, leaf, shape, volume, detailed);
    return leafCrown(scene, detailed ? K.near : K.mid, T.leaves.perNear, seed, leaf, volume);
  };
  const near = crown(true), mid = crown(false);
  const far = solidCrown(scene, shape, volume, T.proxy.farSubdivisions, seed, leaf, true);
  const trunkHeight = Math.max(shape.trunkH, volume.center[1]);
  return [
    merged([...branchedTrunk(scene, shape), near], "treeL0_" + tag, mat, near),
    merged([...branchedTrunk(scene, shape, false), mid], "treeL1_" + tag, mat, mid),
    merged([paint(trunkMesh(scene, trunkHeight, T.proxy.farTrunkSides), TRUNK), far], "treeL2_" + tag, mat, far),
    blobMesh(scene, "treeL3_" + tag, mat, volume, Math.max(...shape.lobes.map(([x, , z, r]) => Math.hypot(x, z) + r)), leaf, seed),
  ];
}

/** Shrubs wear the tree foliage: leaf clump cards around a solid core (the cards shrink away right beside the camera), unit sized and white so instance color tints them. */
export function shrubLevels(scene: Scene, mat: StandardMaterial): Mesh[] {
  const S = CONFIG.ground.cover.shrubs;
  const shape: TreeShape = { w: 1, trunkH: 0, lobes: [[0, 0.4, 0, 0.5, 0.38]] };
  const volume = crownVolume(shape), white: Rgb = [1, 1, 1];
  const core = () => {
    const m = solidCrown(scene, shape, volume, CONFIG.trees.proxy.farSubdivisions, S.seed, white);
    m.scaling.setAll(S.coreScale); m.position.y = volume.center[1] * (1 - S.coreScale); m.bakeCurrentTransformIntoVertices();
    return m;
  };
  const near = [core(), billboardCrown(scene, S.seed, white, shape, volume, false, S.clumps)];
  const far = solidCrown(scene, shape, volume, CONFIG.trees.proxy.farSubdivisions, S.seed, white, true);
  return [merged(near, "street_shrub_0_", mat, near[1]), merged([far], "street_shrub_1_", mat, far)];
}

function benchLevels(scene: Scene, mat: StandardMaterial): Mesh[] {
  const box = (w: number, h: number, d: number, y: number, z: number) => {
    const b = MeshBuilder.CreateBox("b", { width: w, height: h, depth: d }, scene);
    b.position.set(0, y, z); b.bakeCurrentTransformIntoVertices();
    return paint(b, WOOD);
  };
  const full = [box(1.6, 0.06, 0.5, 0.45, 0), box(1.6, 0.35, 0.05, 0.7, -0.22), box(0.08, 0.43, 0.45, 0.22, 0)];
  return [merged(full, "benchL0_", mat), merged([box(1.6, 0.9, 0.5, 0.45, 0)], "benchL1_", mat)];
}


export interface TreeShape { w: number; trunkH: number; lobes: readonly (readonly [number, number, number, number, number])[] } // lobes: x, y, z, radius, half height, in unit-tree space
/** Pure: crown shape index by position, weighted by each shape's w, so the choice does not depend on list order. */
export function treeShape(t: { x: number; z: number; genus?: string }): number {
  const known = CONFIG.trees.genusShape[t.genus ?? ""];
  if (known !== undefined) return known;
  const S = CONFIG.trees.shapes, tot = S.reduce((a, x) => a + x.w, 0);
  let q = hash(t.x * 1.913 + t.z * 0.577 + 3) * tot;
  for (let i = 0; i < S.length; i++) if ((q -= S[i]!.w) < 0) return i;
  return 0;
}

export type Species = "broad" | "conifer";
export type Variant = "green" | "yellow" | "gold" | "orange" | "red";
/** Pure: autumn trees are picked by position, so the choice does not depend on list order. */
export function treeVariant(t: { x: number; z: number; genus?: string; forceGreen?: boolean }): Variant {
  if (t.forceGreen || CONFIG.trees.evergreenGenera.includes(t.genus ?? "")) return "green";
  const q = hash(t.x * 0.731 + t.z * 1.377), A = CONFIG.trees.autumnFrac;
  return q >= A ? "green" : q < A / 4 ? "yellow" : q < A / 2 ? "gold" : q < (3 * A) / 4 ? "orange" : "red";
}
/** Pure: the crown color of a broadleaf tree, for its falling leaves. */
export function leafColor(t: { x: number; z: number; genus?: string }): Rgb {
  const v = treeVariant(t);
  if (v !== "green") return AUTUMN[v];
  const dark = CONFIG.trees.evergreenGenera.includes(t.genus ?? "") ? SPECIAL[1]! : [1, 1, 1];
  return [LEAF[0]![0] * dark[0]!, LEAF[0]![1] * dark[1]!, LEAF[0]![2] * dark[2]!];
}
/** Pure: tall narrow crowns are conifers (aspect = height over crown radius). */
export function treeSpecies(t: TreesJson["trees"][number]): Species {
  const T = CONFIG.trees;
  if (t.genus) return T.coniferGenera.includes(t.genus) ? "conifer" : "broad";
  return t.height >= T.coniferMinHeight && t.height / Math.max(t.crownRadius, 0.5) >= T.coniferAspect ? "conifer" : "broad";
}

/** Pure: scaled tree height capped so the crown's top (unit crown top plus leaf clump overhang) stays under maxHeight. */
export function cappedTreeHeight(rawHeight: number): number {
  const T = CONFIG.trees;
  const unitTop = Math.max(1, ...T.shapes.flatMap((s) => s.lobes.map((l) => l[1] + l[4] * T.crownTall + T.clumps.sizeRange[1])));
  return Math.min(Math.max(rawHeight, 1) * T.sizeMul, T.maxHeight / unitTop);
}

/** Pure: instance matrices and colors for a tree list of one species (ground via heightAt, default flat). */
export function treeInstances(trees: TreesJson["trees"], heightAt: HeightAt = () => 0, species: Species = "broad", variant: Variant = "green") {
  const m = new Float32Array(trees.length * 16), c = new Float32Array(trees.length * 4);
  const T = CONFIG.trees;
  trees.forEach((t, i) => {
    const h = cappedTreeHeight(t.height), r = Math.max(t.crownRadius, 0.5) * T.sizeMul;
    writeMatrix(m, i, t.x, heightAt(t.x, t.z), t.z, hash(i) * Math.PI * 2, r, h, r);
    const k = 0.85 + 0.3 * hash(i + 7); // brightness variant
    if (species === "conifer") { c.set([k * (0.9 + 0.2 * hash(i + 3)), k, k * (0.9 + 0.2 * hash(i + 5)), 1], i * 4); return; }
    const [lr, lg, lb] = LEAF[i % LEAF.length]!, q = hash(i * 3 + 1);
    if (variant !== "green") { c.set([k, k, k, 1], i * 4); return; } // autumn color is baked into the mesh
    let mult: [number, number, number] = [lr / LEAF[0]![0]!, lg / LEAF[0]![1]!, lb / LEAF[0]![2]!];
    if (T.evergreenGenera.includes(trees[i]!.genus ?? "")) mult = SPECIAL[1]!;
    else if (q < T.lightFrac) mult = SPECIAL[0]!;
    else if (q < T.lightFrac + T.darkFrac) mult = SPECIAL[1]!;
    c.set([mult[0] * k, mult[1] * k, mult[2] * k, 1], i * 4);
  });
  return { matrices: m, colors: c };
}

/** Quality scales all three distances together so the levels stay in order on every tier. */
export function treeLodDistances(lodMul: number): [number, number, number] {
  const [detail, singleCrown, limit] = CONFIG.props.treeLodFar;
  return [detail * lodMul, singleCrown * lodMul, limit * lodMul];
}

export async function loadTrees(scene: Scene, heightAt?: HeightAt, lodMul = 1, colliders?: Colliders, shadowsOn = true): Promise<(System & { seats: FurnitureSeat[] }) | null> {
  let data: TreesJson;
  try {
    const res = await fetch("/world/trees.json");
    if (!res.ok) throw new Error(String(res.status));
    data = await res.json();
  } catch (e) {
    console.warn("trees.json missing, run npm run build:trees", e); // missing data must never blank the screen
    return null;
  }
  let footprints: [number, number][][] = [];
  try { footprints = ((await (await fetch("/world/buildings.json")).json()) as { footprint: [number, number][] }[]).map((b) => b.footprint); } catch { /* optional, trees then ignore buildings */ }
  let roads: (Road & { kind: string; area?: boolean })[] = [];
  try { roads = await (await fetch("/world/paths.json")).json(); } catch { /* optional, trees then ignore roads */ }
  const onRoad = roadTest(roads.filter((q) => q.kind === "road" && !q.area));
  // Conifers are omitted. Surveyed trees can overhang walls if their trunks are outside the footprint.
  data = {
    trees: data.trees.filter((t) => inPlayZone(t.x, t.z) && treeSpecies(t) === "broad" && !inTreeClearing(t.x, t.z) && !onRoad(t.x, t.z, CONFIG.colliders.trunkMax)
      && distanceToPeabodyBridge(t.x, t.z) > CONFIG.peabodyBridge.vegetationClearance
      && !treeHitsBuilding(t.x, t.z, t.crownRadius, footprints, t.genus ? 0 : CONFIG.trees.buildingClearFrac)).concat(plantedTrees()),
    benches: data.benches.filter((b) => inPlayZone(b.x, b.z) && !onRoad(b.x, b.z, CONFIG.colliders.benchR)).concat(plantedBenches()),
  };
  const CC = CONFIG.colliders;
  const benchGround = ({ x, z, lift }: TreesJson["benches"][number]): number =>
    heightAt && lift !== undefined ? terrainSurfaceAt(heightAt, x, z) + lift : heightAt?.(x, z) ?? 0;
  for (const t of data.trees) { // trunks block the player, crowns do not
    const y0 = heightAt?.(t.x, t.z) ?? 0;
    colliders?.add({ x: t.x, z: t.z, r: Math.min(CC.trunkMax, Math.max(CC.trunkMin, t.crownRadius * CONFIG.trees.sizeMul * CC.trunkFrac)), y0, h: Math.max(cappedTreeHeight(t.height), 2), tree: true });
  }
  for (const b of data.benches) colliders?.add({ x: b.x, z: b.z, r: CC.benchR, y0: benchGround(b), h: CC.benchH });
  const p = CONFIG.props, { mat, setTime } = createFoliageMaterial(scene, "foliage"), benchMat = levelMaterial(scene);
  let clock = 0;
  const sets: InstanceSet[] = [];
  const opts = { farDist: treeLodDistances(lodMul), nearRadius: p.nearRadius, cosHalf: p.cosHalf, refillSec: p.refillSec };
  const broad = data.trees.filter((t) => treeSpecies(t) === "broad");
  const groups: [typeof broad, Species, Variant, number][] = [];
  for (const v of ["green", "yellow", "gold", "orange", "red"] as const) CONFIG.trees.shapes.forEach((_, si) => groups.push([broad.filter((t) => treeVariant(t) === v && treeShape(t) === si), "broad", v, si]));
  for (const [list, species, variant, si] of groups) {
    if (!list.length) continue;
    const { matrices, colors } = treeInstances(list, heightAt, species, variant);
    const levels = species === "conifer" ? coniferLevels(scene, mat) : treeLevels(scene, mat, variant, variant === "green" ? "g" + si : variant + "_" + si, si);
    const shadowLevels = shadowsOn ? levels.slice(0, 2).map((level) => {
      const proxy = levels[2]!.clone(`treeShadow_${level.name}`);
      proxy.makeGeometryUnique(); // Thin-instance buffers belong to the geometry and each LOD has its own instances.
      proxy.material = benchMat;
      proxy.layerMask = 0; // Only the explicit shadow render list can see this mesh.
      return proxy;
    }) : [];
    sets.push(new InstanceSet(scene, levels, matrices, colors,
      { ...opts, farDist: [...opts.farDist, p.treeBlobFar * lodMul].slice(0, levels.length), billboardLast: species === "broad" }, shadowLevels));
  }
  if (data.benches.length) {
    const m = new Float32Array(data.benches.length * 16), c = new Float32Array(data.benches.length * 4).fill(1);
    data.benches.forEach((b, i) => writeMatrix(m, i, b.x, benchGround(b), b.z, b.yaw, 1, 1, 1));
    sets.push(new InstanceSet(scene, benchLevels(scene, benchMat), m, c, { farDist: p.benchLodFar.map((d) => d * lodMul), nearRadius: p.nearRadius, cosHalf: p.cosHalf, refillSec: p.refillSec }));
  }
  const seats = data.benches.flatMap((b) => benchSeats({ ...b, y: benchGround(b) }, CONFIG.furniture.streetBenchHeight));
  return { seats, update: (dt) => { clock += dt; setTime(clock); sets.forEach((s) => s.update(dt)); }, dispose: () => sets.forEach((s) => s.dispose()) };
}

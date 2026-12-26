import { dropCpuCopy, uploadOnce } from "../core/gpuMemory";
import { Color3, DynamicTexture, Mesh, Scene, StandardMaterial, Vector3, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { FacadeMaterials, facadeKey } from "./facade";
import { face } from "./buildingMasonry";
import { addBox } from "./buildingParts";
import { BRIDGE_CLEAR_WIDTH, peabodyBridgeLayout } from "./peabodyBridgeLayout";

const K = CONFIG.peabodyBridge;
const UP = Vector3.Up();
const halfWidth = BRIDGE_CLEAR_WIDTH / 2;
type Color = readonly number[];
type Point = { x: number; y: number; z: number };
const tuple = (p: Vector3): V => [p.x, p.y, p.z];
const vec = (p: Point) => new Vector3(p.x, p.y, p.z);

function panel(m: MeshData, corners: Vector3[], color: Color): void {
  const [a, b, c] = corners as [Vector3, Vector3, Vector3, ...Vector3[]];
  const n = Vector3.Cross(b.subtract(a), c.subtract(a)).normalize();
  face(m, corners.map(tuple), tuple(n), color);
}

// Box section aligned with the member. 'across' runs perpendicular to the truss plane.
function member(m: MeshData, a: Vector3, b: Vector3, across: Vector3, width: number, depth: number, color: Color): void {
  const axis = b.subtract(a).normalize();
  const u = across.subtract(axis.scale(Vector3.Dot(across, axis))).normalize().scale(width / 2);
  const v = Vector3.Cross(axis, u).normalize().scale(depth / 2);
  const ring = (p: Vector3) => [p.subtract(u).subtract(v), p.add(u).subtract(v), p.add(u).add(v), p.subtract(u).add(v)];
  const low = ring(a), high = ring(b);
  panel(m, high, color);
  panel(m, [...low].reverse(), color);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    panel(m, [low[i]!, low[j]!, high[j]!, high[i]!], color);
  }
}

export function materialize(scene: Scene, name: string, d: MeshData, mat: StandardMaterial, solid: boolean): Mesh {
  const mesh = new Mesh(name, scene);
  const v = new VertexData();
  v.positions = new Float32Array(d.positions); v.indices = new Uint32Array(d.indices); v.normals = new Float32Array(d.normals); v.uvs = new Float32Array(d.uvs);
  if (d.colors.length) v.colors = new Float32Array(d.colors);
  v.applyToMesh(mesh);
  mesh.material = mat;
  mesh.checkCollisions = mesh.isPickable = solid;
  if (!solid) dropCpuCopy(mesh);
  mesh.receiveShadows = true;
  mesh.freezeWorldMatrix();
  return mesh;
}

interface Layers {
  structural: MeshData;
  details: MeshData;
  brickwork: MeshData;
  fence: MeshData;
  barriers: MeshData;
}

function addRoute(layers: Layers, points: Vector3[], groundAt: (x: number, z: number) => number,
  trussSegment: number, junction?: { station: number; exit: Vector3 }, stairSegment = -1): void {
  const { structural, details, brickwork, fence, barriers } = layers;
  const start = trussSegment;
  const edges = points.slice(1).map((p, i) => {
    const d = p.subtract(points[i]!);
    return new Vector3(-d.z, 0, d.x).normalize();
  });
  // The shared miter at each bend keeps both ramp halves exactly joined.
  const offsets = points.map((_, i) => {
    const previous = edges[Math.max(0, i - 1)]!, next = edges[Math.min(i, edges.length - 1)]!;
    const mid = previous.add(next).normalize();
    return mid.scale(1 / Vector3.Dot(mid, next));
  });
  const at = (i: number, lateral: number, y: number) => points[i]!.add(offsets[i]!.scale(lateral)).add(UP.scale(y));
  const pier = (i: number, portal: boolean, setback = Vector3.Zero()) => {
    const side = offsets[i]!.normalizeToNew(), yaw = Math.atan2(-side.z, side.x);
    for (const sign of [-1, 1]) {
      const p = at(i, sign * (halfWidth + K.pierWidth / 2 + 0.08), 0).add(setback);
      const bottom = Math.min(p.y - K.deckThickness, groundAt(p.x, p.z) - 0.15);
      const top = p.y + (portal ? K.portalHeight : K.approachPierHeight);
      addBox(brickwork, p.x, bottom, p.z, K.pierWidth, top - bottom, K.pierWidth, yaw, [1, 1, 1, 1]);
      addBox(details, p.x, top, p.z, K.pierWidth + 0.15, 0.18, K.pierWidth + 0.15, yaw, K.cap);
      addBox(details, p.x, top + 0.18, p.z, K.pierWidth + 0.055, 0.08, K.pierWidth + 0.055, yaw, K.cap);
      if (portal) {
        addBox(details, p.x, top - 0.65, p.z, K.pierWidth + 0.04, 0.57, K.pierWidth + 0.04, yaw, K.cap);
        addBox(details, p.x, p.y - 0.40, p.z, K.pierWidth + 0.13, 0.16, K.pierWidth + 0.13, yaw, K.cap);
      }
    }
  };

  const landingOpening = 3.2;
  let sincePier = 0;
  for (let i = 0; i < edges.length; i++) {
    const isSpan = i === start, n = edges[i]!, next = i + 1;
    const len = Vector3.Distance(points[i]!, points[next]!);
    const floor = (t: number, offset: number, height: number) =>
      Vector3.Lerp(at(i, offset, height), at(next, offset, height), t);
    const width = halfWidth + 0.15;
    const slab = [at(i, -width, 0), at(i, width, 0), at(next, width, 0), at(next, -width, 0)];
    if (!isSpan && i !== stairSegment) {
      const panels = Math.ceil(len / K.pierPitch);
      for (let j = 1; j < panels; j++) {
        const p = floor(j / panels, 0, 0);
        const bottom = groundAt(p.x, p.z) - 0.12;
        if (p.y - bottom < 0.6) continue;
        // Brick transverse bearings carry the long approaches outside the street opening.
        const yaw = Math.atan2(-n.z, n.x);
        addBox(brickwork, p.x, bottom, p.z, 2 * width, p.y - K.deckThickness - bottom, 0.58, yaw, [1, 1, 1, 1]);
        addBox(details, p.x, p.y - 0.34, p.z, 2 * width + 0.08, 0.16, 0.68, yaw, K.cap);
      }
    }
    // In world X/Z this order faces up. Give the underside its own downward face.
    panel(structural, slab, K.concrete);
    if (i === stairSegment) {
      // Continuous collision plane under the visible treads allows the player's ellipsoid to climb smoothly.
      const count = Math.max(1, Math.ceil(Math.abs(points[next]!.y - points[i]!.y) / K.stairRise));
      for (let j = 0; j < count; j++) {
        const a = j / count, b = (j + 1) / count;
        const front = [floor(a, -width, 0.012), floor(a, width, 0.012)];
        const back = [floor(b, width, 0.012), floor(b, -width, 0.012)];
        const tread = [...front, ...back.map(p => new Vector3(p.x, front[0]!.y, p.z))];
        panel(details, tread, K.concrete);
        panel(details, [tread[3]!, tread[2]!, back[0]!, back[1]!], K.concrete);
      }
    }
    panel(structural, slab.map(p => p.subtract(UP.scale(K.deckThickness))).reverse(), K.concrete);
    for (const sign of [-1, 1]) {
      const rail = sign * (halfWidth + K.railWidth / 2);
      const column = sign * (halfWidth + 0.15);
      const top = (t: number) => K.trussEndHeight + K.trussCrownRise * 4 * t * (1 - t);
      const bays = isSpan ? K.trussBays : Math.max(1, Math.ceil(len / K.postPitch));
      member(details, floor(0, column, -K.girderDepth / 2), floor(1, column, -K.girderDepth / 2), n, 0.16, K.girderDepth, K.steel);
      let min = 0, max = 1;
      if (junction && Vector3.Dot(junction.exit, n) * sign > 0) {
        if (i === junction.station) min = Math.min(1, (halfWidth + 0.2) / len);
        if (next === junction.station) max = Math.max(0, 1 - (halfWidth + 0.2) / len);
      }
      // The sidewalks meet the ramp and the stair foot from the side.

      if (next === points.length - 1) max = Math.min(max, 1 - landingOpening / len);
      if (i === 0 && start >= 0) {
        // The outside approach has a low, straight steel truss on both sides.
        member(details, floor(0, column, 1.38), floor(1, column, 1.38), n, 0.13, 0.14, K.steel);
        for (let bay = 0; bay < bays; bay++) {
          const high = bay % 2 === 0;
          member(details, floor(bay / bays, column, high ? 1.36 : 0.08),
            floor((bay + 1) / bays, column, high ? 0.08 : 1.36), n, 0.075, 0.09, K.steel);
        }
      }
      if (max <= min) continue;
      const section = (s: number) => min + (max - min) * s;
      for (const height of [0.12, K.railHeight]) {
        member(details, floor(min, rail, height), floor(max, rail, height), n, K.railWidth, K.railWidth, K.iron);
      }
      const pickets = Math.ceil(len / K.picketPitch);
      for (let j = 0; j < pickets; j++) {
        const t = section(j / pickets);
        member(details, floor(t, rail, 0.11), floor(t, rail, K.railHeight), n, 0.025, 0.025, K.iron);
      }
      for (let j = 0; j < bays; j++) {
        const t = section(j / bays), t1 = section((j + 1) / bays);
        const atRail = (s: number, y: number) => floor(s, column, y);
        if (isSpan) {
          const h = top(t), h1 = top(t1);
          member(details, atRail(t, h), atRail(t1, h1), n, K.trussMember, K.trussMember, K.steel);
          member(details, atRail(t, 0), atRail(t, h), n, K.trussMember, K.trussMember, K.steel);
          member(details, atRail(t, j < bays / 2 ? h : 0), atRail(t1, j < bays / 2 ? 0 : h1), n, 0.105, 0.125, K.steel);
          // Thin strips leave genuine openings, including in the game's depth and shadow passes.
          const wire = 0.005;
          const strips = Math.ceil(len * (t1 - t) / K.meshPitch);
          const screen = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) =>
            face(fence, [a, b, c, d].map(tuple), tuple(n.scale(sign)), K.iron);
          for (let k = 1; k < strips; k++) {
            const f = k / strips, s = t + (t1 - t) * f, end = s + wire / len;
            const y = h + (h1 - h) * f;
            screen(atRail(s, 0.12), atRail(end, 0.12), atRail(end, y), atRail(s, y));
          }
          const rows = Math.ceil(Math.max(h, h1) / K.meshPitch);
          for (let k = 1; k < rows; k++) {
            const y = 0.12 + (h - 0.12) * k / rows, y1 = 0.12 + (h1 - 0.12) * k / rows;
            screen(atRail(t, y), atRail(t1, y1), atRail(t1, y1 + wire), atRail(t, y + wire));
          }
          if (j === bays - 1) member(details, atRail(1, 0), atRail(1, h1), n, K.trussMember, K.trussMember, K.steel);
        } else {
          member(details, floor(t, rail, 0), floor(t, rail, K.railHeight), n, 0.075, 0.075, K.iron);
        }
      }
      const guard = [floor(min, rail, 0), floor(max, rail, 0), floor(max, rail, isSpan ? top(max) : K.railHeight), floor(min, rail, isSpan ? top(min) : K.railHeight)];
      for (const direction of [-1, 1]) face(barriers, guard.map(tuple), tuple(n.scale(direction)));
    }
    sincePier += len;
    const portal = start >= 0 && (i === start || i === start + 1);
    if ((!junction || i !== junction.station) && (portal || (i > 0 && sincePier >= K.pierPitch && groundAt(points[i]!.x, points[i]!.z) < points[i]!.y - 0.65))) {
      pier(i, portal);
      sincePier = 0;
    }
    if (isSpan) {
      for (let j = 0; j <= K.trussBays; j++) {
        const t = j / K.trussBays;
        const a = floor(t, -width, -0.27), b = floor(t, width, -0.27);
        const along = Vector3.Cross(n, UP);
        member(details, a, b, along, 0.16, 0.18, K.steel);
      }
    }
  }
  const end = points.length - 1;
  const setback = points[end - 1]!.subtract(points[end]!).normalize().scale(landingOpening);
  pier(end, false, setback);
}

/** Both street-facing signs follow the bowed chord. The center medallion hangs below the name band. */
function addBridgeSigns(scene: Scene, a: Vector3, b: Vector3): void {
  const mesh = emptyMesh(), sign = K.sign;
  const axis = b.subtract(a).normalize(), side = new Vector3(-axis.z, 0, axis.x);
  const mid = Vector3.Center(a, b), span = Vector3.Distance(a, b);
  const texture = new DynamicTexture("peabodySignArtwork", { width: 2048, height: 256 }, scene, true);
  const ctx = texture.getContext() as unknown as CanvasRenderingContext2D;
  ctx.fillStyle = "#201f20";
  ctx.fillRect(0, 0, 2048, 256);
  ctx.fillStyle = "#c8a56a";
  ctx.font = '48px Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [word, center] of [["VANDERBILT", 455], ["UNIVERSITY", 1337]] as const) {
    [...word].forEach((letter, i) => ctx.fillText(letter, center + (i - (word.length - 1) / 2) * 78, 35));
  }
  ctx.strokeStyle = "#c8a56a";
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(1920, 128, 119, 0, 2 * Math.PI); ctx.stroke();
  ctx.font = '170px Georgia, serif';
  ctx.fillText("V", 1920, 139);
  uploadOnce(texture);
  for (const direction of [-1, 1]) {
    const normal = side.scale(direction), forward = axis.scale(-direction);
    const halfLength = span * sign.widthFraction / 2;
    const vertex = (x: number, y: number, depth: number, u: number, v: number) => {
      const p = mid.add(forward.scale(x)).add(normal.scale(halfWidth + 0.25 + depth));
      p.y += y;
      return vert(mesh, tuple(p), tuple(normal), [u / 2048, 1 - v / 256]);
    };
    const crown = (x: number) => K.trussEndHeight + K.trussCrownRise * (1 - 4 * x * x / (span * span));
    let prevTop = 0, prevBottom = 0;
    for (let j = 0; j <= K.trussBays; j++) {
      const f = j / K.trussBays, x = (2 * f - 1) * halfLength;
      const bottom = vertex(x, crown(x) + 0.03, 0, 1792 * f, 70);
      const top = vertex(x, crown(x) + sign.bandHeight, 0, 1792 * f, 0);
      if (j) {
        tri(mesh, prevBottom, bottom, top, tuple(normal));
        tri(mesh, prevBottom, top, prevTop, tuple(normal));
      }
      prevTop = top; prevBottom = bottom;
    }
    const centerY = crown(0) + sign.bandHeight - sign.radius;
    const center = vertex(0, centerY, 0.035, 1920, 128);
    let previous = 0;
    for (let j = 0; j <= 48; j++) {
      const angle = j * Math.PI / 24, x = Math.cos(angle), y = Math.sin(angle);
      const rim = vertex(x * sign.radius, centerY + y * sign.radius, 0.035, 1920 + x * 125, 128 - y * 125);
      if (j) tri(mesh, center, previous, rim, tuple(normal));
      previous = rim;
    }
  }
  const mat = new StandardMaterial("peabodySignFinish", scene);
  mat.diffuseTexture = texture;
  mat.specularColor = Color3.Black();
  materialize(scene, "peabodyBridgeSigns", mesh, mat, false);
}

export function buildPeabodyBridge(scene: Scene, groundAt: (x: number, z: number) => number): void {
  const layout = peabodyBridgeLayout(groundAt);
  const layers = { structural: emptyMesh(), details: emptyMesh(), brickwork: emptyMesh(), fence: emptyMesh(), barriers: emptyMesh() };
  addBridgeSigns(scene, vec(layout.span[0]), vec(layout.span[1]));
  const main = [...layout.west, ...layout.east].map(vec);
  const branch = [...layout.werthan, layout.stair[1]].map(vec);
  const exit = branch[1]!.subtract(branch[0]!);
  addRoute(layers, main, groundAt, layout.west.length - 1, { station: 2, exit });
  // Start this run at the side of the main deck, so the paths meet without overlapping floors or rails.
  branch[0] = Vector3.Lerp(branch[0]!, branch[1]!, Math.min(1, halfWidth / Math.hypot(exit.x, exit.z)));
  addRoute(layers, branch, groundAt, -1, undefined, branch.length - 2);
  addRoute(layers, layout.mrbStair.map(vec), groundAt, -1, undefined, 0);
  const { structural, details, brickwork, fence, barriers } = layers;
  const mat = new StandardMaterial("peabodyBridgeFinish", scene);
  mat.specularColor = Color3.Black();
  materialize(scene, "peabodyBridgeDeck", structural, mat, true);
  for (let i = 0; i < brickwork.positions.length; i += 3) {
    const [x, y, z] = brickwork.positions.slice(i, i + 3) as V;
    const nx = brickwork.normals[i]!, nz = brickwork.normals[i + 2]!;
    const u = (Math.abs(nx) + Math.abs(nz) > 0 ? x * nz - z * nx : x);
    brickwork.uvs[i / 3 * 2] = u / CONFIG.facade.rothschildMasonry.width;
    brickwork.uvs[i / 3 * 2 + 1] = y / CONFIG.facade.rothschildMasonry.height;
  }
  const brickMat = new FacadeMaterials(scene).get(facadeKey("brick_wilson", "stone"));
  materialize(scene, "peabodyBridgePiers", brickwork, brickMat, true);
  materialize(scene, "peabodyBridgeTrusses", details, mat, false);
  const wireMat = new StandardMaterial("peabodyWire", scene);
  wireMat.backFaceCulling = false;
  wireMat.specularColor = Color3.Black();
  materialize(scene, "peabodyBridgeMesh", fence, wireMat, false);
  const guard = materialize(scene, "peabodyBridgeRailCollision", barriers, mat, true);
  guard.isVisible = false;
}

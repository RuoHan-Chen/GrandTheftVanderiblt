// Ground-level entrance parts: doors, P32 canopy, P33 loading dock, P36 steeple (guide sections 3 and 5).
// Pure functions writing into one vertex-colored MeshData, so they cost no draw calls.
import { CONFIG } from "../core/config";
import { tri, vert, type GablePlan, type MeshData, type V } from "./buildingGeometry";
import { addBox, frontOf, seeded } from "./buildingParts";
import type { BuildingEntrance } from "./buildingEntrances";
import { gothicArch } from "./buildingMasonry";

const K = CONFIG.entrances;
const stone = CONFIG.landmarkParts.stone;

export type DoorStyle = "wood" | "glass" | "house";

/** Door style by facade family: F1/F2/F5 wood in stone, F3/F4/F6 glass and steel, everything else a house door. */
export function doorStyle(family: string | undefined): DoorStyle {
  if (family === "F1" || family === "F2" || family === "F5") return "wood";
  if (family === "F3" || family === "F4" || family === "F6") return "glass";
  return "house";
}

/** Point d out from the wall (negative sign flips to the back wall) and o along it; boxes use yaw with sx = depth, sz = width. */
function frame(plan: GablePlan, back: boolean) {
  const f = frontOf(plan);
  const s = back ? -1 : 1;
  const nx = f.nx * s, nz = f.nz * s;
  const cx = plan.cx + nx * plan.halfAcross, cz = plan.cz + nz * plan.halfAcross;
  const box = (m: MeshData, d0: number, d1: number, o: number, w: number, y0: number, h: number, c: readonly number[]) => {
    addBox(m, cx + nx * (d0 + d1) / 2 - nz * o, y0, cz + nz * (d0 + d1) / 2 + nx * o, d1 - d0, h, w, f.yaw, c);
  };
  return { f, box, width: f.width };
}

/** Door set into the front wall, slabs slightly proud of the facade. sill is the door threshold above baseY. Centered unless a house. */
export function addEntranceDoor(m: MeshData, plan: GablePlan, family: string | undefined, baseY: number, sill: number, wallH: number, seed: string, size?: { width: number; height: number; paint?: BuildingEntrance["paint"]; glazed?: boolean; storefront?: BuildingEntrance["storefront"]; dividedLights?: boolean; sidelight?: number; sidelightWidth?: number; paleGlass?: boolean; painted?: boolean; wood?: boolean }): void {
  const k = K.door, style = size?.glazed ? "glass" : size?.wood ? "wood" : doorStyle(family);
  const { box, width } = frame(plan, false);
  const y = baseY + sill, avail = wallH - sill;
  if (!size && avail < k.minWallH) return;
  const house = style === "house";
  const dw = size?.width ?? (house ? k.houseW : k.w), dh = size?.height ?? Math.min(house ? k.houseH : k.h, avail - 0.4);
  const o = house && !size ? (seeded(seed)() * 2 - 1) * Math.max(0, width / 2 - dw - 0.5) * k.houseOffset * 2 : 0;
  const p = k.proud, e = -0.02; // inner faces sink into the wall so no gap shows
  if (size?.storefront === "halfGlazed") { // opt-in Lambda Chi entrance: light metal double doors, solid lower leaves and dark upper lights
    const s = K.storefront, f = s.frame, side = size.sidelight ?? s.sidelight;
    const frameTone = CONFIG.massing.tones.bensonTrim, leafTone = CONFIG.massing.tones.olinConcrete;
    const totalW = dw + side * 2 + f * 2;
    box(m, e, p * 0.5, o, totalW, y, dh + f, frameTone);
    for (const sg of [-1, 1]) {
      box(m, e, p, o + sg * (dw / 2 + f / 2), f, y, dh + f, frameTone);
      box(m, e, p, o + sg * (dw / 2 + f + side / 2), side - f, y + f, dh - f * 2, K.glass);
      box(m, e, p, o + sg * (totalW / 2 - f / 2), f, y, dh + f, frameTone);
      box(m, e, p * 1.15, o + sg * dw * 0.08, f * 0.6, y + dh * 0.36, dh * 0.1, s.metal);
      box(m, e, p * 0.9, o + sg * (dw / 4 + f * 0.2), dw / 2 - f * 1.6, y + f * 0.6, dh * 0.48, leafTone);
      box(m, e, p * 0.86, o + sg * (dw / 4 + f * 0.2), dw / 2 - f * 1.6, y + dh * 0.52, dh * 0.38, K.glass);
    }
    box(m, e, p, o, dw, y, f * 0.6, frameTone);
    box(m, e, p, o, f * 0.8, y, dh, frameTone);
    box(m, e, p, o, totalW, y + dh, f, frameTone);
    return;
  }
  if (size?.storefront) { // opt-in storefront: metal frame, two glass leaves, center mullion, transom, sidelights, push bars (Featheringill atrium)
    const s = K.storefront, f = s.frame, tr = s.transom, side = size.sidelightWidth ?? size.sidelight ?? s.sidelight;
    const frameTone = size.storefront === "ivory" ? CONFIG.massing.tones.bensonTrim : size.storefront === "green" ? K.green : s.metal;
    const totalW = dw + side * 2 + f * 2;
    const glassTone = size.dividedLights ? CONFIG.massing.tones.olinGlass : size.paleGlass ? CONFIG.massing.tones.towerGlassPale : K.glass;
    box(m, e, p * 0.5, o, totalW, y, dh + f, frameTone); // backing frame plate
    for (const sg of [-1, 1]) {
      box(m, e, p, o + sg * (dw / 2 + f / 2), f, y, dh + f, frameTone); // inner jambs
      box(m, e, p, o + sg * (dw / 2 + f + side / 2), side - f, y + f, dh - tr - f * 2, glassTone); // sidelight glass
      box(m, e, p, o + sg * (totalW / 2 - f / 2), f, y, dh + f, frameTone); // outer jambs
      box(m, e, p * 1.15, o + sg * dw * 0.08, f * 0.6, y + dh * 0.33, dh * 0.2, s.metal); // push bar, one per leaf
    }
    box(m, e, p, o, dw, y, f * 0.6, frameTone); // threshold rail
    box(m, e, p, o, f * 0.8, y, dh - tr, frameTone); // center mullion
    for (const sg of [-1, 1]) box(m, e, p * 0.85, o + sg * (dw / 4 + f * 0.2), dw / 2 - f * 1.6, y + f * 0.6, dh - tr - f, glassTone); // glass leaves
    box(m, e, p, o, totalW, y + dh - tr - f * 0.5, f, frameTone); // transom bar
    box(m, e, p * 0.85, o, totalW - f * 2, y + dh - tr + f * 0.5, tr - f, glassTone); // transom glass
    if (size.dividedLights) { // warm divided-light doors/sidelights rather than plate glass (AEPi entry)
      const mull = f * 0.55, leafW = dw / 2 - f * 1.6, glassY = y + f * 0.7, glassH = dh - tr - f * 1.25;
      for (const sg of [-1, 1]) {
        const leaf = o + sg * (dw / 4 + f * 0.2);
        box(m, e, p * 0.95, leaf, mull, glassY, glassH, frameTone);
        for (const frac of [1 / 3, 2 / 3]) box(m, e, p * 0.95, leaf, leafW, glassY + glassH * frac, mull, frameTone);
        const sidePane = o + sg * (dw / 2 + f + side / 2);
        for (const frac of [1 / 3, 2 / 3]) box(m, e, p * 0.95, sidePane, side - f * 1.5, y + f + (dh - tr - f * 2) * frac, mull, frameTone);
        box(m, e, p * 0.95, leaf, mull, y + dh - tr + f * 0.6, tr - f * 1.2, frameTone);
      }
    }
    box(m, e, p, o, totalW, y + dh, f, frameTone); // head
    return;
  }
  if (size?.painted) { // opt-in painted door: one bright solid leaf in a dark metal frame (Stevenson Mathematics red door)
    const s = K.painted;
    box(m, e, p * 0.5, o, dw + s.frame * 2, y, dh + s.frame, K.storefront.metal);
    box(m, e, p, o, dw, y, dh, s.color);
    box(m, e, p * 1.15, o + dw * s.handle, s.frame, y + dh * 0.42, dh * 0.12, K.storefront.metal); // pull handle
    return;
  }
  if (style === "wood") {
    const sw = k.surround;
    for (const s of [-1, 1]) box(m, e, p, o + s * (dw / 2 + sw / 2), sw, y, dh + k.lintel * 0.5, stone);
    box(m, e, p, o, dw + sw * 2, y + dh, k.lintel, stone);
    for (const s of [-1, 1]) box(m, e, p * 0.5, o + s * dw / 4, dw / 2 - 0.03, y, dh, size?.paint ? CONFIG.entrances[size.paint] : CONFIG.entrances.wood);
  } else if (style === "glass") {
    box(m, e, p * 0.7, o, dw + 0.2, y, dh + 0.15, K.steel);
    for (const s of [-1, 1]) box(m, e, p, o + s * dw / 4, dw / 2 - 0.1, y + 0.05, dh - 0.1, K.glass);
  } else {
    box(m, e, p * 0.4, o, dw, y, dh, size?.paint ? CONFIG.entrances[size.paint] : K.houseDoor);
    box(m, e, p * 0.7, o, dw + 0.3, y + dh, 0.15, CONFIG.landmarkParts.white); // simple trim over the door
  }
}

export function doorPlan(door: BuildingEntrance): GablePlan {
  return { cx: door.x, cz: door.z, ax: -door.nz, az: door.nx, half: door.width / 2, halfAcross: 0, rectangularity: 1, front: [door.nx, door.nz] };
}

/** Rectangular transom with a shallow radial fan over a solid wood door (opt-in Greek row entries). */
function addRectFanTransom(mesh: MeshData, door: BuildingEntrance): void {
  const { box } = frame(doorPlan(door), false);
  const p = K.door.proud, e = -0.02;
  const width = door.width + 0.34, height = 0.42, y0 = door.y + door.height + 0.08;
  const white = CONFIG.massing.tones.white, glass = CONFIG.massing.tones.glass;
  box(mesh, e, p, 0, width, y0, height, glass);
  const rail = 0.045, depth0 = p, depth1 = p + 0.035;
  box(mesh, depth0, depth1, 0, width, y0, rail, white);
  box(mesh, depth0, depth1, 0, width, y0 + height - rail, rail, white);
  for (const side of [-1, 1]) box(mesh, depth0, depth1, side * (width / 2 - rail / 2), rail, y0, height, white);
  const tx = -door.nz, tz = door.nx, d = p + 0.045;
  const at = (offset: number, y: number): V => [door.x + door.nx * d + tx * offset, y, door.z + door.nz * d + tz * offset];
  const normal: V = [door.nx, 0, door.nz];
  const spoke = (angleDeg: number): void => {
    const spread = 3.2 * Math.PI / 180, a = angleDeg * Math.PI / 180, r = height * 0.86, py = y0 + 0.035;
    const point = (angle: number): V => at(Math.cos(angle) * r, py + Math.sin(angle) * r);
    const pivot = at(0, py), left = point(a - spread), right = point(a + spread);
    for (const pts of [[pivot, left, right], [pivot, right, left]] as const) {
      const ids = pts.map((pt) => vert(mesh, pt, normal, [0, 0], white));
      tri(mesh, ids[0]!, ids[1]!, ids[2]!, normal);
    }
  };
  for (const angle of [25, 55, 90, 125, 155]) spoke(angle);
  for (const side of [-1, 1]) box(mesh, depth0, depth1, side * height * 0.86, rail * 0.7, y0, height, white);
}

export function addSitedEntranceDoor(mesh: MeshData, door: BuildingEntrance, family?: string): void {
  if (door.visual === false) return;
  if (!door.arch) {
    addEntranceDoor(mesh, doorPlan(door), family, door.y, 0, door.height, door.building, door);
    if (door.fanTransom) addRectFanTransom(mesh, door);
    return;
  }
  const { nx, nz, x, z, y, arch } = door;
  const { frame: trim, projection, leafOffset, samples } = CONFIG.massing.archDoor;
  const normal: V = [nx, 0, nz];
  const face = (width: number, height: number, d: number, color: readonly number[]): void => {
    const half = width / 2;
    const top = Array.from({ length: samples + 1 }, (_, i) => {
      const a = i * Math.PI / samples;
      const t = door.pointed ? 1 - (2 * i) / samples : Math.cos(a);
      return [half * t, height - arch + arch * (door.pointed ? gothicArch(t) : Math.sin(a))];
    });
    const points = [[-half, 0], [half, 0], ...top];
    const indices = points.map(([s, h]) => vert(mesh, [x + nx * d - nz * s!, y + h!, z + nz * d + nx * s!], normal, [0, 0], color));
    for (let i = 1; i < indices.length - 1; i++) tri(mesh, indices[0]!, indices[i]!, indices[i + 1]!, normal);
  };
  face(door.width + trim * 2, door.height + trim, projection, stone);
  const { fanlight } = door;
  face(door.width, door.height, projection + leafOffset,
    door.iron ? CONFIG.landmarkParts2.dark : door.paint ? CONFIG.entrances[door.paint] : fanlight ? CONFIG.massing.tones.white : K.wood);
  const { box } = frame(doorPlan(door), false);
  const { door: detail } = CONFIG.massing.collegiate;
  const depth = projection + leafOffset;
  if (door.iron) {
    const barColor = CONFIG.massing.tones.slate;
    for (let i = 1; i <= detail.ironBars; i++) {
      const t = (2 * i) / (detail.ironBars + 1) - 1;
      const height = door.height - arch + arch * gothicArch(t);
      const barWidth = t === 0 ? 2.4 * detail.barWidth : detail.barWidth;
      box(mesh, depth, depth + detail.barDepth, door.width * t / 2, barWidth, y, height, barColor);
    }
    for (const level of detail.crossbars) box(mesh, depth, depth + detail.barDepth * 2, 0, door.width, y + door.height * level, detail.barWidth * 2, barColor);
  } else if (fanlight) {
    const { margin, spokes, rows, columns } = CONFIG.massing.archDoor.fanlight;
    const paneRows = door.fanRows ?? rows, paneColumns = door.fanColumns ?? columns;
    const trimTone = CONFIG.massing.tones.white, glass = CONFIG.massing.tones.glass;
    const paneDepth = depth + leafOffset, spring = y + door.height - arch;
    const radius = door.width / 2 - margin;
    const point = (distance: number, high: number): V =>
      [x + nx * paneDepth + nz * distance, high, z + nz * paneDepth - nx * distance];
    const pivot = point(0, spring + margin);
    for (let i = 0; i < spokes; i++) {
      const a = i * Math.PI / spokes, b = (i + 1) * Math.PI / spokes;
      const arcPoint = (angle: number): V => point(radius * Math.cos(angle), spring + (arch - margin) * Math.sin(angle));
      const triangle = [pivot, arcPoint(a + margin / 3), arcPoint(b - margin / 3)];
      const ids = triangle.map((p) => vert(mesh, p, normal, [0, 0], glass));
      tri(mesh, ids[0]!, ids[1]!, ids[2]!, normal);
    }
    const paneH = (spring - y - margin * 2) / (paneRows + 1);
    const paneW = (door.width - margin * 2) / paneColumns;
    for (let row = 1; row <= paneRows; row++) for (let col = 0; col < paneColumns; col++) {
      box(mesh, depth, paneDepth, -radius + paneW * (col + 0.5), paneW - margin, y + paneH * row,
        paneH - margin, glass);
    }
    box(mesh, depth, paneDepth + leafOffset, 0, door.width, spring - margin / 2, margin, trimTone);
  } else if (door.glazed) {
    const g = CONFIG.massing.archDoor.glazing;
    const span = door.width * g.span, width = span / g.columns;
    for (let row = 0; row < g.rows; row++) for (let col = 0; col < g.columns; col++) {
      box(mesh, depth, depth + g.depth, -span / 2 + width * (col + 0.5), width - g.gap,
        y + door.height * (g.sill + row * g.paneH), door.height * g.paneH - g.gap, CONFIG.massing.tones.glass);
    }
  }
  if (door.hood) {
    const { hoodOver, hoodRise, hoodWidth } = detail;
    const length = door.width / 2 + trim + hoodOver;
    const at = (s: number, h: number): V => [x + nx * depth - nz * s, y + h, z + nz * depth + nx * s];
    const spring = door.height - arch / 2, peak = door.height + hoodRise;
    for (const side of [-1, 1]) {
      const start = side * length;
      box(mesh, 0, projection, start, hoodWidth * 2, y, spring, stone);
      const points = [at(start, spring), at(0, peak), at(0, peak + hoodWidth), at(start, spring + hoodWidth)];
      const ids = points.map((p) => vert(mesh, p, normal, [0, 0], stone));
      tri(mesh, ids[0]!, ids[1]!, ids[2]!, normal);
      tri(mesh, ids[0]!, ids[2]!, ids[3]!, normal);
    }
  }
}

/** Entrance canopy (P32): flat steel slab with a glass inset, on two columns at the outer corners. Skipped when the wall is too low. */
export function addEntranceCanopy(m: MeshData, plan: GablePlan, baseY: number, sill: number, eaveY: number): boolean {
  const k = K.canopy;
  const top = Math.min(baseY + sill + k.clear, eaveY - 0.3);
  if (eaveY - baseY < k.minWallH || top <= baseY + sill + K.door.h) return false;
  const { box } = frame(plan, false);
  const w = K.door.w + 2 * k.overhang;
  box(m, 0, k.depth, 0, w, top - k.thick, k.thick, K.steel);
  box(m, 0.1, k.depth - 0.1, 0, w - 0.4, top - k.thick + 0.01, k.thick + 0.02, K.glass);
  for (const s of [-1, 1]) box(m, k.depth - 0.25, k.depth - 0.25 + k.post, s * (w / 2 - 0.2), k.post, baseY - 0.1, top - baseY + 0.1 - k.thick, K.steel);
  return true;
}

/** Loading dock (P33) on the back wall: dark recess, roll door, platform and two bumpers. Skipped when the wall is too low. */
export function addLoadingDock(m: MeshData, plan: GablePlan, baseY: number, eaveY: number, seed: string): boolean {
  const k = K.dock;
  if (eaveY - baseY < k.minWallH) return false;
  const { box, width } = frame(plan, true);
  const o = (seeded(seed)() < 0.5 ? -1 : 1) * Math.max(0, width / 2 - k.bayW) * k.sideOffset * 2;
  const y = baseY + k.platformH, h = Math.min(k.bayH, eaveY - y - 0.3);
  box(m, -0.02, 0.08, o, k.bayW + 0.4, y - 0.05, h + 0.1, K.steel); // recess surround
  box(m, -0.02, 0.14, o, k.bayW - 0.2, y, h - 0.1, K.rollDoor);
  box(m, -0.02, k.platformDepth, o, k.bayW + 0.8, baseY - 0.2, k.platformH + 0.2, K.slab);
  for (const s of [-1, 1]) box(m, k.platformDepth, k.platformDepth + k.bumper, o + s * (k.bayW / 2 - 0.3), 0.3, y - 0.7, 0.5, K.bumper);
  return true;
}

/** Octagonal steeple (P36): short drum plus 8-sided cone, 3 to 8 m tall, at the plan center on the roof. */
export function addSteeple(m: MeshData, plan: GablePlan, roofY: number): number {
  const k = K.steeple;
  const r = Math.min(k.maxRadius, plan.halfAcross * k.radiusFrac);
  const h = Math.min(k.maxH, Math.max(k.minH, plan.halfAcross * 2 * k.hFrac));
  const drum = h * k.drumFrac, ring = Array.from({ length: k.seg }, (_, i) => (i / k.seg) * Math.PI * 2);
  const at = (a: number, rr: number, y: number): V => [plan.cx + Math.sin(a) * rr, y, plan.cz + Math.cos(a) * rr];
  const wall = K.slab, cap = K.cap;
  for (let i = 0; i < k.seg; i++) {
    const a0 = ring[i]!, a1 = ring[(i + 1) % k.seg]!, am = (a0 + a1) / 2;
    const n: V = [Math.sin(am), 0, Math.cos(am)];
    const q = [at(a0, r, roofY), at(a1, r, roofY), at(a1, r, roofY + drum), at(a0, r, roofY + drum)].map((p) => vert(m, p, n, [0, 0], wall));
    tri(m, q[0]!, q[1]!, q[2]!, n);
    tri(m, q[0]!, q[2]!, q[3]!, n);
    const cn: V = [Math.sin(am) * (h - drum), r, Math.cos(am) * (h - drum)]; // slope normal, normalized by tri/vert users
    const len = Math.hypot(cn[0], cn[1], cn[2]);
    const nn: V = [cn[0] / len, cn[1] / len, cn[2] / len];
    const t = [at(a0, r * 1.15, roofY + drum), at(a1, r * 1.15, roofY + drum), at(0, 0, roofY + h)].map((p) => vert(m, p, nn, [0, 0], cap));
    tri(m, t[0]!, t[1]!, t[2]!, nn);
  }
  return h;
}

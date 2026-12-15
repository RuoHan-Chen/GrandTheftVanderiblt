// More pure landmark parts (guide section 3: P01, P03, P21, P22, P23). Like buildingParts.ts they write into one vertex-colored MeshData.
import { CONFIG } from "../core/config";
import { addFlatRoof, addWalls, tri, vert, type GablePlan, type MeshData, type Pt, type RoofSlope, type V } from "./buildingGeometry";
import { addBox, addPyramid, frontOf } from "./buildingParts";

const K = CONFIG.landmarkParts2;
type Rgba = readonly number[];
interface StairCheek { color: Rgba; cap: Rgba; capH: number; over: number; top?: number; sloped?: boolean; width?: number }

/** Front frame: point at distance d out from the front wall and o along it. Boxes use yaw f.yaw with local x across (sx) and local z along (sz). */
function frame(plan: GablePlan) {
  const f = frontOf(plan);
  const tx = -f.nz, tz = f.nx;
  return { f, at: (d: number, o: number): [number, number] => [f.cx + f.nx * d + tx * o, f.cz + f.nz * d + tz * o] };
}

/** Fitted flights split the exact rise into equal steps (risers fixes their count). Default stairs keep the standard riser. */
export function stairProfile(riseTotal: number, exact: boolean, risers?: number): { n: number; rise: number; top: number } {
  const total = exact ? riseTotal : Math.min(riseTotal, K.stair.maxRise);
  const n = exact && risers ? Math.max(1, Math.round(risers)) : Math.max(1, Math.round(total / K.stair.rise));
  const rise = exact ? total / n : K.stair.rise;
  return { n, rise, top: n * rise };
}

/** Entrance stair (P01): landing, solid steps down to grade, and cheek walls that step down with the flight. Returns the step count. */
export function addEntranceStair(m: MeshData, plan: GablePlan, baseY: number, riseTotal: number, stone: Rgba, cheek?: StairCheek, minWidth: number = K.stair.minWidth, tread: number = K.stair.tread, exactRise = false, bare = false, risers?: number): number {
  const k = { ...K.stair, tread };
  const { n, rise, top } = stairProfile(riseTotal, exactRise, risers);
  const { f, at } = frame(plan);
  const w = Math.min(k.maxWidth, Math.max(minWidth, f.width * 0.25));
  const cheekW = cheek?.width ?? k.cheekW;
  const y0 = baseY - 0.3; // dip under the base so sloped ground shows no gap
  const place = (d0: number, d1: number, o: number, sx: number, h: number, sz: number, c: Rgba, capped = false) => {
    const [x, z] = at((d0 + d1) / 2, o);
    if (!capped || !cheek) { addBox(m, x, y0, z, sx, h + 0.3, sz, f.yaw, c); return; }
    addBox(m, x, y0, z, sx, h + 0.3 - cheek.capH, sz, f.yaw, cheek.color); // brick body, stone cap on top
    addBox(m, x, y0 + h + 0.3 - cheek.capH, z, sx + 2 * cheek.over, cheek.capH, sz + 2 * cheek.over, f.yaw, cheek.cap);
  };
  place(0, k.landing, 0, k.landing, top, w, stone);
  for (let i = 1; i < n; i++) {
    const d = k.landing + (i - 1) * k.tread; // step i is one riser lower than the one before it
    place(d, d + k.tread, 0, k.tread, top - i * rise, w, stone);
  }
  const reach = k.landing + (n - 1) * k.tread;
  for (const side of bare ? [] : [-1, 1]) {
    const o = side * (w / 2 + cheekW / 2);
    place(0, k.landing, o, k.landing, top + (cheek?.top ?? k.cheekTop), cheekW, stone, true);
    if (cheek?.sloped && n > 1) {
      const [sx, sz] = at(k.landing, o), grade = -rise / k.tread, norm = Math.hypot(grade, 1);
      const slope: RoofSlope = {
        normal: [-grade * f.nx / norm, 1 / norm, -grade * f.nz / norm],
        offset: (x, z) => grade * ((x - sx) * f.nx + (z - sz) * f.nz),
      };
      const slab = (half: number): Pt[] => [at(k.landing, o - half), at(reach, o - half), at(reach, o + half), at(k.landing, o + half)];
      const y = baseY + top + (cheek.top ?? k.cheekTop);
      addWalls(m, slab(cheekW / 2), y0, y - cheek.capH, cheekW, top, false, { color: cheek.color, slope });
      const cap = slab(cheekW / 2 + cheek.over);
      addWalls(m, cap, y - cheek.capH, y, cheekW, top, false, { color: cheek.cap, slope, slopeBase: true });
      addFlatRoof(m, cap, [], y, cheek.cap, () => [0, 1, 2, 0, 2, 3], slope);
      continue;
    }
    for (let i = 1; i < n; i += 2) { // every second step keeps the count down
      const d = k.landing + (i - 1) * k.tread;
      place(d, Math.min(d + 2 * k.tread, reach + k.tread), o, Math.min(2 * k.tread, reach + k.tread - d), top - i * rise + (cheek?.top ?? k.cheekTop), cheekW, stone, true);
    }
  }
  return n;
}

/** Small shed porch (P03): deck, steps, two thin posts and a dark roof slab. Roof stays under eaveH. */
export function addPorch(m: MeshData, plan: GablePlan, baseY: number, eaveH: number, white: Rgba, roof: Rgba): void {
  const k = K.porch;
  const { f, at } = frame(plan);
  const h = Math.min(k.roofH, eaveH - 0.4), y0 = baseY - 0.3;
  const box = (d: number, o: number, sx: number, yb: number, sy: number, sz: number, c: Rgba) => { const [x, z] = at(d, o); addBox(m, x, yb, z, sx, sy, sz, f.yaw, c); };
  box(k.depth / 2, 0, k.depth, y0, k.deckH + 0.3, k.width, white);
  const sd = 0.3;
  for (let i = 0; i < k.steps; i++) box(k.depth + sd * (i + 0.5), 0, sd, y0, k.deckH * (1 - (i + 1) / (k.steps + 1)) + 0.3, k.width * 0.6, white);
  for (const o of [-1, 1]) box(k.depth - k.post, o * (k.width / 2 - k.post), k.post, baseY + k.deckH, h - k.deckH, k.post, white);
  box(k.depth / 2 + 0.1, 0, k.depth + 0.2, baseY + h, k.roofT, k.width + 0.2, roof);
}

/** Frustum from one rectangle to a smaller one on the plan axes, with outward normals. */
function addRectFrustum(m: MeshData, plan: GablePlan, y0: number, hu0: number, hw0: number, y1: number, hu1: number, hw1: number, c: Rgba): void {
  const pt = (u: number, w: number, y: number): V => [plan.cx + plan.ax * u - plan.az * w, y, plan.cz + plan.az * u + plan.ax * w];
  const sides = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const; // outward (u, w) directions
  for (const [du, dw] of sides) {
    const run = du !== 0 ? hu0 - hu1 : hw0 - hw1, rise = y1 - y0, len = Math.hypot(run, rise);
    const ou = du, ow = dw; // outward horizontal dir in (u, w)
    const n: V = [(plan.ax * ou - plan.az * ow) * (rise / len), run / len, (plan.az * ou + plan.ax * ow) * (rise / len)];
    const cor = (hu: number, hw: number, y: number, s: number): V => pt(du !== 0 ? du * hu : s * hu, dw !== 0 ? dw * hw : s * hw, y);
    const q = [cor(hu0, hw0, y0, -1), cor(hu0, hw0, y0, 1), cor(hu1, hw1, y1, 1), cor(hu1, hw1, y1, -1)].map((p) => vert(m, p, n, [0, 0], c));
    tri(m, q[0]!, q[1]!, q[2]!, n);
    tri(m, q[0]!, q[2]!, q[3]!, n);
  }
  const top: V = [0, 1, 0];
  const t = [pt(-hu1, -hw1, y1), pt(hu1, -hw1, y1), pt(hu1, hw1, y1), pt(-hu1, hw1, y1)].map((p) => vert(m, p, top, [0, 0], c));
  tri(m, t[0]!, t[1]!, t[2]!, top);
  tri(m, t[0]!, t[2]!, t[3]!, top);
}

/** Mansard roof (P21): steep lower slope, shallow upper slope, slate, with dormers along both long sides. Returns the dormer count. */
export function addMansard(m: MeshData, plan: GablePlan, eaveY: number, slate: Rgba, trim: Rgba): number {
  const k = K.mansard;
  const lowerRun = k.lowerH / Math.tan((k.lowerAngleDeg * Math.PI) / 180);
  const run2 = Math.max(0, Math.min(k.upperRun, plan.halfAcross - lowerRun - k.minTopHalf));
  const hu0 = plan.half, hw0 = plan.halfAcross, hu1 = hu0 - lowerRun, hw1 = hw0 - lowerRun;
  const y1 = eaveY + k.lowerH;
  addRectFrustum(m, plan, eaveY, hu0, hw0, y1, hu1, hw1, slate);
  addRectFrustum(m, plan, y1, hu1, hw1, y1 + k.upperH, hu1 - run2, hw1 - run2, slate);
  const yaw = Math.atan2(plan.ax, plan.az), s = k.dormerSize;
  const count = Math.max(0, Math.floor((plan.half * 2 - 2) / k.dormerEvery));
  let made = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * k.dormerEvery;
      const w = side * (hw0 - lowerRun * 0.45);
      const x = plan.cx + plan.ax * u - plan.az * w, z = plan.cz + plan.az * u + plan.ax * w;
      addBox(m, x, eaveY + k.lowerH * 0.2, z, s, s, s, yaw, trim);
      addPyramid(m, x, eaveY + k.lowerH * 0.2 + s, z, s / 2 + 0.1, k.dormerCap, yaw, slate);
      made++;
    }
  }
  return made;
}

/** Square tower base position: toward the front center (centered) or at the front corner. */
function towerSpot(plan: GablePlan, size: number, corner: boolean): { x: number; z: number; yaw: number } {
  const f = frontOf(plan);
  const tx = -f.nz, tz = f.nx;
  const d = plan.halfAcross - size / 2 - 0.2, o = corner ? plan.half - size / 2 - 0.2 : 0;
  return { x: plan.cx + f.nx * d + tx * o, z: plan.cz + f.nz * d + tz * o, yaw: f.yaw };
}

/** Bell tower (P22): tan shaft, 4x4 grid of dark vents under the cap, stone cap and a thin copper spire. */
export function addBellTower(m: MeshData, plan: GablePlan, baseY: number, tan: Rgba, vent: Rgba, stone: Rgba, copper: Rgba): void {
  const k = K.bell;
  const { x, z, yaw } = towerSpot(plan, k.size, false);
  addBox(m, x, baseY, z, k.size, k.shaft, k.size, yaw, tan);
  const s = Math.sin(yaw), co = Math.cos(yaw), off = k.size / 2 + 0.03, vy = baseY + k.shaft - 0.5 - k.ventGrid * k.ventPitch;
  for (const [lx, lz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
    for (let r = 0; r < k.ventGrid; r++) for (let c = 0; c < k.ventGrid; c++) {
      const a = (c - (k.ventGrid - 1) / 2) * k.ventPitch;
      const lxp = lx === 0 ? a : lx * off, lzp = lz === 0 ? a : lz * off;
      addBox(m, x + lxp * co + lzp * s, vy + r * k.ventPitch, z - lxp * s + lzp * co, lx === 0 ? k.ventSize : 0.08, k.ventSize, lx === 0 ? 0.08 : k.ventSize, yaw, vent);
    }
  }
  addBox(m, x, baseY + k.shaft, z, k.size + 0.4, 0.4, k.size + 0.4, yaw, stone);
  addPyramid(m, x, baseY + k.shaft + 0.4, z, 0.7, k.spire, yaw, copper);
}

/** Gothic tower (P23): tall brick shaft at the front corner, limestone band, narrow window slots, steep pyramidal cap. */
export function addGothicTower(m: MeshData, plan: GablePlan, baseY: number, brick: Rgba, stone: Rgba, slot: Rgba, cap: Rgba): void {
  const k = K.gothic;
  const { x, z, yaw } = towerSpot(plan, k.size, true);
  addBox(m, x, baseY, z, k.size, k.shaft, k.size, yaw, brick);
  addBox(m, x, baseY + k.shaft * k.bandAt, z, k.size + 0.3, k.bandH, k.size + 0.3, yaw, stone);
  const s = Math.sin(yaw), co = Math.cos(yaw), off = k.size / 2 + 0.03, sy = baseY + k.shaft * k.bandAt + k.bandH + 0.4;
  for (const [lx, lz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
    addBox(m, x + (lx * co + lz * s) * off, sy, z + (-lx * s + lz * co) * off, lx === 0 ? k.slotW : 0.08, k.slotH, lx === 0 ? 0.08 : k.slotW, yaw, slot);
  }
  addBox(m, x, baseY + k.shaft, z, k.size + 0.6, 0.4, k.size + 0.6, yaw, stone);
  addPyramid(m, x, baseY + k.shaft + 0.4, z, (k.size + 0.6) / 2, k.cap, yaw, cap);
}

/** Pointed-arch portal (guide P01 note, Kirkland): stone frame and dark opening as flat pointed polygons on the front wall, flanked by piers with pinnacles. sill is the height of the door floor above baseY. */
export function addPortal(m: MeshData, plan: GablePlan, baseY: number, sill: number, stone: Rgba): void {
  const k = K.portal;
  const { f, at } = frame(plan);
  const n: V = [f.nx, 0, f.nz];
  const pointed = (d: number, w: number, side: number, apex: number, c: Rgba) => {
    const hw = w / 2, y0 = baseY + sill - 0.3;
    const pts: [number, number][] = [[-hw, 0], [hw, 0], [hw, side], [0, apex], [-hw, side]];
    const ids = pts.map(([o, h]) => { const [x, z] = at(d, o); return vert(m, [x, y0 + h, z], n, [0, 0], c); });
    tri(m, ids[0]!, ids[1]!, ids[2]!, n); tri(m, ids[0]!, ids[2]!, ids[3]!, n); tri(m, ids[0]!, ids[3]!, ids[4]!, n);
  };
  pointed(k.out, k.width, k.sideH, k.apexH, stone);
  pointed(k.out * 2, k.openW, k.openSide, k.openApex, K.dark);
  for (const side of [-1, 1]) {
    const o = side * (k.width / 2 + k.pierW / 2 - 0.1), [x, z] = at(k.pierW / 2, o);
    addBox(m, x, baseY + sill - 0.3, z, k.pierW, k.pierH, k.pierW, f.yaw, stone);
    addPyramid(m, x, baseY + sill - 0.3 + k.pierH, z, k.pierW / 2, k.pinnacle, f.yaw, stone);
  }
}

/** Tall battlement (Kirkland): a cornice band, a solid parapet centered on every ring edge, and merlons along its top. eaveY is the roof line. */
export function addBattlement(m: MeshData, ring: readonly Pt[], eaveY: number, stone: Rgba): void {
  const k = K.battlement;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!, [x1, z1] = ring[(i + 1) % ring.length]!;
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const yaw = Math.atan2(dx, dz), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    addBox(m, mx, eaveY - k.band, mz, k.thick + 2 * k.over, k.band, len + k.thick + 2 * k.over, yaw, stone);
    addBox(m, mx, eaveY, mz, k.thick, k.wall, len + k.thick, yaw, stone);
    const count = Math.max(1, Math.round(len / k.pitch)), step = len / count;
    for (let j = 0; j < count; j++) {
      const t = ((j + 0.5) * step) / len;
      addBox(m, x0 + dx * t, eaveY + k.wall, z0 + dz * t, k.thick, k.merlonH, Math.min(k.merlonW, step * 0.6), yaw, stone);
    }
  }
}

/** Low semicircular wall bulging toward (nx, nz), centered on (cx, cz). groundAt keeps each block on the terrain. */
export function addArcWall(m: MeshData, cx: number, cz: number, nx: number, nz: number, radius: number, groundAt: (x: number, z: number) => number, stone: Rgba, cap?: { height: number; cap: Rgba; capH: number; over: number }, depth = 1): void {
  const k = K.arcWall, h = cap?.height ?? k.height;
  const tx = -nz, tz = nx;
  const pt = (a: number): [number, number] => [cx + radius * (depth * Math.cos(a) * nx + Math.sin(a) * tx), cz + radius * (depth * Math.cos(a) * nz + Math.sin(a) * tz)];
  for (let i = 0; i < k.segs; i++) {
    const [x0, z0] = pt(-Math.PI / 2 + (Math.PI * i) / k.segs), [x1, z1] = pt(-Math.PI / 2 + (Math.PI * (i + 1)) / k.segs);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0) + 0.05;
    const g = groundAt(mx, mz);
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    addBox(m, mx, g - 0.3, mz, k.thick, h + 0.3 - (cap?.capH ?? 0), len, yaw, stone);
    if (cap) addBox(m, mx, g + h - cap.capH, mz, k.thick + 2 * cap.over, cap.capH, len, yaw, cap.cap); // stone cap
  }
}

type Profile = readonly (readonly [number, number])[];

/** Extrude a star-shaped profile (across, y) between depths d0 and d1 along the outward normal. The hub must see every edge. */
function addProfilePrism(m: MeshData, at: (a: number, y: number, d: number) => V, n: V, t: V, pts: Profile, hub: readonly [number, number], d0: number, d1: number, color: Rgba): void {
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const [a0, y0] = pts[i]!, [a1, y1] = pts[(i + 1) % pts.length]!; area += a0 * y1 - a1 * y0; }
  const ccw = area > 0 ? 1 : -1;
  for (const [d, sign] of [[d1, 1], [d0, -1]] as const) {
    const fn: V = [n[0] * sign, 0, n[2] * sign];
    const h = vert(m, at(hub[0], hub[1], d), fn, [0, 0], color);
    for (let i = 0; i < pts.length; i++) {
      const [a0, y0] = pts[i]!, [a1, y1] = pts[(i + 1) % pts.length]!;
      if (Math.abs((a0 - hub[0]) * (y1 - hub[1]) - (a1 - hub[0]) * (y0 - hub[1])) < 1e-9) continue;
      tri(m, h, vert(m, at(a0, y0, d), fn, [0, 0], color), vert(m, at(a1, y1, d), fn, [0, 0], color), fn);
    }
  }
  for (let i = 0; i < pts.length; i++) {
    const [a0, y0] = pts[i]!, [a1, y1] = pts[(i + 1) % pts.length]!;
    const len = Math.hypot(a1 - a0, y1 - y0);
    if (len < 1e-9) continue;
    const na = ccw * (y1 - y0) / len, ny = -ccw * (a1 - a0) / len;
    const sn: V = [t[0] * na, ny, t[2] * na];
    const q = [at(a0, y0, d0), at(a1, y1, d0), at(a1, y1, d1), at(a0, y0, d1)].map((p) => vert(m, p, sn, [0, 0], color));
    tri(m, q[0]!, q[1]!, q[2]!, sn); tri(m, q[0]!, q[2]!, q[3]!, sn);
  }
}

/** Masonry parapet gable (opt-in, Garland Hall): the end wall continues above its pitched roof as a coped parapet with corner
 * kneelers and a flat apex. (x, z) is the gable centre on the wall face, (nx, nz) its outward normal, heights are world y. */
export function addParapetGable(m: MeshData, x: number, z: number, nx: number, nz: number, eaveY: number,
  g: { width: number; rise: number; above: number; apex: number; kneeler: readonly [number, number]; foot?: number; curve?: boolean; coping?: Rgba; uncapped?: true }, brick: Rgba, stone: Rgba): void {
  const P = CONFIG.massing.parapetGable;
  const n: V = [nx, 0, nz], t: V = [nz, 0, -nx];
  const at = (a: number, y: number, d: number): V => [x + t[0] * a + nx * d, eaveY + y, z + t[2] * a + nz * d];
  const h = g.width / 2, [kw, kh] = g.kneeler, top = g.rise + g.above, ap = g.apex / 2, foot = g.foot ?? P.foot;
  let wall: Profile;
  if (g.curve) {
    const shoulder = Math.max(0.1, h - kw), samples = 24;
    const arch: [number, number][] = [];
    for (let i = 0; i <= samples; i++) {
      const a = shoulder - 2 * shoulder * i / samples;
      const y = kh + (top - kh) * Math.sqrt(Math.max(0, 1 - (a / shoulder) ** 2));
      arch.push([a, y]);
    }
    wall = [[-h, -foot], [h, -foot], [h, kh], ...arch, [-h, kh]];
  } else {
    wall = [[-h, -foot], [h, -foot], [h, kh], [h - kw, kh], [ap, top], [-ap, top], [-h + kw, kh], [-h, kh]];
  }
  addProfilePrism(m, at, n, t, wall, [0, -foot], P.out - P.thick, P.out, brick);
  // Stone coping along the kneeler tops, both rakes and the apex, a little wider than the wall.
  if (g.uncapped) return;
  const crest = wall.slice(2);
  for (let i = 0; i < crest.length - 1; i++) {
    const [a0, y0] = crest[i]!, [a1, y1] = crest[i + 1]!;
    const len = Math.hypot(a1 - a0, y1 - y0), oa = -(y1 - y0) / len * P.coping, oy = (a1 - a0) / len * P.coping;
    const up = oy < 0 ? -1 : 1; // offset away from the wall body (upward)
    const strip: Profile = [[a0, y0], [a1, y1], [a1 + oa * up, y1 + oy * up], [a0 + oa * up, y0 + oy * up]];
    addProfilePrism(m, at, n, t, strip, strip[0]!, P.out - P.thick - P.copingOver, P.out + P.copingOver, g.coping ?? stone);
  }
}

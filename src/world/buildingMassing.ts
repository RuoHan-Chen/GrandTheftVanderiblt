// Photo-fit massing: turns a spec's volumes into walls, roofs and a tower. Pure math plus mesh writes, no Babylon.
import { CONFIG } from "../core/config";
import { gridPoint } from "../../shared/grid";
import { addBoulder, icosphere, rng } from "./boulderGeometry";
import { addGrassTuft } from "./grassTufts";
import type { ArchDoor, ArchHood, ClassicalColumn, FoldedCanopy, InterlockingRoof, InterlockingRoofPart, Loggia, Massing, Portico, Ramp, RoundAwning, Slab, SlabTone, Stair, Volume } from "../../shared/buildingSpecs";
import { addFlatRoof, addWalls, detailOf, tri, vert, type Earcut, type GablePlan, type MeshData, type Pt, type RoofSlope, type V } from "./buildingGeometry";
import { addPassage, addRoofCoping, addStoneCrown, addStoneRibs, face, gothicArch } from "./buildingMasonry";
import { addCloisterBay, addCoveredVault } from "./buildingVault";
import { addAshlarPlinth, addFeatureWindow, addGableDormers, addOpenLantern, addQuoins, featureWindowFace, towerWindows } from "./buildingCollegiate";
import { addBelfryCrown, addBelfryShaft } from "./buildingBelfry";
import { addGroundPavement, pavementLift } from "./buildingPaving";
import { addCafeTable, addCourtFinish } from "./buildingCafe";
import { addSitedWalls, terrainSurfaceAt } from "./buildingFacadeGrade";
import { doorOpening, openingsOverlap, windowAgainstCorner, windowBeyondWall, type FacadeOpening } from "./buildingFacadeOpenings";
import type { BuildingEntrance } from "./buildingEntrances";
import { addArcWall, addBattlement, addEntranceStair, addParapetGable, addPortal, stairProfile } from "./buildingParts2";
import { bufferPolyline } from "./pathsGeometry";
import { addBand, addBox, addClockTower, addCylinder, addDome, addParapet, addPlinthAndBands, addPyramid } from "./buildingParts";

import { addWestEndTower } from "./westEndTower";
import { addSpiralStair } from "./spiralStair";
import { addMansardDormer, addMansardRoof, addTurretRoof } from "./buildingMansard";
import { addStadiumBowl } from "./stadiumBowl";
import { addCurtainGable, addRoofStrips } from "./recCenterParts";

const F = CONFIG.facade;
const K = CONFIG.landmarkParts;
const M = CONFIG.massing;
const RAD = Math.PI / 180;

export { gridPoint }; // lives in shared/grid.ts so the lidar fitter uses the same math

export function volumeRing(grid: number, v: Volume): Pt[] {
  const [u0, u1] = v.u, [w0, w1] = v.w;
  const c = v.chamfer ?? 0;
  const corners = v.outline ?? (c > 0
    ? [[u0 + c, w0], [u1 - c, w0], [u1, w0 + c], [u1, w1 - c], [u1 - c, w1], [u0 + c, w1], [u0, w1 - c], [u0, w0 + c]] as Pt[]
    : [[u0, w0], [u1, w0], [u1, w1], [u0, w1]] as Pt[]);
  const uc = (u0 + u1) / 2, wc = (w0 + w1) / 2, [cx, cz] = gridPoint(grid, uc, wc);
  return v.turn && !v.outline
    ? corners.map(([u, w]) => { const [x, z] = gridPoint(grid + v.turn!, u - uc, w - wc); return [cx + x, cz + z] as Pt; })
    : corners.map(([u, w]) => gridPoint(grid, u, w));
}

export function volumePlan(grid: number, v: Volume): GablePlan {
  const alongU = v.ridgeAlong === "u", g = grid + (v.turn ?? 0);
  const [cx, cz] = gridPoint(grid, (v.u[0] + v.u[1]) / 2, (v.w[0] + v.w[1]) / 2);
  const [ax, az] = alongU ? gridPoint(g, 1, 0) : gridPoint(g, 0, 1);
  const du = (v.u[1] - v.u[0]) / 2, dw = (v.w[1] - v.w[0]) / 2;
  return { cx, cz, ax, az, half: alongU ? du : dw, halfAcross: alongU ? dw : du, rectangularity: 1 };
}

/** Compact clipped shrub: a squashed, slightly irregular icosphere with faceted evergreen shading. */
function addShrub(m: MeshData, grid: number, shrub: NonNullable<Massing["shrubs"]>[number], groundAt: (x: number, z: number) => number): void {
  const [x, z] = gridPoint(grid, shrub.u, shrub.w), rand = rng(shrub.seed), base = groundAt(x, z) + (shrub.y ?? 0);
  const { points, faces } = icosphere(1);
  const world = points.map((p): V => {
    const jitter = 0.9 + rand() * 0.16;
    return [x + p[0] * shrub.rx * jitter, base + shrub.h * 0.48 + p[1] * shrub.h * 0.48 * jitter, z + p[2] * shrub.rz * jitter];
  });
  const leaf = shrub.dry ? [0.43, 0.34, 0.19, 1] as const : [0.18, 0.31, 0.15, 1] as const;
  for (const [ia, ib, ic] of faces) {
    const a = world[ia]!, b = world[ib]!, c = world[ic]!;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let n: V = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    const shade = 0.78 + rand() * 0.36;
    const rgba = [leaf[0] * shade, leaf[1] * shade, leaf[2] * shade, 1];
    const va = vert(m, a, n, [0, 0], rgba), vb = vert(m, b, n, [0, 0], rgba), vc = vert(m, c, n, [0, 0], rgba);
    tri(m, va, vb, vc, n);
  }
}

/** Hipped roof over a gable plan: four slopes, ridge shortened by the half width at both ends (45 degree hips). */
export function addHipRoof(m: MeshData, p: GablePlan, eaveY: number, ridgeH: number, rgba: readonly number[], overhang = 0.3, glazed = false,
  seams?: { seam: number; rib: number; ribDark: number; hipLift: number }, roofSoffit = false): void {
  const px = -p.az, pz = p.ax;
  const L = p.half + overhang, W = p.halfAcross + overhang, R = Math.max(0, L - W);
  if (seams && !glazed) addHipSeams(m, p, eaveY, ridgeH, rgba, L, W, R, seams);
  const pt = (s: number, t: number, y: number, len = L): V => [p.cx + p.ax * len * s + px * W * t, y, p.cz + p.az * len * s + pz * W * t];
  if (roofSoffit) face(m, [pt(-1, -1, eaveY), pt(1, -1, eaveY), pt(1, 1, eaveY), pt(-1, 1, eaveY)], [0, -1, 0], M.tones.stone);
  const ry = eaveY + ridgeH;
  const roofFace = (pts: V[]): void => {
    const [a, b, c] = pts as [V, V, V];
    const u: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    face(m, pts, n, glazed ? M.roofGlass.frameColor : rgba);
    if (!glazed) return;
    const [left, right, ridgeRight] = pts as [V, V, V];
    const ridgeLeft = pts[3] ?? ridgeRight;
    const glass = M.roofGlass;
    const span = Math.hypot(right[0] - left[0], right[2] - left[2]);
    const cols = Math.max(1, Math.round(span / glass.pane));
    const rows = Math.max(1, Math.round(Math.hypot(W, ridgeH) / glass.pane));
    const panePoint = (u: number, v: number): V => {
      const p: V = [0, 0, 0];
      for (const k of [0, 1, 2] as const) {
        const eave = left[k] + (right[k] - left[k]) * u;
        const ridge = ridgeLeft[k] + (ridgeRight[k] - ridgeLeft[k]) * u;
        p[k] = eave + (ridge - eave) * v + n[k] * glass.lift;
      }
      return p;
    };
    const inset = glass.frame / (2 * glass.pane);
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const u0 = (col + inset) / cols, u1 = (col + 1 - inset) / cols;
      const v0 = (row + inset) / rows, v1 = (row + 1 - inset) / rows;
      face(detailOf(m), [panePoint(u0, v0), panePoint(u1, v0), panePoint(u1, v1), panePoint(u0, v1)], n, glass.glazing);
    }
  };
  for (const t of [-1, 1]) {
    const front = [pt(-1, t, eaveY), pt(1, t, eaveY), pt(1, 0, ry, R)];
    if (R > 0) front.push(pt(-1, 0, ry, R));
    roofFace(front);
  }
  for (const s of [-1, 1]) roofFace([pt(s, -1, eaveY), pt(s, 1, eaveY), pt(s, 0, ry, R)]);
}

/** Opt-in standing seams on a hip roof (Divinity School copper): dark ribs run from the eave straight up each slope and stop at the hip line. */
function addHipSeams(m: MeshData, p: GablePlan, eaveY: number, ridgeH: number, rgba: readonly number[], L: number, W: number, R: number,
  s: { seam: number; rib: number; ribDark: number; hipLift: number }): void {
  const det = detailOf(m), px = -p.az, pz = p.ax;
  const dark = [rgba[0]! * s.ribDark, rgba[1]! * s.ribDark, rgba[2]! * s.ribDark, 1];
  const at = (along: number, across: number, y: number): V => [p.cx + p.ax * along + px * across, y + s.hipLift, p.cz + p.az * along + pz * across];
  const strip = (a: V, b: V, c: V, d: V): void => {
    const e1: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2: V = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n: V = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...n) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    face(det, [a, b, c, d], n, dark);
  };
  const run = L - R; // plan distance from an end eave to the ridge end, equal to W unless the hip is a pyramid
  for (const t of [-1, 1]) { // long slopes: rib at along x climbs from across W to the hip line
    for (const [, r0, r1] of seamPanels(2 * L, s.seam, s.rib).slice(0, -1)) {
      const x0 = -L + r0, x1 = -L + r1, x = (x0 + x1) / 2;
      const top = Math.abs(x) > R ? W * (Math.abs(x) - R) / run : 0;
      if (top >= W - s.rib) continue;
      const y = (a: number): number => eaveY + ridgeH * (1 - a / W);
      strip(at(x0, t * W, eaveY), at(x1, t * W, eaveY), at(x1, t * top, y(top)), at(x0, t * top, y(top)));
    }
  }
  for (const e of [-1, 1]) { // end slopes: rib at across c runs in from the end eave to the hip line
    for (const [, r0, r1] of seamPanels(2 * W, s.seam, s.rib).slice(0, -1)) {
      const c0 = -W + r0, c1 = -W + r1, c = (c0 + c1) / 2;
      const stop = R + run * Math.abs(c) / W;
      if (stop >= L - s.rib) continue;
      const y = (along: number): number => eaveY + ridgeH * (L - along) / run;
      strip(at(e * L, c0, eaveY), at(e * L, c1, eaveY), at(e * stop, c1, y(stop)), at(e * stop, c0, y(stop)));
    }
  }
}

/** Adaptively clipped union of hip and cross-gable roof planes. The visible surface is the highest piecewise-planar roof at each plan point. */
function addInterlockingRoof(m: MeshData, grid: number, spec: InterlockingRoof, baseY: number): void {
  const overhang = spec.overhang ?? 0.3, rgba = M.tones[spec.tone];
  const expand = (r: InterlockingRoofPart): InterlockingRoofPart => ({ ...r, u: [r.u[0] - overhang, r.u[1] + overhang], w: [r.w[0] - overhang, r.w[1] + overhang] });
  const hip = expand(spec.hip), gables = spec.gables.map(expand), parts = [hip, ...gables];
  const inside = (r: InterlockingRoofPart, u: number, w: number): boolean => u >= r.u[0] && u <= r.u[1] && w >= r.w[0] && w <= r.w[1];
  const gableHeight = (r: InterlockingRoofPart, u: number, w: number): number => {
    const alongU = r.ridgeAlong === "u";
    const across = alongU ? w : u, centre = alongU ? (r.w[0] + r.w[1]) / 2 : (r.u[0] + r.u[1]) / 2;
    const halfAcross = alongU ? (r.w[1] - r.w[0]) / 2 : (r.u[1] - r.u[0]) / 2;
    return spec.eave + r.ridge * Math.max(0, 1 - Math.abs(across - centre) / halfAcross);
  };
  const hipHeight = (r: InterlockingRoofPart, u: number, w: number): number => {
    const alongU = r.ridgeAlong === "u";
    const halfAlong = alongU ? (r.u[1] - r.u[0]) / 2 : (r.w[1] - r.w[0]) / 2;
    const halfAcross = alongU ? (r.w[1] - r.w[0]) / 2 : (r.u[1] - r.u[0]) / 2;
    const along = alongU ? u : w, across = alongU ? w : u;
    const alongCentre = alongU ? (r.u[0] + r.u[1]) / 2 : (r.w[0] + r.w[1]) / 2;
    const acrossCentre = alongU ? (r.w[0] + r.w[1]) / 2 : (r.u[0] + r.u[1]) / 2;
    const inset = r.hipInset ?? halfAcross;
    const ridgeHalf = Math.max(0, halfAlong - inset);
    const endRun = Math.max(0, Math.abs(along - alongCentre) - ridgeHalf);
    const acrossRun = Math.abs(across - acrossCentre);
    const endSlope = inset > 1e-6 ? endRun / inset : 0;
    const acrossSlope = acrossRun / halfAcross;
    return spec.eave + r.ridge * Math.max(0, 1 - Math.max(endSlope, acrossSlope));
  };
  const hipKey = (r: InterlockingRoofPart, u: number, w: number): string => {
    const alongU = r.ridgeAlong === "u";
    const halfAlong = alongU ? (r.u[1] - r.u[0]) / 2 : (r.w[1] - r.w[0]) / 2;
    const halfAcross = alongU ? (r.w[1] - r.w[0]) / 2 : (r.u[1] - r.u[0]) / 2;
    const along = alongU ? u : w, across = alongU ? w : u;
    const alongCentre = alongU ? (r.u[0] + r.u[1]) / 2 : (r.w[0] + r.w[1]) / 2;
    const acrossCentre = alongU ? (r.w[0] + r.w[1]) / 2 : (r.u[0] + r.u[1]) / 2;
    const inset = r.hipInset ?? halfAcross, ridgeHalf = Math.max(0, halfAlong - inset);
    const endSign = Math.abs(along - alongCentre) <= ridgeHalf + 1e-6 ? 0 : Math.sign(along - alongCentre);
    return `${endSign}:${Math.sign(across - acrossCentre)}`;
  };
  const surfaceAt = (u: number, w: number): { h: number; key: string } | null => {
    let best: { h: number; key: string } | null = null;
    if (inside(hip, u, w)) best = { h: hipHeight(hip, u, w), key: `h${hipKey(hip, u, w)}` };
    for (const [index, gable] of gables.entries()) {
      if (!inside(gable, u, w)) continue;
      const alongU = gable.ridgeAlong === "u";
      const across = alongU ? w : u, centre = alongU ? (gable.w[0] + gable.w[1]) / 2 : (gable.u[0] + gable.u[1]) / 2;
      const h = gableHeight(gable, u, w), key = `g${index}:${Math.sign(across - centre)}`;
      if (!best || h > best.h) best = { h, key };
    }
    return best;
  };
  const minU = Math.min(...parts.map((r) => r.u[0])), maxU = Math.max(...parts.map((r) => r.u[1]));
  const minW = Math.min(...parts.map((r) => r.w[0])), maxW = Math.max(...parts.map((r) => r.w[1]));
  const axis = (min: number, max: number, cuts: number[]): number[] => {
    const out = [min];
    let cur = min;
    const step = spec.step ?? 0.2;
    while (cur < max - 1e-6) {
      let next = Math.min(max, cur + step);
      for (const cut of cuts) if (cut > cur + 1e-6 && cut < next - 1e-6) next = cut;
      out.push(next);
      cur = next;
    }
    return out;
  };
  const us = axis(minU, maxU, parts.flatMap((r) => r.u).concat(parts.filter((r) => r.ridgeAlong === "w").map((r) => (r.u[0] + r.u[1]) / 2)));
  const ws = axis(minW, maxW, parts.flatMap((r) => r.w).concat(parts.filter((r) => r.ridgeAlong === "u").map((r) => (r.w[0] + r.w[1]) / 2)));
  const point = (u: number, w: number, h: number): V => {
    const [x, z] = gridPoint(grid, u, w);
    return [x, baseY + h, z];
  };
  const addTriangle = (a: V, b: V, c: V): void => {
    const ab: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: V = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const len = Math.hypot(...n) || 1;
    n = [n[0] / len, n[1] / len, n[2] / len];
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    const horizontal = Math.hypot(n[0], n[2]);
    const hx = horizontal > 1e-6 ? n[0] / horizontal : 0, hz = horizontal > 1e-6 ? n[2] / horizontal : 0;
    const shade = 0.9 + horizontal * (0.24 * hx - 0.22 * hz);
    face(m, [a, b, c], n, [rgba[0]! * shade, rgba[1]! * shade, rgba[2]! * shade, 1]);
  };
  const addCell = (u0: number, u1: number, w0: number, w1: number, depth: number): void => {
    const s00 = surfaceAt(u0, w0), s10 = surfaceAt(u1, w0), s11 = surfaceAt(u1, w1), s01 = surfaceAt(u0, w1);
    if (!s00 || !s10 || !s11 || !s01) return;
    // Keep one continuous grid even across dominance boundaries. Recursive refinement previously
    // introduced T-junction cracks and isolated triangular artifacts; the small fixed step is the
    // controlled approximation to the clipped intersection line.
    void depth;
    const p00 = point(u0, w0, s00.h), p10 = point(u1, w0, s10.h), p11 = point(u1, w1, s11.h), p01 = point(u0, w1, s01.h);
    addTriangle(p00, p10, p11);
    addTriangle(p00, p11, p01);
  };
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < ws.length; j++) addCell(us[i]!, us[i + 1]!, ws[j]!, ws[j + 1]!, 0);

  // Front brick gable walls and restrained sloping copings are still architectural wall ends, not roof-surface caps.
  const gableEnd = (r0: InterlockingRoofPart, end: "min" | "max"): void => {
    const r = expand(r0);
    const alongU = r.ridgeAlong === "u", sign = end === "min" ? -1 : 1;
    const original: InterlockingRoofPart = { ...r, u: [r.u[0] + overhang, r.u[1] - overhang], w: [r.w[0] + overhang, r.w[1] - overhang] };
    const across0 = alongU ? original.w[0] : original.u[0], across1 = alongU ? original.w[1] : original.u[1];
    const fixed = alongU ? (sign < 0 ? original.u[0] : original.u[1]) : (sign < 0 ? original.w[0] : original.w[1]);
    const centre = (across0 + across1) / 2;
    const point = (u: number, w: number, h: number): V => {
      const [x, z] = gridPoint(grid, u, w);
      return [x, baseY + h, z];
    };
    const endPoint = (across: number, y: number): V => {
      const u = alongU ? fixed : across, w = alongU ? across : fixed;
      return point(u, w, y);
    };
    const [nx, nz] = gridPoint(grid, alongU ? sign : 0, alongU ? 0 : sign);
    face(m, [endPoint(across0, spec.eave), endPoint(across1, spec.eave), endPoint(centre, spec.eave + r.ridge)], [nx, 0, nz], M.gableBrick);
    const rakePoint = (across: number, y: number): V => {
      const out = (overhang + 0.04) * sign;
      const u = alongU ? fixed + out : across, w = alongU ? across : fixed + out;
      return point(u, w, y);
    };
    const rakeWidth = 0.035, rakeColor = M.tones.stone;
    for (const [a0, a1] of [[across0, centre], [centre, across1]] as const) {
      const y0 = spec.eave + (a0 === centre ? r.ridge : 0), y1 = spec.eave + (a1 === centre ? r.ridge : 0);
      face(detailOf(m), [rakePoint(a0, y0), rakePoint(a1, y1), rakePoint(a1, y1 - rakeWidth), rakePoint(a0, y0 - rakeWidth)], [nx, 0, nz], rakeColor);
    }
  };
  for (const gable of spec.gables) {
    if (gable.end === "min" || gable.end === "both") gableEnd(gable, "min");
    if (gable.end === "max" || gable.end === "both") gableEnd(gable, "max");
  }
}

/** Panel breakpoints along a slope of length `len`: n equal panels, each ending in a rib of width `rib`. Returns [start, ribStart, end] per panel. */
export function seamPanels(len: number, spacing: number, rib: number): [number, number, number][] {
  const n = Math.max(1, Math.round(len / spacing)), step = len / n;
  return Array.from({ length: n }, (_, i): [number, number, number] => [i * step, (i + 1) * step - rib, (i + 1) * step]);
}

/** Gable roof with slate or seams, brick ends, and an optional flat ridge. */
export function addSeamGableRoof(m: MeshData, p: GablePlan, eaveY: number, ridgeH: number, rgba: readonly number[], seams = true, closedEaves = false, slateTiles = false, ridgeFlat = 0, crestColor: readonly number[] = M.tones.patio, gableGlazing?: number, gableColor: readonly number[] = M.gableBrick, rakeColor: readonly number[] = M.tones.stone, fine = false, rakeWidth: number = M.gable.coping, roofSoffit = false, sideOver?: number, endOver?: number): void {
  const G = fine ? { ...M.gable, seam: M.gable.fineSeam, rib: M.gable.fineRib } : M.gable, px = -p.az, pz = p.ax, L = p.half + (endOver ?? G.endOver), W = p.halfAcross + (sideOver ?? G.sideOver), ry = eaveY + ridgeH;
  const pt = (s: number, t: number, y: number, w = W): V => [p.cx + p.ax * s + px * w * t, y, p.cz + p.az * s + pz * w * t];
  const dark = [rgba[0]! * G.ribDark, rgba[1]! * G.ribDark, rgba[2]! * G.ribDark, 1];
  const crest = ridgeFlat / 2;
  const run = W - crest, l = Math.hypot(ridgeH, run);
  const top = (s: number, t: number): V => pt(s, t, ry, crest);
  if (crest) {
    const n: V = [0, 1, 0];
    const a = vert(m, top(-L, -1), n, [0, 0], crestColor);
    const b = vert(m, top(L, -1), n, [0, 0], crestColor);
    const c = vert(m, top(L, 1), n, [0, 0], crestColor);
    const d = vert(m, top(-L, 1), n, [0, 0], crestColor);
    tri(m, a, b, c, n); tri(m, a, c, d, n);
  }
  for (const t of [-1, 1]) {
    const n: V = [(px * ridgeH * t) / l, run / l, (pz * ridgeH * t) / l];
    const quad = (s0: number, s1: number, c: readonly number[]): void => {
      const a = vert(m, pt(s0, t, eaveY), n, [0, 0], c), b = vert(m, pt(s1, t, eaveY), n, [0, 0], c);
      const e = vert(m, top(s1, t), n, [0, 0], c), d = vert(m, top(s0, t), n, [0, 0], c);
      tri(m, a, b, e, n); tri(m, a, e, d, n);
    };
    if (slateTiles) {
      quad(-L, L, rgba); // plain roof plane to collide with: thousands of tile triangles are far too slow to ray test
      const det = detailOf(m), LIFT = 0.08;
      const slate = F.rothschildMasonry.slate;
      const rows = Math.ceil(l / slate.course);
      const tilePoint = (s: number, row: number): V => { const q = pt(s, t, eaveY + ridgeH * row / rows, W - run * row / rows); return [q[0] + n[0] * LIFT, q[1] + n[1] * LIFT, q[2] + n[2] * LIFT]; };
      for (let row = 0; row < rows; row++) for (let x = -L - (row % 2) * slate.tile / 2, tile = 0; x < L; x += slate.tile, tile++) {
        const a = Math.max(-L, x), b = Math.min(L, x + slate.tile);
        const shade = slate.variation[Math.abs(row * 7 + tile * 13 + Math.floor(p.cx)) % slate.variation.length]!;
        const color = [rgba[0]! * shade, rgba[1]! * shade, rgba[2]! * shade, 1];
        const cut = Math.min(b, a + slate.seam);
        for (const [from, to, tone] of [[a, cut, dark], [cut, b, color]] as const) {
          if (to - from < 1e-6) continue;
          const i = vert(det, tilePoint(from, row), n, [0, 0], tone), j = vert(det, tilePoint(to, row), n, [0, 0], tone);
          const k = vert(det, tilePoint(to, row + 1), n, [0, 0], tone), h = vert(det, tilePoint(from, row + 1), n, [0, 0], tone);
          tri(det, i, j, k, n); tri(det, i, k, h, n);
        }
      }
    }
    else if (!seams) quad(-L, L, rgba);
    else for (const [a, r, b] of seamPanels(2 * L, G.seam, G.rib)) {
      quad(-L + a, -L + r, rgba);
      quad(-L + r, -L + b, dark);
    }
  }
  for (const s of [-1, 1]) {
    const n: V = [p.ax * s, 0, p.az * s];
    const end = (len: number, w: number, h: number, c: readonly number[]): void => {
      const a = vert(m, pt(s * len, -1, eaveY, w), n, [0, 0], c), b = vert(m, pt(s * len, 1, eaveY, w), n, [0, 0], c), e = vert(m, pt(s * len, -1, eaveY + h, crest), n, [0, 0], c);
      if (crest) {
        const d = vert(m, pt(s * len, 1, eaveY + h, crest), n, [0, 0], c);
        tri(m, a, b, d, n); tri(m, a, d, e, n);
      } else tri(m, a, b, e, n);
    };
    if (gableGlazing) {
      const glassPlane = p.half;
      end(glassPlane, W, ridgeH, M.collegiate.window.clearGlass);
      const frame = M.collegiate.window.mullion;
      const surface = glassPlane + M.collegiate.window.reveal;
      const paneTop = (t: number) => eaveY + ridgeH * Math.min(1, W * (1 - Math.abs(t)) / run);
      for (let i = 1; i < gableGlazing; i++) {
        const t = 2 * i / gableGlazing - 1;
        const a = t - frame / (2 * W), b = t + frame / (2 * W);
        face(m, [pt(s * surface, a, eaveY), pt(s * surface, b, eaveY),
          pt(s * surface, b, paneTop(b)), pt(s * surface, a, paneTop(a))], n, M.tones.stone);
      }
    } else {
      end(L - 0.02, W + rakeWidth, ridgeH + rakeWidth * 2, rakeColor);
      end(L, W, ridgeH, gableColor);
    }
  }
  if (roofSoffit) {
    face(m, [pt(-L, -1, eaveY), pt(L, -1, eaveY), pt(L, 1, eaveY), pt(-L, 1, eaveY)], [0, -1, 0], M.tones.stone);
  } else if (closedEaves) {
    // Close the underside between the overhang and the wall top so the sky cannot shine through the eave.
    const normal: V = [0, -1, 0];
    const soffit = (points: V[]): void => {
      const v = points.map((point) => vert(m, point, normal, [0, 0], M.tones.stone));
      tri(m, v[0]!, v[1]!, v[2]!, normal);
      tri(m, v[0]!, v[2]!, v[3]!, normal);
    };
    for (const sign of [-1, 1]) {
      soffit([pt(-L, sign, eaveY), pt(L, sign, eaveY), pt(p.half, sign, eaveY, p.halfAcross), pt(-p.half, sign, eaveY, p.halfAcross)]);
      soffit([pt(sign * L, -1, eaveY), pt(sign * L, 1, eaveY), pt(sign * p.half, 1, eaveY, p.halfAcross), pt(sign * p.half, -1, eaveY, p.halfAcross)]);
    }
  }
}

/** Half disc outline (straight edge at u, bulging toward +u), counterclockwise in grid space. */
export function plazaRing(grid: number, p: { u: number; w: number; radius: number }): Pt[] {
  const n = M.plazaSegs;
  return Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / n; return gridPoint(grid, p.u + p.radius * Math.cos(a), p.w + p.radius * Math.sin(a)); });
}

const S = CONFIG.landmarkParts2.stair;

/** Scroll newels and iron rails for a stair, as slabs. Mirrors addEntranceStair: landing then treads, cheek walls every second step. */
export function stairTrim(st: Stair, riseTotal: number): Slab[] {
  const { n, rise, top } = stairProfile(riseTotal, st.y0 !== undefined, st.risers);
  const w = Math.min(S.maxWidth, Math.max(S.minWidth, st.width)), sgn = st.flip ? -1 : 1;
  const rect = (d0: number, d1: number, o0: number, o1: number): Pick<Slab, "u" | "w"> => {
    const d: [number, number] = sgn > 0 ? [d0, d1] : [-d1, -d0];
    return st.axis === "w" ? { u: [st.u + o0, st.u + o1], w: [st.w + d[0], st.w + d[1]] } : { u: [st.u + d[0], st.u + d[1]], w: [st.w + o0, st.w + o1] };
  };
  const tread = st.tread ?? S.tread;
  const out: Slab[] = [], reach = S.landing + (n - 1) * tread;
  for (const side of [-1, 1]) {
    const o = side * (w / 2 + S.cheekW / 2), h = M.newel / 2;
    out.push({ ...rect(reach - M.newel, reach, o - h, o + h), h: M.newelH, tone: "stone" });
    const rail = (d0: number, d1: number, y: number): void => { out.push({ ...rect(d0, d1, o - M.railW / 2, o + M.railW / 2), y0: y + S.cheekTop, h: M.railH, tone: "iron" }); };
    rail(0, S.landing, top);
    for (let i = 1; i < n; i += 2) { const d = S.landing + (i - 1) * tread; rail(d, Math.min(d + 2 * tread, reach + tread), top - i * rise); }
  }
  return out;
}

/** Vertical extent of a ground slab: bottom dips 0.3 m under the lower of base and terrain, top clears the higher of the two by h (never buried). */
export function slabSpan(baseY: number, ground: number, h: number): { bottom: number; top: number } {
  return { bottom: Math.min(baseY, ground) - 0.3, top: Math.max(baseY, ground) + h };
}

/** Stair base height: the building base, or the terrain at st.follow (patio or plaza) when that is higher, plus st.lift. */
export function stairBase(grid: number, st: Stair, baseY: number, groundAt: (x: number, z: number) => number): number {
  if (st.y0 !== undefined) return baseY + st.y0;
  const g = st.follow ? groundAt(...gridPoint(grid, st.follow[0], st.follow[1])) : baseY;
  return Math.max(baseY, g) + (st.lift ?? 0);
}

function slopePlane([ux, uz]: Pt, start: number, grade: number): RoofSlope {
  const length = Math.hypot(grade, 1);
  return {
    normal: [-ux * grade / length, 1 / length, -uz * grade / length],
    offset: (x, z) => (x * ux + z * uz - start) * grade,
  };
}

export function volumeWallSlope(grid: number, v: Volume): RoofSlope | undefined {
  if (v.roof !== "flat") return undefined;
  if (v.turn && !v.outline && (v.slopeU || v.slopeW)) { // turned box: slope along its own axes, measured from its low edge
    const alongU = !!v.slopeU, g = grid + v.turn;
    const dir = alongU ? gridPoint(g, 1, 0) : gridPoint(g, 0, 1);
    const [cx, cz] = gridPoint(grid, (v.u[0] + v.u[1]) / 2, (v.w[0] + v.w[1]) / 2);
    const half = alongU ? (v.u[1] - v.u[0]) / 2 : (v.w[1] - v.w[0]) / 2;
    return slopePlane(dir, cx * dir[0] + cz * dir[1] - half, (alongU ? v.slopeU! : v.slopeW!) / (2 * half));
  }
  if (v.slopeU) return slopePlane(gridPoint(grid, 1, 0), v.u[0], v.slopeU / (v.u[1] - v.u[0]));
  if (v.slopeW) return slopePlane(gridPoint(grid, 0, 1), v.w[0], v.slopeW / (v.w[1] - v.w[0]));
  return undefined;
}

function addHandrail(mesh: MeshData, a: Pt, b: Pt, y0: number, y1: number, earcut: Earcut, postSpacing: number = M.ramp.postSpacing, firstPost = true, tone?: SlabTone, balusters = false): void {
  const r = M.ramp;
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const [ux, uz] = [dx / length, dz / length];
  const slope = slopePlane([ux, uz], a[0] * ux + a[1] * uz, (y1 - y0) / length);
  const offset = (p: Pt, side: number): Pt => [p[0] + uz * side, p[1] - ux * side];
  const h = r.railSize / 2;
  const ring = [offset(a, -h), offset(b, -h), offset(b, h), offset(a, h)];
  const railY = y0 + r.railHeight;
  const railColor = tone ? M.tones[tone] : M.tones.iron;
  addWalls(mesh, ring, railY - r.railSize, railY, F.bayWidth, F.floorHeight, false, { slope, slopeBase: true, color: railColor });
  addFlatRoof(mesh, ring, [], railY, railColor, earcut, slope);
  const posts = Math.ceil(length / postSpacing);
  for (let i = firstPost ? 0 : 1; i <= posts; i++) {
    const t = (h + i * (length - 2 * h) / posts) / length;
    const x = a[0] + dx * t, z = a[1] + dz * t;
    addBox(mesh, x, y0 + slope.offset(x, z), z, r.railSize, r.railHeight, r.railSize, Math.atan2(ux, uz), railColor);
  }
  if (balusters) {
    const count = Math.floor(length / r.balusterSpacing);
    for (let i = 1; i < count; i++) {
      const t = i / count, x = a[0] + dx * t, z = a[1] + dz * t;
      addBox(mesh, x, y0 + slope.offset(x, z), z, r.balusterSize, r.railHeight - r.railSize, r.balusterSize, Math.atan2(ux, uz), railColor);
    }
  }
}

function addRamp(mesh: MeshData, grid: number, ramp: Ramp, baseY: number, earcut: Earcut): void {
  const r = M.ramp;
  const alongU = ramp.axis !== "w";
  const [start, end] = alongU ? ramp.u : ramp.w;
  const across = alongU ? ramp.w : ramp.u;
  const at = (a: number, b: number): [number, number] => alongU ? gridPoint(grid, a, b) : gridPoint(grid, b, a);
  const slope = slopePlane(alongU ? gridPoint(grid, 1, 0) : gridPoint(grid, 0, 1), start, (ramp.y[1] - ramp.y[0]) / (end - start));
  const top = baseY + ramp.y[0];
  const [lo, hi] = across;
  const surface = [at(start, lo), at(end, lo), at(end, hi), at(start, hi)];
  const color = M.tones[ramp.tone ?? "patio"];
  const foot = ramp.canopyThickness === undefined
    ? baseY + (ramp.foundation ? -CONFIG.terrain.buildingSkirt : Math.min(...ramp.y) - r.skirt)
    : top - ramp.canopyThickness;
  addWalls(mesh, surface, foot, top, F.bayWidth, F.floorHeight, false,
    { slope, slopeBase: ramp.canopyThickness !== undefined, color: ramp.foundation ? M.baseStone : color });
  addFlatRoof(mesh, surface, [], top, color, earcut, slope);
  if (ramp.canopyThickness !== undefined) addFlatRoof(mesh, surface, [], foot, color, earcut, slope, true);
  if (ramp.rails) for (const c of [lo + r.railSize / 2, hi - r.railSize / 2]) {
    addHandrail(mesh, at(start, c), at(end, c), top, baseY + ramp.y[1], earcut, M.ramp.postSpacing, true, ramp.railTone, ramp.railBalusters === true);
  }
}

/** Stone arch hood: a stone arch face with a darker brick panel set inside it, both a little proud of the wall. */
/**
 * Two-centered arch over a span of half width `half`, its centres `point * half` either side of the axis (point 0 is a semicircle,
 * 1 the equilateral Gothic arch) and `drop * half` under the spring line (0: the legs rise vertically from the spring; more: a
 * flatter pointed head whose legs meet the spring at a slant). Offset inward by `inset`, every inset is concentric. Points run from
 * the right foot over the crown to the left foot as [across, height over the spring].
 */
function twoCenteredArc(half: number, point: number, inset: number, samples: number, drop = 0): Pt[] {
  const c = point * half, d = drop * half, r = Math.max(Math.hypot(half + c, d) - inset, Math.hypot(c, d) + 1e-6);
  const from = Math.asin(Math.min(1, d / r)), top = Math.acos(Math.min(1, c / r)), n = Math.max(1, Math.round(samples / 2));
  const right = Array.from({ length: n + 1 }, (_, i): Pt => {
    const a = from + (top - from) * i / n;
    return [i === n ? 0 : r * Math.cos(a) - c, i === 0 ? 0 : r * Math.sin(a) - d];
  });
  return [...right, ...right.slice(0, -1).reverse().map(([x, y]): Pt => [-x, y])];
}

/** Crown height over the spring of twoCenteredArc. */
function twoCenteredRise(half: number, point: number, inset: number, drop = 0): number {
  const c = point * half, d = drop * half, r = Math.hypot(half + c, d) - inset;
  return Math.sqrt(Math.max(0, r * r - c * c)) - d;
}

function addRoundAwning(mesh: MeshData, grid: number, awning: RoundAwning, baseY: number): void {
  const sign = awning.flip ? -1 : 1;
  const [nx, nz] = awning.axis === "w" ? gridPoint(grid, 0, sign) : gridPoint(grid, sign, 0);
  const tx = nz, tz = -nx;
  const [cx, cz] = gridPoint(grid, awning.u, awning.w);
  const color = M.tones[awning.tone ?? "umbrellaGreen"];
  const depthSamples = 8, acrossSamples = 6, halfWidth = awning.width / 2;
  const pt = (across: number, depth: number): V => {
    const t = depth / awning.projection;
    const side = across / (halfWidth * 1.15);
    const q = Math.min(1, Math.hypot(t, side));
    const y = baseY + awning.y + awning.rise * Math.sqrt(Math.max(0, 1 - q * q));
    return [cx + tx * across + nx * depth, y, cz + tz * across + nz * depth];
  };
  const n: V = [nx * 0.45, 1, nz * 0.45];
  const nl = Math.hypot(...n) || 1;
  const normal: V = [n[0] / nl, n[1] / nl, n[2] / nl];
  for (let i = 0; i < depthSamples; i++) {
    const d0 = awning.projection * i / depthSamples, d1 = awning.projection * (i + 1) / depthSamples;
    for (let j = 0; j < acrossSamples; j++) {
      const a0 = -halfWidth + awning.width * j / acrossSamples, a1 = -halfWidth + awning.width * (j + 1) / acrossSamples;
      for (const side of [-1, 1] as const) {
        const a = side < 0 ? a0 : a1, b = side < 0 ? a1 : a0;
        face(mesh, [pt(a, d0), pt(a, d1), pt(b, d1), pt(b, d0)], normal, color);
      }
    }
  }
  // Small vertical fascia at the low outer lip and triangular cheek fills at the ends.
  const lowY = baseY + awning.y, drop = 0.16, out = awning.projection;
  const lip = (across: number, y: number): V => [cx + tx * across + nx * out, y, cz + tz * across + nz * out];
  face(mesh, [lip(-awning.width / 2, lowY), lip(awning.width / 2, lowY), lip(awning.width / 2, lowY - drop), lip(-awning.width / 2, lowY - drop)], [nx, 0, nz], color);
  for (const side of [-1, 1]) {
    const across = side * awning.width / 2;
    const n: V = [tx * side, 0, tz * side];
    const wall = (depth: number): V => pt(across, depth);
    const cheek = [wall(0), wall(awning.projection), [wall(awning.projection)[0], wall(awning.projection)[1] - drop, wall(awning.projection)[2]] as V];
    face(mesh, cheek, n, color);
  }
}

function addArchHood(mesh: MeshData, grid: number, hood: ArchHood, baseY: number): void {
  const p = featureWindowFace(grid, { u: hood.u, w: hood.w, axis: hood.axis, flip: hood.flip, y: hood.y, width: hood.width, height: hood.height }, baseY);
  const normal: V = [p.nx, 0, p.nz], d = M.hood;
  // Opt-in two-centered ring head (ArchHood.point): every inset shares the outer arc's centres, so the ring stays even.
  const point = hood.ring === true && hood.point !== undefined ? hood.point : undefined;
  const face = (inset: number, depth: number, color: readonly number[], shift = 0): void => {
    const outerRise = point !== undefined ? twoCenteredRise(hood.width / 2, point, 0, hood.drop) : hood.rise ?? hood.width / 2;
    const ring = hood.ring === true && inset !== 0;
    const half = hood.width / 2 - inset, rise = ring ? Math.max(outerRise - inset, 0) : Math.min(outerRise - inset * 0.5, hood.height);
    const spring = ring || point !== undefined ? hood.height - outerRise : hood.height - rise; // a ring panel shares the hood's spring line
    const arc = point !== undefined ? twoCenteredArc(hood.width / 2, point, inset, d.samples, hood.drop).map(([a, h]): Pt => [a, spring + h])
      : Array.from({ length: d.samples + 1 }, (_, i): Pt => {
        const a = i * Math.PI / d.samples;
        return [half * Math.cos(a), spring + rise * (hood.pointed ? gothicArch(Math.cos(a)) : Math.sin(a))];
      });
    const foot = inset && !ring ? d.panelFoot : 0;
    const ids = ([[-half, foot], [half, foot], ...arc] as Pt[]).map(([across, h]) =>
      vert(mesh, [p.x + p.nx * depth + p.nz * (across + shift), p.y + h, p.z + p.nz * depth - p.nx * (across + shift)], normal, [0, 0], color));
    for (let i = 1; i < ids.length - 1; i++) tri(mesh, ids[0]!, ids[i]!, ids[i + 1]!, normal);
  };
  if (hood.recessedRing) {
    // Opt-in shallow molded recess: build the ring as real ribbon geometry instead of overlapping solid arch panels.
    const half = hood.width / 2, frame = hood.frame ?? d.frame, rise = hood.rise ?? hood.width / 2;
    const spring = hood.height - rise, innerHalf = Math.max(0.05, half - frame), innerRise = Math.max(0.05, rise - frame);
    const projection = d.projection, panelDepth = Math.max(0, projection - (hood.recess ?? 0.06));
    const pt = (across: number, h: number, depth: number): V => [
      p.x + p.nx * depth + p.nz * across,
      p.y + h,
      p.z + p.nz * depth - p.nx * across,
    ];
    const quad = (points: V[], color: readonly number[]): void => {
      const ids = points.map((point) => vert(mesh, point, normal, [0, 0], color));
      tri(mesh, ids[0]!, ids[1]!, ids[2]!, normal);
      tri(mesh, ids[0]!, ids[2]!, ids[3]!, normal);
    };
    const arc = (hh: number, rr: number): V[] => Array.from({ length: d.samples + 1 }, (_, i): V => {
      const a = i * Math.PI / d.samples;
      return pt(hh * Math.cos(a), spring + rr * Math.sin(a), projection);
    });
    const outer = arc(half, rise), inner = arc(innerHalf, innerRise);
    const stone = M.tones[hood.frameTone ?? "stone"], panelTone = M.tones[hood.panel ?? "brickDeep"];
    // Vertical jambs and the arched band are continuous ribbon surfaces, so no dark triangular overlap artifacts appear.
    quad([pt(half, 0, projection), pt(half, spring, projection), pt(innerHalf, spring, projection), pt(innerHalf, 0, projection)], stone);
    quad([pt(-half, 0, projection), pt(-innerHalf, 0, projection), pt(-innerHalf, spring, projection), pt(-half, spring, projection)], stone);
    for (let i = 0; i < d.samples; i++) quad([outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!], stone);
    const panelIds = ([[-innerHalf, 0], [innerHalf, 0], ...Array.from({ length: d.samples + 1 }, (_, i): [number, number] => {
      const a = i * Math.PI / d.samples;
      return [innerHalf * Math.cos(a), spring + innerRise * Math.sin(a)];
    })] as [number, number][]).map(([across, h]) => vert(mesh, pt(across, h, panelDepth), normal, [0, 0], panelTone));
    for (let i = 1; i < panelIds.length - 1; i++) tri(mesh, panelIds[0]!, panelIds[i]!, panelIds[i + 1]!, normal);
    return;
  }
  if (hood.opening) {
    addArchSurround(mesh, p, normal, hood, hood.opening, M.tones[hood.frameTone ?? "stone"]);
    return;
  }
  const frame = hood.frame ?? d.frame, lines = hood.ring === true ? hood.ringLines : undefined, panelOver = hood.panelOver ?? d.panelOver;
  // Opt-in ring lines: a dark rim just behind the ring round its extrados, and a dark band under its intrados in front of it.
  if (lines) face(-lines.outer, d.projection - d.panelOver * 0.5, M.tones[lines.tone]);
  face(0, d.projection, M.tones[hood.frameTone ?? "stone"]);
  if (lines) face(frame - lines.inner, d.projection + d.panelOver, M.tones[lines.tone]);
  // Opt-in shade: the opening shifted sideways in the line tone, so only a crescent shows past the panel, widest at the foot on
  // that side and gone at the crown (a recess shadow under one side of the ring).
  if (lines?.shade) face(frame, d.projection + d.panelOver * 1.5, M.tones[lines.tone], lines.shade);
  face(frame, d.projection + panelOver * (lines ? 2 : 1), M.tones[hood.panel ?? "brickDeep"]);
}

// Open arch surround: per order, a flat stone face covering the hood rectangle minus an arched hole, stepping out from the wall.
function addArchSurround(mesh: MeshData, p: { x: number; y: number; z: number; nx: number; nz: number }, normal: V, hood: ArchHood,
  o: NonNullable<ArchHood["opening"]>, color: readonly number[]): void {
  const n = M.hood.samples, outerHalf = hood.width / 2, top = hood.height;
  const put = (across: number, h: number, depth: number): number =>
    vert(mesh, [p.x + p.nx * depth + p.nz * across, p.y + h, p.z + p.nz * depth - p.nx * across], normal, [0, 0], color);
  for (let j = 0; j < o.orders; j++) {
    const depth = M.hood.projection + o.depthStep * j;
    const half = Math.min(o.width / 2 + o.step * j, outerHalf - 0.05), height = Math.min(o.height + o.step * j, top - 0.05);
    const rise = height - o.spring;
    // Hole outline from the right foot up, over the arch, down to the left foot; the outer boundary is walked the same way.
    const hole: Pt[] = [[half, 0], ...Array.from({ length: n + 1 }, (_, i): Pt => {
      const a = i * Math.PI / n;
      return [half * Math.cos(a), o.spring + rise * (hood.pointed ? gothicArch(Math.cos(a)) : Math.sin(a))];
    }), [-half, 0]];
    const lengths = [o.spring, top - o.spring, 2 * outerHalf, top - o.spring, o.spring];
    const total = lengths.reduce((s, x) => s + x, 0);
    const outerAt = (t: number): Pt => {
      let d = t * total;
      const legs: [Pt, Pt][] = [[[outerHalf, 0], [outerHalf, o.spring]], [[outerHalf, o.spring], [outerHalf, top]], [[outerHalf, top], [-outerHalf, top]],
        [[-outerHalf, top], [-outerHalf, o.spring]], [[-outerHalf, o.spring], [-outerHalf, 0]]];
      for (let k = 0; k < legs.length; k++) {
        const len = lengths[k]!, [a, b] = legs[k]!;
        if (d <= len || k === legs.length - 1) {
          const f = len > 0 ? Math.min(1, d / len) : 0;
          return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        }
        d -= len;
      }
      return [-outerHalf, 0];
    };
    // Match each hole point to the outer boundary at the same fraction of its walk: the feet to the feet, the spring points
    // to the outer spring line, the arch to the upper rectangle.
    const outer = hole.map((_, i): Pt => {
      if (i === 0) return outerAt(0);
      if (i === hole.length - 1) return outerAt(1);
      const s0 = o.spring / total, s1 = 1 - o.spring / total;
      return outerAt(s0 + (s1 - s0) * (i - 1) / n);
    });
    for (let i = 0; i < hole.length - 1; i++) {
      const a = put(hole[i]![0], hole[i]![1], depth), b = put(hole[i + 1]![0], hole[i + 1]![1], depth);
      const c = put(outer[i + 1]![0], outer[i + 1]![1], depth), e = put(outer[i]![0], outer[i]![1], depth);
      tri(mesh, a, b, c, normal);
      tri(mesh, a, c, e, normal);
    }
    if (j === 0 && o.soffit) addArchSoffit(mesh, p, normal, hole, outer, depth, o.soffit, o.soffitTone ? M.tones[o.soffitTone] : color);
  }
}

// Opt-in (ArchOpening.soffit): jambs and arch soffit run from the face back through the wall, closed by an inner face of the
// same outline, so the open arch has a real thickness when seen at an angle or from behind.
function addArchSoffit(mesh: MeshData, p: { x: number; y: number; z: number; nx: number; nz: number }, normal: V,
  hole: readonly Pt[], outer: readonly Pt[], depth: number, soffit: number, color: readonly number[]): void {
  const put = (across: number, h: number, d: number, n: V): number =>
    vert(mesh, [p.x + p.nx * d + p.nz * across, p.y + h, p.z + p.nz * d - p.nx * across], n, [0, 0], color);
  const back = depth - soffit, inward: V = [-normal[0], 0, -normal[2]];
  for (let i = 0; i < hole.length - 1; i++) {
    const [a0, h0] = hole[i]!, [a1, h1] = hole[i + 1]!;
    const len = Math.hypot(a1 - a0, h1 - h0);
    if (len < 1e-9) continue;
    // The hole is walked counterclockwise in (across, height), so the left normal points into the opening.
    const na = -(h1 - h0) / len, nh = (a1 - a0) / len;
    const n: V = [p.nz * na, nh, -p.nx * na];
    const q = [put(a0, h0, depth, n), put(a1, h1, depth, n), put(a1, h1, back, n), put(a0, h0, back, n)];
    tri(mesh, q[0]!, q[1]!, q[2]!, n);
    tri(mesh, q[0]!, q[2]!, q[3]!, n);
    const b0 = put(a0, h0, back, inward), b1 = put(a1, h1, back, inward);
    const c1 = put(outer[i + 1]![0], outer[i + 1]![1], back, inward), c0 = put(outer[i]![0], outer[i]![1], back, inward);
    tri(mesh, b0, b1, c1, inward);
    tri(mesh, b0, c1, c0, inward);
  }
}

function addArchDoor(mesh: MeshData, grid: number, door: ArchDoor, baseY: number): void {
  const d = M.archDoor;
  const [nx, nz] = gridPoint(grid, 1, 0);
  const normal: V = [nx, 0, nz];
  const face = (depth: number, width: number, height: number, color: readonly number[]): void => {
    const half = width / 2;
    const arc: Pt[] = Array.from({ length: d.samples + 1 }, (_, i): Pt => {
      const a = i * Math.PI / d.samples;
      return [half * Math.cos(a), height - door.rise + door.rise * Math.sin(a)];
    });
    const points: Pt[] = [[-half, 0], [half, 0], ...arc];
    const vertices = points.map(([w, y]) => {
      const [x, z] = gridPoint(grid, door.u + depth, door.w + w);
      return vert(mesh, [x, baseY + door.y + y, z], normal, [0, 0], color);
    });
    for (let i = 1; i < vertices.length - 1; i++) tri(mesh, vertices[0]!, vertices[i]!, vertices[i + 1]!, normal);
  };
  face(d.projection, door.width, door.height, M.tones.stone);
  face(d.projection + d.leafOffset, door.width - 2 * d.frame, door.height - d.frame, M.tones.door);
}

function addFittedPortico(mesh: MeshData, grid: number, portico: Portico, baseY: number): void {
  const k = M.portico;
  const [x, z] = gridPoint(grid, portico.u, portico.w);
  const sign = portico.flip ? -1 : 1;
  const [nx, nz] = portico.axis === "w" ? gridPoint(grid, 0, sign) : gridPoint(grid, sign, 0);
  const cx = x + nx * portico.depth / 2, cz = z + nz * portico.depth / 2;
  const bottom = baseY + portico.base, top = baseY + portico.eave;
  const ornate = portico.capital === "corinthian" ? k.corinthian : undefined;
  const entablature = portico.entablature ?? ornate?.entablature ?? k.entablature;
  const capital = ornate?.capital ?? k.capital;
  const columnScale = portico.columnScale ?? 1;
  const radius = (portico.shaftRadius ?? ornate?.radius ?? k.shaftRadius) * columnScale;
  const baseRadius = (portico.shaftRadius !== undefined ? portico.shaftRadius * 1.2 : ornate?.base ?? k.baseRadius) * columnScale;
  const capitalY = top - entablature - capital;
  const yaw = Math.atan2(nx, nz);
  addBox(mesh, cx, top - entablature, cz, portico.width, entablature, portico.depth, yaw, M.tones[portico.entablatureTone ?? "stone"]);
  if (ornate || portico.cornice) {
    const c = k.cornice;
    addBox(mesh, cx, top - entablature * c.capHeight, cz, portico.width + c.capOver, entablature * c.capHeight,
      portico.depth + c.capOver, yaw, M.tones.white);
    addBox(mesh, cx, top - entablature, cz, portico.width + c.lipOver, entablature * c.lipHeight,
      portico.depth + c.lipOver, yaw, M.tones.white);
  }
  for (let i = 0; i < portico.columns; i++) {
    const across = (i / (portico.columns - 1) - 0.5) * (portico.width - 2 * k.inset);
    const px = x + nx * (portico.depth - k.inset) + nz * across;
    const pz = z + nz * (portico.depth - k.inset) - nx * across;
    addCylinder(mesh, px, bottom, pz, baseRadius, k.plinth, k.segments, M.tones.stone);
    addCylinder(mesh, px, bottom + k.plinth, pz, radius, capitalY - bottom - k.plinth, k.segments, M.tones.white);
    addCylinder(mesh, px, capitalY, pz, ornate ? radius : baseRadius, capital, k.segments, M.tones.stone);
    if (ornate) {
      for (let leaf = 0; leaf < ornate.leafCount; leaf++) {
        const angle = 2 * Math.PI * leaf / ornate.leafCount;
        addBox(mesh, px + Math.sin(angle) * radius, capitalY + capital * 0.19, pz + Math.cos(angle) * radius,
          radius * 0.37, capital * 0.58, radius * 0.34, angle, M.tones.white);
      }
      addBox(mesh, px, top - entablature - capital * 0.22, pz, 2 * baseRadius, capital * 0.22, 2 * baseRadius, yaw, M.tones.white);
    }
  }
  if (portico.ridge > 0) addSeamGableRoof(mesh, { cx, cz, ax: nx, az: nz, half: portico.depth / 2,
    halfAcross: portico.width / 2, rectangularity: 1 }, top, portico.ridge, M.tones[portico.roofColor ?? "teal"], false, true,
    false, 0, M.tones.patio, undefined, portico.gableTone && M.tones[portico.gableTone]);
  if (portico.oculus) {
    const fan = portico.oculus === "fan";
    const span = fan ? k.oculus.fanWidth : k.oculus.radius;
    const low = top + portico.ridge * k.oculus.center;
    const normal: V = [nx, 0, nz];
    const draw = (depth: number, trim: number, tone: readonly number[]): void => {
      const points = Array.from({ length: k.segments + 1 }, (_, i): V => {
        const theta = (fan ? Math.PI : 2 * Math.PI) * i / k.segments;
        const side = (span + trim) * Math.cos(theta);
        return [x + nx * depth + nz * side, low + (k.oculus.radius + trim) * Math.sin(theta), z + nz * depth - nx * side];
      });
      face(mesh, points, normal, tone);
    };
    const surface = portico.depth + M.gable.endOver;
    draw(surface + M.collegiate.window.reveal, k.oculus.trim, M.tones.stone);
    draw(surface + 2 * M.collegiate.window.reveal, 0, M.tones.glass);
  }
}

function addClassicalColumn(mesh: MeshData, grid: number, column: ClassicalColumn, baseY: number): void {
  const [x, z] = gridPoint(grid, column.u, column.w);
  const bottom = baseY + column.base, tone = M.tones[column.tone], capTone = M.tones[column.capitalTone ?? column.tone];
  const plinth = Math.min(0.14, column.height * 0.07), capital = Math.min(0.28, column.height * 0.12);
  addCylinder(mesh, x, bottom, z, column.radius * 1.25, plinth, 12, capTone);
  addCylinder(mesh, x, bottom + plinth, z, column.radius, column.height - plinth - capital, 16, tone);
  addCylinder(mesh, x, bottom + column.height - capital, z, column.radius * 1.30, capital, 12, capTone);
}

function addLoggia(mesh: MeshData, grid: number, loggia: Loggia, baseY: number, groundAt: (x: number, z: number) => number, earcut: Earcut): void {
  const k = M.loggia;
  const stations = loggia.points.map(([u, w]) => gridPoint(grid, u, w));
  const ribbon = bufferPolyline(stations, loggia.width);
  if (!ribbon) return;
  const ring = [...ribbon.left, ...[...ribbon.right].reverse()];
  const eave = baseY + loggia.roofY;
  addWalls(mesh, ring, eave - k.fascia, eave, F.bayWidth, k.fascia, false, { color: M.tones.stone });
  addFlatRoof(mesh, ring, [], eave, M.tones.deck, earcut);
  addFlatRoof(mesh, ring, [], eave - k.fascia, M.tones.stone, earcut, undefined, true);
  addGroundPavement(mesh, ring, M.masonry.walkLift, M.tones.patio, groundAt);
  if (loggia.rails) {
    for (const side of [ribbon.left, ribbon.right]) {
      for (let i = 1; i < side.length - 2; i++) {
        const a = side[i]!, b = side[i + 1]!;
        const lift = M.masonry.walkLift;
        addHandrail(mesh, a, b, groundAt(...a) + lift, groundAt(...b) + lift, earcut);
      }
    }
  }
  const supports = bufferPolyline(stations, loggia.width - 2 * k.inset);
  if (!supports) return;
  for (const side of [supports.left, supports.right]) {
    for (const [x, z] of side.slice(1, -1)) {
      const foot = groundAt(x, z) + M.masonry.walkLift;
      addCylinder(mesh, x, foot, z, k.radius, eave - k.fascia - foot, M.portico.segments, M.tones.white);
    }
  }
}

/** Repeating triangular plates below a folded canopy edge. The plates are double-sided thin faces; the flat canopy slab itself remains a normal fitted slab. */
function addFoldedCanopy(mesh: MeshData, grid: number, canopy: FoldedCanopy, baseY: number): void {
  const color = M.tones[canopy.tone ?? "stone"];
  const sign = canopy.flip ? -1 : 1;
  const [nx, nz] = gridPoint(grid, 0, sign);
  const span = canopy.u[1] - canopy.u[0];
  for (let i = 0; i < canopy.bays; i++) {
    const u0 = canopy.u[0] + (span * i) / canopy.bays;
    const u1 = canopy.u[0] + (span * (i + 1)) / canopy.bays;
    const um = (u0 + u1) / 2;
    const point = (u: number, y: number): V => {
      const [x, z] = gridPoint(grid, u, canopy.w);
      return [x, baseY + y, z];
    };
    const a = point(u0, canopy.y), b = point(u1, canopy.y), c = point(um, canopy.y - canopy.drop);
    face(mesh, [a, b, c], [nx, 0, nz], color);
    face(mesh, [b, a, c], [-nx, 0, -nz], color);
  }
}

export function addMassing(walls: MeshData, roofs: MeshData, mass: Massing, baseY: number, floorHeight: number, earcut: Earcut,
  groundAt: (x: number, z: number) => number, facade: { groundAt: (x: number, z: number) => number; foundation: readonly number[]; entrances: readonly BuildingEntrance[]; window: { w: number; h: number; sill: number }; wallsFor?: (wall: string) => { data: MeshData; textureMeters?: { width: number; height: number }; window: { w: number; h: number; sill: number } }; textureMeters?: { width: number; height: number }; solidColumn?: (o: FacadeOpening) => boolean }): void {
  const volumes = mass.volumes.map((volume) => ({
    volume, ring: volumeRing(mass.grid, volume), foot: baseY + (volume.y0 ?? -CONFIG.terrain.buildingSkirt),
    top: baseY + volume.eave, slope: volumeWallSlope(mass.grid, volume),
  }));
  const belfryRing = volumes.some(({ volume }) => volume.towerLights)
    ? volumes.find(({ volume }) => volume.openCrown)?.ring : undefined;
  const doorFrames = facade.entrances.map(doorOpening);
  const passageFrames = (mass.passages ?? []).flatMap((p) => p.u.map((u, i): FacadeOpening => {
    const bearing = mass.grid + (p.bearingOffset ?? 0);
    const [x, z] = gridPoint(bearing, u, (p.w[0] + p.w[1]) / 2);
    const [nx, nz] = gridPoint(bearing, i === 0 ? -1 : 1, 0);
    return { x, z, nx, nz, width: p.mouth.width + 2 * M.collegiate.passage.portalTrim[2],
      y: baseY + p.floor[i]!, height: p.top - p.floor[i]! };
  }));
  // Older fits place hand-built glazing and door leaves as thin rectangular slabs.
  const slabFrames = (mass.slabs ?? []).flatMap((slab): FacadeOpening[] => {
    if (slab.y0 === undefined || (slab.tone !== "glass" && slab.tone !== "door")) return [];
    const [x, z] = gridPoint(mass.grid, (slab.u[0] + slab.u[1]) / 2, (slab.w[0] + slab.w[1]) / 2);
    const u = slab.u[1] - slab.u[0], w = slab.w[1] - slab.w[0];
    const [nx, nz] = gridPoint(mass.grid + (slab.turn ?? 0), +(u < w), +(w <= u));
    const trim = slab.tone === "door" ? CONFIG.entrances.door.surround : M.collegiate.window.trim;
    const y = baseY + slab.y0;
    const frame = { x, z, nx, nz, y: slab.tone === "door" ? y : y - trim,
      width: Math.max(u, w) + 2 * trim, height: slab.h + (slab.tone === "door" ? trim : 2 * trim) };
    return [frame, { ...frame, nx: -nx, nz: -nz }];
  });
  const thresholds = [...doorFrames, ...passageFrames];
  const candidates = (mass.featureWindows ?? []).flatMap((window) => {
    const p = featureWindowFace(mass.grid, window, baseY);
    if (!p.profile) return [p];
    const x = p.x + p.nx * F.gradeProbe, z = p.z + p.nz * F.gradeProbe;
    const high = Math.max(...[-p.width / 2, 0, p.width / 2].map((d) => facade.groundAt(x + p.nz * d, z - p.nx * d)));
    const y = Math.max(p.y, high + F.gradeClearance);
    const height = p.y + p.height - y;
    return height >= F.minWindowBand ? [{ ...p, y, height }] : [];
  });
  for (const { volume, ring } of volumes) {
    if (volume.towerLights) candidates.push(...towerWindows(ring, baseY + (volume.y0 ?? 0)));
  }
  candidates.sort((a, b) => b.width * b.height - a.width * a.height);
  const panels: typeof candidates = [];
  for (const p of candidates) {
    const depth = (p.depth ?? M.collegiate.window.depth) + M.collegiate.window.reveal * 3;
    if (thresholds.some((o) => openingsOverlap(p, o)) || panels.some((o) => openingsOverlap(p, o))) continue;
    if (windowBeyondWall(p, volumes) || windowAgainstCorner(p, volumes, depth)) continue;
    panels.push(p);
  }
  const openings = [...thresholds, ...slabFrames, ...panels];
  const windowObstructions = [...panels, ...slabFrames, ...passageFrames];
  for (const { volume: v, ring, top: eaveY, foot: bottom, slope } of volumes) {
    const start = baseY + (v.y0 ?? 0);
    const occupiedHeight = eaveY - start;
    const floors = v.floors ?? Math.max(1, Math.round(occupiedHeight / floorHeight)); // v.floors overrides the spec floor height
    const floorH = occupiedHeight / floors;
    const solid = v.solidWall ? M.tones[v.solidWall] : undefined;
    const crown = v.crown || v.openCrown;
    const plinth = v.y0 === undefined && !solid ? Math.max(0, Math.min(mass.baseH ?? M.baseH, occupiedHeight - F.minWindowBand - F.gradeClearance)) : 0;
    const alt = v.facade ? facade.wallsFor?.(v.facade) : undefined; // per-volume wall kind, drawn into its own mesh
    const textureMeters = alt ? alt.textureMeters : facade.textureMeters;
    if (v.openCrown && ring === belfryRing) addBelfryCrown(roofs, ring, bottom, eaveY, earcut);
    else if (v.openCrown) addOpenLantern(roofs, ring, bottom, eaveY, earcut);
    else if (v.crown) addStoneCrown(roofs, ring, bottom, eaveY, earcut);
    else if (v.towerLights) addBelfryShaft(roofs, ring, belfryRing ?? ring, bottom, start, eaveY, earcut);
    else if (solid) addWalls(roofs, ring, bottom, eaveY, mass.bayWidth ?? F.bayWidth, floorH, false, { slope, color: solid });
    else if (textureMeters) addWalls(alt?.data ?? walls, ring, bottom, eaveY, F.bayWidth, floorH, false, { slope, textureMeters });
    const windows: FacadeOpening[] = [];
    const ground = v.groundFacade ? facade.wallsFor?.(v.groundFacade) : undefined; // per-floor: the lowest storey uses its own wall kind
    const fittedFront = v.fittedGableFront ? gridPoint(mass.grid, +(v.ridgeAlong === "u"), +(v.ridgeAlong === "w")) : undefined;
    const upperBlank = v.blankFacade ? facade.wallsFor?.(v.blankFacade).data : undefined;
    const blank = upperBlank && { upper: upperBlank, ground: (v.blankGroundFacade ? facade.wallsFor?.(v.blankGroundFacade).data : undefined) ?? upperBlank };
    if (!crown && !solid && !textureMeters) addSitedWalls(alt?.data ?? walls, roofs, ring, {
      ...facade, window: alt?.window ?? facade.window, groundWindows: ground?.data, blank, panels: windowObstructions, start, bottom, top: eaveY, floors, bayWidth: v.bayWidth ?? mass.bayWidth ?? F.bayWidth, slope,
      blocked: volumes.length > 1 || fittedFront || facade.solidColumn ? (opening) =>
        (fittedFront !== undefined && opening.nx * fittedFront[0] + opening.nz * fittedFront[1] > 0.99)
        || (volumes.length > 1 && windowAgainstCorner(opening, volumes, K.bandOut)) || facade.solidColumn?.(opening) === true : undefined,
      recordWindow: v.bands || v.y0 === undefined ? (opening) => windows.push(opening) : undefined,
      groundAt: (x, z) => Math.max(facade.groundAt(x, z), plinth ? baseY + plinth : -Infinity, v.plainBase === undefined ? -Infinity : baseY + v.plainBase) });
    const bandOpenings = [...openings, ...windows];
    if (v.y0 !== undefined && !crown) {
      addFlatRoof(roofs, ring, [], bottom, M.tones.patio, earcut, undefined, true);
    }
    if (plinth && mass.baseTone === "stone") addAshlarPlinth(detailOf(roofs), ring, baseY - 0.3, baseY + plinth, mass.baseWarm);
    else if (plinth) addBand(detailOf(roofs), ring, baseY - 0.3, baseY + plinth, K.bandOut * 1.6, M.baseStone, bandOpenings);
    if (v.quoins) addQuoins(detailOf(roofs), ring, start + plinth, eaveY);
    if (v.bands) for (const y of v.bands) {
      const low = Math.max(bottom, baseY + y), high = Math.min(eaveY, baseY + y + K.bandH);
      if (low < high) addBand(detailOf(roofs), ring, low, high, K.bandOut, K.stone, bandOpenings);
    }
    else if (v.y0 === undefined && !solid) addPlinthAndBands(detailOf(roofs), ring, baseY, eaveY, floorH, K.stone, false, !v.omitBands, bandOpenings);
    if (v.stoneRibs) addStoneRibs(detailOf(roofs), ring, bottom, eaveY);
    const rc = M.tones[v.roofColor ?? "slate"];
    if (v.omitRoof) {
      // The opt-in interlocking roof supplies the only pitched surface for this volume.
    }
    else if (v.roof === "gable") {
      const plan = volumePlan(mass.grid, v), ridge = v.ridge ?? 4;
      addSeamGableRoof(roofs, plan, eaveY, ridge, rc, !v.smoothRoof && !v.plainRoof, mass.closedEaves, !!facade.textureMeters && !v.plainRoof, // plainRoof: opt-in, no slate tiles on very large roofs

        v.ridgeFlat, v.ridgeColor && M.tones[v.ridgeColor], v.gableGlazing, v.gableTone && M.tones[v.gableTone], v.gableRake && (v.gableRake === "white" ? M.tones.white : M.tones.door), v.fineSeams, v.gableTrim, v.roofSoffit, v.sideOver, v.endOver);
      if (v.dormers) addGableDormers(detailOf(roofs), plan, eaveY, ridge, v.dormers, rc, v.dormerRun, facade.textureMeters ? "sash" : undefined, v.ridgeFlat);
    }
    else if (v.turretRoof) addTurretRoof(roofs, ring, eaveY, v.turretRoof);
    else if (v.roof === "hip" && v.mansard) { // opt-in mansard (Benson Science Hall)
      const mr = v.mansard;
      addMansardRoof(roofs, volumePlan(mass.grid, v), eaveY, { rise: v.ridge ?? 3, run: mr.run, slope: rc, deck: M.tones[mr.deck ?? "verdigris"],
        ends: mr.ends !== false, end: M.tones[mr.endTone ?? "bensonBrick"], trim: M.tones[mr.trim ?? "bensonTrim"] });
    }
    else if (v.roof === "hip") addHipRoof(roofs, volumePlan(mass.grid, v), eaveY, v.ridge ?? 4, rc, v.roofOverhang ?? (v.glazedHip ? 0 : undefined), v.glazedHip,
      v.seamedHip ? (v.fineSeams ? { ...M.gable, seam: M.gable.fineSeam, rib: M.gable.fineRib } : M.gable) : undefined, v.roofSoffit);
    else if (!crown && !v.towerLights) {
      addFlatRoof(roofs, ring, [], eaveY, v.roofColor ? rc : M.flatRoof, earcut, slope);
      if (slope && v.smoothRoof === false) {
        const stations = v.slopeW ? v.u : v.w;
        const seamColor = [rc[0] * M.gable.ribDark, rc[1] * M.gable.ribDark, rc[2] * M.gable.ribDark, 1];
        for (const [, start, end] of seamPanels(stations[1] - stations[0], M.gable.seam, M.gable.rib * 0.45).slice(0, -1)) {
          const seam: [number, number] = [stations[0] + start, stations[0] + end];
          const strip = volumeRing(mass.grid, v.slopeW ? { ...v, u: seam } : { ...v, w: seam });
          addFlatRoof(roofs, strip, [], eaveY + M.checkerH, seamColor, earcut, slope);
        }
      }
    }
    if (v.parapet) addParapet(roofs, ring, eaveY, K.stone);
    if (v.battlement) addBattlement(roofs, ring, eaveY, M.tones.limestone);
    if (v.coping) addRoofCoping(roofs, ring, eaveY, earcut, v.coping === "slim" ? true : v.copingWidth);
  }
  if (mass.interlockingRoof) addInterlockingRoof(roofs, mass.grid, mass.interlockingRoof, baseY);
  if (mass.dome) {
    const { u, w, base, radius, drum, rise } = mass.dome;
    const [x, z] = gridPoint(mass.grid, u, w), y = baseY + base;
    const d = M.dome;
    addCylinder(roofs, x, y, z, radius, drum, d.segments, M.tones.stone);
    addCylinder(roofs, x, y + drum - d.rim, z, radius + d.rim, d.rim, d.segments, M.tones.white);
    addDome(roofs, x, y + drum, z, radius, rise, M.tones.white, d.segments, d.rings,
      { fraction: d.crownFraction, tone: M.tones.slate });
    const sphere = (radius * radius + rise * rise) / (2 * rise), r = radius * d.crownRadius;
    const edge = y + drum + rise - sphere + Math.sqrt(sphere * sphere - r * r);
    addCylinder(roofs, x, edge - d.rim, z, r, d.crownLip, d.segments, M.tones.slate);
  }
  for (const spiral of mass.spirals ?? []) addSpiralStair(roofs, mass.grid, spiral, baseY, groundAt, M.tones.towerConcrete, M.tones.limestone);
  for (const loggia of mass.loggias ?? []) addLoggia(roofs, mass.grid, loggia, baseY, groundAt, earcut);
  for (const portico of mass.porticos ?? []) addFittedPortico(roofs, mass.grid, portico, baseY);
  for (const canopy of mass.foldedCanopies ?? []) addFoldedCanopy(roofs, mass.grid, canopy, baseY);
  for (const column of mass.classicalColumns ?? []) addClassicalColumn(roofs, mass.grid, column, baseY);
  if (mass.westEndTower) addWestEndTower(roofs, mass.grid, baseY, earcut);
  if (mass.stadiumBowl) addStadiumBowl(roofs, mass.grid, baseY, groundAt);
  for (const p of mass.passages ?? []) addCoveredVault(walls, roofs, mass.grid + (p.bearingOffset ?? 0), p, baseY, facade.textureMeters, facade.foundation);
  for (const { u, w, y, top, bays, axis, cover, bearingOffset, trim, stone } of [mass.arcade ?? []].flat()) {
    const grid = mass.grid + (axis === "w" ? 90 : bearingOffset ?? 0);
    const along = axis === "w" ? w : u;
    const perpendicular = (span: [number, number]): [number, number] => axis === "w" ? [-span[1], -span[0]] : span;
    const depth = perpendicular(axis === "w" ? u : w);
    const width = (along[1] - along[0]) / bays;
    for (let i = 0; i < bays; i++) {
      const bay: [number, number] = [along[0] + width * i, along[0] + width * (i + 1)];
      const cloister = cover !== undefined;
      addPassage(roofs, grid, bay, depth, baseY + y, baseY + top, true, trim, stone ?? cloister, cloister);
      if (cover) addCloisterBay(roofs, grid, bay, perpendicular(cover), baseY + y, baseY + top);
    }
  }
  if (mass.gate) {
    const { u, w, top, floor = 0 } = mass.gate;
    const d = M.masonry.gateWall;
    const [cx, cz] = gridPoint(mass.grid, (u[0] + u[1]) / 2, (w[0] + w[1]) / 2);
    addBox(roofs, cx, baseY + top, cz, w[1] - w[0], M.capH, u[1] - u[0], mass.grid * RAD, M.tones.stone);
    const threshold = baseY + floor;
    // Separate arch walls let visitors enter from 25th or from the end of the wing.
    addPassage(roofs, mass.grid + 90, w, [-u[0] - d, -u[0]], threshold, baseY + top);
    addPassage(roofs, mass.grid + 90, w, [-u[1], -u[1] + d], threshold, baseY + top);
    addPassage(roofs, mass.grid, [u[0] + d, u[1] - d], [w[1] - d, w[1]], threshold, baseY + top);
  }
  const sidewalkRgb = CONFIG.paths.colors["sidewalk"];
  for (const walk of mass.walks ?? []) {
    const points = walk.points.map(([u, w]) => gridPoint(mass.grid, u, w));
    const walkTone = walk.tone === "sidewalk" && sidewalkRgb ? [...sidewalkRgb, 1] : M.tones.paving; // opt-in: campus sidewalk colour
    // Sample the terrain within long paving runs so they follow dips and crests.
    const sampled = points.flatMap((a, i): [number, number][] => {
      const b = points[i + 1];
      if (!b) return [a];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / M.masonry.walkStep));
      return Array.from({ length: steps }, (_, j) => [a[0] + dx * j / steps, a[1] + dz * j / steps]);
    });
    const ribbon = bufferPolyline(sampled, walk.width);
    if (!ribbon) continue;
    const normal: V = [0, 1, 0];
    const across = Math.max(1, Math.ceil(walk.width / M.masonry.walkStep));
    const row = across + 1;
    for (let i = 0; i < ribbon.left.length; i++) {
      const [lx, lz] = ribbon.left[i]!, [rx, rz] = ribbon.right[i]!;
      for (let j = 0; j <= across; j++) {
        const t = j / across, x = lx + (rx - lx) * t, z = lz + (rz - lz) * t;
        const v = vert(roofs, [x, groundAt(x, z) + M.masonry.walkLift, z], normal, [0, 0], walkTone);
        if (i > 0 && j > 0) {
          tri(roofs, v - row - 1, v - row, v, normal);
          tri(roofs, v - row - 1, v, v - 1, normal);
        }
      }
    }
  }
  for (const pavement of mass.pavements ?? []) {
    const ring = pavement.points.map(([u, w]) => gridPoint(mass.grid, u, w));
    if (pavement.foundation) {
      const top = baseY + pavement.y;
      const color = pavement.tone === "lawn" ? [...CONFIG.terrain.color, 1] : M.tones[pavement.tone];
      const joint = pavement.finish ? color.map((v, i) => i < 3 ? v * M.cafe.jointTint : v) : color;
      addFlatRoof(roofs, ring, [], top, joint, earcut);
      if (pavement.finish) addCourtFinish(roofs, mass.grid, pavement, top, earcut);
      addWalls(roofs, ring, baseY - CONFIG.terrain.buildingSkirt, top, F.bayWidth, F.floorHeight, false, { color: M.baseStone });
      continue;
    }
    const elevation = pavement.y;
    const lift = pavementLift(pavement);
    const surface = elevation === undefined ? groundAt : () => baseY + elevation;
    if (pavement.tone === "asphalt") {
      const pavers = M.collegiate.asphaltLot;
      addGroundPavement(roofs, ring, lift, pavers.color, surface, pavers, mass.grid);
    } else if (pavement.tone === "promenade" || pavement.tone === "promenadeBorder" || pavement.tone === "terraceBrick" || pavement.tone === "redBrick" || pavement.tone === "whiteBrick") {
      const pavers = M.collegiate[pavement.tone];
      addGroundPavement(roofs, ring, lift, pavers.color, surface, pavers, mass.grid);
    } else if (pavement.tone === "villagePool") {
      addGroundPavement(roofs, ring, lift, M.tones[pavement.tone], surface, M.collegiate.villagePoolWater, mass.grid);
    } else if (pavement.tone === "flagstone") {
      const pavers = M.collegiate.pavers;
      addGroundPavement(roofs, ring, lift, pavers.color, surface, pavers);
    }
    else addGroundPavement(roofs, ring, lift, M.tones[pavement.tone], surface);
  }
  for (const paint of mass.groundPaint ?? []) { // opt-in field paint (Recreation Center), draped on the terrain in layers
    const ring = paint.points.map(([u, w]) => gridPoint(mass.grid, u, w));
    addGroundPavement(roofs, ring, M.groundPaint.lift + paint.layer * M.groundPaint.step, M.tones[paint.tone], groundAt);
  }
  for (const ramp of mass.ramps ?? []) addRamp(roofs, mass.grid, ramp, baseY, earcut);
  const railGround = (p: Pt) => terrainSurfaceAt(groundAt, ...p) + M.plazaLift - M.checkerH;
  for (const line of mass.groundRails ?? []) {
    const points = line.map(([u, w]) => gridPoint(mass.grid, u, w));
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!, b = points[i]!;
      addHandrail(roofs, a, b, railGround(a), railGround(b), earcut, M.ramp.groundPostSpacing, i === 1);
    }
  }
  const stairs = [...(mass.stair ? [mass.stair] : []), ...(mass.stairs ?? [])];
  const slabs = [...(mass.slabs ?? [])];
  for (const st of stairs) { // front wall faces the stair front, the wall runs across it
    const sgn = st.flip ? -1 : 1, [cx, cz] = gridPoint(mass.grid, st.u, st.w);
    const g = mass.grid + (st.turn ?? 0);
    const [nx, nz] = st.axis === "w" ? gridPoint(g, 0, sgn) : gridPoint(g, sgn, 0), [ax, az] = st.axis === "w" ? gridPoint(g, 1, 0) : gridPoint(g, 0, 1);
    const plan: GablePlan = { cx, cz, ax, az, half: st.width * 2 /* stair width is a quarter of the wall width */, halfAcross: 0, rectangularity: 1, front: [nx, nz] };
    const rise = st.rise ?? K.plinthH;
    const cheek = st.brickCheeks ? { color: M.tones[st.cheekTone ?? "brick"], cap: M.tones.stone, capH: M.capH, over: st.cheekWidth ? M.capOver / 2 : M.capOver,
      top: st.cheekHeight ?? M.cheekTop, sloped: st.slopedCheeks, width: st.cheekWidth } : undefined;
    const exactRise = st.y0 !== undefined;
    const foot = stairBase(mass.grid, st, baseY, groundAt);
    const color = st.tone ? M.tones[st.tone] : st.light ? M.tones.stone : K.stone;
    addEntranceStair(roofs, plan, foot, rise, color, cheek, st.minW, st.tread, exactRise, st.bare, st.risers);
    if (st.rails) {
      const profile = stairProfile(rise, exactRise, st.risers);
      const reach = S.landing + (profile.n - 1) * (st.tread ?? S.tread);
      const width = Math.min(S.maxWidth, Math.max(st.minW ?? S.minWidth, st.width));
      const at = (d: number, o: number): Pt => [cx + d * nx + o * ax, cz + d * nz + o * az];
      for (const side of [-width / 2, width / 2]) {
        addHandrail(roofs, at(S.landing / 2, side), at(reach, side), foot + profile.top, foot + profile.rise, earcut, st.railSpacing, true, st.railTone, st.railBalusters === true);
      }
    }
    if (st === mass.stair && mass.portal) addPortal(roofs, plan, baseY, stairProfile(rise, exactRise, st.risers).top, K.stone);
    if (st.trim && !st.turn) {
      const trim = stairTrim(st, rise);
      const y0 = st.y0;
      slabs.push(...(y0 === undefined ? trim : trim.map((part) => ({ ...part, y0: y0 + (part.y0 ?? 0) }))));
    }
  }
  for (const finial of mass.finials ?? []) {
    const [x, z] = gridPoint(mass.grid, finial.u, finial.w);
    addDome(roofs, x, baseY + finial.y, z, finial.r, finial.r, M.tones.stone);
  }
  for (const spire of mass.spires ?? []) { // opt-in pyramids (Benton Chapel tower cap and spire)
    const [x, z] = gridPoint(mass.grid, spire.u, spire.w);
    addPyramid(roofs, x, baseY + spire.y, z, spire.half, spire.h, mass.grid * RAD, M.tones[spire.tone ?? "verdigris"]);
  }
  for (const dormer of mass.dormers ?? []) addMansardDormer(roofs, mass.grid, dormer, baseY); // opt-in mansard dormers (Benson)
  for (const door of mass.archDoors ?? []) addArchDoor(roofs, mass.grid, door, baseY);
  for (const hood of mass.hoods ?? []) addArchHood(roofs, mass.grid, hood, baseY);
  for (const awning of mass.roundAwnings ?? []) addRoundAwning(roofs, mass.grid, awning, baseY);
  for (const g of mass.curtainGables ?? []) addCurtainGable(roofs, mass.grid, g, baseY); // opt-in glazed gable ends (Recreation Center)
  if (mass.roofStrips) addRoofStrips(roofs, mass.grid, mass.roofStrips, baseY); // opt-in roof slots (Recreation Center)
  for (const patch of mass.roofPatches ?? []) {
    if (patch.points.length < 3) continue;
    const area = patch.points.reduce((sum, p, i) => {
      const q = patch.points[(i + 1) % patch.points.length]!;
      return sum + p[0] * q[1] - q[0] * p[1];
    }, 0);
    const oriented = area < 0 ? [...patch.points].reverse() : patch.points;
    const ring = oriented.map(([u, w]) => gridPoint(mass.grid, u, w));
    addFlatRoof(roofs, ring, [], baseY + patch.y + M.curtainGable.lift, M.tones[patch.tone], earcut);
  }
  for (const g of mass.parapetGables ?? []) { // opt-in masonry parapet gables (Garland Hall)
    const p = featureWindowFace(mass.grid, { u: g.u, w: g.w, axis: g.axis, flip: g.flip, y: g.eave, width: g.width, height: 0 }, baseY);
    addParapetGable(roofs, p.x, p.z, p.nx, p.nz, p.y, { ...g, coping: g.copingTone ? M.tones[g.copingTone] : undefined }, M.tones[g.tone ?? "garlandGableBrick"], M.tones.limestone);
  }
  for (const b of mass.boulders ?? []) { // opt-in landscape boulders (Garland rock garden); y lifts the base, e.g. onto a plinth
    const [x, z] = gridPoint(mass.grid, b.u, b.w);
    addBoulder(roofs, { x, y: groundAt(x, z) + (b.y ?? 0), z, size: b.size, yaw: (mass.grid + (b.turn ?? 0)) * RAD, kind: b.kind, seed: b.seed });
  }
  for (const t of mass.tufts ?? []) { // opt-in grass tufts (Garland rock garden)
    const [x, z] = gridPoint(mass.grid, t.u, t.w);
    addGrassTuft(roofs, { x, y: groundAt(x, z), z, height: t.h, radius: t.r, seed: t.seed, dry: t.dry, copper: t.copper });
  }
  for (const shrub of mass.shrubs ?? []) addShrub(roofs, mass.grid, shrub, groundAt); // opt-in clipped foundation shrubs
  for (const panel of panels) addFeatureWindow(roofs, panel);
  for (const sl of slabs) {
    const [cx, cz] = gridPoint(mass.grid, (sl.u[0] + sl.u[1]) / 2, (sl.w[0] + sl.w[1]) / 2);
    const color = sl.tone ? M.tones[sl.tone] : sl.brick ? M.tones.brick : K.stone;
    const sx = sl.w[1] - sl.w[0], sz = sl.u[1] - sl.u[0];
    const bearing = mass.grid + (sl.turn ?? 0), yaw = bearing * RAD;
    const skin = sl.facade ? facade.wallsFor?.(sl.facade) : undefined;
    if (skin && sl.y0 !== undefined) { // textured pier: the four sides only, at the same texture scale as the walls
      const ring = [[sl.u[0], sl.w[0]], [sl.u[1], sl.w[0]], [sl.u[1], sl.w[1]], [sl.u[0], sl.w[1]]].map(([u, w]) => gridPoint(mass.grid, u!, w!));
      addWalls(skin.data, ring, baseY + sl.y0, baseY + sl.y0 + sl.h, F.bayWidth, F.floorHeight, false, { textureMeters: { width: mass.bayWidth ?? F.bayWidth, height: F.floorHeight } });
      continue;
    }
    if (sl.y0 !== undefined) {
      const bottom = sl.foundation ? Math.min(sl.y0, -CONFIG.terrain.buildingSkirt) : sl.y0;
      addBox(roofs, cx, baseY + bottom, cz, sx, sl.y0 + sl.h - bottom, sz, yaw, color, sl.faceW);
      continue;
    }
    const { bottom, top } = sl.onGround ? (sl.rise === undefined ? { bottom: groundAt(cx, cz) - 0.3, top: groundAt(cx, cz) + sl.h } : { bottom: groundAt(cx, cz) + sl.rise, top: groundAt(cx, cz) + sl.rise + sl.h }) : slabSpan(baseY, groundAt(cx, cz), sl.h);
    addBox(roofs, cx, bottom, cz, sx, top - bottom, sz, yaw, color);
    if (sl.ashlar) {
      const u = sz / 2, w = sx / 2;
      const ring = ([[-u, -w], [u, -w], [u, w], [-u, w]] as const).map(([a, b]): Pt => {
        const [x, z] = gridPoint(bearing, a, b);
        return [cx + x, cz + z];
      });
      addAshlarPlinth(detailOf(roofs), ring, bottom, top, true);
    }
    if (sl.cap) addBox(roofs, cx, top, cz, sx + 2 * M.capOver, M.capH, sz + 2 * M.capOver, yaw, sl.capTone ? M.tones[sl.capTone] : M.tones.patio);
    const ck = sl.checker; // alternating lighter paving cells just above the cap
    if (ck && sl.cap) for (let i = 0; i < ck.nu; i++) for (let j = 0; j < ck.nw; j++) {
      if ((i + j) % 2) continue;
      const du = sz / ck.nu, dw = sx / ck.nw;
      const [dx, dz] = gridPoint(bearing, (i + 0.5) * du - sz / 2, (j + 0.5) * dw - sx / 2);
      addBox(roofs, cx + dx, top + M.capH, cz + dz, dw, M.checkerH, du, yaw, M.tones[ck.tone]);
    }
  }
  const table = M.patioTable;
  for (const seat of mass.patioTables ?? []) {
    if (seat.shade) {
      addCafeTable(roofs, mass.grid, seat, baseY + seat.y);
      continue;
    }
    const [x, z] = gridPoint(mass.grid, seat.u, seat.w);
    const y = baseY + seat.y, color = M.tones[seat.tone], yaw = mass.grid * RAD;
    addCylinder(roofs, x, y, z, table.legRadius, table.height, 8, M.tones.iron);
    addCylinder(roofs, x, y + table.height, z, table.radius, table.top, 16, color);
    for (const side of [-1, 1]) {
      const offset = side * table.chairOffset;
      const [sx, sz] = gridPoint(mass.grid, seat.u + offset, seat.w);
      const [bx, bz] = gridPoint(mass.grid, seat.u + offset + side * table.seatSize / 2, seat.w);
      addCylinder(roofs, sx, y, sz, table.legRadius, table.seatHeight, 8, M.tones.iron);
      addBox(roofs, sx, y + table.seatHeight, sz, table.seatSize, table.top, table.seatSize, yaw, color);
      addBox(roofs, bx, y + table.seatHeight, bz, table.seatSize, table.backHeight, table.backThickness, yaw, color);
    }
  }
  const U = M.umbrella;
  for (const um of mass.umbrellas ?? []) { // teal pole and cap on the patio slab
    const [cx, cz] = gridPoint(mass.grid, um.u, um.w), y = baseY + (mass.umbrellaY ?? 0.4);
    addCylinder(roofs, cx, y, cz, U.poleR, U.poleH, 6, M.tones.iron);
    const tone = M.tones[mass.umbrellaTone ?? "stone"];
    const top = y + U.poleH;
    addCylinder(roofs, cx, top, cz, U.capR, U.capH, 12, tone);
    if (mass.umbrellaTone) addDome(roofs, cx, top + U.capH, cz, U.capR, U.rise, tone, 12, 3);
  }
  if (mass.arc) {
    const [cx, cz] = gridPoint(mass.grid, mass.arc.u, mass.arc.w), [nx, nz] = gridPoint(mass.grid, mass.arc.flip ? -1 : 1, 0);
    if (mass.arc.fill) { // dark green planting bed inside the wall, a little below its cap
      const r = mass.arc.radius - M.arcWallInset, dp = mass.arc.depth ?? 1, sg = mass.arc.flip ? -1 : 1, y = groundAt(cx, cz) + M.arcFillY;
      const ring = Array.from({ length: M.plazaSegs + 1 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / M.plazaSegs; return gridPoint(mass.grid, mass.arc!.u + sg * r * dp * Math.cos(a), mass.arc!.w + r * Math.sin(a)); });
      addFlatRoof(roofs, sg > 0 ? ring : ring.reverse(), [], y, M.planting, earcut);
    }
    addArcWall(roofs, cx, cz, nx, nz, mass.arc.radius, groundAt, mass.arc.brick ? M.tones.brick : K.stone, mass.arc.capped ? { height: M.arcHeight, cap: M.tones.stone, capH: M.capH, over: M.capOver } : undefined, mass.arc.depth);
  }
  if (mass.plaza) { // flat half disc of brick paving, straight edge on the plaza's u line
    const [cx, cz] = gridPoint(mass.grid, mass.plaza.u, mass.plaza.w);
    const y = groundAt(cx, cz) + M.plazaLift, pz = mass.plaza;
    if (pz.border) addFlatRoof(roofs, plazaRing(mass.grid, { ...pz, radius: pz.radius + pz.border }), [], y - 0.01, M.tones.paving, earcut); // tan paving under the red disc
    addFlatRoof(roofs, plazaRing(mass.grid, pz), [], y, M.tones.plaza, earcut);
  }
  const t = mass.tower;
  if (t) {
    const [cx, cz] = gridPoint(mass.grid, t.u, t.w);
    const s = Math.sin(mass.grid * RAD), c = Math.cos(mass.grid * RAD);
    addClockTower(roofs, { cx, cz, ax: s, az: c, half: 0, halfAcross: 0, rectangularity: 1 }, baseY, t.top, M.towerBrick, K.stone, K.white, K.slate, true);
  }
}

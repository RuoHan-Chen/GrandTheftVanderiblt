// The two portals, vaulted chamber, and lateral door reveals share a graded floor.
import { passageDoor, passageGrade, passageShellGrade } from "../../shared/buildingPassage";
import type { CoveredPassage, VaultSection } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { addGableRoof, type MeshData, type Pt, type V } from "./buildingGeometry";
import { face, gothicArch } from "./buildingMasonry";
import { addBox } from "./buildingParts";

const M = CONFIG.massing;
const detail = M.collegiate.passage;
const trim = CONFIG.landmarkParts;

function arch({ width, spring, height, round, parabolic, segments }: VaultSection): Pt[] {
  const samples = segments ?? M.masonry.archSegments;
  return Array.from({ length: samples + 1 }, (_, i): Pt => {
    const t = 2 * i / samples - 1;
    const curve = round ? Math.sqrt(Math.max(0, 1 - t * t)) : parabolic ? 1 - t * t : gothicArch(t);
    return [width * t / 2, spring + (height - spring) * curve];
  });
}

function outline(section: VaultSection, grow = 0): Pt[] {
  const width = section.width + grow * 2;
  return [[-width / 2, 0], ...arch({ ...section, width, height: section.height + grow }), [width / 2, 0]];
}

function addVaultLantern(mesh: MeshData, x: number, ceiling: number, z: number): void {
  const lamp = detail.lantern;
  const y = ceiling - lamp.drop;
  addBox(mesh, x, y, z, lamp.width, lamp.height, lamp.width, 0, lamp.tone);
  addBox(mesh, x, y - lamp.cap, z, lamp.width, lamp.cap, lamp.width, 0, M.tones.iron);
  addBox(mesh, x, y + lamp.height, z, lamp.width, lamp.cap, lamp.width, 0, M.tones.iron);
  addBox(mesh, x, y + lamp.height + lamp.cap, z, lamp.rod, lamp.drop - lamp.height - lamp.cap, lamp.rod, 0, M.tones.iron);
}

/** Bay soffit behind an open courtyard arch. Its transverse rib meets the next pier. */
export function addCloisterBay(mesh: MeshData, grid: number, u: Pt, w: Pt, floor: number, cover: number): void {
  const rise = cover - floor;
  const spring = rise * M.masonry.cloisterSpring, height = rise * M.masonry.archTip;
  const width = w[1] - w[0], center = (w[0] + w[1]) / 2;
  const [wx, wz] = gridPoint(grid, 0, 1), [ux, uz] = gridPoint(grid, 1, 0);
  const ring = arch({ width, spring, height });
  const at = (along: number, across: number, y: number): V => {
    const [x, z] = gridPoint(grid, along, center + across);
    return [x, floor + y, z];
  };
  const ribEnd = u[0] + detail.ribWidth;
  for (let i = 1; i < ring.length; i++) {
    const [a, low] = ring[i - 1]!, [b, high] = ring[i]!;
    const run = b - a, dy = high - low, length = Math.hypot(run, dy);
    const normal: V = [wx * dy / length, -run / length, wz * dy / length];
    const ribLow = low - detail.ribDepth, ribHigh = high - detail.ribDepth;
    face(mesh, [at(u[0], a, low), at(u[1], a, low), at(u[1], b, high), at(u[0], b, high)], normal, M.tones.patio);
    face(mesh, [at(u[0], a, ribLow), at(ribEnd, a, ribLow), at(ribEnd, b, ribHigh), at(u[0], b, ribHigh)], normal, M.tones.stone);
    face(mesh, [at(ribEnd, a, ribLow), at(ribEnd, a, low), at(ribEnd, b, high), at(ribEnd, b, ribHigh)], [ux, 0, uz], M.tones.stone);
  }
  const [x, y, z] = at((u[0] + u[1]) / 2, 0, height);
  addVaultLantern(mesh, x, y, z);
}

export function addCoveredVault(walls: MeshData, mesh: MeshData, grid: number, p: CoveredPassage,
  baseY: number, texture?: { width: number; height: number }, brickColor: readonly number[] = M.tones.brick): void {
  const [start, end] = p.u;
  const center = (p.w[0] + p.w[1]) / 2;
  const [ux, uz] = gridPoint(grid, 1, 0), [wx, wz] = gridPoint(grid, 0, 1);
  const floorBottom = Math.min(...p.floor);
  const at = (u: number, w: number, y: number): V => {
    const [x, z] = gridPoint(grid, u, center + w);
    return [x, baseY + passageShellGrade(p, u) + y, z];
  };
  const atHeight = (u: number, w: number, y: number): V => at(u, w, y - passageShellGrade(p, u));
  const wallSill = (u: number): number => p.steps ? floorBottom - passageShellGrade(p, u) : 0;
  const brick = (points: readonly V[], normal: V, x: number, z: number): void => {
    if (texture) face(walls, points, normal, undefined, (p) => [(p[0] * x + p[2] * z) / texture.width, p[1] / texture.height]);
    else face(mesh, points, normal, brickColor);
  };
  const vaultSection = p.flatCeiling ? { ...p.vault, height: p.vault.spring } : p.vault;
  const mouth = outline(p.mouth), chamber = outline(vaultSection);
  const portal = p.portalTone ? M.tones[p.portalTone] : undefined;
  const throat = p.throat ?? detail.throat, transition = p.transition ?? detail.transition;
  const throatStart = start + throat, throatEnd = end - throat;
  const innerStart = throatStart + transition, innerEnd = throatEnd - transition;

  if (p.foundation) {
    const low = p.w[0] - center, high = p.w[1] - center;
    const foot = (u: number, w: number) => atHeight(u, w, -CONFIG.terrain.buildingSkirt);
    const shoulder = (u: number, w: number) => atHeight(u, w, p.top);
    if (p.steps) {
      const { start: firstRiser, tread, risers } = p.steps;
      const stations = [start, ...Array.from({ length: risers }, (_, i) => firstRiser + i * tread), end];
      const direction = Math.sign(p.floor[0] - p.floor[1]);
      let previous = p.floor[0];
      for (let i = 1; i < stations.length; i++) {
        const a = stations[i - 1]!, b = stations[i]!;
        const y = passageGrade(p, (a + b) / 2);
        face(mesh, [atHeight(a, low, y), atHeight(b, low, y), atHeight(b, high, y), atHeight(a, high, y)], [0, 1, 0], M.tones.patio);
        if (i > 1) face(mesh, [atHeight(a, low, y), atHeight(a, high, y), atHeight(a, high, previous), atHeight(a, low, previous)],
          [direction * ux, 0, direction * uz], M.tones.stone);
        previous = y;
      }
    } else {
      const grade = (p.floor[1] - p.floor[0]) / (end - start);
      const length = Math.hypot(1, grade);
      face(mesh, [at(start, low, 0), at(end, low, 0), at(end, high, 0), at(start, high, 0)],
        [-grade * ux / length, 1 / length, -grade * uz / length], M.tones.patio);
    }
    face(mesh, [foot(start, low), foot(end, low), foot(end, high), foot(start, high)], [0, -1, 0], M.baseStone);
    for (const [edge, sign] of [[low, -1], [high, 1]] as const) {
      const normal: V = [sign * wx, 0, sign * wz];
      brick([foot(start, edge), foot(end, edge), shoulder(end, edge), shoulder(start, edge)], normal, ux, uz);
    }
    const half = p.mouth.width / 2;
    if (!p.atGrade) for (const [u, sign] of [[start, -1], [end, 1]] as const) {
      face(mesh, [foot(u, -half), foot(u, half), at(u, half, 0), at(u, -half, 0)], [sign * ux, 0, sign * uz], M.baseStone);
    }
  }

  function connect(from: number, to: number, a: readonly Pt[], b: readonly Pt[], color: readonly number[], sides = true, sideColor?: readonly number[]): void {
    const first = sides ? 0 : 1, last = a.length - (sides ? 1 : 2);
    for (let i = first; i < last; i++) {
      const [w0, y0] = a[i]!, [w1, y1] = a[i + 1]!;
      const [w2, y2] = b[i]!, [w3, y3] = b[i + 1]!;
      const dw = w1 - w0, dy = y1 - y0, length = Math.hypot(dw, dy);
      const n: V = [wx * dy / length, -dw / length, wz * dy / length];
      const side = sideColor && (i === 0 || i === a.length - 2);
      const shade: V | undefined = p.flatCeiling && n[1] < -0.2 ? [ux * 0.8, 0.45, uz * 0.8] : undefined;
      face(mesh, [at(from, w0, y0 || wallSill(from)), at(to, w2, y2 || wallSill(to)),
        at(to, w3, y3 || wallSill(to)), at(from, w1, y1 || wallSill(from))], n, side ? sideColor : color, undefined, shade);
    }
  }

  connect(start, throatStart, mouth, mouth, p.flatCeiling ? M.tones[p.ceilingTone ?? "patio"] : portal ?? M.tones.stone);
  connect(throatStart, innerStart, mouth, chamber, p.flatCeiling ? M.tones[p.ceilingTone ?? "patio"] : portal ?? M.tones.stone);
  connect(innerStart, innerEnd, chamber, chamber, M.tones[p.ceilingTone ?? "patio"], p.interiorWalls === true, p.interiorWalls ? brickColor : undefined);
  connect(innerEnd, throatEnd, chamber, mouth, M.tones.stone);
  connect(throatEnd, end, mouth, mouth, portal ?? M.tones.stone);

  for (const u of p.u) {
    const sign = u === start ? -1 : 1, n: V = [sign * ux, 0, sign * uz];
    const top = p.top - passageShellGrade(p, u);
    const half = p.mouth.width / 2;
    for (const [left, right] of [[p.w[0] - center, -half], [half, p.w[1] - center]]) {
      const sill = p.foundation ? -CONFIG.terrain.buildingSkirt - passageShellGrade(p, u) : -detail.foundation;
      brick([at(u, left!, sill), at(u, right!, sill),
        at(u, right!, top), at(u, left!, top)], n, wx, wz);
    }
    for (let i = 1; i < mouth.length - 2; i++) {
      const [a, ay] = mouth[i]!, [b, by] = mouth[i + 1]!;
      brick([at(u, a, ay), at(u, b, by), at(u, b, top), at(u, a, top)], n, wx, wz);
    }
    let inner = mouth;
    let previous = u;
    for (const [i, thickness] of (p.plainPortal ? [] : detail.portalTrim.entries())) {
      const outer = outline(p.mouth, thickness);
      const plane = u + sign * trim.bandOut * (detail.portalTrim.length - i);
      connect(previous, plane, inner, inner, portal ?? M.tones.stone);
      for (let j = 0; j < inner.length - 1; j++) {
        face(mesh, [at(plane, ...inner[j]!), at(plane, ...inner[j + 1]!),
          at(plane, ...outer[j + 1]!), at(plane, ...outer[j]!)], n, portal ?? (i % 2 ? M.tones.patio : M.tones.stone));
      }
      inner = outer;
      previous = plane;
    }
  }

  const rib = outline({ ...vaultSection, width: vaultSection.width - 2 * detail.ribDepth, spring: vaultSection.spring, height: vaultSection.height - detail.ribDepth });
  for (const t of p.plainVault ? [] : detail.vaultRibs) {
    const from = innerStart + (innerEnd - innerStart - detail.ribWidth) * t, to = from + detail.ribWidth;
    connect(from, to, rib, rib, M.tones.stone, false);
    for (const [u, sign] of [[from, -1], [to, 1]] as const) {
      const n: V = [sign * ux, 0, sign * uz];
      for (let i = 1; i < chamber.length - 2; i++) {
        face(mesh, [at(u, ...chamber[i]!), at(u, ...chamber[i + 1]!),
          at(u, ...rib[i + 1]!), at(u, ...rib[i]!)], n, M.tones.stone);
      }
    }
  }

  if (p.pediment) {
    const { eave, ridge, width, depth } = p.pediment;
    const [cx, cz] = gridPoint(grid, end - depth / 2 + trim.bandOut * 4, center);
    const top = baseY + eave;
    addBox(mesh, cx, top - trim.bandH, cz, width + trim.bandOut * 4, trim.bandH, depth, grid * Math.PI / 180, M.tones.white);
    addGableRoof(mesh, { cx, cz, ax: ux, az: uz, half: depth / 2, halfAcross: width / 2, rectangularity: 1 },
      top, ridge, M.tones.stone, trim.bandOut);
    const lip = end + 5.1 * trim.bandOut;
    const half = width / 2 + trim.bandOut;
    const y = eave - passageGrade(p, lip);
    const normal: V = [ux, 0, uz];
    for (const side of [-1, 1]) {
      face(mesh, [at(lip, side * half, y), at(lip, 0, y + ridge),
        at(lip, 0, y + ridge - trim.bandH), at(lip, side * (half - trim.bandOut * 2), y)], normal, M.tones.white);
    }
  }

  for (const t of p.lanterns ?? []) {
    const u = innerStart + (innerEnd - innerStart) * t;
    const [x, y, z] = at(u, 0, vaultSection.height);
    addVaultLantern(mesh, x, y, z);
  }

  for (const side of [-1, 1] as const) {
    const wall = side * p.vault.width / 2;
    const n: V = [-side * wx, 0, -side * wz];
    const wallStrip = (a: number, b: number, aw: number, bw: number): void => {
      brick([at(a, aw, wallSill(a)), at(b, bw, wallSill(b)), at(b, bw, vaultSection.spring), at(a, aw, vaultSection.spring)], n, ux, uz);
      band(a, b, aw, bw);
    };
    const band = (a: number, b: number, aw: number, bw: number): void => {
      for (const y of p.bands) {
        const ya = y - passageShellGrade(p, a), yb = y - passageShellGrade(p, b);
        if (Math.min(ya, yb) <= 0 || Math.max(ya, yb) + trim.bandH >= p.mouth.spring) continue;
        const outside = side * trim.bandOut;
        face(mesh, [at(a, aw - outside, ya), at(b, bw - outside, yb),
          at(b, bw - outside, yb + trim.bandH), at(a, aw - outside, ya + trim.bandH)], n, trim.stone);
      }
    };
    const mouthWall = side * p.mouth.width / 2;
    band(start, throatStart, mouthWall, mouthWall);
    band(throatStart, innerStart, mouthWall, wall);
    band(innerEnd, throatEnd, wall, mouthWall);
    band(throatEnd, end, mouthWall, mouthWall);
    let cursor = innerStart;
    for (const recess of p.recesses.filter((r) => r.side === side).sort((a, b) => a.u - b.u)) {
      const door = passageDoor(p, recess);
      const back = door.w - center;
      const [left, right] = [door.u - door.width / 2, door.u + door.width / 2];
      const section = { width: door.width, spring: door.height - recess.rise, height: door.height };
      const opening = outline(section);
      const frame = outline(section, detail.recessTrim);
      const lip = wall - side * trim.bandOut;
      wallStrip(cursor, left, wall, wall);
      for (const [a, dir] of [[left, 1], [right, -1]] as const) {
        face(mesh, [at(a, lip, 0), at(a, back, 0), at(a, back, section.spring),
          at(a, lip, section.spring)], [dir * ux, 0, dir * uz], M.tones.stone);
      }
      for (let i = 0; i < opening.length - 1; i++) {
        const [offsetA, ya] = opening[i]!, [offsetB, yb] = opening[i + 1]!;
        const a = door.u + offsetA, b = door.u + offsetB;
        const [outerA, oa] = frame[i]!, [outerB, ob] = frame[i + 1]!;
        if (b > a) {
          const run = b - a, rise = yb - ya, length = Math.hypot(run, rise);
          brick([at(a, wall, ya), at(b, wall, yb), at(b, wall, vaultSection.spring), at(a, wall, vaultSection.spring)], n, ux, uz);
          face(mesh, [at(a, lip, ya), at(a, back, ya), at(b, back, yb), at(b, lip, yb)],
            [ux * rise / length, -run / length, uz * rise / length], M.tones.stone);
        }
        face(mesh, [at(a, lip, ya), at(b, lip, yb), at(door.u + outerB, lip, ob),
          at(door.u + outerA, lip, oa)], n, M.tones.stone);
      }
      brick([at(left, back, 0), at(right, back, 0), at(right, back, door.height + detail.recessTrim),
        at(left, back, door.height + detail.recessTrim)], n, ux, uz);
      cursor = right;
    }
    wallStrip(cursor, innerEnd, wall, wall);
  }
}

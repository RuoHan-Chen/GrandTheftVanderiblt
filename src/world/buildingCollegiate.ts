// Collegiate Gothic windows, trim and dormers.
import type { FeatureWindow, RothschildWindowProfile } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { addFlatRoof, detailOf, signedArea, type Earcut, type GablePlan, type MeshData, type Pt, type V } from "./buildingGeometry";
import { face, gothicArch } from "./buildingMasonry";
import { addBand, addBox, addPyramid } from "./buildingParts";

const M = CONFIG.massing;
const C = M.collegiate;
const S = M.tones;
const K = M.masonry;

export interface WindowFace { transomFraction?: number; roundTop?: true; fanlight?: true; x: number; z: number; y: number; nx: number; nz: number; width: number; height: number; arch?: number; depth?: number; columns?: number; rows?: number; trim?: number; mullion?: number; profile?: RothschildWindowProfile; lancets?: boolean; diamondLights?: true; clearGlass?: boolean; round?: boolean; plainRound?: true; crossRound?: true; recessedRound?: true; recessed?: number; paneColumns?: number; paneRows?: number; wheel?: true; doubleRing?: true; recessedFrame?: true; shutters?: true; stone?: readonly number[]; glass?: readonly number[]; muntin?: readonly number[]; muntinWidth?: number }

export function addFeatureWindow(mesh: MeshData, w: WindowFace): void {
  const { x, z, y, nx, nz, width, height } = w;
  const k = C.window, normal: V = [nx, 0, nz], yaw = Math.atan2(nx, nz), stone = w.stone ?? S.stone;
  const depth = Math.max(k.reveal, w.depth ?? k.depth);
  const roth = C.rothschildWindow;
  const profile = w.profile ? roth[w.profile] : undefined;
  const trim = Math.min(w.trim ?? profile?.trim ?? k.trim, width / 5, height / 5);
  const arch = Math.min(w.arch ?? 0, height / 2);
  const archShape = (t: number): number => w.roundTop ? Math.sqrt(Math.max(0, 1 - t * t)) : gothicArch(t);
  const mullion = w.mullion ?? w.muntinWidth ?? k.mullion;
  const muntin = w.muntin ?? stone;
  const recess = w.recessed ?? 0;
  const sashDepth = depth + 2 * k.reveal - recess;
  const muntinDepth = depth + 3 * k.reveal - recess;
  const panel = (across: number, bottom: number, span: number, h: number, d: number, color: readonly number[]) =>
    addBox(mesh, x + nx * d / 2 + nz * across, bottom, z + nz * d / 2 - nx * across, span, h, d, yaw, color);
  const outline = (span: number, h: number, low: number, d: number, color: readonly number[], uv?: (p: V) => [number, number], into: MeshData = mesh, offset = 0, rise = arch): void => {
    const half = span / 2;
    const at = (u: number, m: number): V => [x + nx * d + nz * (u + offset), low + m, z + nz * d - nx * (u + offset)];
    const top = rise ? Array.from({ length: K.archSegments + 1 }, (_, i) => {
      const t = 1 - 2 * i / K.archSegments;
      return at(half * t, h - rise + rise * archShape(t));
    }) : [at(half, h), at(-half, h)];
    face(into, [at(-half, 0), at(half, 0), ...top], normal, color, uv);
  };
  if (w.round) {
    const ellipse = (inset: number, offset: number, color: readonly number[]): void => {
      const points = Array.from({ length: K.archSegments * 2 }, (_, i): V => {
        const angle = Math.PI * i / K.archSegments;
        const across = (width / 2 - inset) * Math.cos(angle);
        return [x + nx * offset + nz * across, y + height / 2 + (height / 2 - inset) * Math.sin(angle),
          z + nz * offset - nx * across];
      });
      face(mesh, points, normal, color);
    };
    const inset = w.doubleRing ? trim * 2 : trim;
    const glassDepth = w.recessedRound ? depth - k.reveal : depth + k.reveal * (w.doubleRing ? 3 : 1);
    ellipse(0, depth, stone);
    if (w.doubleRing) {
      ellipse(trim * 0.66, depth + k.reveal, S.bensonBrick);
      ellipse(trim * 1.36, depth + k.reveal * 2, stone);
    }
    ellipse(inset, glassDepth, w.glass ?? S.glass);
    if (w.wheel) {
      const out = glassDepth + k.reveal;
      const at = (across: number, up: number): V => [x + nx * out + nz * across, y + height / 2 + up, z + nz * out - nx * across];
      const spokes = M.archDoor.fanlight.spokes;
      for (let i = 0; i < spokes / 2; i++) {
        const angle = 2 * Math.PI * i / spokes;
        const dx = (width / 2 - inset) * Math.cos(angle), dy = (height / 2 - inset) * Math.sin(angle);
        const sx = mullion / 2 * Math.sin(angle), sy = mullion / 2 * Math.cos(angle);
        face(mesh, [at(-dx + sx, -dy - sy), at(dx + sx, dy - sy), at(dx - sx, dy + sy), at(-dx - sx, -dy + sy)], normal, S.iron);
      }
    } else if (w.crossRound) {
      panel(0, y + (height - mullion) / 2, width - inset * 2, mullion, glassDepth + k.reveal, stone);
      panel(0, y + inset, mullion, height - inset * 2, glassDepth + k.reveal, stone);
    } else if (!w.plainRound) panel(0, y + (height - mullion) / 2, width - inset * 2, mullion, glassDepth + k.reveal, stone);
    return;
  }
  if (w.recessedFrame && !arch) {
    // Opt-in residential sash: a proud masonry frame around glass held near the wall plane, instead of a solid applied box.
    const frameDepth = Math.max(0.08, w.depth ?? 0.14), glassDepth = 0.028;
    const side = width / 2 - trim / 2, glassColor = w.clearGlass ? k.clearGlass : w.glass ?? S.glass;
    panel(-side, y, trim, height, frameDepth, stone);
    panel(side, y, trim, height, frameDepth, stone);
    panel(0, y, width, trim, frameDepth, stone);
    panel(0, y + height - trim, width, trim, frameDepth, stone);
    const cols = Math.max(1, w.columns ?? 2), span = width - 2 * trim;
    if (profile) {
      const straightH = height - 2 * trim, gx = cols * (w.paneColumns ?? profile.panes), gy = w.paneRows ?? profile.rows;
      const pane = glassColor.map((c, i) => (i < 3 ? c * roth.paneBoost : c));
      const uv = (p: V): [number, number] =>
        [((p[0] - x) * nz - (p[2] - z) * nx) / span * gx + gx / 2, (p[1] - y - trim) / straightH * gy];
      outline(span, straightH, y + trim, glassDepth, pane, uv, detailOf(mesh));
    } else outline(span, height - trim * 2, y + trim, glassDepth, glassColor);
    for (let i = 1; i < cols; i++) {
      const t = (2 * i) / cols - 1;
      panel(span * t / 2, y + trim, mullion, height - trim * 2, glassDepth + k.reveal, stone);
    }
    return;
  }
  // The projected body stops at the spring so it keeps the arched silhouette. A recessed rectangular window instead
  // builds only the surround, leaving the centre open so the sash can sit visibly behind the masonry face.
  if (w.recessed && !arch) {
    const frameDepth = depth + k.reveal;
    panel(-width / 2 + trim / 2, y, trim, height, frameDepth, stone);
    panel(width / 2 - trim / 2, y, trim, height, frameDepth, stone);
    panel(0, y, width - 2 * trim, trim, frameDepth, stone);
    panel(0, y + height - trim, width - 2 * trim, trim, frameDepth, stone);
  } else {
    panel(0, y, width, height - arch, depth, stone);
    outline(width, height, y, depth + k.reveal, stone);
  }
  const glass = w.clearGlass ? k.clearGlass
    : (w.glass ?? (profile ? roth.glass[Math.abs(Math.floor(x * 17 + z * 23 + y * 47)) % roth.glass.length]! : S.glass));
  const cols = Math.max(1, w.columns ?? 2), span = width - 2 * trim;
  if (profile) { // the pane grid is a repeating texture on the glass, not geometry: the texture's pane is dark and its border light, so brighten the vertex color to compensate
    const straightH = height - 2 * trim - arch, gx = cols * (w.paneColumns ?? profile.panes), gy = w.paneRows ?? profile.rows;
    const pane = glass.map((c, i) => (i < 3 ? c * roth.paneBoost : c));
    const uv = (p: V): [number, number] =>
      [((p[0] - x) * nz - (p[2] - z) * nx) / span * gx + gx / 2, (p[1] - y - trim) / straightH * gy];
    if (w.lancets) {
      const pitch = span / cols;
      for (let i = 0; i < cols; i++) {
        const station = 2 * (i + 0.5) / cols - 1;
        const high = height - 2 * trim - arch * (w.diamondLights ? 0.5 : 1 - archShape(station));
        outline(pitch - mullion, high, y + trim, sashDepth, pane, uv, detailOf(mesh),
          station * span / 2, arch * (w.diamondLights ? 0.46 : 0.72));
      }
      // The stone ribs between EBI's three equal lancets frame two diamonds
      // and a smaller opening immediately below the crown.
      if (w.diamondLights && cols === 3 && arch > 0) {
        const d = depth + 2 * k.reveal;
        const point = (a: number, b: number): V => [x + nx * d + nz * a, y + height - trim - b * arch, z + nz * d - nx * a];
        for (const side of [-1, 1]) {
          const mid = side * pitch / 2;
          face(detailOf(mesh), [point(mid, 0.21), point(mid + pitch * 0.35, 0.43), point(mid, 0.76),
            point(mid - pitch * 0.35, 0.43)], normal, pane, uv);
        }
        face(detailOf(mesh), [point(0, 0.025), point(pitch * 0.35, 0.14), point(0, 0.35),
          point(-pitch * 0.35, 0.14)], normal, pane, uv);
      }
    } else outline(span, height - trim * 2, y + trim, sashDepth, pane, uv, detailOf(mesh));
  } else outline(width - trim * 2, height - trim * 2, y + trim, sashDepth, glass);
  for (let i = 1; !w.lancets && i < cols; i++) {
    const t = (2 * i) / cols - 1;
    const usable = w.fanlight ? height - trim * 2 - arch : height - trim * 2 - arch * (1 - archShape(t));
    panel(span * t / 2, y + trim, mullion, usable, muntinDepth, muntin);
  }
  if (w.fanlight && arch) {
    const fanDepth = muntinDepth + k.reveal * 0.35;
    const springY = y + height - arch - trim;
    const half = span / 2;
    const at = (across: number, up: number): V => [x + nx * fanDepth + nz * across, up, z + nz * fanDepth - nx * across];
    const strip = (a: readonly [number, number], b: readonly [number, number]): void => {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const px = -dy / len * mullion * 0.5, py = dx / len * mullion * 0.5;
      face(detailOf(mesh), [at(a[0] + px, a[1] + py), at(a[0] - px, a[1] - py), at(b[0] - px, b[1] - py), at(b[0] + px, b[1] + py)], normal, muntin);
    };
    for (const t of [-0.82, -0.45, 0, 0.45, 0.82]) strip([0, springY], [half * t, springY + arch * archShape(t)]);
    const ringTs = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];
    for (let i = 1; i < ringTs.length; i++) {
      const point = (t: number): [number, number] => [half * t * 0.56, springY + arch * archShape(t) * 0.56];
      strip(point(ringTs[i - 1]!), point(ringTs[i]!));
    }
    panel(0, springY - mullion / 2, span, mullion, fanDepth, muntin);
  }
  const rows = w.rows ?? Math.max(2, Math.round(w.paneRows ?? ((height - arch) / k.tallPaneH)));
  if (profile) {
    const straight = height - 2 * trim - arch, gridDepth = muntinDepth; // the grid itself is the glass texture
    if (w.profile === "tracery" && arch && !w.lancets) {
      panel(0, y + trim + straight * 0.54, span, straight * 0.18, gridDepth + k.reveal, roth.spandrel);
    }
    if (!arch) panel(0, y - k.reveal, width + trim * 0.6, mullion, muntinDepth, stone);
  } else if (w.transomFraction !== undefined) {
    panel(0, y + height * w.transomFraction, span, mullion, muntinDepth, muntin);
  } else {
    for (let row = 1; row < rows; row++) panel(0, y + (height - arch) * row / rows, span, mullion, muntinDepth, muntin);
  }
  if (!arch && depth > trim * 2 + k.depth) {
    for (const side of [-1, 1]) {
      const edge = side * (width + k.reveal) / 2;
      addBox(mesh, x + nx * depth / 2 + nz * edge, y + trim, z + nz * depth / 2 - nx * edge,
        k.reveal, height - 2 * trim, depth - 2 * trim, yaw, glass);
    }
    panel(0, y - k.reveal, width + trim, mullion, depth + k.reveal, stone);
  }
  if (w.shutters) {
    const shutterW = Math.min(0.46, width * 0.22), out = depth + k.reveal * 2;
    for (const side of [-1, 1]) {
      const across = side * (width / 2 + shutterW / 2 + 0.055);
      addBox(detailOf(mesh), x + nx * out + nz * across, y + trim * 0.55, z + nz * out - nx * across,
        shutterW, height - trim * 1.1, 0.055, yaw, S.iron);
    }
  }
}

export function featureWindowFace(grid: number, w: FeatureWindow, baseY: number): WindowFace {
  const [x, z] = gridPoint(grid, w.u, w.w), sign = w.flip ? -1 : 1;
  const normalGrid = grid + (w.turn ?? 0);
  const [nx, nz] = w.axis === "w" ? gridPoint(normalGrid, 0, sign) : gridPoint(normalGrid, sign, 0);
  return { x, z, nx, nz, y: baseY + w.y, width: w.width, height: w.height, arch: w.arch, depth: w.depth, columns: w.columns, rows: w.rows, trim: w.trim, mullion: w.mullion, profile: w.profile, transomFraction: w.transomFraction, roundTop: w.roundTop, fanlight: w.fanlight, lancets: w.lancets, diamondLights: w.diamondLights, round: w.round, plainRound: w.plainRound, crossRound: w.crossRound, recessedRound: w.recessedRound, recessed: w.recessed, paneColumns: w.paneColumns, paneRows: w.paneRows, clearGlass: w.clearGlass,
    wheel: w.wheel, doubleRing: w.doubleRing, recessedFrame: w.recessedFrame, shutters: w.shutters, stone: w.trimTone ? S[w.trimTone] : undefined, glass: w.glassTone ? S[w.glassTone] : undefined, muntin: w.muntinTone ? S[w.muntinTone] : undefined, muntinWidth: w.muntinWidth };
}
export function towerWindows(ring: Pt[], base: number): WindowFace[] {
  const windows: WindowFace[] = [];
  const sign = Math.sign(signedArea(ring)), settings = C.tower;
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i]!, [tx, tz] = ring[(i + 1) % ring.length]!;
    const dx = tx - x, dz = tz - z, length = Math.hypot(dx, dz);
    // The final chamfer turns into the 23rd Avenue wing. Fit its lights to the exposed part.
    const { center, width } = i === ring.length - 1 ? settings.circleLight : { center: 0.5, width: settings.lightWidth };
    const mid = { x: x + dx * center, z: z + dz * center, nx: sign * dz / length, nz: -sign * dx / length,
      width: length * width, columns: 2, profile: "oriel" as const };
    for (const [sill, head] of settings.lights) {
      windows.push({ ...mid, y: base + sill, height: head - sill });
    }
  }
  return windows;
}

/** Limestone courses sit over the foundation strip. Upper wall tiles retain their independent window geometry. */
export function addAshlarPlinth(mesh: MeshData, ring: Pt[], bottom: number, top: number, warm = false): void {
  const k = C.ashlar, sign = Math.sign(signedArea(ring)), courses = Math.max(1, Math.round((top - bottom) / k.course));
  const step = (top - bottom) / courses;
  const w = warm ? k.warm : [1, 1, 1] as const;
  const tint = (n: number) => [S.stone[0] * n * w[0], S.stone[1] * n * w[1], S.stone[2] * n * w[2], 1];
  addBand(mesh, ring, bottom, top, k.face - k.joint / 2, tint(k.mortar));
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i]!, [a, b] = ring[(i + 1) % ring.length]!;
    const dx = a - x, dz = b - z, length = Math.hypot(dx, dz);
    const n: V = [sign * dz / length, 0, -sign * dx / length];
    const at = (d: number, y: number): V => [x + dx * d / length + n[0] * k.face, y, z + dz * d / length + n[2] * k.face];
    for (let row = 0; row < courses; row++) for (let d = -(row % 2) * k.block / 2, col = 0; d < length; d += k.block, col++) {
      const lo = Math.max(0, d + k.joint / 2), hi = Math.min(length, d + k.block - k.joint / 2);
      if (hi <= lo) continue;
      const y = bottom + row * step, y1 = y + step - k.joint;
      face(mesh, [at(lo, y), at(hi, y), at(hi, y1), at(lo, y1)], n, tint(k.variation[(i + row * 2 + col) % k.variation.length]!));
    }
  }
}

export function addQuoins(mesh: MeshData, ring: Pt[], bottom: number, top: number): void {
  const k = C.quoins, sign = Math.sign(signedArea(ring));
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i]!, [a, b] = ring[(i + 1) % ring.length]!;
    const dx = a - x, dz = b - z, length = Math.hypot(dx, dz);
    if (length < k.long * 2) continue;
    const n: V = [sign * dz / length, 0, -sign * dx / length];
    const at = (d: number, y: number): V => [x + dx * d / length + n[0] * k.depth, y, z + dz * d / length + n[2] * k.depth];
    for (let row = 0, y = bottom; y < top; row++, y += k.rise) {
      const span = row % 2 ? k.long : k.short, y1 = Math.min(top, y + k.rise);
      for (const [lo, hi] of [[0, span], [length - span, length]] as const) {
        face(mesh, [at(lo, y), at(hi, y), at(hi, y1), at(lo, y1)], n, S.stone);
      }
    }
  }
}

/** Recessed roof with open pointed bays and pinnacles in the surrounding lantern. */
export function addOpenLantern(mesh: MeshData, ring: Pt[], base: number, top: number, earcut: Earcut): void {
  const k = C.lantern, height = top - base, sign = Math.sign(signedArea(ring)), sill = base + height * k.sill;
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length, cz = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  const inner = ring.map(([x, z]): Pt => [x + (cx - x) * k.inset, z + (cz - z) * k.inset]);
  addBand(mesh, ring, base, sill, 0, S.stone);
  addFlatRoof(mesh, ring, [], sill, S.iron, earcut);
  addFlatRoof(mesh, ring, [[...inner].reverse()], top, S.stone, earcut);
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    const [x, z] = ring[i]!, [tx, tz] = ring[j]!;
    const dx = tx - x, dz = tz - z, length = Math.hypot(dx, dz);
    const n: V = [sign * dz / length, 0, -sign * dx / length];
    const at = (r: readonly Pt[], t: number, y: number): V => {
      const a = r[i]!, b = r[j]!;
      return [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t];
    };
    const lo = (1 - k.opening) / 2, hi = 1 - lo;
    const spring = base + height * k.spring;
    const arch = Array.from({ length: K.archSegments + 1 }, (_, i): Pt => {
      const t = i / K.archSegments;
      return [lo + (hi - lo) * t, spring + height * (k.apex - k.spring) * gothicArch(2 * t - 1)];
    });
    const strips: Pt[] = [[0, sill], [lo, sill], ...arch, [hi, sill], [1, sill]];
    for (let m = 1; m < strips.length; m++) {
      const [a, ya] = strips[m - 1]!, [b, yb] = strips[m]!;
      if (a !== b) for (const r of [ring, inner]) {
        const normal: V = r === ring ? n : [-n[0], 0, -n[2]];
        face(mesh, [at(r, a, ya), at(r, b, yb), at(r, b, top), at(r, a, top)], normal, S.stone);
      }
      const d = Math.hypot((b - a) * length, yb - ya);
      const normal: V = [dx * (yb - ya) / (d * length), -(b - a) * length / d, dz * (yb - ya) / (d * length)];
      face(mesh, [at(ring, a, ya), at(inner, a, ya), at(inner, b, yb), at(ring, b, yb)], normal, S.stone);
    }
    const size = height * K.pinnacleScale, yaw = Math.atan2(dx, dz);
    addBox(mesh, x, top - size, z, size, 2 * size, size, yaw, S.stone);
    addPyramid(mesh, x, top + size, z, size / 2, size, yaw, S.white);
  }
}

export function addGableDormers(mesh: MeshData, p: GablePlan, eave: number, rise: number, count: number, color: readonly number[], run?: readonly [number, number], profile?: RothschildWindowProfile, ridgeFlat = 0): void {
  const k = C.dormer, across = p.halfAcross * k.across;
  const lo = run ? (2 * run[0] - 1) * p.half : Math.min(0, k.margin - p.half);
  const hi = run ? (2 * run[1] - 1) * p.half : Math.max(0, p.half - k.margin);
  const span = hi - lo;
  const panelCount = Math.min(count, Math.floor(span / (k.width + k.capOver * 2)));
  const crest = ridgeFlat / 2, slopeRun = p.halfAcross - crest;
  const base = eave + rise * Math.max(0, 1 - (across + k.depth / 2 - crest) / slopeRun) - k.sink;
  for (const side of [-1, 1]) for (let i = 0; i < panelCount; i++) {
    const nx = -p.az * side, nz = p.ax * side, along = lo + span * (i + 0.5) / panelCount;
    const x = p.cx + p.ax * along + nx * across, z = p.cz + p.az * along + nz * across;
    addBox(mesh, x, base, z, k.width, k.height, k.depth, Math.atan2(nx, nz), color);
    addPyramid(mesh, x, base + k.height, z, Math.max(k.width, k.depth) / 2 + k.capOver, profile ? C.rothschildDormerRise : k.rise, Math.atan2(nx, nz), color);
    addFeatureWindow(mesh, { x: x + nx * k.depth / 2, z: z + nz * k.depth / 2, nx, nz, y: base + k.height / 9,
      width: k.width * 0.59, height: k.height * 0.83, columns: 1, profile });
  }
}

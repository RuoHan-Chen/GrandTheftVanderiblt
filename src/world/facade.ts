import { makeNormal, normalOf } from "./proceduralNormals";
import { isLite, uploadOnce } from "../core/gpuMemory";
import { DynamicTexture, Scene, StandardMaterial, Texture, Color3 } from "@babylonjs/core";
import { paintCourtBrick } from "./warrenBrick";
import { CONFIG } from "../core/config";

import { drawGarlandMasonry } from "./garlandMasonry";
import { hyperPlugin, isHyper } from "./hyperMaterial";
import { facadeId, isUniformBrick, masonryTexture, wallPalette, type FacadeKey, type WallKind, type WindowStyle } from "./facadeKeys";
export { facadeId, facadeKey, isUniformBrick, masonryTexture, wallPalette, type FacadeKey, type TrimKind, type WallKind, type WindowStyle } from "./facadeKeys";

const F = CONFIG.facade;
const FS = CONFIG.facadeStyles;
type C3 = readonly [number, number, number];
const css = (c: C3, k = 1): string => `rgb(${Math.round(Math.min(1, c[0] * k) * 255)},${Math.round(Math.min(1, c[1] * k) * 255)},${Math.round(Math.min(1, c[2] * k) * 255)})`;

// Deterministic jitter so textures are identical every load.
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** Window rect inside one bay cell (cell = size of one bay by one floor in pixels). */
function windowRect(k: FacadeKey, cell: number): { modern: boolean; ww: number; wh: number; wx: number; wy: number } {
  const d = FS.window[k.style];
  const ww = (cell * d.w) / F.bayWidth, wh = (cell * d.h) / F.floorHeight;
  // Canvas y grows downward; the cell's floor line is at the bottom. Window bottom sits d.sill above it.
  return { modern: k.style === "ribbon", ww, wh, wx: (cell - ww) / 2, wy: cell - (cell * d.sill) / F.floorHeight - wh };
}

/** Window outline: pointed (two arcs), segmental arch, or plain rectangle. */
function winPath(ctx: CanvasRenderingContext2D, style: WindowStyle, x: number, y: number, w: number, h: number): void {
  ctx.beginPath();
  if (style === "gothic") {
    const rise = w * Math.sin(Math.PI / 3);
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + rise);
    ctx.arc(x + w, y + rise, w, Math.PI, (4 * Math.PI) / 3);
    ctx.arc(x, y + rise, w, (5 * Math.PI) / 3, 2 * Math.PI);
    ctx.lineTo(x + w, y + h);
  } else if (style === "bigArch" || style === "bensonArch") { // semicircular head
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 2 * Math.PI); ctx.lineTo(x + w, y + h);
  } else if (style === "kirkPair" || style === "kirkTop") { // two pointed lights split by a pier
    const lw = w * (1 - FS.kirklandPier) / 2, rise = lw * Math.sin(Math.PI / 3);
    for (const lx of [x, x + w - lw]) {
      ctx.moveTo(lx, y + h); ctx.lineTo(lx, y + rise);
      ctx.arc(lx + lw, y + rise, lw, Math.PI, (4 * Math.PI) / 3); ctx.arc(lx, y + rise, lw, (5 * Math.PI) / 3, 2 * Math.PI);
      ctx.lineTo(lx + lw, y + h); ctx.closePath();
    }
  } else if (style === "arch" || style === "bensonLow") {
    const r = w * 0.28;
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x + w / 2, y - r, x + w, y + r); ctx.lineTo(x + w, y + h);
  } else ctx.rect(x, y, w, h);
  ctx.closePath();
}

export interface BayStyle {
  tint: number; // wall brightness multiplier
  blind: number; // 0 none, else fraction of the pane covered by a lowered blind
  curtain: boolean;
  dark: boolean; // unlit, deeper glass
  lit: boolean; // glows at night
  warm: number; // 0 amber .. 1 pale yellow, tints the night glow
}

/** Pure: the style of each bay cell of a tile (row-major, tileBays squared), same for the day and glow textures. */
export function bayStyles(seed: number, count = F.tileBays * F.tileBays): BayStyle[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => {
    const blind = r() < 0.3 ? 0.35 + r() * 0.45 : 0, curtain = blind === 0 && r() < 0.3, dark = r() < 0.2;
    return { tint: 0.9 + r() * 0.2, blind, curtain, dark, lit: r() < F.litFraction, warm: r() };
  });
}

const baySeed = (id: string) => id.length * 7919 + id.charCodeAt(0) * 31 + id.charCodeAt(id.length - 1);

/** Night glow: black except the lit window panes, each with its own warm tint. */
function drawGlow(ctx: CanvasRenderingContext2D, k: FacadeKey, size: number, styles: BayStyle[]): void {
  const n = F.tileBays, cell = size / n;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  if (k.style === "none" || k.style === "breeze" || k.style === "louver" || k.style === "bakerSlot") return;
  if (k.style === "pierced") { // the chapel screen glows evenly, every opening lit
    ctx.fillStyle = "rgb(255,214,150)";
    for (const [x, y, w, h] of piercedHoles(size)) ctx.fillRect(x, y, w, h);
    return;
  }
  const { wx, wy, ww, wh } = windowRect(k, cell);
  styles.forEach((s, i) => {
    if (!s.lit) return;
    const ox = (i % n) * cell, oy = Math.floor(i / n) * cell;
    ctx.fillStyle = `rgb(255,${Math.round(185 + 45 * s.warm)},${Math.round(105 + 70 * s.warm)})`;
    if (k.style === "sacPair" || k.style === "sacLow" || k.style === "sacTall" || k.style === "sacBand") { // two lights, the brick pier stays dark
      for (const [x, w] of sacLights(ox + wx, ww)) ctx.fillRect(x, oy + wy, w, wh);
      return;
    }
    winPath(ctx, k.style, ox + wx, oy + wy, ww, wh);
    ctx.fill();
    if (s.blind > 0) { ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(ox + wx, oy + wy, ww, wh * s.blind); }
  });
}

function drawUniformBrick(ctx: CanvasRenderingContext2D, size: number, r: () => number): void {
  const pal = F.palette.brick_kirkland, cell = size / F.tileBays;
  const { courses, bricksPerBay, mortarSize, shadeStart, shadeStep, shades: count } = F.uniformBrick;
  const h = cell / courses, w = cell / bricksPerBay, joint = Math.max(1, h * mortarSize);
  const shades = Array.from({ length: count }, (_, i) => css(pal.base, shadeStart + shadeStep * i));
  ctx.fillStyle = css(pal.line);
  ctx.fillRect(0, 0, size, size);
  for (let row = 0; row < courses * F.tileBays; row++) {
    const start = -(row % 2) * w / 2;
    for (let col = 0; col < bricksPerBay * F.tileBays; col++) {
      const x = start + w * col;
      ctx.fillStyle = shades[Math.floor(r() * shades.length)]!;
      ctx.fillRect(x, row * h, w - joint, h - joint);
      if (x < 0) ctx.fillRect(x + size, row * h, w - joint, h - joint);
    }
  }
}

function drawWall(ctx: CanvasRenderingContext2D, k: FacadeKey, size: number, r: () => number, flat: boolean): void {
  if (isUniformBrick(k.wall)) {
    drawUniformBrick(ctx, size, rng(F.uniformBrick.seed));
    return;
  }
  const pal = wallPalette(k.wall), cell = size / F.tileBays;
  // Shared substrate for glazed bays and their window-free counterparts.
  ctx.fillStyle = css(pal.base);
  ctx.fillRect(0, 0, size, size);
  if (k.wall === "greek_west_stone" || k.wall === "stone_kirkland" || k.wall === "stone_kirkland_plain" || k.wall === "stone_owen" || k.wall === "stone_owen_plain" || k.wall === "stone_law_base") { // rough stone: big blocks of uneven shade between pale mortar
    const s = k.wall === "stone_law_base" ? F.lawStone : F.kirklandStone, course = cell / s.courses, block = cell / s.blocks;
    ctx.fillStyle = css(pal.line);
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < F.tileBays * s.courses; row++) for (let col = 0; col <= F.tileBays * s.blocks; col++) {
      ctx.fillStyle = css(pal.base, 1 + (r() - 0.5) * s.variation);
      ctx.fillRect((col - (row % 2) / 2) * block, row * course, block - s.joint, course - s.joint);
    }
    return;
  }
  if (k.wall in F.scarrittStone) { // opt-in: Scarritt campus and stone houses, courses of uneven block length and tint that wrap at the tile edge
    const s = F.scarrittStone[k.wall as "stone_scarritt" | "stone_archives" | "stone_house_brown" | "stone_house_pale" | "stone_house_cream"], course = size / (F.tileBays * s.courses), wide = size / (F.tileBays * s.blocks);
    ctx.fillStyle = css(pal.line);
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < F.tileBays * s.courses; row++) for (let x = r() * wide, end = x + size; x < end;) {
      const w = end - x < 1.6 * wide ? end - x : wide * (0.55 + r()), tint = s.tints[Math.floor(r() * s.tints.length)]!, shade = 1 + (r() - 0.5) * s.variation;
      ctx.fillStyle = css([pal.base[0] * tint[0], pal.base[1] * tint[1], pal.base[2] * tint[2]], shade);
      for (const left of [x, x - size]) ctx.fillRect(left, row * course, w - s.joint, course - s.joint);
      x += w;
    }
    return;
  }
  if (k.wall === "brick_fgh" || k.wall === "brick_alumni_lawn" || k.wall === "brick_wilson_windows" || k.wall === "brick_ebi" || (!flat && (k.wall === "brick_rect" || k.wall === "brick_alumni_wing" || k.wall === "brick_alumni_core" || k.wall === "brick_calhoun" || k.wall === "brick_calhoun_plain"))) {
    const masonry = k.wall === "brick_ebi" ? F.ebiMasonry : F.alumniMasonry;
    const course = cell / masonry.courses, brick = cell / masonry.bricksPerBay;
    const joint = Math.max(1, course * masonry.mortarSize);
    ctx.fillStyle = css(pal.base, masonry.mortarScale);
    for (let row = 0; row < F.tileBays * masonry.courses; row++) {
      const y = row * course;
      ctx.fillRect(0, y, size, joint);
      for (let x = row % 2 * brick / 2; x < size; x += brick) ctx.fillRect(x, y, joint, course);
    }
    return;
  }
  if (k.wall in FS.plantWalls) { // opt-in: Power House cluster ribs, boards, panel joints, slats and open brick
    const p: { count: number; width: number; across: boolean; dots?: number } = FS.plantWalls[k.wall as keyof typeof FS.plantWalls];
    const pitch = cell / p.count, line = Math.max(1, pitch * p.width), dot = cell / (p.dots ?? 1);
    ctx.fillStyle = css(pal.line);
    for (let i = 0; i < p.count * F.tileBays; i++) {
      if (p.dots) for (let j = 0; j < p.dots * F.tileBays; j++) ctx.fillRect((j + (i % 2) / 2) * dot, i * pitch, dot / 2, line);
      else if (p.across) ctx.fillRect(0, i * pitch, size, line);
      else ctx.fillRect(i * pitch, 0, line, size);
    }
    return;
  }
  if (k.wall === "sportsplex_metal") {
    // Corrugated vertical ribbing on Sportsplex upper metal walls and barrel ends.
    const rib = Math.max(4, Math.round(size / 28));
    for (let x = 0; x < size; x += rib) {
      ctx.fillStyle = css(pal.line, 0.94);
      ctx.fillRect(x, 0, Math.max(1, Math.round(rib * 0.25)), size);
    }
    return;
  }
  if (k.wall.startsWith("brick_") || k.wall === "var_house_brick" || k.wall === "cat_podium" || k.wall === "cat_podium_plain" || k.wall === "wesley_brick" || k.wall === "aertson_brick" || k.wall === "we2525_brick" || k.wall === "homewood_brick" || k.wall === "sportsplex_brick") {
    // Keep each building's clay palette. A whole number of courses and
    // stretchers per bay keeps the joints aligned beside a masked window.
    const uclub = k.wall === "brick_uclub_plain" ? F.uclubMasonry : k.wall === "brick_infinity" ? F.infinityMasonry : undefined;
    const { courses, bricksPerBay, mortarSize } = uclub ?? F.ebiMasonry;
    const h = cell / courses, w = cell / bricksPerBay, joint = Math.max(1, h * mortarSize);
    const blend = k.wall === "brick_infinity" ? F.infinityShades : F.uclubShades;
    const shades = Array.from({length: 9}, (_, i) => css(pal.base, uclub ? blend[0]! + blend[1]! * i : k.wall === "brick_house_cream" ? 1 + 0.019 * (i - 4) * F.paintedVariation : 0.91 + 0.019 * i));
    ctx.fillStyle = css(pal.line);
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < courses * F.tileBays; row++) {
      const start = -(row % 2) * w / 2;
      const share = uclub?.rowShare ?? 0, course = uclub ? r() * share : 0;
      for (let col = 0; col < bricksPerBay * F.tileBays; col++) {
        const x = start + w * col;
        ctx.fillStyle = shades[Math.floor((course + r() * (1 - share)) * shades.length)]!;
        ctx.fillRect(x, row*h, w-joint, h-joint);
        if (x < 0) ctx.fillRect(x+size, row*h, w-joint, h-joint);
      }
    }
    return;
  }
  if (k.wall === "limestone_calhoun" || k.wall === "homewood_ashlar") { // opt-in: Calhoun Hall ground storey, smooth coursed ashlar in running bond with fine joints
    const s = F.calhounAshlar, course = cell / s.courses, block = cell / s.blocks;
    ctx.fillStyle = css(pal.line);
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < F.tileBays * s.courses; row++) for (let col = 0; col <= F.tileBays * s.blocks; col++) {
      ctx.fillStyle = css(pal.base, 1 + (r() - 0.5) * s.variation);
      ctx.fillRect((col - (row % 2) / 2) * block, row * course, block - s.joint, course - s.joint);
    }
    return;
  }
  if (k.wall === "metal_schulman") { // opt-in: Ben Schulman Center standing-seam panels, a thin dark seam and a light edge at each rib
    const pitch = cell / FS.schulmanSeams, j = Math.max(1, cell * FS.olinJoint);
    for (let x = 0; x < size; x += pitch) {
      ctx.fillStyle = css(pal.line);
      ctx.fillRect(x, 0, j, size);
      ctx.fillStyle = css(pal.base, 1.08);
      ctx.fillRect(x + j, 0, j, size);
    }
    return;
  }
  if (k.wall === "concrete_olin" || k.wall === "concrete_olin_ribbon") { // opt-in: Olin Hall precast panels, thin joints at each storey and every half bay
    const j = Math.max(1, cell * FS.olinJoint);
    ctx.fillStyle = css(pal.line);
    for (let i = 0; i < F.tileBays; i++) { ctx.fillRect(0, i * cell, size, j); ctx.fillRect(i * cell, 0, j, size); ctx.fillRect(i * cell + cell / 2, 0, j, size); }
    return;
  }
  ctx.fillStyle = css(pal.base, F.courseShade); // course lines a shade darker than the wall
  const step = cell / F.courses;
  for (let y = 0; y < size; y += step) ctx.fillRect(0, y, size, Math.max(1, step * 0.12));
  void r;
}

function drawMasonry(ctx: CanvasRenderingContext2D, wall: WallKind): void {
  const m = F.rothschildMasonry, pal = wallPalette(wall);
  if (wall === "brick_garland_pavilion" || wall === "brick_garland_hall" || wall === "stone_garland") { drawGarlandMasonry(ctx, wall, pal, rng(F.garlandMasonry.seed)); return; }
  const random = rng(m.seed);
  const clinker = wall === "brick_mayfield" ? F.palette.brick_rect.base : wall === "brick_paint_pink" || wall === "brick_garage_paint" || wall === "brick_nphc_buff" || wall.startsWith("brick_house_") ? pal.base : m.clinker; // painted brick has no dark clinkers
  const width = m.size / m.columns, height = m.size / m.courses;
  ctx.fillStyle = css(pal.line);
  ctx.fillRect(0, 0, m.size, m.size);
  for (let row = 0; row < m.courses; row++) for (let col = 0; col < m.columns; col++) {
    const x = (col - row % 2 * 0.5) * width, y = row * height;
    const brick = random() < m.clinkerFraction ? clinker : pal.base;
    ctx.fillStyle = css(brick, 1 + (random() - 0.5) * m.variation * (wall === "brick_house_cream" ? F.paintedVariation : 1));
    ctx.fillRect(x, y, width - m.joint, height - m.joint);
    if (x < 0) ctx.fillRect(x + m.size, y, width - m.joint, height - m.joint);
  }
}

/** Opt-in Branscomb Quad screens: white breeze block (shaded pierced holes around a solid ring per unit) or tan louvre slats. */
function drawBranscombScreen(ctx: CanvasRenderingContext2D, k: FacadeKey, size: number): void {
  const B = FS.branscomb, pal = wallPalette(k.wall), cell = size / F.tileBays;
  if (k.style === "louver") {
    const slat = cell / B.louvers;
    for (let y = 0; y < size; y += slat) {
      ctx.fillStyle = css(pal.line); ctx.fillRect(0, y + slat * 0.6, size, slat * 0.4);
    }
    return;
  }
  const bw = cell / B.breezeCols, bh = cell / B.breezeRows, dot = (x: number, y: number, r: number) => {
    ctx.beginPath(); ctx.ellipse(x, y, bw * r, bh * r, 0, 0, Math.PI * 2); ctx.fill();
  };
  ctx.fillStyle = css(B.breezeHole);
  for (let y = 0; y < size - 0.5; y += bh) for (let x = 0; x < size - 0.5; x += bw) {
    // four petal holes round a solid boss and a small hole at each block corner, about a quarter of the face open
    for (const [fx, fy] of [[0.5, 0.22], [0.78, 0.5], [0.5, 0.78], [0.22, 0.5]] as const) dot(x + bw * fx, y + bh * fy, 0.11);
    for (const [fx, fy] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]] as const) dot(x + bw * fx, y + bh * fy, 0.07);
  }
}

/** Pure: the small openings of the pierced brick screen (Benton Chapel) in a tile of `size` pixels, as [x, y, w, h]. */
export function piercedHoles(size: number): [number, number, number, number][] {
  const p = FS.pierced, cell = size / F.tileBays;
  const w = (cell * p.w) / F.bayWidth, h = (cell * p.h) / F.floorHeight, out: [number, number, number, number][] = [];
  for (let by = 0; by < F.tileBays; by++) for (let bx = 0; bx < F.tileBays; bx++) {
    for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
      const cx = (bx + (c + 0.5) / p.cols) * cell, cy = (by + (r + 0.5) / p.rows) * cell;
      out.push([cx - w / 2, cy - h / 2, w, h]);
    }
  }
  return out;
}

/** Studio Art Center paired lights: [x, width] of the two lights in a pair of total width w starting at x, split by a brick pier. */
function sacLights(x: number, w: number): [number, number][] {
  const pier = w * FS.sac.pier, light = (w - pier) / 2;
  return [[x, light], [x + light + pier, light]];
}

/** Studio Art Center window bay (opt-in sac* styles): dark frames, dark glass, a cast-stone sill; drawn even in flat mode. */
function drawSacBay(ctx: CanvasRenderingContext2D, k: FacadeKey, ox: number, oy: number, cell: number, r: { wx: number; wy: number; ww: number; wh: number }): void {
  const S = FS.sac, fr = Math.max(2, cell * S.frame), frame = css(F.palette.trim.glass), glass = css(F.palette.glassCollege);
  const x = ox + r.wx, y = oy + r.wy;
  if (k.style === "sacOpen") { // deep loggia opening: shadowed void with a lighter soffit line at its head
    ctx.fillStyle = css(S.void);
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = css(F.palette.trim.stone);
    ctx.fillRect(x, y, r.ww, fr);
    return;
  }
  const lights = sacLights(x, r.ww);
  for (const [lx, lw] of lights) {
    ctx.fillStyle = frame;
    ctx.fillRect(lx - fr, y - fr, lw + 2 * fr, r.wh + 2 * fr);
    ctx.fillStyle = glass;
    ctx.fillRect(lx, y, lw, r.wh);
    ctx.fillStyle = frame; // mullions and a transom
    ctx.fillRect(lx + lw / 2 - fr / 2, y, fr, r.wh);
    if (k.style !== "sacLow") ctx.fillRect(lx, y + r.wh * S.transom - fr / 2, lw, fr);
  }
  ctx.fillStyle = css(F.palette.trim.stone); // one cast-stone sill under the group
  ctx.fillRect(x - fr * 1.5, y + r.wh + fr, r.ww + fr * 3, fr * 1.6);
}

/** Recreation Center cell (opt-in rec* styles), drawn even in flat mode. Cell spans one bay by one storey. */
function drawRecCell(ctx: CanvasRenderingContext2D, k: FacadeKey, ox: number, oy: number, cell: number, r: { wx: number; wy: number; ww: number; wh: number }): void {
  const R = FS.rec, fr = Math.max(2, cell * R.frame), x = ox + r.wx, y = oy + r.wy;
  const mullions = (n: number, color: string) => { ctx.fillStyle = color; for (let i = 1; i < n; i++) ctx.fillRect(x + (r.ww * i) / n - fr / 2, y, fr, r.wh); };
  if (k.style === "recGrid") { // whole cell glass, pale bars on the cell edges and the pane lines
    ctx.fillStyle = css(R.glass); ctx.fillRect(ox, oy, cell, cell);
    ctx.fillStyle = css(R.mullion);
    for (let i = 0; i < R.gridCols; i++) ctx.fillRect(ox + (cell * i) / R.gridCols, oy, fr * 1.5, cell);
    for (let j = 0; j < R.gridRows; j++) ctx.fillRect(ox, oy + (cell * j) / R.gridRows, cell, fr * 1.5);
    return;
  }
  if (k.style === "recBay") { // pale panel (wall base), brick ground storey with darker piers, fins up both bay edges, dark ribbon
    const top = oy + cell * R.brickTop, pier = cell * R.pierW, fin = cell * R.finW;
    ctx.fillStyle = css(R.brick); ctx.fillRect(ox, top, cell, oy + cell - top);
    ctx.fillStyle = css(R.brick, F.courseShade);
    for (let c = top; c < oy + cell; c += cell / 40) ctx.fillRect(ox, c, cell, 1);
    ctx.fillStyle = css(R.pier); ctx.fillRect(ox, top, pier, oy + cell - top); ctx.fillRect(ox + cell - pier, top, pier, oy + cell - top);
    ctx.fillStyle = css(R.glass); ctx.fillRect(x, y, r.ww, r.wh);
    mullions(R.bayLights, css(R.mullion));
    ctx.fillStyle = css(R.fin); ctx.fillRect(ox, oy, fin, top - oy); ctx.fillRect(ox + cell - fin, oy, fin, top - oy);
    return;
  }
  ctx.fillStyle = css(F.palette.trim.white); // pale frame round the group or the ribbon
  ctx.fillRect(x - fr, y - fr, r.ww + 2 * fr, r.wh + 2 * fr);
  ctx.fillStyle = css(R.glass); ctx.fillRect(x, y, r.ww, r.wh);
  if (k.style === "recRibbon") { mullions(R.ribbonLights, css(F.palette.trim.white)); return; }
  mullions(R.groupLights, css(F.palette.trim.white));
  ctx.fillRect(x, y + r.wh * R.groupTransom - fr / 2, r.ww, fr);
  ctx.fillStyle = css(F.palette.trim.stone); // cast-stone sill under the group
  ctx.fillRect(x - fr * 2, y + r.wh + fr, r.ww + fr * 4, fr * 2);
}

/** Opt-in wall cells for Baker Building and Caterpillar Financial Center. */
function drawCustomCell(ctx: CanvasRenderingContext2D, k: FacadeKey, ox: number, oy: number, cell: number, r: { wx: number; wy: number; ww: number; wh: number }): void {
  const x = ox + r.wx, y = oy + r.wy, fr = Math.max(2, cell * 0.012);
  if (k.style === "bakerWin") {
    // Vertical precast piers flank dark recessed square windows; horizontal spandrel stays crisp off-white.
    const pier = cell * 0.14;
    ctx.fillStyle = "rgb(210,208,200)";
    ctx.fillRect(ox, oy, pier, cell); ctx.fillRect(ox + cell - pier, oy, pier, cell);
    ctx.fillStyle = "rgb(185,183,176)";
    ctx.fillRect(ox + pier, oy, fr, cell); ctx.fillRect(ox + cell - pier - fr, oy, fr, cell);
    ctx.fillStyle = css(F.palette.glassDark);
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(x, y, r.ww, r.wh * 0.25);
    return;
  }
  if (k.style === "bakerSlot") {
    // Lower tower levels: solid off-white fluted precast panels recessed slightly between the tall white fins.
    ctx.fillStyle = "rgb(218,215,206)";
    ctx.fillRect(x, oy, r.ww, cell);
    ctx.fillStyle = "rgb(198,195,186)";
    ctx.fillRect(x, oy, fr, cell); ctx.fillRect(x + r.ww - fr, oy, fr, cell);
    ctx.fillStyle = "rgba(0,0,0,0.06)";
    ctx.fillRect(x, oy + cell * 0.88, r.ww, fr * 1.6);
    return;
  }
  if (k.style === "bakerTop") {
    // Top ribbon floor: deep blue-grey glazed ribbon band above a crisp white frieze and below a white parapet.
    ctx.fillStyle = "rgb(44,58,72)";
    ctx.fillRect(ox, y, cell, r.wh);
    ctx.fillStyle = "rgba(195,215,235,0.18)";
    ctx.fillRect(ox, y, cell, r.wh * 0.36);
    ctx.fillStyle = "rgb(212,216,220)";
    for (let i = 1; i < 3; i++) ctx.fillRect(ox + (cell * i) / 3 - fr * 0.4, y, fr * 0.8, r.wh);
    return;
  }
  if (k.style === "catRibbon") {
    // Caterpillar tower wing: continuous sky-blue ribbon glass separated by crisp white precast spandrels and slim mullions.
    ctx.fillStyle = css(F.palette.glassCat);
    ctx.fillRect(ox, y, cell, r.wh);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(ox, y, cell, r.wh * 0.32);
    ctx.fillStyle = "rgb(205,212,218)";
    for (let i = 1; i < 3; i++) ctx.fillRect(ox + (cell * i) / 3 - fr * 0.55, y, fr * 1.1, r.wh);
    ctx.fillStyle = "rgb(52,64,78)";
    ctx.fillRect(ox, y, cell, fr * 1.2); ctx.fillRect(ox, y + r.wh - fr, cell, fr);
    return;
  }
  if (k.style === "catGlass") {
    // Full-height reflective sky-blue curtain wall with subtle panel variation and silver-dark mullion grid.
    ctx.fillStyle = css(F.palette.glassCat);
    ctx.fillRect(ox, oy, cell, cell);
    ctx.fillStyle = "rgba(15,35,62,0.22)";
    ctx.fillRect(ox, oy + cell * 0.68, cell, cell * 0.32); // subtle spandrel band
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(ox, oy, cell, cell * 0.28);
    ctx.fillStyle = "rgb(142,162,182)";
    for (let i = 0; i < 3; i++) ctx.fillRect(ox + (cell * i) / 3 - fr * 0.5, oy, fr, cell);
    for (let j = 0; j < 2; j++) ctx.fillRect(ox, oy + (cell * j) / 2 - fr * 0.5, cell, fr);
    return;
  }
  if (k.style === "catPodium") {
    // Red-brown brick podium with dark-framed horizontal commercial glazing and slim mullions.
    ctx.fillStyle = "rgb(38,34,34)";
    ctx.fillRect(x - fr, y - fr, r.ww + 2 * fr, r.wh + 2 * fr);
    ctx.fillStyle = "rgb(42,56,68)";
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = "rgb(30,28,28)";
    for (let i = 1; i < 3; i++) ctx.fillRect(x + (r.ww * i) / 3 - fr * 0.5, y, fr, r.wh);
    ctx.fillRect(x, y + r.wh * 0.42 - fr * 0.4, r.ww, fr * 0.8);
    return;
  }
  if (k.style === "aertsonShop" || k.style === "we2525Shop") {
    // Tall dark-framed retail glazing set into pale limestone piers.
    ctx.fillStyle = "rgb(32,34,38)";
    ctx.fillRect(x - fr, y - fr, r.ww + 2 * fr, r.wh + 2 * fr);
    ctx.fillStyle = "rgb(46,60,72)";
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(x, y, r.ww, r.wh * 0.26);
    ctx.fillStyle = "rgb(205,205,200)";
    for (let i = 1; i < 3; i++) ctx.fillRect(x + (r.ww * i) / 3 - fr * 0.45, y, fr * 0.9, r.wh);
    ctx.fillRect(x, y + r.wh * 0.28 - fr * 0.4, r.ww, fr * 0.8);
    return;
  }
  if (k.style === "aertsonWin") {
    // Aertson Midtown paired tall windows with slim dark frames and a subtle sill ledge.
    ctx.fillStyle = "rgb(225,218,204)";
    ctx.fillRect(x - fr * 1.5, y + r.wh, r.ww + fr * 3, fr * 1.8);
    ctx.fillStyle = "rgb(38,40,44)";
    ctx.fillRect(x - fr, y - fr, r.ww + 2 * fr, r.wh + 2 * fr);
    ctx.fillStyle = "rgb(48,62,74)";
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x, y, r.ww, r.wh * 0.3);
    ctx.fillStyle = "rgb(218,214,205)";
    ctx.fillRect(x + r.ww / 2 - fr * 0.65, y, fr * 1.3, r.wh);
    ctx.fillRect(x, y + r.wh * 0.56 - fr * 0.4, r.ww, fr * 0.8);
    return;
  }
  if (k.style === "aertsonMansard") {
    // Slate mansard top storey: dormered white-trimmed tall windows against dark charcoal slate.
    ctx.fillStyle = "rgb(232,229,222)";
    ctx.fillRect(x - fr * 1.6, y - fr * 1.6, r.ww + fr * 3.2, r.wh + fr * 3.2);
    ctx.fillStyle = "rgb(38,48,60)";
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = "rgb(232,229,222)";
    ctx.fillRect(x + r.ww / 2 - fr * 0.5, y, fr, r.wh);
    ctx.fillRect(x, y + r.wh * 0.5 - fr * 0.4, r.ww, fr * 0.8);
    return;
  }
  if (k.style === "kimptonWin") {
    // Kimpton Aertson Hotel: crisp dark-mullioned square window grid in warm greige precast panels.
    ctx.fillStyle = "rgb(32,35,40)";
    ctx.fillRect(x - fr, y - fr, r.ww + 2 * fr, r.wh + 2 * fr);
    ctx.fillStyle = "rgb(52,66,78)";
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(x, y, r.ww, r.wh * 0.3);
    ctx.fillStyle = "rgb(32,35,40)";
    ctx.fillRect(x + r.ww / 2 - fr * 0.55, y, fr * 1.1, r.wh);
    ctx.fillRect(x, y + r.wh * 0.55 - fr * 0.45, r.ww, fr * 0.9);
    return;
  }
  if (k.style === "kimptonGlass") {
    // Kimpton Aertson Hotel: dark-mullioned floor-to-ceiling reflective slate-blue curtain glass.
    ctx.fillStyle = "rgb(62,80,96)";
    ctx.fillRect(ox, oy, cell, cell);
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(ox, oy, cell, cell * 0.32);
    ctx.fillStyle = "rgba(18,24,30,0.3)";
    ctx.fillRect(ox, oy + cell * 0.72, cell, cell * 0.28);
    ctx.fillStyle = "rgb(30,34,40)";
    for (let i = 0; i < 3; i++) ctx.fillRect(ox + (cell * i) / 3 - fr * 0.65, oy, fr * 1.3, cell);
    for (let j = 0; j < 2; j++) ctx.fillRect(ox, oy + (cell * j) / 2 - fr * 0.6, cell, fr * 1.2);
    return;
  }
  if (k.style === "we2525Win") {
    // we2525Win: 2525 West End tall reflective blue-grey curtain-glass ribbon bays framed by buff stone/brick.
    ctx.fillStyle = "rgb(42,46,52)";
    ctx.fillRect(x - fr, y - fr, r.ww + 2 * fr, r.wh + 2 * fr);
    ctx.fillStyle = "rgb(78,108,132)";
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = "rgba(255,255,255,0.20)";
    ctx.fillRect(x, y, r.ww, r.wh * 0.34);
    ctx.fillStyle = "rgb(176,184,190)";
    for (let i = 1; i < 3; i++) ctx.fillRect(x + (r.ww * i) / 3 - fr * 0.45, y, fr * 0.9, r.wh);
    ctx.fillRect(x, y + r.wh * 0.48 - fr * 0.4, r.ww, fr * 0.8);
    return;
  }
  if (k.style === "grandWin") {
    // Twenty & Grand: aluminium sliders, one light half covered by a pale curtain, and a thin panel joint at each floor.
    ctx.fillStyle = "rgb(214,214,210)";
    ctx.fillRect(x - fr, y - fr, r.ww + fr * 2, r.wh + fr * 2);
    ctx.fillStyle = "rgb(70,88,104)";
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = "rgba(236,234,224,0.7)";
    ctx.fillRect(x, y, r.ww * 0.3, r.wh);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(x, y, r.ww, r.wh * 0.28);
    ctx.fillStyle = "rgb(214,214,210)";
    ctx.fillRect(x + r.ww / 2 - fr * 0.45, y, fr * 0.9, r.wh);
    return;
  }
  if (k.style === "adeliciaWin") {
    ctx.fillStyle = "rgb(46,48,50)";
    ctx.fillRect(x - fr, y - fr, r.ww + 2 * fr, r.wh + 2 * fr);
    ctx.fillStyle = "rgb(78,108,110)";
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = "rgb(206,198,184)";
    ctx.fillRect(x - fr * 1.4, y + r.wh, r.ww + fr * 2.8, fr * 1.6);
    ctx.fillStyle = "rgb(46,48,50)";
    ctx.fillRect(x + r.ww / 2 - fr * 0.4, y, fr * 0.8, r.wh);
    return;
  }
  // adeliciaGlass: seafoam blue-green reflective floor-to-ceiling curtain glass framed by dark bronze piers.
  ctx.fillStyle = "rgb(104,152,154)";
  ctx.fillRect(ox, oy, cell, cell);
  ctx.fillStyle = "rgba(232,250,248,0.22)";
  ctx.fillRect(ox, oy, cell, cell * 0.34);
  ctx.fillStyle = "rgba(26,40,42,0.24)";
  ctx.fillRect(ox, oy + cell * 0.74, cell, cell * 0.26);
  ctx.fillStyle = "rgb(44,48,50)";
  for (let i = 0; i < 3; i++) ctx.fillRect(ox + (cell * i) / 3 - fr * 0.6, oy, fr * 1.2, cell);
  ctx.fillRect(ox, oy, cell, fr * 1.9);
}

/** Draw one tile: tileBays by tileBays cells, each one window bay on one floor (bayWidth by floorHeight meters). */
const wallRng = (k: FacadeKey): (() => number) => rng(k.wall.length * 977 + k.trim.length * 131);
function draw(ctx: CanvasRenderingContext2D, k: FacadeKey, size: number, styles: BayStyle[], flat: boolean): void {
  const trim = F.palette.trim[k.trim];
  const n = F.tileBays, cell = size / n;
  drawWall(ctx, k, size, wallRng(k), flat);
  if (k.style === "none") return;
  if (k.style === "pierced") { // opt-in: dark square holes in the brick, a lighter brick lip under each and a shadow down one side
    const pal = wallPalette(k.wall);
    for (const [x, y, w, h] of piercedHoles(size)) {
      ctx.fillStyle = css(FS.pierced.dark);
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = css(pal.base, FS.pierced.shadeTone);
      ctx.fillRect(x, y, w * FS.pierced.shadow, h);
      ctx.fillStyle = css(pal.base, FS.pierced.sillTone);
      ctx.fillRect(x, y + h, w, h * FS.pierced.sill);
    }
    return;
  }
  if (k.style === "breeze" || k.style === "louver") { drawBranscombScreen(ctx, k, size); return; }
  const { ww, wh, wx, wy } = windowRect(k, cell);
  const fr = Math.max(3, cell / 40);
  styles.forEach((s, i) => {
    const ox = (i % n) * cell, oy = Math.floor(i / n) * cell;
    if (k.style === "sacPair" || k.style === "sacLow" || k.style === "sacBand" || k.style === "sacTall" || k.style === "sacOpen") { drawSacBay(ctx, k, ox, oy, cell, { wx, wy, ww, wh }); return; }
    if (k.style === "recGroup" || k.style === "recRibbon" || k.style === "recBay" || k.style === "recGrid") { drawRecCell(ctx, k, ox, oy, cell, { wx, wy, ww, wh }); return; }
    if (k.style === "bakerWin" || k.style === "bakerSlot" || k.style === "bakerTop" || k.style === "catRibbon" || k.style === "catGlass" || k.style === "catPodium" || k.style === "aertsonShop" || k.style === "aertsonWin" || k.style === "aertsonMansard" || k.style === "grandWin" || k.style === "kimptonWin" || k.style === "kimptonGlass" || k.style === "we2525Win" || k.style === "we2525Shop" || k.style === "adeliciaWin" || k.style === "adeliciaGlass") { drawCustomCell(ctx, k, ox, oy, cell, { wx, wy, ww, wh }); return; }
    const arched = k.style === "gothic" || k.style === "arch" || k.style === "bigArch" || k.style === "kirkPair" || k.style === "kirkTop" || k.style === "bensonArch" || k.style === "bensonLow";
    if (k.style === "frame" || k.style === "frameTall" || k.style === "frameTop") { // exposed concrete frame: half columns on both cell edges and half floor bands top and bottom, so walls cut at whole bays keep the grid
      const c = cell * FS.frame.column / 2, b = cell * FS.frame.band / 2;
      ctx.fillStyle = css(trim, FS.frame.shade);
      ctx.fillRect(ox, oy, c, cell); ctx.fillRect(ox + cell - c, oy, c, cell);
      ctx.fillRect(ox, oy, cell, b); ctx.fillRect(ox, oy + cell - b, cell, b);
    }
    if (k.style === "frameStrip") { // Stevenson slab: slim columns on the cell edges, a thin line at each floor and one under the window strip
      const st = FS.frameStrip, c = cell * st.column / 2, b = cell * st.line;
      ctx.fillStyle = css(trim, st.shade);
      ctx.fillRect(ox, oy, c, cell); ctx.fillRect(ox + cell - c, oy, c, cell);
      ctx.fillRect(ox, oy, cell, b / 2); ctx.fillRect(ox, oy + cell - b / 2, cell, b / 2);
      ctx.fillRect(ox, oy + wy + wh, cell, b);
    }
    if (k.style === "ribbon" && k.wall !== "stadium_charcoal") { // spandrel panel under the glass band
      ctx.fillStyle = css(FS.spandrel);
      ctx.fillRect(ox, oy + wy + wh, cell, cell - wy - wh);
    }
    if (k.style === "house") { // shutters
      ctx.fillStyle = css(FS.shutter);
      ctx.fillRect(ox + wx - ww * 0.5 - fr, oy + wy, ww * 0.5, wh);
      ctx.fillRect(ox + wx + ww + fr, oy + wy, ww * 0.5, wh);
    }
    ctx.fillStyle = css(trim, arched ? 0.92 : 1);
    if (k.style === "wilson") {
      // The limestone key breaks up a brick lintel above a recessed bronze frame.
      ctx.fillStyle = css(wallPalette(k.wall).base, 0.84);
      ctx.fillRect(ox + wx - fr, oy + wy - 2 * fr, ww + 2 * fr, wh + 3 * fr);
      ctx.fillStyle = css(trim);
      const center = ox + wx + ww / 2;
      ctx.beginPath();
      ctx.moveTo(center - fr, oy + wy - 2 * fr);
      ctx.lineTo(center + fr, oy + wy - 2 * fr);
      ctx.lineTo(center + fr / 2, oy + wy);
      ctx.lineTo(center - fr / 2, oy + wy);
      ctx.closePath();
      ctx.fill();
    } else if (arched) { // stone surround with voussoir joints
      const e = fr * 2.2;
      winPath(ctx, k.style, ox + wx - e, oy + wy - e, ww + e * 2, wh + e);
      ctx.fill();
      if (!flat) { ctx.strokeStyle = css(trim, 0.6); ctx.lineWidth = e * 0.9; ctx.setLineDash([fr * 1.4, fr * 1.6]); ctx.stroke(); ctx.setLineDash([]); }
    } else if (k.style === "tri") { ctx.fillStyle = css(FS.triTrim); ctx.fillRect(ox + wx - fr * 0.6, oy + wy - fr * 0.6, ww + fr * 1.2, wh + fr * 1.2); // thin buff frame
    } else { const sr = k.style === "rect" || k.style === "quad" || k.style === "rect3" ? fr * 2 : fr; ctx.fillRect(ox + wx - sr, oy + wy - sr, ww + sr * 2, wh + sr * 2); } // rect: wider cream surround
    const g = ctx.createLinearGradient(0, oy + wy, 0, oy + wy + wh);
    const gl = k.wall === "glass_mcn" ? F.palette.glassMcn : k.wall === "glass_mcgugin" ? F.palette.glassMcGugin : k.wall === "stadium_glass" || k.wall === "stadium_charcoal" ? F.palette.glassStadium : k.wall === "brick_mcgugin" || k.wall === "brick_mcgugin_hall" ? F.palette.glassCollege : k.wall === "glass_ingram" ? F.palette.glassIngram : k.wall === "brick_benson" || k.wall === "brick_benson_base" ? F.palette.glassBenson : k.wall === "brick_divinity_small" ? F.palette.glassDivinity : k.style === "lawBay" || k.style === "lawGrid" ? F.palette.glassLaw : k.style === "curtain" || k.style === "owenTall" || k.style === "owenGrid" ? F.palette.glassOwen : k.style === "casement" || k.style === "kirkPair" || k.style === "kirkTop" || k.wall === "brick_wilson_windows" || k.wall === "brick_college" || k.wall === "brick_peabody" || k.wall === "brick_rect" || k.wall === "brick_alumni_wing" || k.wall === "brick_alumni_core" || k.wall === "brick_calhoun" || k.wall === "brick_ebi" || k.wall === "brick_fgh" || k.wall === "brick_fgh_tower" || k.wall === "brick_fgh_ground" || k.wall === "brick_stevenson" || k.wall === "brick_stevenson_math" || k.wall === "brick_stevenson_chem" || k.wall === "concrete_stevenson_chem" || k.wall === "brick_stevenson_top" || k.wall === "concrete_stevenson_ground" || k.wall === "stone_stevenson_stair" || k.style === "lawTall" || k.style === "lawTower" || k.wall === "brick_divinity" || k.wall === "brick_divinity_aisle" || k.wall === "concrete_olin_ribbon" ? F.palette.glassCollege : s.dark ? F.palette.glassPale : F.palette.glassDay;
    g.addColorStop(0, css(gl, flat ? 0.9 : 1.1));
    g.addColorStop(1, css(gl, flat ? 0.9 : 0.75));
    ctx.fillStyle = g;
    winPath(ctx, k.style, ox + wx, oy + wy, ww, wh);
    ctx.fill();
    ctx.save();
    winPath(ctx, k.style, ox + wx, oy + wy, ww, wh);
    ctx.clip();
    if (flat && k.style !== "wilson" && k.style !== "casement" && k.style !== "lawBay" && k.style !== "lawTall") { // storybook glass: a darker top band and one light diagonal glint, no gradient
      ctx.fillStyle = "rgba(0,10,30,0.28)"; ctx.fillRect(ox + wx, oy + wy, ww, wh * 0.3);
      ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.beginPath(); ctx.moveTo(ox + wx + ww * 0.15, oy + wy + wh); ctx.lineTo(ox + wx + ww * 0.55, oy + wy + wh); ctx.lineTo(ox + wx + ww * 0.95, oy + wy + wh * 0.3); ctx.lineTo(ox + wx + ww * 0.55, oy + wy + wh * 0.3); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = css(trim);
    if (k.style === "grid") { // opt-in: 3 x 4 pane grid in the frame color
      const bar = fr * 0.5;
      for (const f of [1 / 3, 2 / 3]) ctx.fillRect(ox + wx + ww * f - bar / 2, oy + wy, bar, wh);
      for (const f of [0.25, 0.5, 0.75]) ctx.fillRect(ox + wx, oy + wy + wh * f - bar / 2, ww, bar);
    } else if (k.style === "casement") {
      const bar = fr * 0.48;
      ctx.fillRect(ox + wx + ww / 2 - bar / 2, oy + wy, bar, wh);
      for (const fraction of [0.25, 0.5, 0.75]) {
        ctx.fillRect(ox + wx, oy + wy + wh * fraction - bar / 2, ww, bar);
      }
    } else if (k.style === "wilson") {
      const mid = ox + wx + ww / 2, top = oy + wy, apex = top + wh * 0.26;
      ctx.strokeStyle = css(wallPalette(k.wall).base, 0.63);
      ctx.lineWidth = Math.max(1, fr * 0.38);
      ctx.beginPath();
      ctx.moveTo(mid, top);
      ctx.lineTo(ox + wx + ww, (top + apex) / 2);
      ctx.lineTo(mid, apex);
      ctx.lineTo(ox + wx, (top + apex) / 2);
      ctx.closePath();
      ctx.moveTo(mid, apex);
      ctx.lineTo(mid, top + wh);
      ctx.stroke();
    } else if (k.style === "trilight") { // Furman Hall: three lights and a transom, drawn even in flat style
      for (let m = 1; m < 3; m++) ctx.fillRect(ox + wx + (ww * m) / 3 - 1.5, oy + wy, 3, wh);
      ctx.fillRect(ox + wx, oy + wy + wh * 0.3 - 1.5, ww, 3);
    } else if (k.style === "sash") {
      ctx.fillRect(ox + wx + ww / 2 - 1.4, oy + wy, 2.8, wh);
      for (let row = 1; row < 4; row++) ctx.fillRect(ox + wx, oy + wy + wh * row / 4 - 1.4, ww, row === 2 ? 3.4 : 2.0);
    } else if (k.style === "tri") { // group of three with 0.4 m mullions, drawn even in flat mode
      ctx.fillStyle = css(FS.triTrim);
      const mw = cell * FS.triMullion / F.bayWidth;
      for (let m = 1; m < 3; m++) ctx.fillRect(ox + wx + (ww * m) / 3 - mw / 2, oy + wy, mw, wh);
    } else if (k.style === "quad" || k.style === "rect3") { // Alumni: four (wings) or three (cores, spine) lights and a transom, drawn even in flat mode
      const mw = Math.max(2, cell * FS.quadMullion / F.bayWidth), lights = k.style === "quad" ? 4 : 3;
      for (let m = 1; m < lights; m++) ctx.fillRect(ox + wx + (ww * m) / lights - mw / 2, oy + wy, mw, wh);
      ctx.fillRect(ox + wx, oy + wy + wh * FS.quadTransom - mw / 2, ww, mw);
    } else if (k.style === "triple") { // Featheringill: three panes divided by thin stone mullions, drawn even in flat mode
      const mw = Math.max(2, cell * FS.tripleMullion / F.bayWidth);
      for (let m = 1; m < 3; m++) ctx.fillRect(ox + wx + (ww * m) / 3 - mw / 2, oy + wy, mw, wh);
    } else if (k.style === "lawBay") { // Law School: grey spandrel bands with panel courses, then the pane grid, drawn even in flat mode
      const L = FS.lawBay, bar = Math.max(2, fr * 0.55);
      for (const [a, b] of L.panels) {
        ctx.fillStyle = css(L.panel); ctx.fillRect(ox + wx, oy + wy + wh * a, ww, wh * (b - a));
        ctx.fillStyle = css(L.panelLine);
        for (let c = 1; c < L.panelCourses; c++) ctx.fillRect(ox + wx, oy + wy + wh * (a + (b - a) * c / L.panelCourses) - bar / 4, ww, bar / 2);
      }
      ctx.fillStyle = css(trim);
      for (let m = 1; m < L.cols; m++) ctx.fillRect(ox + wx + (ww * m) / L.cols - bar / 2, oy + wy, bar, wh);
      for (const f of [...L.transoms, ...L.panels.flat()]) ctx.fillRect(ox + wx, oy + wy + wh * f - bar / 2, ww, bar);
    } else if (k.style === "lawTall") { // Law School: grey panels below the transom, three lights, drawn even in flat mode
      const L = FS.lawTall, bar = Math.max(2, fr * 0.6);
      ctx.fillStyle = css(L.panel); ctx.fillRect(ox + wx, oy + wy + wh * L.transom, ww, wh * (1 - L.transom));
      ctx.fillStyle = css(trim);
      for (let m = 1; m < L.lights; m++) ctx.fillRect(ox + wx + (ww * m) / L.lights - bar / 2, oy + wy, bar, wh);
      ctx.fillRect(ox + wx, oy + wy + wh * L.transom - bar / 2, ww, bar);
    } else if (k.style === "lawGrid") { // Law School north strip: pane grid, drawn even in flat mode
      const L = FS.lawGrid, bar = Math.max(2, fr * 0.5);
      for (let m = 1; m < L.cols; m++) ctx.fillRect(ox + wx + (ww * m) / L.cols - bar / 2, oy + wy, bar, wh);
      for (let m = 1; m < L.rows; m++) ctx.fillRect(ox + wx, oy + wy + (wh * m) / L.rows - bar / 2, ww, bar);
    } else if (k.style === "owenGrid") { // Owen white grid: transoms at a third and two thirds of the storey, drawn even in flat mode
      const bar = Math.max(3, fr * 1.1);
      for (const f of [1 / 3, 2 / 3]) ctx.fillRect(ox + wx, oy + wy + wh * f - bar / 2, ww, bar);
    } else if (k.style === "owenTall" || k.style === "curtain") { // Owen: two lights per bay and a transom per storey, drawn even in flat mode
      const bar = Math.max(2, fr * 0.6), rows = k.style === "owenTall" ? FS.owenTallRows : 2;
      ctx.fillRect(ox + wx + ww / 2 - bar / 2, oy + wy, bar, wh);
      for (let m = 1; m < rows; m++) ctx.fillRect(ox + wx, oy + wy + (wh * m) / rows - bar / 2, ww, bar);
    } else if (k.style === "frame" || k.style === "frameTall") { // Stevenson: the band reads as a row of windows, drawn even in flat mode
      const mw = Math.max(2, cell * FS.frame.mullion);
      for (let m = 1; m < FS.frame.lights; m++) ctx.fillRect(ox + wx + (ww * m) / FS.frame.lights - mw / 2, oy + wy, mw, wh);
    } else if (k.style === "frameStrip") {
      const mw = Math.max(2, cell * FS.frame.mullion);
      for (let m = 1; m < FS.frameStrip.lights; m++) ctx.fillRect(ox + wx + (ww * m) / FS.frameStrip.lights - mw / 2, oy + wy, mw, wh);
    } else if (k.style === "pair") { // Stevenson chemistry: two windows per bay split by a wide white mullion
      const mw = cell * FS.frame.pairMullion;
      ctx.fillRect(ox + wx + ww / 2 - mw / 2, oy + wy, mw, wh);
    } else if (k.style === "branscomb") { // opt-in Branscomb Quad: one meeting rail, then a darker soldier brick head and a lighter rowlock sill outside the pane
      const B = FS.branscomb, bar = Math.max(2, fr * B.bar), base = wallPalette(k.wall).base;
      ctx.fillRect(ox + wx, oy + wy + wh * B.rail - bar / 2, ww, bar);
      ctx.fillRect(ox + wx + ww / 2 - bar / 2, oy + wy, bar, wh); // centre mullion, full height like the fitted room windows (084, sv-lupton-nw)
      ctx.restore(); ctx.save();
      ctx.fillStyle = css(base, B.headTone);
      ctx.fillRect(ox + wx - fr * 1.5, oy + wy - fr - cell * B.head, ww + fr * 3, cell * B.head);
      ctx.fillStyle = css(base, B.sillTone);
      ctx.fillRect(ox + wx - fr * 1.5, oy + wy + wh + fr, ww + fr * 3, cell * B.sill);
    } else if (k.style === "commons") { // opt-in Ingram Commons: six over six sash, splayed brick lintel with a stone keystone, stone sill
      const B = FS.commons, bar = Math.max(1.4, fr * B.bar), rail = Math.max(2, fr * B.rail), mid = ox + wx + ww / 2;
      for (let c = 1; c < B.columns; c++) ctx.fillRect(ox + wx + ww * c / B.columns - bar / 2, oy + wy, bar, wh);
      for (let r = 1; r < B.rows; r++) { const t = r * 2 === B.rows ? rail : bar; ctx.fillRect(ox + wx, oy + wy + wh * r / B.rows - t / 2, ww, t); }
      ctx.restore(); ctx.save();
      const top = oy + wy - fr, h = cell * B.lintel, half = ww / 2 + fr, splay = cell * B.splay, key = cell * B.key / 2;
      const wedge = (a: number, b: number, up: number, tone: string): void => {
        ctx.fillStyle = tone; ctx.beginPath();
        ctx.moveTo(mid - a, top); ctx.lineTo(mid + a, top); ctx.lineTo(mid + b, top - up); ctx.lineTo(mid - b, top - up); ctx.closePath(); ctx.fill();
      };
      wedge(half, half + splay, h, css(wallPalette(k.wall).base, B.lintelTone));
      wedge(key * 0.7, key, h * 1.15, css(B.stone));
      ctx.fillStyle = css(B.stone);
      ctx.fillRect(ox + wx - fr * 1.8, oy + wy + wh + fr, ww + fr * 3.6, cell * B.sill);
    } else if (flat) { /* plain pane, no mullions */ } else if (k.style === "ribbon") for (let m = 1; m < 4; m++) ctx.fillRect(ox + wx + (ww * m) / 4 - 1.5, oy + wy, 3, wh);
    else if (k.style === "rect") { // 3 columns by 4 rows of panes
      for (let m = 1; m < 3; m++) ctx.fillRect(ox + wx + (ww * m) / 3 - 1, oy + wy, 2, wh);
      for (let m = 1; m < 4; m++) ctx.fillRect(ox + wx, oy + wy + (wh * m) / 4 - 1, ww, 2);
    } else {
      ctx.fillRect(ox + wx + ww / 2 - 1.5, oy + wy, 3, wh); // center mullion
      ctx.fillRect(ox + wx, oy + wy + wh * (arched ? FS.tracery : 0.5) - 1.5, ww, 3); // transom or meeting rail
      if (k.style === "gothic") { ctx.fillRect(ox + wx + ww / 4 - 1, oy + wy + wh * 0.1, 2, wh * 0.3); ctx.fillRect(ox + wx + (ww * 3) / 4 - 1, oy + wy + wh * 0.1, 2, wh * 0.3); } // tracery lights
    }
    ctx.restore();
    if (k.style === "tri" || (flat && k.style !== "sash" && k.style !== "triple" && k.style !== "lawTower")) return; // tri: no sill or lintel strips
    if (k.style !== "ribbon") ctx.fillRect(ox + wx - fr * 1.6, oy + wy + wh + fr, ww + fr * 3.2, fr * 1.4); // sill
    if (k.style === "punched" || k.style === "house" || k.style === "rect" || k.style === "sash" || k.style === "triple" || k.style === "lawTower") ctx.fillRect(ox + wx - fr * 1.6, oy + wy - fr * 2.4, ww + fr * 3.2, fr * 1.4); // lintel
  });
}

/** One lit material per facade kind, created on first use. */
/** Hyper: writes what each pixel is into alpha (1 bare wall, 0.8 trim, 0.6 glass), found by painting the bare wall again and comparing. */
function markFacade(ctx: CanvasRenderingContext2D, k: FacadeKey, size: number): void {
  const bare = new OffscreenCanvas(size, size).getContext("2d", { willReadFrequently: true })!;
  drawWall(bare as unknown as CanvasRenderingContext2D, k, size, wallRng(k), false);
  const wall = bare.getImageData(0, 0, size, size).data, image = ctx.getImageData(0, 0, size, size), px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i]!, g = px[i + 1]!, b = px[i + 2]!, off = Math.abs(r - wall[i]!) + Math.abs(g - wall[i + 1]!) + Math.abs(b - wall[i + 2]!);
    if (off > 14) px[i + 3] = 0.3 * r + 0.59 * g + 0.11 * b < 115 ? 153 : 204;
  }
  ctx.putImageData(image, 0, 0);
}

export class FacadeMaterials {
  private cache = new Map<string, StandardMaterial>();
  private uniformTexCache = new Map<string, DynamicTexture>();
  constructor(private scene: Scene) {}

  get(k: FacadeKey): StandardMaterial {
    const id = facadeId(k);
    let m = this.cache.get(id);
    if (m) return m;
    const uniform = isUniformBrick(k.wall);
    const masonry = masonryTexture(k.wall);
    const size = uniform ? F.texSize : (masonry?.size ?? (k.wall === "brick_uclub_plain" ? F.uclubMasonry.size : k.wall === "brick_infinity" ? F.infinityMasonry.size : F.texSize));
    const uScale = masonry ? (uniform ? masonry.width / (F.bayWidth * F.tileBays) : 1) : 1 / F.tileBays;
    const vScale = masonry ? (uniform ? masonry.height / (F.floorHeight * F.tileBays) : 1) : 1 / F.tileBays;
    const plainUniform = uniform && (!!masonry || k.style === "none");
    const styles = masonry || k.style === "none" ? [] : bayStyles(baySeed(id));
    if (k.wall === "stadium_glass" || k.wall === "stadium_charcoal" || k.wall === "cat_glass" || k.wall === "cat_tower" || k.wall === "kimpton_glass" || k.wall === "we2525_stone" || k.wall === "adelicia_glass") for (const s of styles) { s.blind = 0; s.curtain = false; s.dark = false; }
    const scaleKey = `${uScale}:${vScale}`;
    const painted = isHyper(this.scene) && !plainUniform && !masonry && k.wall !== "brick_warren"; // has windows and trim to tell apart from the bare wall
    let tex = plainUniform ? this.uniformTexCache.get(scaleKey) : undefined;
    if (!tex) {
      tex = new DynamicTexture(plainUniform ? `facade_uniform_brick_${scaleKey}` : `facade_${id}`, size, this.scene, true);
      const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
      if (plainUniform) drawUniformBrick(ctx, size, rng(F.uniformBrick.seed));
      else if (k.wall === "brick_warren") paintCourtBrick(ctx, false);
      else if (masonry && k.wall !== "greek_west_stone" && !(k.wall in F.scarrittStone)) drawMasonry(ctx, k.wall);
      else draw(ctx, k, size, styles, F.flat && !this.scene.metadata?.realistic);
      tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
      tex.uScale = uScale;
      tex.vScale = vScale;
      tex.anisotropicFilteringLevel = (this.scene.metadata as { maxAnisotropy?: number } | null)?.maxAnisotropy ?? 8;
      if (painted) markFacade(ctx, k, size);
      if (plainUniform || (!masonry && k.style !== "none")) {
        makeNormal(tex, CONFIG.realism.textures.brickBumpLevel, uniform || k.wall.startsWith("brick"));
      }
      uploadOnce(tex);
      if (plainUniform) this.uniformTexCache.set(scaleKey, tex);
    }
    m = new StandardMaterial(`facadeMat_${id}`, this.scene);
    m.diffuseTexture = tex;
    m.bumpTexture = normalOf(tex);
    hyperPlugin(m)?.paintedWall(wallPalette(k.wall).base, painted);
    m.specularColor = new Color3(0.05, 0.05, 0.05);
    this.cache.set(id, m);
    if (k.wall === "brick_warren" && !uniform && !isLite(this.scene) && this.scene.getEngine().getCaps().standardDerivatives) {
      const bump = new DynamicTexture("courtBrickNormal", size, this.scene, true);
      paintCourtBrick(bump.getContext() as unknown as CanvasRenderingContext2D, true);
      uploadOnce(bump);
      bump.wrapU = bump.wrapV = Texture.WRAP_ADDRESSMODE;
      bump.anisotropicFilteringLevel = tex.anisotropicFilteringLevel;
      bump.level = CONFIG.warrenCourtyard.brick.relief;
      m.bumpTexture = bump;
    }
    if (masonry || k.style === "none") return m;
    const glowSize = this.scene.metadata?.realistic ? Math.min(size, CONFIG.realism.textures.glowSize) : size;
    const glow = new DynamicTexture(`glow_${id}`, glowSize, this.scene, true);
    drawGlow(glow.getContext() as unknown as CanvasRenderingContext2D, k, glowSize, styles);
    uploadOnce(glow);
    glow.wrapU = glow.wrapV = Texture.WRAP_ADDRESSMODE;
    glow.uScale = glow.vScale = 1 / F.tileBays;
    m.emissiveTexture = glow;
    m.useEmissiveAsIllumination = true;
    m.emissiveColor = new Color3(0, 0, 0); // Lighting raises this after dark
    m.metadata = { glow: [1, 1, 1], glowTextureLevel: F.windowGlow };
    return m;
  }
}

import { Color3, DynamicTexture, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { FittedSign } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import type { MeshData, V } from "./buildingGeometry";
import { face } from "./buildingMasonry";

const S = CONFIG.massing.signs;
const RAD = Math.PI / 180;

export interface PlacedSign {
  grid: number;
  baseY: number;
  sign: FittedSign;
}

export interface SignUvRect {
  slotX: number;
  slotY: number;
  cellW: number;
  cellH: number;
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

export interface SignAtlasPlan {
  texW: number;
  texH: number;
  cols: number;
  rows: number;
  rects: SignUvRect[];
}

/** Pure: compute atlas grid dimensions and UV rectangles for `count` signs (v=1 is canvas top). */
export function planSignAtlas(
  count: number,
  cellW = S.cellW,
  cellH = S.cellH,
  maxCols = S.maxCols,
): SignAtlasPlan {
  if (count <= 0) return { texW: cellW, texH: cellH, cols: 1, rows: 1, rects: [] };
  const cols = Math.min(count, Math.max(1, maxCols));
  const rows = Math.ceil(count / cols);
  const texW = cols * cellW;
  const texH = rows * cellH;
  const rects: SignUvRect[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const slotX = col * cellW;
    const slotY = row * cellH;
    // Slight 1 px inset keeps adjacent atlas slots from bleeding across mip levels.
    rects.push({
      slotX,
      slotY,
      cellW,
      cellH,
      u0: (slotX + 1) / texW,
      u1: (slotX + cellW - 1) / texW,
      v0: 1 - (slotY + cellH - 1) / texH,
      v1: 1 - (slotY + 1) / texH,
    });
  }
  return { texW, texH, cols, rows, rects };
}

/** Pure: outward unit normal [nx, 0, nz] and viewer left-to-right axis [rx, 0, rz] for a sign face. */
export function signFaceBasis(grid: number, axis: "u" | "w", flip: boolean): { normal: V; right: V } {
  const dir = flip ? -1 : 1;
  const [nx, nz] = axis === "w" ? gridPoint(grid, 0, dir) : gridPoint(grid, dir, 0);
  // Looking toward -normal with up +y, viewer screen right equals [-nz, 0, nx].
  return { normal: [nx, 0, nz], right: [-nz, 0, nx] };
}

/** Pure: append the textured quad (and reversed readable back face when twoSided) to `mesh`. */
export function appendSignQuad(mesh: MeshData, placed: PlacedSign, rect: SignUvRect): void {
  const { grid, baseY, sign } = placed;
  const [cx, cz] = gridPoint(grid, sign.u, sign.w);
  const y0 = baseY + sign.y0;
  const tiltRad = (sign.tiltDeg ?? S.defaultTiltDeg) * RAD;
  const dy = sign.height * Math.cos(tiltRad);
  const tiltOut = sign.height * Math.sin(tiltRad);
  const { normal, right } = signFaceBasis(grid, sign.axis ?? "u", sign.flip === true);

  const emitSide = (n: V, r: V, pushOut: number): void => {
    const hw = sign.width / 2;
    const p: V = [cx + n[0] * pushOut, y0, cz + n[2] * pushOut];
    const topShift = n === normal ? tiltOut : -tiltOut;
    const bl: V = [p[0] - r[0] * hw, p[1], p[2] - r[2] * hw];
    const br: V = [p[0] + r[0] * hw, p[1], p[2] + r[2] * hw];
    const tr: V = [br[0] + n[0] * topShift, p[1] + dy, br[2] + n[2] * topShift];
    const tl: V = [bl[0] + n[0] * topShift, p[1] + dy, bl[2] + n[2] * topShift];
    face(mesh, [bl, br, tr, tl], n, undefined, (pt) => {
      if (pt === bl) return [rect.u0, rect.v0];
      if (pt === br) return [rect.u1, rect.v0];
      if (pt === tr) return [rect.u1, rect.v1];
      return [rect.u0, rect.v1];
    });
  };

  emitSide(normal, right, 0);
  if (sign.twoSided) {
    // Flip both normal and right vector so reverse-side wording reads left-to-right, never mirrored.
    const backN: V = [-normal[0], 0, -normal[2]];
    const backR: V = [-right[0], 0, -right[2]];
    emitSide(backN, backR, -0.006);
  }
}

function drawTheatreMasksMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.08);
  const r = size * 0.42;
  ctx.beginPath();
  ctx.arc(cx - r * 0.45, cy, r * 0.65, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + r * 0.45, cy + r * 0.14, r * 0.65, 0, Math.PI * 2);
  ctx.stroke();
  // Smile and frown arcs for comedy/tragedy silhouette without text or university marks.
  ctx.beginPath();
  ctx.arc(cx - r * 0.45, cy + r * 0.08, r * 0.3, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + r * 0.45, cy + r * 0.36, r * 0.3, Math.PI + 0.2, Math.PI * 2 - 0.2);
  ctx.stroke();
  ctx.restore();
}

function paintSignSlot(ctx: CanvasRenderingContext2D, sign: FittedSign, rect: SignUvRect): void {
  const aspect = Math.max(0.1, sign.width / Math.max(0.05, sign.height));
  const drawH = aspect >= 1 ? 220 : 760;
  const drawW = Math.max(80, drawH * aspect);

  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.slotX, rect.slotY, rect.cellW, rect.cellH);
  ctx.clip();
  ctx.translate(rect.slotX, rect.slotY);
  ctx.scale(rect.cellW / drawW, rect.cellH / drawH);

  if (transparentSignBg(sign.bg) || sign.transparent) ctx.clearRect(0, 0, drawW, drawH);
  else {
    ctx.fillStyle = sign.bg;
    ctx.fillRect(0, 0, drawW, drawH);
  }

  if (sign.border) {
    const inset = Math.min(drawW, drawH) * 0.06;
    ctx.strokeStyle = sign.border;
    ctx.lineWidth = Math.max(2, Math.min(drawW, drawH) * 0.035);
    ctx.strokeRect(inset, inset, drawW - inset * 2, drawH - inset * 2);
  }

  const padX = Math.min(drawW * 0.08, S.padX);
  const padY = Math.min(drawH * 0.1, S.padY);
  const scale = sign.fontScale ?? 1;
  ctx.fillStyle = sign.fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const fontFam = sign.layout === "stacked" || !sign.subtitle ? `"Arial Black", Impact, sans-serif` : S.fontFamily;
  if (sign.layout === "stacked") {
    const chars = [...sign.text.replace(/\s+/g, "")];
    const hasMotif = sign.motif === "masks";
    const topStart = hasMotif ? drawH * 0.21 : padY * 1.4;
    if (hasMotif) drawTheatreMasksMotif(ctx, drawW / 2, drawH * 0.115, drawW * 0.56, sign.border ?? sign.fg);
    const usableH = drawH - topStart - padY * 1.4;
    const stepY = usableH / Math.max(1, chars.length);
    const fontPx = Math.min(drawW * 0.68, stepY * 0.84) * scale;
    ctx.font = `900 ${fontPx.toFixed(1)}px ${fontFam}`;
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i]!, drawW / 2, topStart + (i + 0.5) * stepY);
    }
  } else {
    const usableW = drawW - padX * 1.4;
    const mainY = sign.subtitle ? drawH * 0.40 : drawH * 0.52;
    const basePx = (sign.subtitle ? drawH * 0.25 : drawH * 0.64) * scale;
    ctx.font = `900 ${basePx.toFixed(1)}px ${fontFam}`;
    ctx.fillText(sign.text, drawW / 2, mainY, usableW);
    if (sign.subtitle) {
      const subPx = drawH * 0.18 * scale;
      ctx.font = `700 ${subPx.toFixed(1)}px ${S.fontFamily}`;
      ctx.fillText(sign.subtitle, drawW / 2, drawH * 0.72, usableW);
    }
  }

  ctx.restore();
}

const transparentSignBg = (bg: string | undefined): boolean => bg === "transparent" || !!bg && /^rgba\([^\)]*,\s*0(?:\.0+)?\s*\)$/.test(bg);

/** Build one batched Mesh + DynamicTexture atlas for all fitted signs in a chunk. */
export function buildChunkSignsMesh(scene: Scene, name: string, placed: readonly PlacedSign[]): Mesh | null {
  if (!placed.length) return null;
  const plan = planSignAtlas(placed.length);
  const transparent = placed.some((p) => transparentSignBg(p.sign.bg) || p.sign.transparent);
  const tex = new DynamicTexture(`${name}_tex`, { width: plan.texW, height: plan.texH }, scene, true);
  if (transparent) tex.hasAlpha = true;
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  const data: MeshData = { positions: [], normals: [], uvs: [], indices: [], colors: [] };

  for (let i = 0; i < placed.length; i++) {
    const rect = plan.rects[i]!;
    paintSignSlot(ctx, placed[i]!.sign, rect);
    appendSignQuad(data, placed[i]!, rect);
  }
  tex.update();

  const mat = new StandardMaterial(`${name}_mat`, scene);
  mat.diffuseTexture = tex;
  if (transparent) mat.useAlphaFromDiffuseTexture = true;
  mat.specularColor = Color3.Black();
  mat.backFaceCulling = true;

  const mesh = new Mesh(name, scene);
  const verts = new VertexData();
  verts.positions = data.positions;
  verts.normals = data.normals;
  verts.uvs = data.uvs;
  verts.indices = data.indices;
  verts.applyToMesh(mesh);
  mesh.material = mat;
  mesh.checkCollisions = false;
  mesh.isPickable = false;
  mesh.onDisposeObservable.add(() => {
    tex.dispose();
    mat.dispose();
  });
  return mesh;
}

import { worldJson } from "../core/worldJson";
import type { MapContextJson } from "./mapContextTypes";
import type { Bounds } from "./mapMath";
import { blobRadius } from "./mapMath";
import type { MapTheme } from "./mapView";

type Box = readonly [number, number, number, number]; // minX, maxX, minZ, maxZ in meters
const boxOf = (f: readonly number[]): Box => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < f.length; i += 2) { x0 = Math.min(x0, f[i]!); x1 = Math.max(x1, f[i]!); z0 = Math.min(z0, f[i + 1]!); z1 = Math.max(z1, f[i + 1]!); }
  return [x0, x1, z0, z1];
};

/** Street widths in meters by road class (street, collector, main road, highway). */
/** Zoomed out to this many pixels per meter or less, the whole area is drawn from one picture painted once, instead of thousands of shapes every frame. */
export const CACHE_PX_PER_M = 0.35; // the picture of the 7 km box stays about 2500 px square

/** Footprints per fill call. */
const FILL_BATCH = 64;

const ROAD_M = [7, 10, 14, 22] as const;

/** Colors of the wider area: the same as the campus map in mapView.ts, so no outline shows where one meets the other. */
interface ContextTheme { park: string; water: string; building: string; buildingEdge: string; road: string; roadEdge: string; rail: string }
const CONTEXT_NIGHT: ContextTheme = { park: "#2d3b2c", water: "#1d2c3d", building: "#4a4e56", buildingEdge: "#80858e", road: "#a4a7ad", roadEdge: "#55595f", rail: "#4a4d54" };

/**
 * The wider area around campus (Centennial Park, Midtown, downtown): buildings, streets, parks and water from OSM, drawn faded
 * behind the full map and the minimap. It is the open city: simple, but you can go there.
 */
export class MapContext {
  readonly bounds: Bounds;
  readonly labels: readonly { name: string; x: number; z: number; kind: "park" | "area" }[];
  private readonly buildingBoxes: Box[];
  private readonly parkBoxes: Box[];
  private readonly waterBoxes: Box[];
  private readonly roadBoxes: Box[];
  private readonly railBoxes: Box[];
  /** A soft, uneven outline of the land, painted once in world space: the map multiplies the land by it so the edge fades out. */
  readonly mask: HTMLCanvasElement;
  private cache: HTMLCanvasElement | null = null;

  constructor(private readonly d: MapContextJson) {
    this.bounds = d.bounds;
    this.labels = d.labels;
    this.buildingBoxes = d.buildings.map(boxOf);
    this.parkBoxes = d.parks.map(boxOf);
    this.waterBoxes = d.water.map(boxOf);
    this.roadBoxes = d.roads.map((r) => boxOf(r.p));
    this.railBoxes = d.rails.map(boxOf);
    this.mask = this.paintMask();
  }

  private paintMask(): HTMLCanvasElement {
    const b = this.bounds, w = 640, h = Math.round((w * (b.maxZ - b.minZ)) / (b.maxX - b.minX));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d")!;
    const cx = w / 2, cy = h / 2;
    g.filter = `blur(${Math.round(w * 0.035)}px)`;
    g.fillStyle = "#fff"; g.beginPath();
    const steps = 180;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2, r = blobRadius(a);
      const x = cx + r.x * cx, y = cy - r.y * cy;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath(); g.fill();
    return c;
  }

  /** Draw the part of the wider area that shows in the view. `at` maps meters to screen pixels; `s` is pixels per meter; (w, h) is the view size. */
  render(g: CanvasRenderingContext2D, at: (x: number, z: number) => [number, number], s: number, w: number, h: number, base: MapTheme): void {
    if (s <= CACHE_PX_PER_M) { this.drawCached(g, at, w, h, base); return; }
    this.drawShapes(g, at, s, w, h, base);
  }

  /** The whole area as one picture, drawn scaled. Painted on first use with the same shapes the zoomed in view draws. */
  private drawCached(g: CanvasRenderingContext2D, at: (x: number, z: number) => [number, number], w: number, h: number, base: MapTheme): void {
    const b = this.bounds;
    if (!this.cache) {
      const c = this.cache = document.createElement("canvas");
      c.width = Math.round((b.maxX - b.minX) * CACHE_PX_PER_M); c.height = Math.round((b.maxZ - b.minZ) * CACHE_PX_PER_M);
      const cg = c.getContext("2d")!;
      this.drawShapes(cg, (x, z) => [(x - b.minX) * CACHE_PX_PER_M, (b.maxZ - z) * CACHE_PX_PER_M], CACHE_PX_PER_M, c.width, c.height, base);
    }
    g.fillStyle = base.land; g.fillRect(0, 0, w, h);
    const [x0, y0] = at(b.minX, b.maxZ), [x1, y1] = at(b.maxX, b.minZ);
    g.imageSmoothingQuality = "high"; g.drawImage(this.cache, x0, y0, x1 - x0, y1 - y0);
  }

  private drawShapes(g: CanvasRenderingContext2D, at: (x: number, z: number) => [number, number], s: number, w: number, h: number, base: MapTheme): void {
    const t = CONTEXT_NIGHT;
    const pad = 20 / s;
    // Visible world rectangle: the view corners, north-up so no rotation to account for.
    const [wx0, wz1] = invAt(at, 0, 0), [wx1, wz0] = invAt(at, w, h);
    const x0 = wx0 - pad, x1 = wx1 + pad, z0 = wz0 - pad, z1 = wz1 + pad;
    const seen = (b: Box): boolean => b[1] >= x0 && b[0] <= x1 && b[3] >= z0 && b[2] <= z1;
    const trace = (f: readonly number[], close: boolean): void => { for (let i = 0; i < f.length; i += 2) { const [x, y] = at(f[i]!, f[i + 1]!); i ? g.lineTo(x, y) : g.moveTo(x, y); } if (close) g.closePath(); };
    g.fillStyle = base.land; g.fillRect(0, 0, w, h);
    g.lineJoin = g.lineCap = "round";
    g.fillStyle = t.park;
    this.d.parks.forEach((f, i) => { if (seen(this.parkBoxes[i]!)) { g.beginPath(); trace(f, true); g.fill(); } });
    g.fillStyle = t.water; g.strokeStyle = t.water;
    this.d.water.forEach((f, i) => {
      if (!seen(this.waterBoxes[i]!)) return;
      const closed = f.length >= 6 && f[0] === f[f.length - 2] && f[1] === f[f.length - 1];
      g.beginPath(); trace(f, closed);
      if (closed) g.fill(); else { g.lineWidth = Math.max(1, 6 * s); g.stroke(); }
    });
    g.strokeStyle = t.rail; g.lineWidth = Math.max(1, 3 * s);
    this.d.rails.forEach((f, i) => { if (seen(this.railBoxes[i]!)) { g.beginPath(); trace(f, false); g.stroke(); } });
    for (const [color, grow] of [[t.roadEdge, 1.45], [t.road, 0.9]] as const) {
      g.strokeStyle = color;
      this.d.roads.forEach((r, i) => { if (seen(this.roadBoxes[i]!)) { g.lineWidth = Math.max(grow === 1.45 ? 1.4 : 0.8, ROAD_M[r.k]! * s * grow); g.beginPath(); trace(r.p, false); g.stroke(); } });
    }
    g.fillStyle = t.building; g.strokeStyle = t.buildingEdge; g.lineWidth = 0.8;
    const minSide = 1.2 / s; // below this a footprint is under a pixel: skip it
    let nb = 0; // one huge path is slow to fill (about 230 ms for 8000 footprints at full zoom out), so fill in small batches (about 8 ms)
    g.beginPath();
    this.d.buildings.forEach((f, i) => { const bx = this.buildingBoxes[i]!; if (seen(bx) && (bx[1] - bx[0] > minSide || bx[3] - bx[2] > minSide)) { trace(f, true); if (++nb % FILL_BATCH === 0) { g.fill(); g.stroke(); g.beginPath(); } } });
    g.fill(); g.stroke();
  }

  /** Multiply what is drawn so far by the soft outline, so the land fades out toward its edge. `at` maps meters to screen pixels. */
  applyMask(g: CanvasRenderingContext2D, at: (x: number, z: number) => [number, number]): void {
    const b = this.bounds, [x0, y0] = at(b.minX, b.maxZ), [x1, y1] = at(b.maxX, b.minZ);
    g.save(); g.globalCompositeOperation = "destination-in"; g.drawImage(this.mask, x0, y0, x1 - x0, y1 - y0); g.restore();
  }

  static async load(): Promise<MapContext | null> {
    try {
      return new MapContext(await worldJson<MapContextJson>("map-context.json"));
    } catch { return null; }
  }
}

// The view is north up and unrotated, so the inverse of `at` is two linear maps: sample it at two points.
function invAt(at: (x: number, z: number) => [number, number], px: number, py: number): [number, number] {
  const [ox, oy] = at(0, 0), [ux] = at(1, 0), [, vy] = at(0, 1);
  return [(px - ox) / (ux - ox), (py - oy) / (vy - oy)];
}

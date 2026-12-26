// Broadway's bridges over the interstate and the Gulch, and what stands on the interstate below. One solid vertex colored mesh each, so
// cars and people can use the deck and the street under it. The plan is in shared/roadBridges.ts.
import type { Scene } from "@babylonjs/core";
import { along, bridgeOver, BRIDGE_CURB as CURB, BRIDGE_HALF as HALF, bridgeLength, deckCurb, deckLevel, fromBridge, ROAD_BRIDGES, toBridge, type RoadBridge } from "../../shared/roadBridges";
import { CONFIG } from "../core/config";
import { vertexColorMaterial } from "../player/avatar";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { addBox } from "./buildingParts";
import type { RoadsJson } from "../../shared/roads";
import { stopBars } from "../props/signalLayout";
import { cumulative, nearestOnPolyline, pointAt, stopMarks } from "./pathsStyle";
import { materialize } from "./peabodyBridge";

const K = CONFIG.roadBridges, INK = CONFIG.pathStyle, LIFT = CONFIG.paths.heights.road;
type HeightAt = (x: number, z: number) => number;
export interface RoadLine { id: string; kind: string; width: number; points: [number, number][] }
type Rgb = readonly [number, number, number];
const rgba = (c: Rgb | undefined): number[] => [...(c ?? [1, 0, 1]), 1];
const UP: V = [0, 1, 0], DOWN: V = [0, -1, 0];

/** Draws in the bridge's own frame: s meters along it, w meters right of its middle, and heights over (or under) the deck's asphalt. */
function drafter(m: MeshData, b: RoadBridge, level: (s: number, w: number) => number) {
  const l = bridgeLength(b), yaw = Math.atan2(b.b[0] - b.a[0], b.b[1] - b.a[1]), right: V = [Math.cos(yaw), 0, -Math.sin(yaw)], ahead: V = [Math.sin(yaw), 0, Math.cos(yaw)];
  const neg = (v: V): V => [-v[0], -v[1], -v[2]];
  const top = (s: number, w = 0): number => level(Math.min(l, Math.max(0, s)), w) + LIFT;
  const at = (s: number, w: number, y: number): V => { const [x, z] = fromBridge(b, s, w); return [x, top(s, w) + y, z]; };
  type Height = number | ((s: number) => number);
  const of = (h: Height, s: number): number => (typeof h === "number" ? h : h(s));
  /** A beam or slab from s0 to s1 that follows the deck's grade. */
  const run = (s0: number, s1: number, w0: number, w1: number, y0: Height, y1: Height, color: Rgb | undefined, bare = false): void => {
    const cuts = [...new Set([s0, s1, ...[2, l - 2].filter((s) => s > s0 && s < s1), ...Array.from({ length: Math.floor((s1 - s0) / K.step) }, (_, i) => s0 + (i + 1) * K.step).filter((s) => s < s1 - 0.5)])].sort((p, q) => p - q), c = rgba(color);
    cuts.slice(1).forEach((q, i) => {
      const p = cuts[i]!, P = (s: number, w: number, hi: boolean): V => at(s, w, of(hi ? y1 : y0, s));
      face(m, [P(p, w0, true), P(p, w1, true), P(q, w1, true), P(q, w0, true)], UP, c);
      if (bare) return; // paint: the top only
      face(m, [P(p, w0, false), P(p, w1, false), P(q, w1, false), P(q, w0, false)], DOWN, c);
      face(m, [P(p, w1, false), P(p, w1, true), P(q, w1, true), P(q, w1, false)], right, c);
      face(m, [P(p, w0, false), P(p, w0, true), P(q, w0, true), P(q, w0, false)], neg(right), c);
    });
    if (!bare) for (const [s, n] of [[s0, neg(ahead)], [s1, ahead]] as const) face(m, [at(s, w0, of(y0, s)), at(s, w1, of(y0, s)), at(s, w1, of(y1, s)), at(s, w0, of(y1, s))], n, c);
  };
  /** An upright box between two real heights. */
  const post = (s: number, w: number, y0: number, y1: number, ds: number, dw: number, color: Rgb | undefined): void => { const [x, z] = fromBridge(b, s, w); addBox(m, x, y0, z, dw, y1 - y0, ds, yaw, rgba(color)); };
  const paint = (s0: number, s1: number, w: number, color: Rgb, wide: number = K.lineW): void => run(s0, s1, w - wide / 2, w + wide / 2, 0.012, 0.012, color, true);
  /** Any flat shape on the asphalt, as [s, w] corners. */
  const shape = (ring: [number, number][], color: Rgb): void => face(m, ring.map(([s, w]) => at(s, w, 0.012)), UP, rgba(color));
  const dashes = (w: number): void => { for (let s = INK.marks.gap / 2; s + INK.marks.dash < l; s += INK.marks.dash + INK.marks.gap) paint(s, s + INK.marks.dash, w, INK.white); };
  return { l, top, run, post, paint, shape, dashes };
}

function bridge(b: RoadBridge, level: (s: number, w: number) => number, ground: HeightAt): MeshData {
  const m = emptyMesh(), c = K.colors, gulch = b.name === "gulch", { l, top, run, post, paint, shape, dashes } = drafter(m, b, level);
  const [s0, s1] = b.open, under = -K.slab - K.beam, stone = gulch ? c.pale : c.concrete;
  // Deck, sidewalks and parapets.
  run(0, l, -CURB, CURB, -K.slab, 0, c.asphalt);
  for (const k of [-1, 1]) {
    const band = (w0: number, w1: number): [number, number] => (k > 0 ? [w0, w1] : [-w1, -w0]);
    run(0, l, ...band(CURB, HALF), -K.slab, (s) => deckCurb(b, s), c.concrete);
    run(0, l, ...band(HALF - K.parapetW, HALF), -K.slab - 0.35, gulch ? 0.95 : 0.75, stone);
    if (gulch) { // a fence on posts that lean in at the top, and planters along the curb
      for (let s = 2; s < l - 1; s += 3) { post(s, k * (HALF - 0.14), top(s) + 0.95, top(s) + 2.1, 0.14, 0.12, c.dark); post(s, k * (HALF - 0.3), top(s) + 2.1, top(s) + 2.6, 0.14, 0.12, c.dark); }
      for (const y of [1.3, 1.7, 2.1]) run(2, l - 1.4, ...band(HALF - 0.17, HALF - 0.13), y, y + 0.03, c.dark);
      for (let i = 0, s = 6; s < l - 6; i++, s += 2.9) {
        if (i % 13 === 12) continue; // a gap to cross at
        run(s, s + 2.5, ...band(CURB + 0.25, CURB + 0.85), 0.1, 0.8, c.planter);
        for (let q = 0; q < 5; q++) post(s + 0.25 + q * 0.5, k * (CURB + 0.55), top(s) + 0.8, top(s) + (q % 2 ? 0.95 : 1.12), 0.3, 0.36, q % 2 ? c.bloom : c.leaf);
      }
    } else { // a metal rail on short stubs
      run(1, l - 1, ...band(HALF - 0.24, HALF - 0.12), 1.02, 1.14, c.rail);
      for (let s = 1.5; s < l - 1; s += 2.4) post(s, k * (HALF - 0.18), top(s) + 0.75, top(s) + 1.04, 0.12, 0.1, c.rail);
    }
    for (let s = gulch ? 18 : 16; s < l - 5; s += gulch ? 27 : 33) { // lamp posts
      const w = k * (HALF - 0.6), y = top(s);
      post(s, w, y, y + 9, 0.18, 0.18, gulch ? c.dark : c.rail);
      post(s, w - k * 1.3, y + 8.8, y + 8.95, 0.14, 2.6, gulch ? c.dark : c.rail);
      post(s, w - k * 2.6, y + 8.7, y + 8.85, 0.35, 0.8, gulch ? c.dark : c.rail);
    }
  }
  // Beams on rows of columns, and a wall at each end holding the street up.
  for (let i = 0; i < K.beams; i++) { const w = (HALF - 0.9) * ((2 * i) / (K.beams - 1) - 1); run(s0 - 1, s1 + 1, w - K.beamW / 2, w + K.beamW / 2, under, -K.slab, gulch ? c.rust : c.green); }
  for (const s of b.piers) {
    run(s - K.cap / 2, s + K.cap / 2, 0.8 - HALF, HALF - 0.8, under - K.capH, under, c.pier);
    for (let i = 0; i < K.columns; i++) post(s, (HALF - 2.6) * ((2 * i) / (K.columns - 1) - 1), along(b.floor, s) - 1, top(s) + under - K.capH, K.column, K.column, c.pier);
  }
  for (const [from, to] of [[1, s0], [s1, l - 1]] as const) {
    const low = Math.min(along(b.floor, from), along(b.floor, to)) - 1.5, ledge = gulch ? -K.slab : under;
    run(from, to, -HALF, HALF, (s) => low - top(s), ledge, gulch ? c.pier : c.rock);
    if (!gulch) run(from, to === s0 ? to - 1.2 : to, -HALF, HALF, ledge, -K.slab, c.concrete);
  }
  // Paint, lane for lane off the aerial.
  if (gulch) { // three lanes each way and a striped median that closes to a point before 10th Avenue
    const half = (s: number): number => 0.95 * Math.min(1, s / 34);
    for (let s = 0; s < l; s += 4) for (const k of [-1, 1]) for (const o of [0, 2 * INK.marks.doubleGap]) {
      const e = Math.min(l, s + 4), w = (q: number, x: number): number => k * (half(q) + o + x);
      shape([[s, w(s, 0)], [s, w(s, K.lineW)], [e, w(e, K.lineW)], [e, w(e, 0)]], INK.yellow);
    }
    for (let s = 12; s < l - 3; s += s < 34 ? 4 : 13.5) shape([[s, half(s)], [s + 0.35, half(s)], [s + 2.2, -half(s)], [s + 1.85, -half(s)]], INK.yellow);
    for (const w of [-7.2, -4.1, 4.1, 7.2]) dashes(w);
  } else { // a left turn lane each way, back to back, two lanes through, and a barred shoulder
    for (const k of [-1, 1]) {
      paint(0, l, k * INK.marks.doubleGap, INK.yellow);
      paint(0, l, k * 3.2, INK.white); paint(0, l, k * 3.6, INK.white);
      dashes(k * 6.5);
      paint(0, l, k * 9.6, INK.white);
      for (let s = 5; s < l - 2; s += 7) paint(s, s + 0.5, k * 10.25, INK.white, 1);
    }
    // A gantry with exit signs over the lanes to the south, its legs on the ground beside them.
    const g = 62, leg = (s: number): number => ground(...fromBridge(b, s, g)), y = Math.max(leg(17), leg(34)) + 6.6;
    for (const s of [17.2, 34]) post(s, g, leg(s) - 0.5, y + 1, 0.3, 0.3, c.rail);
    const [x, z] = fromBridge(b, 25.6, g), yaw = Math.atan2(b.b[0] - b.a[0], b.b[1] - b.a[1]);
    for (const h of [0, 0.9]) addBox(m, x, y + h, z, 0.15, 0.12, 16.8, yaw, rgba(c.rail));
    for (const [s, h, wide] of [[21.5, 2.6, 5.4], [29, 3.1, 6.2]] as const) { post(s, g + 0.25, y - 0.8, y - 0.8 + h, wide, 0.08, INK.white); post(s, g + 0.26, y - 0.72, y - 0.88 + h, wide - 0.16, 0.1, c.sign); }
  }
  return m;
}

/** The concrete barrier halfway between the interstate's two directions, as points a few meters apart. */
export function medianLine(lines: readonly RoadLine[], ids = ["road/way/976912533", "road/way/120905455"], every = 6): [number, number][] {
  const [one, other] = ids.map((id) => lines.find((l) => l.id === id)?.points);
  if (!one || !other) return [];
  const at = cumulative(one), total = at[at.length - 1]!;
  return Array.from({ length: Math.floor(total / every) + 1 }, (_, i) => pointAt(one, at, i * every)).flatMap((p): [number, number][] => {
    const q = nearestOnPolyline(p, other);
    return q.dist > 12 && q.dist < 19 ? [[(p[0] + q.x) / 2, (p[1] + q.z) / 2]] : []; // past the end of the other line it is no longer beside it
  });
}

/** The striped wedge where a ramp leaves or joins the lanes beside it: pairs of points, on the ramp's edge and on the edge of those lanes. */
export function gore(ramp: RoadLine, main: RoadLine, every = 2): [[number, number], [number, number]][] {
  const at = cumulative(ramp.points), total = at[at.length - 1]!;
  return Array.from({ length: Math.floor(total / every) + 1 }, (_, i) => pointAt(ramp.points, at, i * every)).flatMap((p): [[number, number], [number, number]][] => {
    const q = nearestOnPolyline(p, main.points), end = q.dist * 2 > ramp.width + main.width + 2 * GORE_MAX || q.dist * 2 < main.width - 2, ux = (q.x - p[0]) / q.dist, uz = (q.z - p[1]) / q.dist, a = ramp.width / 2 - CONFIG.freeway.shoulder + 0.3, b = main.width / 2 - CONFIG.freeway.shoulder + 0.3;
    return end || q.dist < a + b + 0.6 || main.points.some((e, i) => (i === 0 || i === main.points.length - 1) && Math.hypot(e[0] - q.x, e[1] - q.z) < 0.1) ? [] : [[[p[0] + ux * a, p[1] + uz * a], [q.x - ux * b, q.z - uz * b]]];
  });
}
const GORE_MAX = 5; // meters of open ground between two roads that is still paved
const GORES = [["73964441", "976912533"], ["1007263379", "120905455"], ["27877537", "120905455"], ["19446098", "73964441"], ["27877493", "1007263379"]];

function gores(m: MeshData, ground: HeightAt, lines: readonly RoadLine[]): void {
  const way = (id: string): RoadLine | undefined => lines.find((l) => l.id === `road/way/${id}`);
  const quad = (ring: [number, number][], up: number, color: Rgb): void => face(m, ring.map(([x, z]): V => [x, ground(x, z) + up, z]), UP, rgba(color));
  for (const [r, n] of GORES) {
    const ramp = way(r!), main = way(n!);
    if (!ramp || !main) continue;
    const rows = gore(ramp, main);
    rows.slice(1).forEach(([a1, b1], i) => {
      const [a0, b0] = rows[i]!, mix = (p: [number, number], q: [number, number], t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      if (Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) > 4) return;
      for (const t of [0, 0.25, 0.5, 0.75]) quad([mix(a0, b0, t), mix(a0, b0, t + 0.25), mix(a1, b1, t + 0.25), mix(a1, b1, t)], 0.035, CONFIG.paths.colors.road as Rgb);
      if (i % 4 || i + 3 >= rows.length) return;
      const [a2, b2] = rows[i + 2]!, tip = mix(mix(a2, b2, 0.5), mix(a1, b1, 0.5), 0), back = mix(mix(a1, b1, 0.5), mix(a2, b2, 0.5), 0.3); // a chevron: two bars that meet in the middle
      for (const [p0, p1] of [[a0, a1], [b0, b1]] as const) quad([p0, mix(p0, p1, 0.6), tip, back], 0.075, INK.white);
    });
  }
}

export function buildRoadBridges(scene: Scene, ground: HeightAt, lines: readonly RoadLine[], roads: RoadsJson): void {
  const bars = stopBars(roads.junctions).filter((q) => bridgeOver(q.x, q.z));
  const mat = vertexColorMaterial(scene, "roadBridge");
  for (const b of ROAD_BRIDGES) {
    const level = deckLevel(b, ground), m = bridge(b, level, ground);
    if (b.name === "interstate") medianLine(lines).forEach((p, i, all) => {
      const q = all[i + 1];
      if (!q) return;
      const x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len > 8 || Math.abs(toBridge(b, x, z)[0] - b.piers[0]!) > 40) return;
      const yaw = Math.atan2(q[0] - p[0], q[1] - p[1]), y = Math.min(ground(...p), ground(...q));
      addBox(m, x, y - 0.4, z, 0.6, 0.75, len + 0.05, yaw, rgba(K.colors.barrier)); addBox(m, x, y + 0.35, z, 0.28, 0.6, len + 0.05, yaw, rgba(K.colors.barrier));
    });
    const { shape } = drafter(m, b, level); // the stop lines of the lights at its ends
    for (const ring of stopMarks(bars.filter((q) => bridgeOver(q.x, q.z) === b), [], INK.stopBar)) shape(ring.map(([x, z]) => toBridge(b, x, z)), INK.white);
    materialize(scene, `roadBridge_${b.name}`, m, mat, true);
  }
  const paint = emptyMesh(), flat = vertexColorMaterial(scene, "interstatePaint");
  gores(paint, ground, lines);
  flat.zOffset = -1; // as the other thin pavement (paths.ts)
  flat.zOffsetUnits = -CONFIG.paths.zOffsetUnits;
  if (paint.indices.length) materialize(scene, "interstatePaint", paint, flat, false);
}

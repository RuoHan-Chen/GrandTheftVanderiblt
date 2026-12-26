// Buildings made of pieces: what a fireball breaks loose, what loses its support and lets go, and the rubble it makes. Pure: the drawing is in
// src/systems/testLot.ts. All in the lot's own axes, y in world meters.
import { CONFIG } from "../core/config";
import type { Matter, Piece } from "../../shared/broadway/testLot";
import { blast, makeBox, nearest, rayBox, Rubble, split, turn, type Box, type World } from "./rubble";
import { crushed, failing, strain, supportGraph, tipping, type SupportGraph } from "./supportGraph";

const C = CONFIG.testLot;
type V3 = readonly [number, number, number];
const CARRIES: ReadonlySet<Matter> = new Set(["brick", "concrete", "wood", "steel", "roof", "crate", "tank"]), BONDS: ReadonlySet<Matter> = new Set(["brick", "concrete", "wood", "steel", "roof", "sign", "glass", "tank"]);
const noise = (i: number, k: number): number => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

export class BreakSite {
  readonly boxes: Box[] = [];
  /** What each box is made of, and the piece it came from. Chunks come after the pieces. */
  readonly of: { matter: Matter; piece: number }[] = [];
  /** How far each standing piece hangs down, in meters. */
  readonly droop: Float32Array;
  readonly rubble: Rubble;
  /** Counts up whenever something solid changed, so the collision mesh can follow. */
  revision = 0;
  private graphs: { first: number; graph: SupportGraph }[] = [];
  private sag: Float32Array;
  private queue: { i: number; at: number; /** Its load broke it. */ crush?: true }[] = [];
  /** How whole each piece still is, 0 to 1: a blast it lived through leaves cracks. */
  private health: Float32Array;
  private dirty = new Set<number>();
  /** How black each box is from fire, 0 to 1. */
  readonly soot: number[] = [];
  private hot = false;
  private clock = 0;
  private spare = 0;
  touched = false;

  constructor(readonly pieces: readonly Piece[], private base: (building: number) => number, ground: (x: number, z: number) => number, private onLand: (i: number, speed: number) => void = () => undefined) {
    const world: World = { boxes: this.boxes, ground, knocked: (i) => { if (i < pieces.length) this.release(i); }, landed: (i, v) => { const m = C.matter[this.of[i]!.matter]; this.onLand(i, v); if (i < pieces.length && v > m.cracks) this.shatter(i); } };
    pieces.forEach((p, i) => { this.boxes.push(this.home(p)); this.of.push({ matter: p.matter, piece: i }); this.soot.push(0); });
    this.droop = new Float32Array(pieces.length); this.sag = new Float32Array(pieces.length); this.health = new Float32Array(pieces.length).fill(1);
    this.rubble = new Rubble(world, C.solver);
    for (let first = 0; first < pieces.length;) {
      let last = first; while (last < pieces.length && pieces[last]!.building === pieces[first]!.building) last++;
      this.graphs.push({ first, graph: supportGraph(pieces.slice(first, last).map((p) => ({ x: p.x, y: p.y, z: p.z, hx: (p.turn ? p.l : p.t) / 2, hy: p.h / 2, hz: (p.turn ? p.t : p.l) / 2, slack: C.matter[p.matter].slack, mass: p.t * p.h * p.l * C.matter[p.matter].density, strong: C.matter[p.matter].strong, carries: CARRIES.has(p.matter), bonds: BONDS.has(p.matter) }))) });
      first = last;
    }
  }
  private home(p: Piece): Box { const m = C.matter[p.matter]; return makeBox([p.x, p.y + this.base(p.building), p.z], [p.t / 2, p.h / 2, p.l / 2], m.density, m.tough, p.turn ? Math.PI / 2 : 0, p.matter === "glass"); }
  get still(): boolean { return !this.queue.length && !this.rubble.awake; }
  standing(building: number): number { let n = 0, all = 0; this.pieces.forEach((p, i) => { if (p.building !== building) return; all++; if (this.boxes[i]!.phase === "stands") n++; }); return n / all; }

  /** Whether anything got blacker since the last look. */
  get scorched(): boolean { const was = this.hot; this.hot = false; return was; }
  /** The piece that lets go next, if any is about to. */
  get pending(): number | null { return this.queue.length ? this.queue.reduce((a, b) => (b.at < a.at ? b : a)).i : null; }
  /** Something is about to give way. */
  get creaking(): boolean { return this.queue.length > 0; }

  /** The first box a ray meets, in meters along it. */
  aim(o: V3, d: V3, range: number): number {
    let best = Infinity; for (const b of this.boxes) if (b.phase !== "gone") best = Math.min(best, rayBox(b, o, d));
    return best <= range ? best : Infinity;
  }

  /** A fireball goes off at a point, thrown along `dir`. */
  hit(p: V3, dir: V3): void {
    const B = C.blast, along = [dir[0] * B.along, dir[1] * B.along, dir[2] * B.along] as const, n = this.boxes.length; let any = false;
    for (let i = 0; i < n; i++) {
      const b = this.boxes[i]!, matter = this.of[i]!.matter; if (b.phase === "gone") continue;
      const radius = B.radius * C.matter[matter].reach, stood = b.phase === "stands", d = nearest(b, ...p).d;
      if (stood && d < radius * B.cracks && i < this.pieces.length) { this.health[i] = Math.min(this.health[i]!, 1 - B.hurt * (1 - d / (radius * B.cracks))); this.dirty.add(this.pieces[i]!.building); }
      if (d >= radius) continue;
      if (!stood && d < B.core && i >= this.pieces.length) { this.rubble.drop(i); this.revision++; any = true; continue; } // rubble in the fire is gone
      any = true; this.soot[i] = Math.max(this.soot[i]!, 1 - nearest(b, ...p).d / B.radius); if (stood) this.release(i); else this.rubble.free(i); blast(b, p[0], p[1], p[2], radius, B.power, along, B.lift, B.maxSpeed);
      if (matter === "glass") this.shatter(i); else if (d < B.core && C.matter[matter].cracks < 99) this.shatter(i);
    }
    this.rubble.wakeNear(p, B.radius * 1.5);
    if (any) { this.touched = this.hot = true; }
  }
  private release(i: number): void {
    const b = this.boxes[i]!; if (i < this.pieces.length && this.droop[i]) { b.p[1] -= this.droop[i]!; this.droop[i] = 0; this.sag[i] = 0; }
    this.rubble.free(i); if (i < this.pieces.length) this.dirty.add(this.pieces[i]!.building); this.touched = true; this.revision++; this.rubble.wakeNear(b.p, b.reach * 0.6);
  }
  /** Breaks a loose box in four, as long as there is room for more bits. */
  private shatter(i: number): void {
    const b = this.boxes[i]!; if (b.phase !== "loose" || this.boxes.length - this.pieces.length + 4 > C.chunks) return;
    split(b).forEach((c, k) => { for (let q = 0; q < 3; q++) { c.v[q]! += (noise(i * 4 + k, q) - 0.5) * 2.4; c.w[q]! += (noise(i * 4 + k, q + 5) - 0.5) * 5; } this.boxes.push(c); this.of.push({ matter: this.of[i]!.matter, piece: this.of[i]!.piece }); this.soot.push(this.soot[i]! * (0.6 + 0.4 * noise(i, k))); this.rubble.free(this.boxes.length - 1); });
    this.rubble.drop(i); this.revision++;
  }

  update(dt: number): number {
    this.clock += dt;
    if (this.dirty.size) this.settle();
    if (this.queue.length) { const due = this.queue.filter((q) => q.at <= this.clock); if (due.length) { this.queue = this.queue.filter((q) => q.at > this.clock); for (const { i, crush } of due) if (this.boxes[i]!.phase === "stands") { this.release(i); if (crush) { this.shatter(i); continue; } this.boxes[i]!.w[2] += (noise(i, 1) - 0.5) * 0.5; this.boxes[i]!.w[0] += (noise(i, 2) - 0.5) * 0.5; } } }
    const ease = Math.min(1, dt * C.sagEase); for (let i = 0; i < this.pieces.length; i++) if (this.boxes[i]!.phase === "stands") this.droop[i]! += (this.sag[i]! - this.droop[i]!) * ease;
    this.spare = Math.min(this.spare + dt, C.step * C.maxSteps); let steps = 0;
    if (this.rubble.awake) while (this.spare >= C.step) { this.spare -= C.step; this.rubble.step(C.step); steps++; } else this.spare = 0;
    if (steps && !this.rubble.awake) this.revision++;
    return steps;
  }
  /** Looks again at what holds what. What no longer holds hangs on for a moment, the lowest first. */
  private settle(): void {
    const look = [...this.dirty]; this.dirty.clear();
    for (const k of look) {
      const { first, graph } = this.graphs[k]!;
      const stands = (i: number): boolean => this.boxes[first + i]!.phase === "stands", now = strain(graph, stands);
      graph.blocks.forEach((b, i) => { this.sag[first + i] = stands(i) ? Math.min(0.3, C.sag * Math.max(0, Math.min(b.slack, now[i]! - graph.rest[i]!) - 0.15) ** 2) : 0; });
      for (const tip of tipping(graph, stands)) { // it goes over in one piece, and comes apart when it lands
        for (const j of tip.pieces) { const i = first + j; this.release(i); const b = this.boxes[i]!, up = this.pieces[i]!.y, away = (b.p[0] - tip.x) * tip.dx + (b.p[2] - tip.z) * tip.dz; b.v = [tip.dx * up * C.tip, -away * C.tip, tip.dz * up * C.tip]; b.w = [tip.dz * C.tip, 0, -tip.dx * C.tip]; }
      }
      for (const f of crushed(graph, stands, (i) => this.health[first + i]!)) {
        const i = first + f, had = this.queue.find((q) => q.i === i); if (had) { had.crush = true; continue; }
        this.queue.push({ i, crush: true, at: this.clock + C.creak[0] + (C.creak[1] - C.creak[0]) * noise(i, 9) + Math.max(0, this.pieces[i]!.y) * C.perStorey * 0.4 });
      }
      for (const f of failing(graph, stands, now)) {
        const i = first + f; if (this.queue.some((q) => q.i === i)) continue;
        const [a, z] = C.creak; this.queue.push({ i, at: this.clock + a + (z - a) * noise(i, 3) * 0.6 + Math.max(0, this.pieces[i]!.y) * C.perStorey });
      }
    }
  }
  /** Puts every piece back at once. */
  reset(): void {
    this.boxes.length = this.of.length = this.soot.length = this.pieces.length;
    this.pieces.forEach((p, i) => { this.boxes[i] = this.home(p); turn(this.boxes[i]!); });
    this.queue = []; this.health.fill(1); this.sag.fill(0); this.droop.fill(0); this.soot.fill(0); this.dirty.clear(); this.touched = false; this.hot = true; this.revision++; this.rubble.reset();
  }
}

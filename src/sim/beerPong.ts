// The rules and the ball of beer pong, for one player against the computer. Pure: no Babylon, seeded by rnd, so Vitest can play whole games.
// Table frame: side 0 throws toward +z, x is to its right, y is up from the floor. top is the height of the table.
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";

const P = CONFIG.beerPong, C = P.cup, B = P.ball, T = P.table, A = P.ai, W = P.throw;
export type Side = 0 | 1;
export interface Spot { x: number; z: number }
export interface Cup extends Spot { id: number; up: boolean; from: Spot; to: Spot; hitT: number } // from, to: sliding together. hitT: seconds since a ball hit it
export type PongEvent =
  | { kind: "throw" | "table" | "rim" | "floor"; speed: number; at: V3 }
  | { kind: "sunk"; by: Side; cup: Cup; at: V3 }
  | { kind: "miss"; by: Side; close: boolean } // close: it touched a cup
  | { kind: "ballsBack"; by: Side } | { kind: "turn"; side: Side } | { kind: "rerack" } | { kind: "over"; winner: Side };
/** ready: whoever's turn it is has the ball. release: it is leaving the hand. settle: it missed. drink: whose cup it was drinks. */
export type Phase = "ready" | "release" | "flight" | "settle" | "drink" | "rerack" | "over";

const ROWS: Readonly<Record<number, readonly number[]>> = { 10: [1, 2, 3, 4], 6: [1, 2, 3], 5: [2, 3], 4: [1, 2, 1], 3: [1, 2], 2: [1, 1], 1: [1] };
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const flat = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);
const smooth = (t: number): number => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
const ahead = (side: Side): 1 | -1 => (side ? -1 : 1);

/** Where the cups of a rack of n stand on someone's side: a triangle with its point to the middle, or the closest thing to one. */
export function rackSpots(n: number, side: Side): Spot[] {
  const rows = ROWS[n] ?? [], s = -ahead(side), first = C.mid - ((rows.length - 1) / 2) * C.row;
  return rows.flatMap((count, r) => Array.from({ length: count }, (_, i) => ({ x: (i - (count - 1) / 2) * C.gap, z: s * (first + r * C.row) })));
}

/** How far a throw with the meter at p comes down, and the meter for a distance. */
export const powerDist = (p: number): number => W.near + (W.far - W.near) * p;
export const distPower = (d: number): number => (d - W.near) / (W.far - W.near);
/** The green part of the meter for a throw at something so far away. */
export const greenZone = (d: number): { from: number; to: number } => ({ from: clamp(distPower(d - W.okM), 0, 1), to: clamp(distPower(d + W.okM), 0, 1) });
/** The meter after t seconds of holding: up to full, back to empty, and again. */
export const meterAt = (t: number): number => { const k = (t / W.chargeSec) % 2; return k > 1 ? 2 - k : k; };

/** The speed that takes a ball from one point down onto another, leaving `angle` above level. */
export function lobTo(from: V3, to: V3, angle: number = W.angle): V3 {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.max(0.05, Math.hypot(dx, dz)), fall = from.y - to.y, c = Math.cos(angle);
  const v = Math.sqrt((B.gravity * d * d) / (2 * c * c * Math.max(0.05, d * Math.tan(angle) + fall)));
  return { x: (dx / d) * v * c, y: v * Math.sin(angle), z: (dz / d) * v * c };
}

/** A normal random number, about -3 to 3. */
const gauss = (rnd: () => number): number => Math.sqrt(-2 * Math.log(1 - rnd() * 0.999)) * Math.cos(2 * Math.PI * rnd());

export class BeerPong {
  readonly cups: readonly [Cup[], Cup[]];
  readonly ball: { p: V3; v: V3 } = { p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } };
  readonly drunk: [number, number] = [0, 0]; // cups each side has had to drink
  readonly throws: [number, number] = [0, 0];
  readonly made: [number, number] = [0, 0];
  phase: Phase = "ready";
  t = 0; // seconds in this phase
  turn: Side = 0;
  shot = 0; // throws taken in this turn
  winner: Side | null = null;
  sunk: { cup: Cup; side: Side } | null = null; // the cup being drunk, and whose it was
  /** True when a real player controls side 1 instead of the computer. */
  manualSide1 = false;
  private remoteWind = 0;
  private hits = 0; // of this turn's throws
  private missed: [number, number] = [0, 0]; // in a row
  private think = 0;
  private aim: V3 | null = null;
  private touched = false; // a cup, by the ball in the air
  private down = 0; // seconds since the ball reached the floor
  private left = 0; // time not stepped yet
  private racks: [number, number] = [0, 0]; // how many times each has closed up
  private events: PongEvent[] = [];

  constructor(readonly top: number, private readonly rnd: () => number = Math.random) {
    this.cups = [0, 1].map((s) => rackSpots(10, s as Side).map((p, id): Cup => ({ ...p, id, up: true, from: p, to: p, hitT: 99 }))) as [Cup[], Cup[]];
    this.think = this.pause();
  }

  drain(): PongEvent[] { return this.events.splice(0); }
  standing(side: Side): Cup[] { return this.cups[side].filter((c) => c.up); }
  /** Height the cups are aimed at. */
  get rimY(): number { return this.top + C.h; }
  /** Where a throw leaves the hand. */
  hand(side: Side): V3 { const [x, y, z] = W.from, s = ahead(side); return { x: x * s, y, z: z * s }; }
  /** 0..1 of the computer (or remote player) drawing its arm back. */
  get wind(): number {
    if (this.turn !== 1 || this.phase !== "ready") return 0;
    return this.manualSide1 ? this.remoteWind : smooth((this.t - this.think) / A.windSec);
  }
  setRemoteWind(w: number): void { this.remoteWind = clamp(w, 0, 1); }

  /** A player lets go, aiming at a spot on their opponent's side with the meter at power. */
  throwAt(mark: Spot, power: number, side: Side = 0): void {
    if (this.phase !== "ready" || this.turn !== side) return;
    const from = this.hand(side), d = flat(from, mark) || 1, far = powerDist(power);
    this.remoteWind = 0;
    this.release(this.led({ x: from.x + ((mark.x - from.x) / d) * far, z: from.z + ((mark.z - from.z) / d) * far }, (1 - side) as Side));
  }

  /** A ball that would come down close to a cup is helped a little of the way in. */
  private led(p: Spot, target: Side): Spot {
    const near = this.standing(target).reduce<Cup | null>((a, c) => (a && flat(a, p) <= flat(c, p) ? a : c), null);
    return near && flat(near, p) < W.pullM ? { x: p.x + (near.x - p.x) * W.pull, z: p.z + (near.z - p.z) * W.pull } : p;
  }

  private release(at: Spot): void {
    this.aim = { x: at.x, y: this.rimY, z: at.z };
    this.go("release");
  }

  /** The computer picks a cup, and misses it the way people do: mostly long or short, worse when drunk or well ahead, better after a miss. */
  private computer(): void {
    const cups = this.standing(0), c = cups[Math.floor(this.rnd() * cups.length)]!, lead = Math.max(0, this.standing(1).length - cups.length - 2);
    const off = (1 + A.drunk * this.drunk[1] + A.ahead * lead) * (1 - Math.min(0.5, A.learn * this.missed[1])) * (this.rnd() < A.wild.odds ? A.wild.by : 1);
    this.release({ x: c.x + gauss(this.rnd) * A.wide * off, z: c.z + gauss(this.rnd) * A.long * off });
  }

  private pause(): number { const [a, b] = A.thinkSec; return a + this.rnd() * (b - a); }
  private go(phase: Phase): void { this.phase = phase; this.t = 0; }

  step(dt: number): void {
    this.t += dt;
    for (const side of this.cups) for (const c of side) c.hitT += dt;
    if (this.phase === "flight" || this.phase === "settle") this.fly(dt);
    if (this.phase === "ready") { if (this.turn === 1 && !this.manualSide1 && this.t >= this.think + A.windSec) this.computer(); }
    else if (this.phase === "release") {
      if (this.t < W.releaseSec) return;
      const from = this.hand(this.turn), v = lobTo(from, this.aim!);
      this.ball.p = from; this.ball.v = v;
      this.touched = false; this.down = this.left = 0;
      this.throws[this.turn]++;
      this.events.push({ kind: "throw", speed: Math.hypot(v.x, v.y, v.z), at: { ...from } });
      this.go("flight");
    } else if (this.phase === "settle") { if (this.t >= P.sec.miss) this.next(); }
    else if (this.phase === "drink") { if (this.t >= P.sec.drink) this.next(); }
    else if (this.phase === "rerack") {
      const k = smooth(this.t / P.sec.rerack);
      for (const side of this.cups) for (const c of side) { c.x = c.from.x + (c.to.x - c.from.x) * k; c.z = c.from.z + (c.to.z - c.from.z) * k; }
      if (this.t >= P.sec.rerack) this.ready();
    }
  }

  // ---- after a throw ----

  private next(): void {
    this.sunk = null;
    const other = (1 - this.turn) as Side;
    if (!this.standing(other).length) {
      this.winner = this.turn;
      this.go("over");
      this.events.push({ kind: "over", winner: this.turn });
      return;
    }
    if (++this.shot >= P.perTurn) {
      if (this.hits >= P.perTurn) this.events.push({ kind: "ballsBack", by: this.turn });
      else this.turn = other;
      this.shot = this.hits = 0;
      this.events.push({ kind: "turn", side: this.turn });
      if (this.closeUp()) return;
    }
    this.ready();
  }

  private ready(): void { this.think = this.pause(); this.go("ready"); }

  /** Racks that are down to so few cups are pushed together. */
  private closeUp(): boolean {
    let moved = false;
    for (const side of [0, 1] as const) {
      const up = this.standing(side), at = P.rerackAt.filter((n) => up.length <= n).length;
      if (at <= this.racks[side]) continue;
      this.racks[side] = at;
      const spots = rackSpots(up.length, side);
      up.forEach((c, i) => { c.from = { x: c.x, z: c.z }; c.to = spots[i]!; });
      moved = true;
    }
    if (!moved) return false;
    for (const side of this.cups) for (const c of side) if (!c.up) c.from = c.to = { x: c.x, z: c.z };
    this.go("rerack");
    this.events.push({ kind: "rerack" });
    return true;
  }

  private land(): void {
    this.missed[this.turn]++;
    this.go("settle");
    this.events.push({ kind: "miss", by: this.turn, close: this.touched });
  }

  // ---- the ball ----

  private fly(dt: number): void {
    const h = 1 / B.hz;
    for (this.left += dt; this.left >= h; this.left -= h) {
      this.move(h);
      if (this.phase === "drink") return;
    }
    if (this.phase !== "flight") return;
    if (this.down > 0) this.down += dt;
    if (this.down > B.floorSec || this.t > B.maxSec) this.land();
  }

  private move(h: number): void {
    const { p, v } = this.ball, was = { ...p };
    v.y -= B.gravity * h;
    p.x += v.x * h; p.y += v.y * h; p.z += v.z * h;
    for (const side of this.cups) for (const c of side) if (c.up && this.meet(c, was, side === this.cups[1 - this.turn])) return;
    if (p.y < this.top + B.r && was.y >= this.top + B.r - 0.01 && Math.abs(p.x) < T.half && Math.abs(p.z) < T.end) {
      p.y = this.top + B.r;
      if (v.y < 0) this.bounce("table", T.bounce, T.grip);
    }
    if (p.y < B.r) {
      p.y = B.r;
      if (v.y < 0) this.bounce("floor", B.floorBounce, 0.8);
      this.down ||= 1e-6;
    }
  }

  private bounce(kind: "table" | "floor", up: number, along: number): void {
    const v = this.ball.v, speed = -v.y;
    v.y = speed < 0.25 ? 0 : speed * up;
    v.x *= along; v.z *= along;
    if (speed > 0.4) this.events.push({ kind, speed, at: { ...this.ball.p } });
  }

  /** The ball against one cup: into it, off its lip or off its side. True when it is in. theirs: this is a cup being thrown at. */
  private meet(c: Cup, was: V3, theirs: boolean): boolean {
    const { p } = this.ball, dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), up = p.y - this.top;
    if (up > C.h + B.r + C.rim || d > C.rimR + B.r + C.rim) return false;
    const nx = d > 1e-6 ? dx / d : 1, nz = d > 1e-6 ? dz / d : 0, open = was.y - this.top >= C.h || Math.hypot(was.x - c.x, was.z - c.z) < C.rimR;
    if (theirs && up < C.h && d < C.rimR && open) { this.in(c); return true; }
    const ox = d - C.rimR, oy = up - C.h, off = Math.hypot(ox, oy), touch = B.r + C.rim;
    if (off < touch && off > 1e-6) { // the lip
      const a = ox / off, b = oy / off;
      this.push(c, a * nx, b, a * nz, touch - off);
      return false;
    }
    const wall = C.baseR + (C.rimR - C.baseR) * clamp(up / C.h, 0, 1) + C.rim;
    if (up < C.h && d < wall + B.r && !open) this.push(c, nx, 0, nz, wall + B.r - d);
    return false;
  }

  private push(c: Cup, nx: number, ny: number, nz: number, depth: number): void {
    const { p, v } = this.ball, into = -(v.x * nx + v.y * ny + v.z * nz);
    p.x += nx * depth; p.y += ny * depth; p.z += nz * depth;
    if (into <= 0) return;
    const k = into * (1 + C.bounce);
    v.x += nx * k; v.y += ny * k; v.z += nz * k;
    this.touched = true;
    if (into < 0.3) return;
    c.hitT = 0;
    this.events.push({ kind: "rim", speed: into, at: { ...p } });
  }

  private in(c: Cup): void {
    const by = this.turn, side = (1 - by) as Side;
    c.up = false;
    this.sunk = { cup: c, side };
    this.hits++; this.made[by]++; this.missed[by] = 0; this.drunk[side]++;
    this.go("drink");
    this.events.push({ kind: "sunk", by, cup: c, at: { x: c.x, y: this.top + C.h * C.fill, z: c.z } });
  }
}

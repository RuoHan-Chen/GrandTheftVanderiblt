// Pure: a grass volleyball match, 3 on 3, that a person can play in. No Babylon imports so Vitest can run it.
// Court frame, meters: u runs along the net, v across it (the net is v = 0, side 0 is v < 0, side 1 is v > 0), h is height above the grass.
import { CONFIG } from "../core/config";

const V = CONFIG.lawnGames.volley, HALF = V.length / 2, EDGE = V.width / 2;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export type Side = 0 | 1;
export type Touch = "bump" | "set" | "spike" | "serve";
export type Phase = "serve" | "rally" | "dead";
/** Which way the player is looking: a direction on the court, and how far down (radians). */
export interface Aim { du: number; dv: number; down: number }
export interface VolleySnap {
  b: [number, number, number, number, number, number];
  ph: Phase; sc: [number, number]; srv: Side; turn: [number, number]; tc: number; ts: Side; last: number; want: number; rally: number;
  plan: { who: number; u: number; v: number; yaw: number; ball: { u: number; v: number; h: number }; at: number; touch: 1 | 2 | 3; kind: Touch; to: number } | null;
  pos: [number, number, number, number, number][]; // [u, v, jump, yaw, speed]
}
export interface VolleyPlayer {
  readonly side: Side; readonly slot: number;
  u: number; v: number; jump: number; vj: number; // jump: feet above the grass
  speed: number; yaw: number; // yaw in the court frame, 0 toward +v, positive toward +u
  human: boolean;
  touch: Touch; touchT: number; // the last touch and the seconds since, for the animation
  met: Met; // where that ball was
  falling: boolean; // the human is past the top of a jump
  going: boolean; // on the way to somewhere rather than standing ready
}
/** Where a ball is met, from the player's feet and facing: meters ahead, to the right, and up. */
export interface Met { ahead: number; side: number; up: number }
export type VolleyEvent =
  | { kind: "touch"; touch: Touch; who: number }
  | { kind: "call"; who: number } // the ball is meant for the human
  | { kind: "point"; side: Side; why: "in" | "out" | "net" }
  | { kind: "win"; side: Side; score: readonly [number, number] };

interface Ball { u: number; v: number; h: number; vu: number; vv: number; vh: number }
/** Who goes for the ball, where they stand to meet it and facing which way, when, and which of their team's three touches it is. ball: where it will be. to: who a set is for. */
interface Plan { who: number; u: number; v: number; yaw: number; ball: { u: number; v: number; h: number }; at: number; touch: 1 | 2 | 3; kind: Touch; to: number }
/** A hit coming up: seconds until the ball is met, how, and where from the player who meets it. */
export interface Contact { left: number; touch: Touch; met: Met }

/** -1 for the side at v < 0, +1 for the other. */
export const sideSign = (s: Side): -1 | 1 => (s ? 1 : -1);
export const inCourt = (u: number, v: number): boolean => Math.abs(u) <= EDGE + V.ballR && Math.abs(v) <= HALF + V.ballR;

/** Seconds until a ball at height h rising at vh comes down to height to. null if it never gets that high. */
export function fallTime(h: number, vh: number, to: number): number | null {
  const d = vh * vh + 2 * V.gravity * (h - to);
  return d < 0 ? null : (vh + Math.sqrt(d)) / V.gravity;
}

/** Velocity that lobs a ball from b to (u, v, h), peaking at apex. */
export function lob(b: Readonly<Ball>, u: number, v: number, h: number, apex: number): Ball {
  const top = Math.max(apex, b.h + 0.2, h + 0.2), vh = Math.sqrt(2 * V.gravity * (top - b.h)), t = fallTime(b.h, vh, h)!;
  return { u: b.u, v: b.v, h: b.h, vu: (u - b.u) / t, vv: (v - b.v) / t, vh };
}

/** Velocity that drives a ball at the grass at (u, v): as fast as asked, or as slow as it takes to clear the net. */
export function drive(b: Readonly<Ball>, u: number, v: number, speed: number): Ball {
  let out: Ball = { ...b };
  for (let t = Math.max(0.2, Math.hypot(u - b.u, v - b.v) / speed); t < 2; t += 0.03) {
    out = { ...b, vu: (u - b.u) / t, vv: (v - b.v) / t, vh: (V.ballR - b.h + 0.5 * V.gravity * t * t) / t };
    const cross = -b.v / out.vv;
    if (!(cross > 0) || b.h + out.vh * cross - 0.5 * V.gravity * cross * cross > V.netH + V.netClear) break;
  }
  return out;
}

/** Where a human attack goes: along the way they look, deeper the higher they look, pulled inside the lines when it is close. */
export function aimSpot(b: { u: number; v: number }, aim: Aim, side: Side): { u: number; v: number } {
  const over = -sideSign(side), ahead = aim.dv * over, depth = lerp(V.aim.deep, V.aim.short, clamp((aim.down - V.aim.level) / V.aim.range, 0, 1));
  const v = over * depth, u = b.u + (ahead > 0.25 ? (aim.du / ahead) * Math.abs(v - b.v) : 0); // looking away from the net: straight over
  return { u: Math.abs(u) > EDGE && Math.abs(u) < EDGE + V.aim.assist ? Math.sign(u) * (EDGE - 0.35) : u, v };
}

/** A point ahead and to the right of someone facing yaw. */
export const beside = (p: { u: number; v: number }, yaw: number, ahead: number, side: number): { u: number; v: number } =>
  ({ u: p.u + Math.sin(yaw) * ahead + Math.cos(yaw) * side, v: p.v + Math.cos(yaw) * ahead - Math.sin(yaw) * side });
/** The other way round: how far ahead and to the right of them a point is. */
export function metFrom(p: { u: number; v: number; yaw: number; jump: number }, b: { u: number; v: number; h: number }): Met {
  const du = b.u - p.u, dv = b.v - p.v;
  return { ahead: Math.sin(p.yaw) * du + Math.cos(p.yaw) * dv, side: Math.cos(p.yaw) * du - Math.sin(p.yaw) * dv, up: b.h - p.jump };
}
const HELD: Met = V.serve.held, SERVED: Met = V.serve.met, TOP = V.hop * V.hop / (2 * V.hopGravity); // the ball in both hands, where a serve is hit, and the top of a jump
/** Facing the net. */
const netYaw = (s: Side): number => (s ? Math.PI : 0);

const HOME: readonly (readonly [number, number])[] = [[-2.2, 5.2], [0, 2.4], [2.2, 5.2]]; // left back, front, right back

export class VolleySim {
  readonly players: VolleyPlayer[];
  readonly ball: Ball = { u: 0, v: 0, h: 1, vu: 0, vv: 0, vh: 0 };
  readonly score: [number, number] = [0, 0];
  phase: Phase = "serve";
  serving: Side = 0;
  /** Touches in this rally, for tests and the crowd. */
  rally = 0;
  private turn: [number, number] = [0, 0]; // whose serve it is on each side
  private t = 0; // seconds in this phase
  private time = 0;
  private touches = 0;
  private touchSide: Side = 0;
  private last = -1; // who touched it last
  private want = -1; // who it was played to
  private plan: Plan | null = null;
  private readyAt = 0; // people take a moment to read a hit
  private swing: { left: number; drawn: number; aim: Aim; over: boolean } | null = null;
  private swings = new Map<number, { left: number; drawn: number; aim: Aim; over: boolean }>();
  private toss: { left: number; power: number; aim: Aim } | null = null; // the ball is up for a serve
  /** True when ball/score/AI transitions are driven by snapshots from the match host. */
  remoteDriven = false;
  /** Local seat index when playing in a multiplayer match (-1 uses first human). */
  localSeat = -1;
  private back: { u: number; v: number; h: number } | null = null; // where the ball is thrown back to the server from
  private over: Side | null = null; // who won, until the next match starts
  private events: VolleyEvent[] = [];

  constructor(private rnd: () => number) {
    this.players = ([0, 1] as const).flatMap((side) => HOME.map(([u, v], slot): VolleyPlayer => ({
      side, slot, u, v: v * sideSign(side), jump: 0, vj: 0, speed: 0, yaw: side ? Math.PI : 0, human: false, touch: "bump", touchT: Infinity, met: { ahead: 0, side: 0, up: 0 }, going: false, falling: false })));
  }

  /** Events since the last call. */
  drain(): VolleyEvent[] { const e = this.events; this.events = []; return e; }

  get server(): number { return this.serving * 3 + this.turn[this.serving]; }
  get human(): number { return this.localSeat >= 0 ? this.localSeat : this.players.findIndex((p) => p.human); }
  /** The human serves next and holds the ball. */
  get humanServes(): boolean { return this.phase === "serve" && !!this.players[this.server]?.human; }
  /** The ball is the human's to play. */
  /** The ball is up, about to be served. Seconds until it is hit, null when it is not. */
  get tossLeft(): number | null { return this.toss?.left ?? null; }
  /** The server has the ball in their hands. */
  get held(): boolean { return this.phase === "serve" && !this.toss && (!this.back || this.t >= V.serve.backSec); }
  get yours(): boolean { return this.phase === "rally" && !!this.plan && !!this.players[this.plan.who]?.human; }
  /** Which of the team's touches the human's would be, 1 to 3. */
  get touchNo(): number { const h = this.human; return h < 0 ? 0 : this.countFor(this.players[h]!.side) + 1; }
  /** For whoever is going for the ball or serving it. */
  contact(i: number): Contact | null {
    const q = this.plan, p = this.players[i]!;
    if (this.toss && i === this.server) return { left: this.toss.left, touch: "serve", met: SERVED };
    return q?.who === i ? { left: q.at - this.time, touch: q.kind, met: metFrom({ ...p, jump: q.kind === "spike" ? TOP : 0 }, q.ball) } : null;
  }
  /** The human's swing: when it will meet the ball, how, and where on the court that is. null when they have not swung or it would miss. */
  get swinging(): (Contact & { ball: { u: number; v: number; h: number } }) | null {
    const s = this.swing, p = this.players[this.human], b = this.ball;
    if (!s || !p || !this.mayTouch(p)) return null;
    const low = this.meetAt(p), t = Math.max(0, Math.min(s.left, b.h - p.jump <= low ? 0 : fallTime(b.h, b.vh, p.jump + low) ?? s.left));
    const ball = { u: b.u + b.vu * t, v: b.v + b.vv * t, h: b.h + b.vh * t - 0.5 * V.gravity * t * t }, met = metFrom(p, ball);
    return Math.hypot(met.ahead, met.side) > V.reach.human ? null : { left: t, touch: this.kindAt(p, met.up), met, ball };
  }

  /** Where the ball in the air will land, and whether that is in. */
  landing(): { u: number; v: number; in: boolean; t: number } | null {
    if (this.phase !== "rally") return null;
    const b = this.ball, t = fallTime(b.h, b.vh, V.ballR);
    if (t === null) return null;
    const u = b.u + b.vu * t, v = b.v + b.vv * t;
    return { u, v, in: inCourt(u, v), t };
  }

  /** A person takes the place of the closest player on the side they are standing on (or an explicit seat). The match starts over, with their serve. */
  join(u: number, v: number, seat?: number): number {
    let best = seat ?? -1;
    if (best < 0) {
      const side: Side = v > 0 ? 1 : 0;
      best = side * 3;
      let d = Infinity;
      for (let i = side * 3; i < side * 3 + 3; i++) { const p = this.players[i]!, q = Math.hypot(p.u - u, p.v - v); if (q < d) { d = q; best = i; } }
    }
    const p = this.players[best]!;
    p.human = true; p.u = u; p.v = v; p.jump = 0;
    this.localSeat = seat ?? -1;
    this.score[0] = this.score[1] = 0;
    this.serving = p.side;
    this.turn[p.side] = p.slot;
    this.over = null;
    this.startServe();
    return best;
  }

  leave(): void {
    for (const p of this.players) p.human = p.falling = false;
    this.swing = null;
    this.swings.clear();
    this.localSeat = -1;
    this.remoteDriven = false;
  }

  setSeatHuman(i: number, human: boolean): void {
    const p = this.players[i];
    if (p) { p.human = human; if (!human) { p.falling = false; this.swings.delete(i); } }
  }

  setPlayerPose(i: number, u: number, v: number, jump: number, yaw?: number): void {
    const p = this.players[i];
    if (p) { p.falling = jump < p.jump; p.u = u; p.v = v; p.jump = Math.max(0, jump); p.yaw = yaw ?? p.yaw; }
  }

  remoteServe(i: number, power: number, aim: Aim): void { if (this.phase === "serve" && this.server === i) this.throwUp(power, aim); }
  remoteHit(i: number, aim: Aim, over = false): void { if (this.phase === "rally") this.swings.set(i, { left: V.swingSec, drawn: this.swings.get(i)?.drawn ?? 0, aim, over }); }

  snapshot(): VolleySnap {
    const b = this.ball;
    return {
      b: [b.u, b.v, b.h, b.vu, b.vv, b.vh],
      ph: this.phase, sc: [this.score[0], this.score[1]], srv: this.serving, turn: [this.turn[0], this.turn[1]], tc: this.touches, ts: this.touchSide, last: this.last, want: this.want, rally: this.rally,
      plan: this.plan ? { ...this.plan, ball: { ...this.plan.ball }, at: this.plan.at - this.time } : null,
      pos: this.players.map((p) => [p.u, p.v, p.jump, p.yaw, p.speed]),
    };
  }

  applySnapshot(s: VolleySnap): void {
    const [u, v, h, vu, vv, vh] = s.b;
    Object.assign(this.ball, { u, v, h, vu, vv, vh });
    this.phase = s.ph; this.score[0] = s.sc[0]; this.score[1] = s.sc[1];
    this.serving = s.srv; this.turn[0] = s.turn[0]; this.turn[1] = s.turn[1];
    this.touches = s.tc; this.touchSide = s.ts; this.last = s.last; this.want = s.want; this.rally = s.rally;
    this.plan = s.plan ? { ...s.plan, ball: { ...s.plan.ball }, at: this.time + s.plan.at } : null;
    s.pos.forEach(([pu, pv, pj, py, ps], i) => {
      const p = this.players[i];
      if (p && !p.human) Object.assign(p, { u: pu, v: pv, jump: pj, yaw: py, speed: ps });
    });
  }

  /** Where the human really is. */
  setHuman(u: number, v: number, jump: number, yaw?: number): void {
    const p = this.players[this.human];
    if (p) { p.falling = jump < p.jump; p.u = u; p.v = v; p.jump = Math.max(0, jump); p.yaw = yaw ?? p.yaw; }
  }

  /** The human swings. It meets the ball where that looks right, or as late as the swing lasts: the ball only has to come within reach during the next moment. over: send it across whatever touch it is. */
  hit(aim: Aim, over = false): void { this.swing = { left: V.swingSec, drawn: this.swing?.drawn ?? 0, aim, over }; }

  /** The human serves. power 0..1 is how far. The ball goes up first and is hit as it hangs. */
  serve(power: number, aim: Aim): void { if (this.humanServes) this.throwUp(power, aim); }

  step(dt: number): void {
    for (let left = Math.min(dt, 0.25); left > 1e-6;) { const h = Math.min(left, 1 / 60); this.tick(h); left -= h; }
  }

  private tick(dt: number): void {
    this.time += dt; this.t += dt;
    for (const p of this.players) p.touchT += dt;
    if (this.remoteDriven) {
      if (this.phase === "rally") {
        const b = this.ball;
        b.u += b.vu * dt; b.v += b.vv * dt; b.h += b.vh * dt; b.vh -= V.gravity * dt;
        if (b.h < V.ballR) { b.h = V.ballR; b.vh = 0; }
      } else if (this.phase === "serve") this.carry();
      return;
    }
    if (this.swing) { this.swing.drawn += dt; if ((this.swing.left -= dt) <= 0) this.swing = null; }
    for (const [ri, sw] of this.swings) { sw.drawn += dt; if ((sw.left -= dt) <= 0) this.swings.delete(ri); }
    if (this.phase === "serve") this.tickServe(dt);
    else {
      this.fly(dt);
      if (this.phase === "rally") { this.tryHuman(); this.tryRemoteHumans(); this.tryPlan(); }
      else if (this.t >= (this.over === null ? V.deadSec : V.winSec)) {
        if (this.over !== null) { this.score[0] = this.score[1] = 0; this.over = null; }
        this.startServe();
      }
    }
    this.players.forEach((p, i) => { if (!p.human) this.move(p, i, dt); });
  }

  private startServe(): void {
    this.back = this.phase === "dead" ? { ...this.ball } : null;
    this.phase = "serve"; this.t = 0; this.touches = 0; this.last = this.want = -1; this.plan = null; this.rally = 0; this.swing = this.toss = null;
    this.touchSide = this.serving;
    this.carry();
  }

  /** The ball is in the server's hands, on its way back to them, or up in the air over them. */
  private carry(): void {
    const s = this.players[this.server]!, held = beside(s, s.yaw, HELD.ahead, HELD.side), b = this.ball, h = s.jump + HELD.up;
    Object.assign(b, { ...held, h, vu: 0, vv: 0, vh: 0 });
    if (this.toss) {
      const T = V.serve.tossSec, t = Math.max(0, T - this.toss.left), k = t / T, to = beside(s, s.yaw, SERVED.ahead, SERVED.side), vh = (SERVED.up - HELD.up) / T + 0.5 * V.gravity * T;
      Object.assign(b, { u: lerp(held.u, to.u, k), v: lerp(held.v, to.v, k), h: h + vh * t - 0.5 * V.gravity * t * t });
    } else if (this.back && this.t < V.serve.backSec) {
      const k = this.t / V.serve.backSec, from = this.back;
      Object.assign(b, { u: lerp(from.u, held.u, k), v: lerp(from.v, held.v, k), h: lerp(from.h, h, k) + 4 * k * (1 - k) * V.serve.backUp });
    }
  }

  private tickServe(dt: number): void {
    const s = this.players[this.server]!, straight: Aim = { du: 0, dv: -sideSign(s.side), down: 0 }, q = this.toss;
    if (q && (q.left -= dt) <= 0) { this.carry(); return this.doServe(q.power, q.aim); }
    this.carry();
    if (q) return;
    if (s.human) { if (this.t > V.serve.waitSec) this.throwUp(0.5, straight); return; } // no stalling
    if (this.t < V.serve.npcSec || Math.abs(s.v) < HALF - 0.1) return;
    const r = this.rnd(), power = r < V.serve.error ? 1 : lerp(0.34, 0.64, this.rnd());
    this.throwUp(power, { ...straight, du: (this.rnd() - 0.5) * 0.35 });
  }

  private throwUp(power: number, aim: Aim): void {
    if (this.held) this.toss = { left: V.serve.tossSec, power, aim };
  }

  /** The ball as a serve of this power would send it off. */
  private served(power: number, aim: Aim): Ball {
    const s = this.players[this.server]!, over = -sideSign(s.side), dv = aim.dv * over > 0.25 ? aim.dv : over, len = Math.hypot(aim.du, dv);
    const b = { ...this.ball, ...beside(s, s.yaw, SERVED.ahead, SERVED.side), h: s.jump + SERVED.up }, dist = lerp(V.serve.short, V.serve.long, clamp(power, 0, 1));
    return lob(b, b.u + (aim.du / len) * dist, b.v + (dv / len) * dist, V.ballR, V.serve.apex);
  }

  /** The powers that clear the net and land in, for the serve meter. null when none do, facing this way. */
  serveZone(aim: Aim): { from: number; to: number } | null {
    let from = -1, to = -1;
    for (let i = 0; i <= V.serve.zoneSteps; i++) {
      const p = i / V.serve.zoneSteps, b = this.served(p, aim), t = fallTime(b.h, b.vh, V.ballR)!, cross = -b.v / b.vv, u = b.u + b.vu * t, v = b.v + b.vv * t;
      if (!(cross > 0 && cross < t) || Math.abs(u) > EDGE || Math.abs(v) > HALF || b.h + b.vh * cross - 0.5 * V.gravity * cross * cross < V.netH + V.serve.clear) continue;
      if (from < 0) from = p;
      to = p;
    }
    return from < 0 ? null : { from, to };
  }

  private doServe(power: number, aim: Aim): void {
    Object.assign(this.ball, this.served(power, aim));
    this.phase = "rally"; this.t = 0; this.toss = this.back = null;
    this.touched(this.server, "serve", -1);
  }

  private fly(dt: number): void {
    const b = this.ball, v0 = b.v;
    b.vh -= V.gravity * dt;
    b.u += b.vu * dt; b.v += b.vv * dt; b.h += b.vh * dt;
    if (v0 * b.v < 0 || (v0 !== 0 && b.v === 0)) { // crossing the net
      if (b.h < V.netH + V.ballR * 0.5 && Math.abs(b.u) < EDGE + 0.5) {
        b.v = Math.sign(v0) * V.ballR; b.vv *= -0.12; b.vu *= 0.3; b.vh = Math.min(b.vh, 0);
        this.plan = null;
      }
    }
    if (b.h > V.ballR) return;
    b.h = V.ballR;
    if (this.phase === "rally") this.landed();
    b.vh = Math.abs(b.vh) > 0.8 ? -b.vh * V.bounce : 0;
    b.vu *= 0.6; b.vv *= 0.6;
  }

  private landed(): void {
    const b = this.ball, inside = inCourt(b.u, b.v), at: Side = b.v > 0 ? 1 : 0, other = (s: Side): Side => (s ? 0 : 1);
    const winner = inside ? other(at) : other(this.touchSide);
    this.score[winner]++;
    if (winner !== this.serving) { this.serving = winner; this.turn[winner] = (this.turn[winner] + 1) % 3; }
    this.phase = "dead"; this.t = 0; this.plan = null; this.swing = null;
    this.events.push({ kind: "point", side: winner, why: !inside ? "out" : at === this.touchSide ? "net" : "in" });
    const a = this.score[winner], c = this.score[other(winner)];
    if ((a >= V.points && a - c >= 2) || a >= V.cap) { this.over = winner; this.events.push({ kind: "win", side: winner, score: [this.score[0], this.score[1]] }); }
  }

  private countFor(side: Side): number { return this.touchSide === side ? this.touches : 0; }

  /** Book a touch by player i, now that the ball has its new velocity, and work out who goes for it next. want: who it was played to. */
  private touched(i: number, touch: Touch, want: number): void {
    const p = this.players[i]!;
    this.touches = touch === "serve" ? 3 : this.countFor(p.side) + 1; // nobody plays their own serve
    this.touchSide = p.side; this.last = i; this.want = want; this.rally++;
    p.touch = touch; p.touchT = 0; p.met = metFrom(p, this.ball);
    this.swing = null;
    this.readyAt = this.time + lerp(V.react[0], V.react[1], this.rnd());
    this.plan = this.nextPlan();
    this.events.push({ kind: "touch", touch, who: i });
    if (this.plan && this.players[this.plan.who]!.human) this.events.push({ kind: "call", who: this.plan.who });
  }

  /** The closest teammate to where the ball comes down goes for it, unless it is theirs to leave. */
  private nextPlan(): Plan | null {
    const land = this.landing();
    if (!land) return null;
    const b = this.ball, side: Side = land.v > 0 ? 1 : 0, n = this.countFor(side) + 1;
    if (n > 3) return null;
    if (side !== this.touchSide && !land.in && Math.hypot(Math.max(0, Math.abs(land.u) - EDGE), Math.max(0, Math.abs(land.v) - HALF)) > 0.4 && this.rnd() < V.letGo) return null;
    const near = Math.abs(land.v) < V.spikeFrom, high = fallTime(b.h, b.vh, V.reach.spike);
    const spike = n === 3 && near && high !== null && b.h + b.vh * b.vh / (2 * V.gravity) > V.reach.spike + 0.2, up = n > 1 ? fallTime(b.h, b.vh, V.reach.set) : null;
    const kind: Touch = spike ? "spike" : up !== null ? "set" : "bump", t = spike ? high : up ?? fallTime(b.h, b.vh, V.reach.bump);
    if (t === null) return null;
    const u = b.u + b.vu * t, v = b.v + b.vv * t;
    let who = -1, best = Infinity;
    for (let i = side * 3; i < side * 3 + 3; i++) {
      if (i === this.last) continue;
      const p = this.players[i]!, d = Math.hypot(p.u - u, p.v - v) - (i === this.want ? V.wantBias : 0) - (p.human ? V.humanBias : 0);
      if (d < best) { best = d; who = i; }
    }
    // Facing the net to send it over, whoever the set is for, or the way the ball comes from. They stand so that it comes to their hands.
    const to = n === 2 ? this.setTo(who) : -1, goal = to >= 0 ? this.setSpot(to) : null;
    const yaw = n === 3 ? netYaw(side) : goal && Math.hypot(goal.u - u, goal.v - v) > 1 ? Math.atan2(goal.u - u, goal.v - v) : n === 1 && Math.hypot(b.vu, b.vv) > 1 ? Math.atan2(-b.vu, -b.vv) : netYaw(side);
    const stand = V.stand[kind], at = beside({ u, v }, yaw, -stand.ahead, -stand.side), s = sideSign(side);
    return { who, u: at.u, v: s * Math.max(0.5, at.v * s), yaw, ball: { u, v, h: b.h + b.vh * t - 0.5 * V.gravity * t * t }, at: this.time + t, touch: n as 1 | 2 | 3, kind, to };
  }

  /** The human could touch the ball this moment. */
  get inReach(): boolean {
    const p = this.players[this.human];
    return !!p && this.mayTouch(p) && this.near(p, 0);
  }

  private mayTouch(p: VolleyPlayer, idx = this.human): boolean { return this.phase === "rally" && idx !== this.last && this.countFor(p.side) < 3 && this.ball.v * sideSign(p.side) >= -0.35; }
  /** The ball is where the human could get it, t seconds from now if they stay where they are. */
  private near(p: VolleyPlayer, t: number): boolean {
    const b = this.ball, h = b.h + b.vh * t - 0.5 * V.gravity * t * t;
    return Math.hypot(b.u + b.vu * t - p.u, b.v + b.vv * t - p.v) <= V.reach.human && h >= p.jump && h <= p.jump + V.reach.up;
  }
  /** How the human meets a ball this far up from their feet. */
  private kindAt(p: VolleyPlayer, up: number): Touch { return p.jump > V.spikeJump && p.jump + up > V.netH - 0.1 ? "spike" : up > V.reach.overhead ? "set" : "bump"; }
  /** The height over their feet the human lets the ball come down to: the arms for a first touch, the hands for the rest. */
  private meetAt(p: VolleyPlayer): number { return p.jump > V.spikeJump ? V.reach.spike - TOP : this.countFor(p.side) === 0 ? V.reach.bump : V.reach.set; }

  private trySwing(i: number, s: { left: number; drawn: number; aim: Aim; over: boolean }): boolean {
    const p = this.players[i], b = this.ball;
    if (!p || !this.mayTouch(p, i) || !this.near(p, 0)) return false;
    const n = this.countFor(p.side) + 1, up = b.h - p.jump, kind = this.kindAt(p, up), hop = p.jump > V.spikeJump, drawn = s.drawn >= V.drawSec;
    const lastChance = s.left <= 2 / 60 || !this.near(p, 2 / 60) || (hop && p.falling && p.jump < V.spikeJump + 0.15); // now or never
    if (!lastChance && !(drawn && up <= this.meetAt(p))) return false;
    if (kind === "spike") { this.attack(i, aimSpot(b, s.aim, p.side), true); return true; }
    if (n === 3 || s.over) { const at = aimSpot(b, s.aim, p.side); this.send(i, at.u, at.v, V.ballR, V.apex.over, kind, -1); return true; }
    n === 1 ? this.pass(i, kind) : this.setUp(i, this.setTo(i), kind);
    return true;
  }

  private tryHuman(): void {
    if (this.swing) this.trySwing(this.human, this.swing);
  }

  private tryRemoteHumans(): void {
    for (const [i, sw] of this.swings) {
      if (this.players[i]?.human && this.trySwing(i, sw)) this.swings.delete(i);
    }
  }

  private tryPlan(): void {
    const q = this.plan;
    if (!q || this.time < q.at) return;
    const p = this.players[q.who]!;
    if (p.human) return; // it is up to them now, nobody else can get there
    this.plan = null;
    if (Math.hypot(p.u - q.u, p.v - q.v) > V.reach.npc) return; // too late
    const pace = Math.hypot(this.ball.vu, this.ball.vv);
    if (q.touch < 3 && this.rnd() < (q.touch === 1 && pace > V.hardPace ? V.miss.hard : V.miss.easy)) { // off the arms and away
      return this.send(q.who, this.ball.u + (this.rnd() - 0.5) * 12, this.ball.v + sideSign(p.side) * (this.rnd() * 7 - 1), V.ballR, 3, q.kind, -1);
    }
    if (q.touch === 1) this.pass(q.who, q.kind);
    else if (q.touch === 2) this.setUp(q.who, q.to, q.kind);
    else this.npcAttack(q.who, q.kind);
  }

  private send(i: number, u: number, v: number, h: number, apex: number, touch: Touch, want: number): void {
    Object.assign(this.ball, lob(this.ball, u, v, h, apex));
    this.touched(i, touch, want);
  }

  /** First touch: up to a teammate by the net, a computer player if there is one so the human gets to attack. */
  private pass(i: number, kind: Touch): void {
    const p = this.players[i]!, mates = this.mates(i), to = mates.find((m) => !this.players[m]!.human && this.players[m]!.slot === 1) ?? mates.find((m) => !this.players[m]!.human) ?? mates[0]!;
    this.send(i, this.players[to]!.u * 0.5, sideSign(p.side) * 1.7, V.reach.set, V.apex.pass, kind, to);
  }

  /** Who a second touch is for: usually the human when they can take it. */
  private setTo(i: number): number {
    const mates = this.mates(i), human = mates.find((m) => this.players[m]!.human);
    if (human !== undefined && this.rnd() < V.setOdds) return human;
    return mates.find((m) => m !== human && this.players[m]!.slot !== 1) ?? mates.find((m) => m !== human) ?? mates[0]!;
  }

  /** High beside the net for the attacker. */
  private setSpot(to: number): { u: number; v: number } { const a = this.players[to]!; return { u: clamp(a.u, -EDGE + 0.9, EDGE - 0.9), v: sideSign(a.side) * 1.4 }; }

  private setUp(i: number, to: number, kind: Touch): void {
    const at = this.setSpot(to);
    this.send(i, at.u, at.v, V.reach.spike, this.players[to]!.human ? V.apex.setHuman : V.apex.set, kind, to);
  }

  private mates(i: number): number[] { const s = this.players[i]!.side * 3; return [s, s + 1, s + 2].filter((m) => m !== i); }

  /** At the emptiest of a few random spots across the net, now and then long or into the net. */
  private npcAttack(i: number, kind: Touch): void {
    const spike = kind === "spike", side = this.players[i]!.side, over = -sideSign(side);
    let at = { u: 0, v: over * 4 }, best = -1;
    for (let k = 0; k < V.looks; k++) {
      const u = (this.rnd() * 2 - 1) * (EDGE - 0.5), v = over * lerp(spike ? 3 : 2, HALF - 0.5, this.rnd());
      const open = Math.min(...this.players.filter((p) => p.side !== side).map((p) => Math.hypot(p.u - u, p.v - v)));
      if (open > best) { best = open; at = { u, v }; }
    }
    const slip = this.rnd();
    if (slip < V.miss.long) at = { u: at.u, v: over * (HALF + 0.8 + this.rnd()) };
    if (!spike) return this.send(i, at.u, at.v, V.ballR, V.apex.over, kind, -1);
    this.attack(i, at, slip > 1 - V.miss.net ? false : true);
  }

  private attack(i: number, at: { u: number; v: number }, clears: boolean): void {
    const side = this.players[i]!.side, human = this.players[i]!.human, hit = drive(this.ball, at.u, at.v, human ? V.spikeSpeed.human : V.spikeSpeed.npc);
    Object.assign(this.ball, hit);
    if (!clears) { this.ball.vv = -sideSign(side) * 8; this.ball.vh = -6; }
    this.touched(i, "spike", -1);
  }

  private move(p: VolleyPlayer, i: number, dt: number): void {
    const home = HOME[p.slot]!, s = sideSign(p.side), q = this.plan, mine = q?.who === i ? q : null, serves = this.phase === "serve" && i === this.server;
    let tu = home[0], tv = home[1] * s, run: number = V.walk, loose: number = V.loose;
    if (serves) { tv = (HALF + 0.4) * s; run = V.run; loose = 0.05; }
    else if (mine) { if (this.time < this.readyAt) { tu = p.u; tv = p.v; } else { tu = mine.u; tv = mine.v; run = V.run; loose = 0.02; } }
    else if (this.phase === "rally") { // shade toward the ball, and leave room for a teammate who is going for it
      tu += clamp(this.ball.u - tu, -1, 1) * 0.6; run = V.run * 0.7;
      const du = q ? tu - q.u : 0, dv = q ? tv - q.v : 0, d = Math.hypot(du, dv);
      if (q && this.players[q.who]!.side === p.side && d < V.room) { const k = V.room / Math.max(d, 0.01); tu = q.u + (d > 0.01 ? du * k : V.room); tv = q.v + dv * k; }
    }
    tv = s * Math.max(0.5, tv * s); // stay on your own side of the net
    const du = tu - p.u, dv = tv - p.v, d = Math.hypot(du, dv);
    if (d > loose) p.going = true; else if (d < 0.02) p.going = false; // small shifts are not worth a step
    const step = p.going && p.jump === 0 ? Math.min(d, run * dt) : 0;
    if (step > 0) { p.u += (du / d) * step; p.v += (dv / d) * step; }
    p.speed = step > 0.2 * run * dt ? step / dt : 0;
    const left = mine ? mine.at - this.time : Infinity;
    const face = serves && d < 1 ? netYaw(p.side) : mine && (left < V.square || d < 0.3) ? mine.yaw : p.touchT < V.square ? p.yaw : p.speed > 0 && d > 0.8 ? Math.atan2(du, dv) : Math.atan2(this.ball.u - p.u, this.ball.v - p.v);
    const near = !serves && !mine && Math.hypot(this.ball.u - p.u, this.ball.v - p.v) < 1; // a ball overhead does not spin anyone round
    const to = near ? netYaw(p.side) : face;
    p.yaw += Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)) * (1 - Math.exp(-V.turn * dt));
    if (mine?.kind === "spike" && p.jump === 0 && p.vj === 0 && left <= V.hop / V.hopGravity && left > 0 && d < V.reach.npc) p.vj = V.hop; // top of the jump at contact
    if (p.vj !== 0 || p.jump > 0) {
      p.vj -= V.hopGravity * dt; p.jump += p.vj * dt;
      if (p.jump <= 0) p.jump = p.vj = 0;
    }
  }
}

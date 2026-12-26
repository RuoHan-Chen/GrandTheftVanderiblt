// Pure: a game of roundnet (Spikeball), 2 on 2, that a person can play in. No Babylon imports so Vitest can run it.
// Frame, meters: x east and z north of the middle of the net, h above the grass. Yaw 0 faces north, positive turns toward east.
// Rules: serve down onto the net at whoever stands opposite (two tries). Then up to three touches a side, never the same person twice in a row,
// before it goes back onto the net. Letting it hit the grass, the rim or the net twice loses the point. Every point counts, win by two.
import { CONFIG } from "../core/config";

const S = CONFIG.spikeball, TOP = S.netH + S.ballR, QUARTER = Math.PI / 2;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export type Team = 0 | 1;
export type Phase = "serve" | "toss" | "rally" | "dead" | "back"; // toss: the ball is up for the serve. back: on its way to the next server's hand
export type StrokeKind = "pass" | "smash" | "serve" | "pick";
export type Why = "down" | "short" | "rim" | "double" | "faults"; // down: the other pair never got it. short: it never got back to the net
interface Spot { x: number; z: number; h: number }
export interface SpikeBall extends Spot { vx: number; vz: number; vh: number }
/** One hit, known a moment ahead so the arm can be there: when and where hand and ball meet, and the way the hand goes through it. */
export interface Stroke extends Spot { kind: StrokeKind; at: number; nx: number; nz: number; nh: number }
export interface SpikePlayer { readonly team: Team; x: number; z: number; jump: number; speed: number; yaw: number; human: boolean; stroke: Stroke | null }
export interface SpikeSnap {
  b: [number, number, number, number, number, number];
  ph: Phase; sc: [number, number]; srv: number; turn: Team; tc: number; flt: number; rally: number; last: number; only: number; onNet: boolean; trn: number;
  plan: { who: number; x: number; z: number; h: number; at: number; smash: boolean } | null;
  pos: [number, number, number][]; // NPC positions [x, z, yaw]
}
export type SpikeEvent =
  | { kind: "touch"; touch: StrokeKind; who: number }
  | { kind: "net"; hard: number }
  | { kind: "fault"; team: Team } // first bad serve
  | { kind: "point"; team: Team; why: Why }
  | { kind: "win"; team: Team; score: readonly [number, number] };
/** Who goes for the ball, and where they meet it. smash: back onto the net, otherwise up for their partner. */
interface Plan extends Spot { who: number; at: number; smash: boolean; strain: number } // strain 0..1: how hard they had to run

const other = (t: Team): Team => (t ? 0 : 1);
const at = (b: Readonly<SpikeBall>, t: number): Spot => ({ x: b.x + b.vx * t, z: b.z + b.vz * t, h: b.h + b.vh * t - 0.5 * S.gravity * t * t });

/** Seconds until a ball at height h rising at vh comes down to height to. null if it never gets that high. */
export function fallTime(h: number, vh: number, to: number): number | null {
  const d = vh * vh + 2 * S.gravity * (h - to);
  return d < 0 ? null : (vh + Math.sqrt(d)) / S.gravity;
}
/** The ball from b, there in t seconds. */
export const reachIn = (b: Readonly<Spot>, to: Readonly<Spot>, t: number): SpikeBall =>
  ({ x: b.x, z: b.z, h: b.h, vx: (to.x - b.x) / t, vz: (to.z - b.z) / t, vh: (to.h - b.h + 0.5 * S.gravity * t * t) / t });
/** The ball from b lobbed onto a spot, peaking at apex. */
export function lob(b: Readonly<Spot>, to: Readonly<Spot>, apex: number): SpikeBall {
  const vh = Math.sqrt(2 * S.gravity * (Math.max(apex, b.h + 0.15, to.h + 0.15) - b.h));
  return reachIn(b, to, fallTime(b.h, vh, to.h)!);
}
/** How hard a ball met at this height can be hit, 0..1. */
export const powerAt = (h: number): number => clamp((h - S.smash.low) / (S.smash.high - S.smash.low), 0, 1);

export class SpikeballSim {
  readonly players: SpikePlayer[]; // 0 and 1 against 2 and 3
  readonly ball: SpikeBall = { x: 0, z: 0, h: 1, vx: 0, vz: 0, vh: 0 };
  readonly score: [number, number] = [0, 0];
  phase: Phase = "serve";
  time = 0;
  server = 0;
  /** Net hits in this rally. */
  rally = 0;
  private spot = [0, 1, 2, 3]; // which quarter around the net each player starts from: partners side by side, the server faces who receives
  private turned = 0; // the quarters start at this angle
  private nextUp: [number, number] = [1, 2]; // who serves when the team next wins it
  private t = 0; // seconds in this phase
  private turn: Team = 0; // whose touches these are
  private touches = 0;
  private last = -1;
  private onNet = false; // it came off the net and nobody has touched it since
  private serving = false; // the serve has not reached the net yet
  private only = -1; // the only one who may take the serve
  private faults = 0;
  private plan: Plan | null = null;
  private readyAt = 0;
  private struck: { exit: { x: number; z: number } | null; power: number } | null = null; // the hit on its way down to the net
  private swing: { left: number; yaw: number; now: boolean } | null = null;
  private swings = new Map<number, { left: number; yaw: number; now: boolean }>(); // non-host remote human swings
  private bookeds = new Map<number, { yaw: number; smash: boolean }>();
  private aimed: { power: number; yaw: number } | null = null; // the serve being tossed up
  /** When true, ball/score/AI transitions are driven by snapshots from the match host. */
  remoteDriven = false;
  /** Local seat index when playing in a multiplayer match (-1 uses first human). */
  localSeat = -1;
  private from: Spot = { x: 0, z: 0, h: 0 };
  private pickAt = -1;
  private over = false;
  private events: SpikeEvent[] = [];

  constructor(private rnd: () => number) {
    this.players = [0, 1, 2, 3].map((i): SpikePlayer => ({ team: i < 2 ? 0 : 1, ...this.post(i), jump: 0, speed: 0, yaw: 0, human: false, stroke: null }));
    for (const p of this.players) p.yaw = Math.atan2(-p.x, -p.z);
    this.startServe();
  }

  /** Events since the last call. */
  drain(): SpikeEvent[] { const e = this.events; this.events = []; return e; }

  get human(): number { return this.localSeat >= 0 ? this.localSeat : this.players.findIndex((p) => p.human); }
  get receiver(): number { return this.spot.indexOf((this.spot[this.server]! + 2) % 4); }
  /** The human serves next and holds the ball. */
  get humanServes(): boolean { return this.phase === "serve" && !!this.players[this.server]!.human; }
  /** The ball is the human's to play. */
  get yours(): boolean { return this.phase === "rally" && !!this.plan && this.players[this.plan.who]!.human; }
  /** Which of the human's team's touches the next would be, 1 to 3, or 0 when the ball is not on their side. */
  get touchNo(): number { const p = this.players[this.human]; return p && this.live && p.team === this.turn ? this.touches + 1 : 0; }
  get secondServe(): boolean { return this.faults > 0; }
  /** Where whoever is after the ball meets it. */
  get meeting(): Spot | null { return this.phase === "rally" ? this.plan : null; }
  /** Touchable: not on its way down to the net. */
  private get live(): boolean { return this.phase === "rally" && !this.struck; }

  /** Where the ball in the air comes down. */
  landing(): { x: number; z: number; t: number } | null {
    if (!this.live) return null;
    const t = fallTime(this.ball.h, this.ball.vh, S.ballR);
    return t === null ? null : { ...at(this.ball, t), t };
  }

  /** Where player i stands for a serve. */
  post(i: number): { x: number; z: number } { const a = this.turned + this.spot[i]! * QUARTER; return { x: Math.sin(a) * S.postR, z: Math.cos(a) * S.postR }; }

  /** A person takes the place of the closest player. The match starts over, with their serve. */
  join(x: number, z: number, seat?: number): number {
    const d = (p: SpikePlayer): number => Math.hypot(p.x - x, p.z - z), i = seat ?? this.players.reduce((best, p, k) => (d(p) < d(this.players[best]!) ? k : best), 0), p = this.players[i]!;
    Object.assign(p, { human: true, x, z, jump: 0, stroke: null });
    this.localSeat = seat ?? -1;
    this.score[0] = this.score[1] = 0;
    this.over = false; this.faults = 0;
    this.server = i;
    this.nextUp = p.team ? [0, i ^ 1] : [i ^ 1, 2];
    this.startServe();
    return i;
  }

  leave(): void {
    const p = this.players[this.human];
    this.swing = null;
    this.swings.clear(); this.bookeds.clear();
    this.localSeat = -1; this.remoteDriven = false;
    if (p) Object.assign(p, { human: false, stroke: null, jump: 0 });
    if (this.phase === "rally") this.replan();
  }

  /** Where player `i` really is (for host tracking remote humans). */
  setPlayerPose(i: number, x: number, z: number, jump: number, yaw: number): void { const p = this.players[i]; if (p) Object.assign(p, { x, z, yaw, jump: Math.max(0, jump) }); }
  setSeatHuman(i: number, human: boolean): void { const p = this.players[i]; if (p) p.human = human; if (!human) { this.swings.delete(i); this.bookeds.delete(i); } }
  /** Host executes a remote human's serve. */
  remoteServe(i: number, power: number, yaw: number): void { if (this.phase === "serve" && this.server === i) this.toss(power, yaw); }
  /** Host executes a remote human's swing. */
  remoteHit(i: number, yaw: number, now = false): void { if (this.phase === "rally") this.swings.set(i, { left: S.human.swingSec, yaw, now }); }

  snapshot(): SpikeSnap {
    const b = this.ball;
    return {
      b: [b.x, b.z, b.h, b.vx, b.vz, b.vh],
      ph: this.phase, sc: [this.score[0], this.score[1]], srv: this.server, turn: this.turn, tc: this.touches, flt: this.faults, rally: this.rally, last: this.last, only: this.only, onNet: this.onNet, trn: this.turned,
      plan: this.plan ? { who: this.plan.who, x: this.plan.x, z: this.plan.z, h: this.plan.h, at: this.plan.at - this.time, smash: this.plan.smash } : null,
      pos: this.players.map((p) => [p.x, p.z, p.yaw]),
    };
  }

  applySnapshot(s: SpikeSnap): void {
    const [x, z, h, vx, vz, vh] = s.b;
    Object.assign(this.ball, { x, z, h, vx, vz, vh });
    this.phase = s.ph; this.score[0] = s.sc[0]; this.score[1] = s.sc[1];
    this.server = s.srv; this.turn = s.turn; this.touches = s.tc; this.faults = s.flt;
    this.rally = s.rally; this.last = s.last; this.only = s.only; this.onNet = s.onNet; this.turned = s.trn;
    this.plan = s.plan ? { who: s.plan.who, x: s.plan.x, z: s.plan.z, h: s.plan.h, at: this.time + s.plan.at, smash: s.plan.smash, strain: 0 } : null;
    s.pos.forEach(([px, pz, pyaw], i) => {
      const p = this.players[i];
      if (p && !p.human) Object.assign(p, { x: px, z: pz, yaw: pyaw });
    });
  }

  /** Where the human really is. */
  setHuman(x: number, z: number, jump: number, yaw: number): void { const p = this.players[this.human]; if (p) Object.assign(p, { x, z, yaw, jump: Math.max(0, jump) }); }

  /** The human swings at the next ball within reach. yaw: the way it should leave the net. now: smash it whatever touch it is. */
  hit(yaw: number, now = false): void { this.swing = { left: S.human.swingSec, yaw, now }; }

  /** The human tosses it up and serves. power 0..1 is how far. */
  serve(power: number, yaw: number): void { if (this.humanServes) this.toss(power, yaw); }

  /** How fast the human should step so the ball is within arm's reach when the hand gets there. null when there is nothing to step to. */
  get lunge(): { vx: number; vz: number } | null {
    const p = this.players[this.human], s = p?.stroke, left = s ? s.at - this.time : 0;
    if (!p || !s || left <= 0 || (s.kind !== "pass" && s.kind !== "smash")) return null;
    const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz), far = d - S.human.arm;
    if (far <= 0) return null;
    const v = Math.min(S.human.lunge, far / left);
    return { vx: (dx / d) * v, vz: (dz / d) * v };
  }

  step(dt: number): void { for (let left = Math.min(dt, 0.25); left > 1e-6;) { const h = Math.min(left, 1 / 60); this.tick(h); left -= h; } }

  private tick(dt: number): void {
    this.time += dt; this.t += dt;
    for (const p of this.players) if (p.stroke && this.time - p.stroke.at > S.strokeSec) p.stroke = null;
    if (this.remoteDriven) {
      if (this.phase === "rally" || this.phase === "toss") { this.advance(dt); if (this.ball.h < S.ballR) { this.ball.h = S.ballR; this.ball.vh = 0; } }
      else if (this.phase === "serve") this.carry();
      return;
    }
    if (this.swing && (this.swing.left -= dt) <= 0) this.whiff();
    for (const [ri, sw] of this.swings) if ((sw.left -= dt) <= 0) this.swings.delete(ri);
    if (this.phase === "serve") this.tickServe();
    else if (this.phase === "toss") this.tickToss(dt);
    else if (this.phase === "back") this.tickBack();
    else {
      this.fly(dt);
      if (this.phase === "rally") { this.tryHuman(); this.tryRemoteHumans(); this.tryPlan(); } else this.tickDead();
    }
    this.players.forEach((p, i) => { if (!p.human) this.move(p, i, dt); });
  }

  private tryRemoteHumans(): void {
    for (let i = 0; i < this.players.length; i++) {
      if (i === this.human || !this.players[i]!.human) continue;
      const p = this.players[i]!, s = p.stroke;
      const bk = this.bookeds.get(i);
      if (s && bk && s.at <= this.time - 1e-9) {
        this.bookeds.delete(i);
        if (!this.mayTouch(i)) continue;
        Object.assign(this.ball, { x: s.x, z: s.z, h: s.h });
        if (bk.smash) this.smash(i, bk.yaw, this.rnd() * S.miss.far > S.smash.farM + S.miss.far - Math.hypot(s.x, s.z));
        else this.pass(i, false);
        continue;
      }
      const sw = this.swings.get(i), q = sw && this.reachableFor(i);
      if (!sw || !q) continue;
      const far = Math.hypot(q.x, q.z), smash = sw.now || this.touches >= 2 || (this.touches === 1 && far < S.smash.farM), r = Math.hypot(q.x, q.z, q.h - TOP) || 1;
      this.swings.delete(i);
      this.bookeds.set(i, { yaw: sw.yaw, smash });
      p.stroke = { kind: smash ? "smash" : "pass", at: q.at, x: q.x, z: q.z, h: q.h, ...(smash ? { nx: -q.x / r, nz: -q.z / r, nh: (TOP - q.h) / r } : { nx: 0, nz: 0, nh: 1 }) };
    }
  }

  // ---- serving ----

  private startServe(): void {
    this.phase = "serve"; this.t = 0; this.rally = 0; this.plan = this.struck = this.swing = this.aimed = null; this.pickAt = -1; this.last = this.only = -1;
    this.turn = this.players[this.server]!.team; this.touches = 0; this.onNet = false;
    this.alignPosts();
    this.carry();
  }

  /** The quarters turn so that the human is standing on theirs. */
  private alignPosts(): void { const i = this.human, p = this.players[i]; if (p && Math.hypot(p.x, p.z) > 0.3) this.turned = Math.atan2(p.x, p.z) - this.spot[i]! * QUARTER; }

  /** A spot in front of player i: right, ahead and up from the feet. */
  private before(i: number, [right, ahead, up]: readonly [number, number, number], yaw = this.players[i]!.yaw): Spot {
    const p = this.players[i]!, s = Math.sin(yaw), c = Math.cos(yaw);
    return { x: p.x + c * right + s * ahead, z: p.z - s * right + c * ahead, h: up + p.jump };
  }

  /** Where the serve is hit: in front of the server once they face the net. */
  private get meet(): Spot { const p = this.players[this.server]!; return this.before(this.server, S.serve.meet, Math.atan2(-p.x, -p.z)); }

  /** The ball sits in the server's hand. */
  private carry(): void { Object.assign(this.ball, this.before(this.server, S.serve.hold), { vx: 0, vz: 0, vh: 0 }); }

  private tickServe(): void {
    const p = this.players[this.server]!;
    this.carry();
    if (p.human) {
      this.alignPosts();
      if (this.t > S.serve.waitSec) this.toss(0.5, Math.atan2(-p.x, -p.z)); // no stalling
      return;
    }
    const to = this.post(this.server), net = Math.atan2(-p.x, -p.z);
    if (this.t < S.serve.npcSec || Math.hypot(p.x - to.x, p.z - to.z) > 0.15 || Math.abs(wrap(net - p.yaw)) > 0.15) return;
    const zone = this.serveZone(net), r = this.rnd(), yaw = net + (this.rnd() - 0.5) * S.serve.spread;
    this.toss(!zone || r < S.serve.error ? 1 : lerp(zone.from, zone.to, 0.25 + 0.5 * this.rnd()), yaw);
  }

  /** Where a serve of this power comes down onto the height of the net. Facing off the net by an angle sends it off by the same angle. */
  private served(power: number, yaw: number, b: Readonly<Spot>): Spot {
    const p = this.players[this.server]!, a = Math.atan2(-b.x, -b.z) + wrap(yaw - Math.atan2(-p.x, -p.z)), d = lerp(S.serve.short, S.serve.long, clamp(power, 0, 1));
    return { x: b.x + Math.sin(a) * d, z: b.z + Math.cos(a) * d, h: TOP };
  }

  /** The powers that put the serve on the net, for the meter. null when none do, facing this way. */
  serveZone(yaw: number): { from: number; to: number } | null {
    const b = this.meet;
    let from = -1, to = -1;
    for (let i = 0; i <= S.serve.zoneSteps; i++) {
      const k = i / S.serve.zoneSteps, q = this.served(k, yaw, b);
      if (Math.hypot(q.x, q.z) > S.netR - S.rimW) continue;
      if (from < 0) from = k;
      to = k;
    }
    return from < 0 ? null : { from, to };
  }

  private toss(power: number, yaw: number): void {
    const p = this.players[this.server]!, meet = this.meet, to = this.served(power, yaw, meet), d = Math.hypot(to.x - meet.x, to.z - meet.z, to.h - meet.h);
    this.phase = "toss"; this.t = 0; this.aimed = { power, yaw };
    Object.assign(this.ball, reachIn(this.ball, meet, S.serve.tossSec));
    p.stroke = { kind: "serve", at: this.time + S.serve.tossSec, ...meet, nx: (to.x - meet.x) / d, nz: (to.z - meet.z) / d, nh: (to.h - meet.h) / d };
  }

  private tickToss(dt: number): void {
    const q = this.players[this.server]!.stroke, a = this.aimed;
    this.advance(dt);
    if (!q || !a) return this.startServe();
    if (this.time < q.at) return;
    Object.assign(this.ball, { x: q.x, z: q.z, h: q.h });
    const to = this.served(a.power, a.yaw, q);
    Object.assign(this.ball, reachIn(q, to, Math.hypot(to.x - q.x, to.z - q.z, to.h - q.h) / S.serve.speed));
    this.phase = "rally"; this.t = 0; this.serving = true;
    this.only = this.receiver;
    this.struck = { exit: null, power: S.serve.power };
    this.events.push({ kind: "touch", touch: "serve", who: this.server });
  }

  // ---- the ball ----

  private advance(dt: number): void { const b = this.ball; Object.assign(b, at(b, dt)); b.vh -= S.gravity * dt; }

  private fly(dt: number): void {
    const b = this.ball, was = b.h;
    this.advance(dt);
    if (was > TOP && b.h <= TOP && this.phase === "rally") {
      const k = (was - TOP) / (was - b.h), x = b.x - b.vx * dt * (1 - k), z = b.z - b.vz * dt * (1 - k), r = Math.hypot(x, z);
      if (r < S.netR - S.rimW) return this.bounce(x, z);
      if (r < S.netR + S.ballR * 0.7) { // off the rim, any old way
        const a = Math.atan2(x, z) + (this.rnd() - 0.5) * 1.6;
        Object.assign(b, { x, z, h: TOP, vx: Math.sin(a) * 2.4, vz: Math.cos(a) * 2.4, vh: 2.2 });
        return this.lost(this.onNet ? other(this.turn) : this.turn, "rim");
      }
    }
    if (b.h > S.ballR) return;
    b.h = S.ballR;
    if (this.phase === "rally") { if (this.onNet) this.lost(this.turn, "down"); else this.lost(this.turn, "short"); }
    b.vh = Math.abs(b.vh) > 0.9 ? Math.abs(b.vh) * S.bounce : 0;
    b.vx *= S.roll; b.vz *= S.roll;
  }

  /** Onto the net and up again at the other pair. */
  private bounce(x: number, z: number): void {
    if (this.onNet) return this.lost(other(this.turn), "double");
    const b = this.ball, hit = this.struck, B = S.pop, power = hit?.power ?? 0, way = hit?.exit ?? { x: b.vx, z: b.vz }, n = Math.hypot(way.x, way.z) || 1, out = lerp(B.out[0], B.out[1], power);
    Object.assign(b, { x, z, h: TOP, vx: (way.x / n) * out, vz: (way.z / n) * out, vh: lerp(B.up[0], B.up[1], power) });
    this.turn = other(this.turn); this.touches = 0; this.last = -1; this.onNet = true; this.struck = null; this.serving = false; this.faults = 0; this.rally++;
    this.events.push({ kind: "net", hard: power });
    this.replan();
  }

  /** The point is over, lost by this team, unless it was only a first bad serve. */
  private lost(team: Team, why: Why): void {
    const bad = this.serving, win = other(team);
    this.phase = "dead"; this.t = 0; this.plan = this.struck = this.swing = this.booked = null; this.serving = false; this.pickAt = -1;
    for (const p of this.players) if (p.stroke && p.stroke.at > this.time) p.stroke = null;
    if (bad && this.faults++ === 0) { this.events.push({ kind: "fault", team }); return; }
    this.faults = 0;
    this.score[win]++;
    this.events.push({ kind: "point", team: win, why: bad ? "faults" : why });
    if (this.players[this.server]!.team === win) { const a = this.server, m = a ^ 1; [this.spot[a], this.spot[m]] = [this.spot[m]!, this.spot[a]!]; } // same server, to the other receiver
    else { this.server = this.nextUp[win]; this.nextUp[win] = this.server ^ 1; }
    if (this.score[win] >= S.points && this.score[win] - this.score[team] >= 2) { this.over = true; this.events.push({ kind: "win", team: win, score: [this.score[0], this.score[1]] }); }
  }

  /** Whoever is closest to a dead ball, to send it back. */
  private get fetcher(): number {
    let who = 0, best = Infinity;
    this.players.forEach((p, i) => { const d = Math.hypot(p.x - this.ball.x, p.z - this.ball.z) - (i === this.server ? 0.5 : 0); if (!p.human && d < best) { best = d; who = i; } });
    return who;
  }

  private tickDead(): void {
    if (this.pickAt < 0) {
      const i = this.fetcher, p = this.players[i]!, b = this.ball;
      if (this.t < (this.over ? S.winSec : S.deadSec) || (Math.hypot(p.x - b.x, p.z - b.z) > S.pickM && this.t < S.fetchSec)) return;
      this.pickAt = this.time + S.pickSec;
      b.vx = b.vz = 0;
      const to = this.players[this.server]!, r = Math.hypot(to.x - b.x, to.z - b.z, 1);
      p.stroke = { kind: "pick", at: this.pickAt, x: b.x, z: b.z, h: S.ballR, nx: (to.x - b.x) / r, nz: (to.z - b.z) / r, nh: 1 / r }; // swung up toward whoever serves
    } else if (this.time >= this.pickAt) {
      this.phase = "back"; this.t = 0; this.pickAt = -1;
      this.from = { x: this.ball.x, z: this.ball.z, h: this.ball.h };
      if (this.over) { this.score[0] = this.score[1] = 0; this.over = false; }
    }
  }

  /** Tossed over to whoever serves next. */
  private tickBack(): void {
    const to = this.before(this.server, S.serve.hold), d = Math.hypot(to.x - this.from.x, to.z - this.from.z), k = this.t / clamp(d / S.backSpeed, S.backSec[0], S.backSec[1]);
    if (k >= 1) return this.startServe();
    Object.assign(this.ball, { x: lerp(this.from.x, to.x, k), z: lerp(this.from.z, to.z, k), h: lerp(this.from.h, to.h, k) + Math.sin(Math.PI * k) * Math.min(1, d * 0.25), vx: 0, vz: 0, vh: 0 });
  }

  // ---- who plays it ----

  private mayTouch(i: number): boolean { return this.live && this.players[i]!.team === this.turn && i !== this.last && this.touches < 3 && (this.only < 0 || i === this.only); }

  /** Everyone reads the ball again. */
  private replan(): void {
    this.readyAt = this.time + lerp(S.react[0], S.react[1], this.rnd());
    this.plan = this.nextPlan();
    this.players.forEach((p) => { if (p.stroke && p.stroke.at > this.time) p.stroke = null; });
    const q = this.plan, p = q && this.players[q.who]!;
    if (!q || !p || p.human) return;
    const r = Math.hypot(q.x, q.z, q.h - TOP) || 1;
    p.stroke = { kind: q.smash ? "smash" : "pass", at: q.at, x: q.x, z: q.z, h: q.h, ...(q.smash ? { nx: -q.x / r, nz: -q.z / r, nh: (TOP - q.h) / r } : { nx: 0, nz: 0, nh: 1 }) };
  }

  /** The best meeting of a player and the ball: soon enough to get there, at a good height, by whoever is closest. */
  private nextPlan(): Plan | null {
    if (!this.live || this.touches >= 3) return null;
    const n = this.touches + 1, end = fallTime(this.ball.h, this.ball.vh, S.meet.low);
    if (end === null) return null;
    let best: Plan | null = null, cost = Infinity;
    for (let i = 0; i < 4; i++) {
      if (!this.mayTouch(i)) continue;
      const p = this.players[i]!, run = p.human ? S.human.run : S.run;
      for (let t = S.meet.soonest; t <= end; t += 0.03) {
        const q = at(this.ball, t), r = Math.hypot(q.x, q.z);
        if (q.h > S.meet.high || r < S.meet.clear) continue;
        const stand = this.standFor(q), need = Math.max(0, Math.hypot(stand.x - p.x, stand.z - p.z) - 0.2) / run, have = t - (this.readyAt - this.time), strain = need / Math.max(0.05, have);
        if (strain > 1 && !(p.human && strain < S.human.stretch)) continue;
        const smash = n === 3 || (n === 2 && this.goes(i, r)), c = Math.abs(q.h - (n > 1 ? S.meet.smash : S.meet.pass)) + strain * 0.8 + t * 0.35 - (p.human ? S.human.bias : 0);
        if (c < cost) { cost = c; best = { who: i, x: q.x, z: q.z, h: q.h, at: this.time + t, smash, strain }; }
      }
    }
    return best;
  }

  /** On the second touch: straight onto the net, or up for a partner. A person usually gets the smash. */
  private goes(i: number, r: number): boolean {
    const mate = this.players[i ^ 1]!;
    return r < S.smash.farM && (this.coin(i) < (mate.human ? S.smash.steal : S.smash.second));
  }
  /** One throw of the dice per touch, so a plan does not change its mind while it is being made. */
  private coin(i: number): number { return Math.abs(Math.sin((this.rally * 7 + this.touches * 3 + i + this.score[0] * 5 + this.score[1] * 11 + 1) * 12.9898) * 43758.5453) % 1; }

  /** Where to stand to meet a ball with the right hand, facing the net from behind it. */
  private standFor(q: { x: number; z: number }): { x: number; z: number } {
    const r = Math.hypot(q.x, q.z) || 1, fx = -q.x / r, fz = -q.z / r;
    return { x: q.x - fx * S.stand.back - fz * S.stand.side, z: q.z - fz * S.stand.back + fx * S.stand.side };
  }

  private tryPlan(): void {
    const q = this.plan;
    if (!q || this.time < q.at || this.players[q.who]!.human) return;
    const p = this.players[q.who]!, to = this.standFor(q);
    this.plan = null;
    if (!this.mayTouch(q.who) || Math.hypot(p.x - to.x, p.z - to.z) > S.npcReach) { p.stroke = null; return; } // too late
    Object.assign(this.ball, { x: q.x, z: q.z, h: q.h });
    if (q.smash) return this.smash(q.who, this.openWay(q.who), this.rnd() < S.miss.smash);
    this.pass(q.who, this.rnd() < lerp(S.miss.easy, S.miss.hard, q.strain ** 2));
  }

  /** The human's swing: as soon as the ball will be within reach the hit is booked a moment ahead, so the hand gets there with the ball. */
  private tryHuman(): void {
    const i = this.human, p = this.players[i];
    if (!p) return;
    const s = p.stroke;
    if (s && s.at > this.time - 1e-9) return;
    if (s && this.booked) {
      const { yaw, smash } = this.booked;
      this.booked = null;
      if (!this.mayTouch(i)) return;
      Object.assign(this.ball, { x: s.x, z: s.z, h: s.h });
      return smash ? this.smash(i, yaw, this.rnd() * S.miss.far > S.smash.farM + S.miss.far - Math.hypot(s.x, s.z)) : this.pass(i, false);
    }
    const w = this.swing, q = w && this.reachable();
    if (!w || !q) return;
    const far = Math.hypot(q.x, q.z), smash = w.now || this.touches >= 2 || (this.touches === 1 && far < S.smash.farM), r = Math.hypot(q.x, q.z, q.h - TOP) || 1;
    this.swing = null;
    this.booked = { yaw: w.yaw, smash };
    p.stroke = { kind: smash ? "smash" : "pass", at: q.at, x: q.x, z: q.z, h: q.h, ...(smash ? { nx: -q.x / r, nz: -q.z / r, nh: (TOP - q.h) / r } : { nx: 0, nz: 0, nh: 1 }) };
  }
  /** Nothing came within reach: the arm swings at the air. */
  private whiff(): void {
    const i = this.human;
    this.swing = null;
    if (i >= 0 && this.phase === "rally") this.players[i]!.stroke = { kind: "pass", at: this.time + S.human.windSec, ...this.before(i, S.serve.meet), nx: 0, nz: 0, nh: 1 };
  }
  private booked: { yaw: number; smash: boolean } | null = null;

  /** The first meeting player `i`'s hand can make from here. */
  private reachableFor(i: number): (Spot & { at: number }) | null {
    const p = this.players[i], H = S.human;
    if (!p || !this.mayTouch(i)) return null;
    for (let t = H.windSec; t <= H.windSec + H.lookSec; t += 1 / 60) {
      const q = at(this.ball, t);
      if (q.h >= H.low && q.h <= H.high + p.jump && Math.hypot(q.x - p.x, q.z - p.z) <= H.arm + H.lunge * t) return { ...q, at: this.time + t };
    }
    return null;
  }
  private reachable(): (Spot & { at: number }) | null { return this.reachableFor(this.human); }
  /** A click now would connect. */
  get inReach(): boolean { return this.reachable() !== null; }

  // ---- hits ----

  private touched(i: number, touch: StrokeKind): void {
    this.touches++; this.last = i; this.only = -1; this.onNet = false; this.swing = this.booked = null;
    this.events.push({ kind: "touch", touch, who: i });
    this.replan();
  }

  /** Up beside the net for the partner. wild: off the hand and away. */
  private pass(i: number, wild: boolean): void {
    const m = this.players[i ^ 1]!, b = this.ball, r = Math.hypot(m.x, m.z) || 1, a = wild ? this.rnd() * Math.PI * 2 : Math.atan2(m.x / r + b.x * 0.3, m.z / r + b.z * 0.3), d = wild ? S.miss.wildM * (0.6 + 0.6 * this.rnd()) : S.pass.netM;
    Object.assign(b, lob(b, { x: Math.sin(a) * d, z: Math.cos(a) * d, h: wild ? S.ballR : S.meet.smash }, wild ? S.pass.wild : m.human ? S.pass.human : S.pass.apex));
    this.touched(i, "pass");
  }

  /** Down onto the net and away along yaw, as near as a hit from here can go. */
  private smash(i: number, yaw: number, bad: boolean): void {
    const b = this.ball, power = powerAt(b.h) * (this.players[i]!.human ? S.smash.human : S.smash.npc), through = Math.atan2(-b.x, -b.z), a = through + clamp(wrap(yaw - through), -S.smash.cut, S.smash.cut);
    const exit = { x: Math.sin(a), z: Math.cos(a) }, off = bad ? S.netR + 0.01 : S.smash.offM, to = { x: exit.x * off, z: exit.z * off, h: TOP };
    Object.assign(b, b.h < S.smash.low ? lob(b, to, b.h + S.smash.lob) : reachIn(b, to, Math.hypot(to.x - b.x, to.z - b.z, to.h - b.h) / lerp(S.smash.speed[0], S.smash.speed[1], power)));
    this.struck = { exit, power };
    this.touched(i, "smash");
  }

  /** The way out of a few random ones that is furthest from the other pair. */
  private openWay(i: number): number {
    const b = this.ball, through = Math.atan2(-b.x, -b.z), them = this.players.filter((p) => p.team !== this.players[i]!.team).map((p) => Math.atan2(p.x, p.z));
    let yaw = through, best = -1;
    for (let k = 0; k < S.smash.looks; k++) {
      const a = through + (this.rnd() * 2 - 1) * S.smash.cut, open = Math.min(...them.map((t) => Math.abs(wrap(t - a))));
      if (open > best) { best = open; yaw = a; }
    }
    return yaw;
  }

  // ---- feet ----

  /** Where player i wants to be, and how fast. */
  private goal(p: SpikePlayer, i: number): { x: number; z: number; run: number } {
    const q = this.plan, b = this.ball, ring = (a: number, r: number, run: number) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r, run });
    if ((this.phase === "dead" && this.pickAt < 0 && i === this.fetcher && this.t > (this.over ? S.winSec : S.deadSec) * 0.5) || this.pickAt >= 0 && p.stroke?.kind === "pick") {
      const d = Math.hypot(p.x - b.x, p.z - b.z) || 1; // stop an arm short of it
      return { x: b.x + ((p.x - b.x) / d) * S.pickM * 0.8, z: b.z + ((p.z - b.z) / d) * S.pickM * 0.8, run: S.run * 0.7 };
    }
    if (this.phase !== "rally") return { ...this.post(i), run: S.walk };
    if (q?.who === i) {
      if (this.time < this.readyAt) return { x: p.x, z: p.z, run: 0 };
      const to = this.standFor(q), d = Math.hypot(to.x - p.x, to.z - p.z);
      return { ...to, run: Math.min(S.run * 1.1, d / Math.max(0.05, q.at - this.time - S.settleSec)) };
    }
    if (this.serving || this.only >= 0) return { ...this.post(i), run: S.walk };
    const mine = p.team === this.turn, a = Math.atan2(p.x, p.z), focus = q ?? b, there = Math.atan2(focus.x, focus.z);
    if (mine && !this.struck) { // our ball: be near the net beside whoever has it
      const side = Math.sign(wrap(a - there)) || 1;
      return ring(there + side * S.shape.beside, S.shape.nearM, S.run * 0.75);
    }
    const mate = this.players[i ^ 1]!, side = Math.sign(wrap(a - Math.atan2(mate.x, mate.z))) || 1; // theirs: opposite, one each side
    return ring(there + Math.PI + side * S.shape.apart, S.shape.backM, S.run * 0.85);
  }

  private move(p: SpikePlayer, i: number, dt: number): void {
    const to = this.goal(p, i), dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz), step = d > 0.03 ? Math.min(d, to.run * dt * (p.stroke && p.stroke.kind !== "pick" && this.time - p.stroke.at < S.followSec && this.time >= p.stroke.at ? 0.2 : 1)) : 0, busy = this.plan?.who === i, x0 = p.x, z0 = p.z;
    if (step > 0) { p.x += (dx / d) * step; p.z += (dz / d) * step; }
    if (!busy) for (const o of this.players) { // give each other room
      const ex = p.x - o.x, ez = p.z - o.z, e = Math.hypot(ex, ez);
      if (o !== p && e < S.shape.room && e > 1e-3) { const k = Math.min(S.shape.room - e, 1.5 * dt) / e; p.x += ex * k; p.z += ez * k; }
    }
    const r = Math.hypot(p.x, p.z) || 1e-3;
    if (r < S.shape.clear) { // round the net, not through it
      const way = Math.sign(p.x * dz - p.z * dx) || 1, slide = step / r;
      const a = Math.atan2(p.x, p.z) - way * slide;
      p.x = Math.sin(a) * S.shape.clear; p.z = Math.cos(a) * S.shape.clear;
    }
    const v = dt > 0 ? Math.hypot(p.x - x0, p.z - z0) / dt : 0, s = p.stroke;
    p.speed += (v - p.speed) * (1 - Math.exp(-14 * dt));
    const set = s && s.at - this.time < S.faceSec, face = s?.kind === "pick" ? Math.atan2(s.x - p.x, s.z - p.z) : set ? Math.atan2(-(s.x), -(s.z)) : p.speed > 1.6 ? Math.atan2(dx, dz) : this.phase === "rally" || this.phase === "dead" ? Math.atan2(this.ball.x * 0.4 - p.x, this.ball.z * 0.4 - p.z) : Math.atan2(-p.x, -p.z);
    p.yaw += wrap(face - p.yaw) * (1 - Math.exp(-S.turn * dt));
  }
}

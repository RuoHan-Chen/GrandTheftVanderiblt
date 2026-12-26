// Frisbee catch on one lawn: a random number of people throw a disc round a circle on the grass, and E in the ring joins them. The throw, the arm and the panel are disc golf's
// (src/player/discControl.ts, src/player/discArm.ts), the flight src/sim/discPhysics.ts, who goes where src/sim/frisbeeCatch.ts. Local only: other players do not see it.
import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus, GameEvents } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { bearing } from "../modes/discGolf";
import type { V3 } from "../modes/snow";
import type { MatchHost, MatchState } from "../net/matches";
import { botName } from "../npc/botNames";
import { ease } from "../player/ballPose";
import { DiscControl, discWorld, type DiscGround } from "../player/discControl";
import type { DiscArm } from "../player/discArm";
import type { Held } from "../player/discPose";
import { FixedStep } from "../player/fixedStep";
import { SolidProbe } from "../player/solidProbe";
import type { Walker } from "../player/walker";
import type { Circle } from "../props/colliders";
import { FrisbeePal } from "../props/frisbeePal";
import { GolfDisc } from "../props/golfDisc";
import { deflect, stepDisc, throwDisc, type Disc, type DiscWorld } from "../sim/discPhysics";
import { comesDown, courseOf, meeting, nextOne, passing, places, ringOf, tossTo, type Meeting, type Passing, type Spot } from "../sim/frisbeeCatch";

const C = CONFIG.frisbeeCatch, K = CONFIG.discGolf, RING_R = CONFIG.sportSpots.frisbee.ring.radius, R = C.reach, D = C.dive;
/** The player's number. NPC pals count from 0. Remote real players use REMOTE_BASE + seat. */
const ME = -1, REMOTE_BASE = 100;

export interface FrisbeeHost extends DiscGround {
  allowed(): boolean; // on foot in the world, with nothing else going on
  talking(): boolean; // a conversation has E
  net?: MatchHost;
}

const flat = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

export class FrisbeeCatch implements System {
  playing = false;
  private readonly pals: FrisbeePal[] = [];
  private count = 0; // how many there are to be
  private holder: number | null = 0; // who has the disc
  private from = 0; // who threw it last
  private to = 0; // who it is for, or whom the holder throws to next
  private since = 0; // throws since the player last had one
  private wait = 0; // seconds until the holder throws
  private power = 0; // about how hard the holder throws
  private off = { x: 0, z: 0 }; // how far wide of them it goes
  private disc: Disc = throwDisc({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, 0, 0);
  private course: Passing[] = []; // where the disc in the air will go
  private airT = 0; // seconds since it was thrown
  private down = 0; // seconds since it touched the ground, 0 while it has not
  private chaser: number | null = null; // the friend who goes for it
  private meet: Meeting | null = null; // where they mean to catch it, and how
  private dropAt: V3 | null = null; // where one for the player comes down
  private pickT = 0; // seconds a hand has been going down for it
  private picker: number | null = null;
  private pickWay = 0; // the way they came to it, kept, or the spot to stand on would lead the player round and round it
  private streak = 0;
  private best = 0; // shortcut: of this visit only, put it in the save when there is a board for it
  private said = { title: "", tone: "" as "" | "good" | "bad", left: 0 };
  private prompted = false;
  private joined = false;
  private isHost = true;
  private mySeat = -1;
  private seats: (number | null)[] = [null, null, null, null, null, null];
  readonly ring: Spot;
  private readonly clock = new FixedStep(K.disc.hz, K.disc.maxSteps);
  private readonly shown: GolfDisc;
  private readonly world: DiscWorld;
  private readonly control: DiscControl;
  private readonly bodies: Circle[] = [];

  constructor(readonly mid: Spot, private scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private host: FrisbeeHost, private rnd: () => number = Math.random, readonly spotIndex = 0) {
    this.ring = ringOf(mid);
    this.shown = new GolfDisc(scene);
    this.world = discWorld(host, new SolidProbe(() => walker.solidMeshes, CONFIG.basketball.ball.solidPad));
    this.control = new DiscControl(input, walker, this.shown, {
      floorAt: host.floorAt, blocked: host.blocked, strength: C.strength,
      canThrow: () => this.holder === ME,
      mark: () => { const p = this.aimed; return p && { x: p.x, y: p.floor + R.best, z: p.z }; },
      meets: (_, p) => this.pals.some((q) => q.off(p) < R.closeM && p.y - q.floor < R.high) || this.remoteSpots().some((q) => flat(q, p) < R.closeM && p.y - q.floor < R.high),
      thrown: (from, dir) => { this.letFly(ME, from, dir, this.control.arm); },
    });
    events.on("modeStarted", ({ kind }) => { if (kind !== "frisbee") this.stop(); });
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.stop(); });
  }

  private get realCount(): number { return this.seats.filter((s) => s !== null).length; }
  private isRemote(who: number): boolean { return who >= REMOTE_BASE; }
  private remoteSpot(who: number): (Spot & { floor: number; name: string; yaw: number }) | null {
    const net = this.host.net, pid = this.seats[who - REMOTE_BASE];
    if (!net || pid == null) return null;
    const rp = net.poseOf(pid);
    return rp ? { x: rp.x, z: rp.z, floor: this.host.floorAt(rp.x, rp.z), name: net.nameOf(pid), yaw: rp.yaw } : null;
  }
  private remoteSpots(): { who: number; x: number; z: number; floor: number; name: string; yaw: number }[] {
    if (!this.joined || !this.host.net) return [];
    const out: { who: number; x: number; z: number; floor: number; name: string; yaw: number }[] = [];
    this.seats.forEach((pid, seat) => {
      if (pid === null || seat === this.mySeat) return;
      const rs = this.remoteSpot(REMOTE_BASE + seat);
      if (rs) out.push({ who: REMOTE_BASE + seat, ...rs });
    });
    return out;
  }
  private toWireWho(who: number | null): number | null { return who === null ? null : who === ME ? REMOTE_BASE + this.mySeat : who; }
  private fromWireWho(who: number | null): number | null {
    if (who === null) return null;
    return this.mySeat >= 0 && who === REMOTE_BASE + this.mySeat ? ME : who;
  }

  onMatchState(s: MatchState): void {
    const net = this.host.net;
    if (!net) return;
    const prevCount = this.realCount;
    this.seats = [...s.seats];
    if (!this.playing || !this.joined) return;
    const mySeat = s.seats.indexOf(net.id);
    if (mySeat < 0) return;
    const wasHost = this.isHost;
    this.mySeat = mySeat;
    this.isHost = s.host === net.id;
    if (this.isHost && (!wasHost || this.realCount > prevCount)) {
      this.host.net?.sendMatchEvent("frisbee", this.spotIndex, {
        k: "sync", h: this.toWireWho(this.holder), st: this.streak, p: { ...this.disc.p }, down: !!this.down,
      });
    }
  }

  onMatchEvent(id: number, ev: Record<string, unknown>): void {
    if (!this.playing || !this.joined || !this.seats.includes(id)) return;
    if (ev.k === "throw" && typeof ev.from === "number" && ev.p && ev.d && typeof ev.pw === "number" && typeof ev.tl === "number" && typeof ev.hn === "number") {
      const from = this.fromWireWho(ev.from) ?? 0;
      const to = typeof ev.to === "number" ? this.fromWireWho(ev.to) : null;
      const p = ev.p as V3, d = ev.d as V3;
      if (to !== null) this.to = to;
      this.replayThrow(from, p, d, ev.pw, ev.tl, ev.hn);
    } else if (ev.k === "hold" && typeof ev.who === "number") {
      const who = this.fromWireWho(ev.who);
      if (who === null) return;
      if (typeof ev.st === "number") this.streak = ev.st;
      if (who >= 0 && who < this.pals.length) this.pals[who]!.arm.take({ at: { ...this.disc.p }, hand: this.pals[who]!.yaw + K.pose.hold.hand, up: { ...this.disc.n } });
      this.has(who);
      if (who !== ME) this.say(`${this.name(who)} caught it`, "good");
    } else if (ev.k === "drop" && ev.p) {
      this.disc.p = { ...(ev.p as V3) };
      this.landed(typeof ev.by === "string" ? ev.by : null);
    } else if (ev.k === "sync") {
      const h = typeof ev.h === "number" ? this.fromWireWho(ev.h) : null;
      if (typeof ev.st === "number") this.streak = ev.st;
      if (ev.p) this.disc.p = { ...(ev.p as V3) };
      if (h !== null) {
        if (h >= 0 && h < this.pals.length) this.pals[h]!.arm.take({ at: { ...this.disc.p }, hand: this.pals[h]!.yaw + K.pose.hold.hand, up: { ...this.disc.n } });
        this.has(h);
      } else {
        this.holder = null;
        this.down = ev.down === true ? 1 : 0;
      }
    }
  }

  onMatchFull(): void {
    if (!this.joined) return;
    this.stop();
    this.events.emit("toast", { title: "Circle full", body: "Six players are already playing frisbee here." });
  }

  /** The people are solid to walk into. Someone playing passes through them, as in the other sports. */
  peopleSource = (visit: (c: Circle) => void): void => {
    this.pals.forEach((p, i) => { const c = this.bodies[i] ??= { x: 0, z: 0, r: C.bodyR, y0: 0, h: 1.8 }; c.x = p.x; c.z = p.z; c.y0 = p.floor; visit(c); });
  };

  private get me(): Spot { return this.walker.pose; }
  private get feet(): number { return this.walker.avatarView.root.position.y; }
  private arm(who: number): DiscArm { return who === ME ? this.control.arm : this.pals[who]!.arm; }
  private name(who: number): string {
    if (who === ME) return "You";
    if (this.isRemote(who)) return this.remoteSpot(who)?.name ?? "Someone";
    return this.pals[who]?.name ?? "Someone";
  }
  private spot(who: number): Spot {
    if (who === ME) return this.me;
    if (this.isRemote(who)) return this.remoteSpot(who) ?? this.mid;
    return this.pals[who]!;
  }
  /** The friend (NPC or remote real player) nearest the middle of the view. */
  private get aimed(): (Spot & { floor: number; name: string; who?: number }) | null {
    const { x, z, yaw } = this.walker.pose, off = (p: Spot): number => { const a = Math.atan2(p.x - x, p.z - z) - yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
    const candidates: (Spot & { floor: number; name: string; who?: number })[] = [...this.pals.map((q, i) => ({ x: q.x, z: q.z, floor: q.floor, name: q.name, who: i })), ...this.remoteSpots()];
    const p = candidates.reduce<(Spot & { floor: number; name: string; who?: number }) | null>((a, b) => (a && off(a) < off(b) ? a : b), null);
    return p && off(p) < K.aimYaw ? p : null;
  }
  private nearest(to: Spot): number { return this.pals.reduce((a, p, i) => (p.off(to) < this.pals[a]!.off(to) ? i : a), 0); }

  update(dt: number): void {
    const w = this.walker, far = flat(w.pose, this.mid), free = this.host.allowed() && w.canPlayBall && !w.meteorAiming();
    if (!this.playing && (far > C.drawM * (this.count ? 1.2 : 1) || w.indoors)) { this.clear(); return; }
    if (!this.gather()) return;
    if (!this.playing) {
      const here = free && !w.emoteKind && w.motion.grounded && !this.host.talking() && flat(w.pose, this.ring) <= RING_R;
      const m = this.host.net?.matchOf("frisbee", this.spotIndex), count = m ? m.seats.filter((s) => s !== null).length : 0, full = count >= 6;
      this.prompt(here ? (full ? "Frisbee circle full (6/6)" : count > 0 ? `Join frisbee (${count}/6)` : "Play frisbee") : "");
      if (here && !full && this.input.pressed("KeyE")) this.start();
    } else {
      const off = far > C.leaveM;
      if (off) this.events.emit("toast", { title: "You left the frisbee", body: "They will tell people you went long." });
      if (off || !free || w.swingMode || this.input.pressed("KeyL")) this.stop();
    }
    if (dt <= 0) return;
    this.said.left -= dt;
    if (this.playing) {
      if (this.input.pressed("KeyE") && this.holder === null && this.down && (this.to === ME || this.from === ME)) this.back(ME); // nothing else gets E during a game
      this.control.keys(dt);
    }
    if (this.holder === null) this.loose(dt);
    this.pals.forEach((p, i) => this.friend(p, i, dt));
    if (this.playing) this.mine(dt);
    this.draw();
    if (this.playing) this.show();
  }

  /** Everyone is here. They turn up one a frame, out of sight of anyone. */
  private gather(): boolean {
    if (!this.count) { const [a, b] = C.people; this.count = a + Math.floor(this.rnd() * (b - a + 1)); }
    if (this.pals.length === this.count) return true;
    const home = places(this.mid, this.count)[this.pals.length]!;
    this.pals.push(new FrisbeePal(this.scene, botName(this.rnd, new Set(this.pals.map((p) => p.name)), false), home, this.mid, this.host, this.rnd));
    if (this.pals.length < this.count) return false;
    this.pals[0]!.arm.take(this.pals[0]!.arm.held, true);
    this.has(0);
    return true;
  }

  private clear(): void {
    if (!this.count) return;
    this.pals.splice(0).forEach((p) => p.dispose());
    this.count = 0;
    this.shown.hide();
    this.prompt("");
  }

  private prompt(text: string): void {
    if (!text && !this.prompted) return;
    this.prompted = !!text;
    this.events.emit("activityPrompt", { text });
  }

  private start(): void {
    this.events.emit("modeStarted", { kind: "frisbee" }); // first: whatever stops now gives the mouse back
    this.playing = true;
    this.joined = !!this.host.net?.matchesReady;
    this.isHost = true;
    this.mySeat = -1;
    this.seats = [null, null, null, null, null, null];
    if (this.joined) this.host.net?.joinMatch("frisbee", this.spotIndex);
    this.prompt("");
    this.control.start();
    this.streak = this.best = this.said.left = 0;
    this.since = C.waitThrows; // the next one is theirs
    if (this.holder !== null && !this.isRemote(this.holder) && this.arm(this.holder).state === "hold") this.to = ME;
    this.events.emit("toast", { title: `Frisbee with ${this.count} friends`, body: "Run to the ring on the grass and you catch it by yourself. Hold to build power, let go to throw to anyone. Push left or right while you hold to curve it." });
  }

  /** Out of the game. Whoever is nearest gets the disc, and they play on. */
  private stop(): void {
    if (!this.playing) return;
    if (this.joined) this.host.net?.leaveMatch("frisbee", this.spotIndex);
    this.joined = false; this.isHost = true; this.mySeat = -1; this.seats = [null, null, null, null, null, null];
    const arm = this.control.arm, had = this.holder === ME;
    this.playing = false;
    this.control.stop();
    this.dropAt = null;
    if (had) {
      const i = this.nearest(this.me);
      this.pals[i]!.arm.take(arm.held);
      this.has(i);
    } else if (this.holder === null) { if (this.to === ME) this.chase(this.nearest(this.disc.p)); }
    else if (this.to === ME) this.choose();
    this.events.emit("discView", { view: null });
  }

  // ---- who has it ----

  /** Someone has the disc now. A friend picks whom to throw to. */
  private has(who: number): void {
    this.holder = who;
    this.chaser = this.picker = this.meet = this.dropAt = null;
    this.down = 0;
    this.shown.endTrail();
    if (who === ME) this.since = 0; else this.choose();
  }

  private choose(): void {
    if (this.holder === null || this.isRemote(this.holder)) return;
    const [a, b] = C.holdSec, q = this.rnd() * Math.PI * 2;
    const remotes = this.remoteSpots();
    if (this.playing && remotes.length > 0 && this.rnd() < C.toMe) {
      const pick = [ME, ...remotes.map((r) => r.who)];
      this.to = pick[Math.floor(this.rnd() * pick.length)]!;
    } else {
      this.to = nextOne(this.holder, this.count, this.playing ? ME : null, this.since, this.rnd);
    }
    const r = this.rnd() * (this.to !== ME && !this.isRemote(this.to) && this.rnd() < C.toss.wideOdds ? C.toss.wide : C.toss.wild);
    this.wait = a + this.rnd() * (b - a);
    this.off = { x: Math.sin(q) * r, z: Math.cos(q) * r };
  }

  /** Where a throw to them should arrive: ahead of a player on the run, and a little wide. */
  private target(from: V3): V3 {
    const at = this.spot(this.to), v = this.to === ME ? this.control.vel : { x: 0, z: 0 }, run = Math.hypot(v.x, v.z), lead = run > 0.5 ? Math.min(C.toss.leadSec, C.toss.leadM / run) : 0;
    const p = { x: at.x + v.x * lead + this.off.x, z: at.z + v.z * lead + this.off.z }, far = flat(from, p);
    return { ...p, y: (far > 0 ? this.host.floorAt(p.x, p.z) : from.y) + R.best };
  }

  private replayThrow(who: number, p: V3, dir: V3, power: number, tilt: number, hand: number): void {
    this.disc = { ...throwDisc(p, dir, power, tilt), turn: hand };
    this.holder = null;
    this.from = who;
    this.airT = this.down = this.said.left = 0;
    this.clock.reset();
    this.shown.show(this.disc.p, this.disc.n, this.disc.turn, this.host.floorAt(p.x, p.z));
    this.shown.startTrail();
    this.tell("throw", Math.hypot(this.disc.v.x, this.disc.v.y, this.disc.v.z));
    this.since++;
    this.course = courseOf(this.disc, this.world);
    if (who !== ME && this.to === ME) { this.dropAt = comesDown(this.course, this.host.floorAt); this.chaser = this.meet = null; return; }
    if (this.isRemote(this.to)) { this.chaser = this.meet = null; this.dropAt = null; return; }
    let best = Infinity;
    this.pals.forEach((q, i) => {
      if (who !== ME && !this.isRemote(who) && i !== this.to) return;
      const m = meeting(this.course, q, this.host.floorAt);
      if (m && m.cost < best) { best = m.cost; this.chaser = this.to = i; this.meet = m; }
    });
    if (best === Infinity) this.chase(who === ME || this.isRemote(who) ? this.nearest(this.course.at(-1)!) : this.to);
  }

  private letFly(who: number, p: V3, dir: V3, arm: DiscArm): void {
    if (who === ME) { const target = this.aimed; if (target?.who !== undefined) this.to = target.who; }
    this.replayThrow(who, p, dir, arm.power, arm.lean, arm.held.hand);
    if (this.joined && this.realCount > 1 && (who === ME || this.isHost)) {
      this.host.net?.sendMatchEvent("frisbee", this.spotIndex, {
        k: "throw", from: this.toWireWho(who), p, d: dir, pw: arm.power, tl: arm.lean, hn: arm.held.hand, to: this.toWireWho(this.to),
      });
    }
  }

  /** A friend goes to where it lands, or lies. */
  private chase(who: number): void { this.chaser = who; this.meet = null; this.to = who; this.dropAt = null; }

  // ---- the disc on its own ----

  private loose(dt: number): void {
    const d = this.disc;
    this.airT += dt;
    if (this.down) this.down += dt;
    const ev = { touch: (what: "ground" | "wall", speed: number) => { this.tell(what, speed); if (what === "ground") this.landed(); else this.meet = null; } };
    for (let n = this.clock.advance(dt); n > 0; n--) stepDisc(d, this.world, this.clock.h, ev);
    if (this.playing && this.to === ME && this.chaser === null && this.down > C.pick.mineSec) this.chase(this.nearest(d.p));
    // Up a tree, down a drain or half way to Peabody: it comes back by itself, as in disc golf.
    if (this.down > C.pick.lostSec || this.airT > K.liveSec || flat(d.p, this.mid) > C.leaveM + 10) this.back(this.chaser ?? this.nearest(d.p));
  }

  /** The disc flies to someone's hand from wherever it is. */
  private back(who: number): void {
    const yaw = who === ME ? this.walker.pose.yaw : this.pals[who]!.yaw;
    this.arm(who).take({ at: { ...this.disc.p }, hand: yaw + K.pose.hold.hand, up: { ...this.disc.n } });
    this.has(who);
  }

  private landed(who: string | null = null): void {
    this.shown.endTrail();
    if (this.down) return;
    this.down = 1e-3;
    this.meet = null;
    this.course = [];
    this.streak = 0;
    this.dropAt = null;
    this.say(who ? `${who} dropped it` : this.to === ME ? "It got past you" : this.from === ME ? "Nobody got there" : `${this.name(this.to)} missed it`, "bad");
    if (this.to !== ME) this.chaser ??= this.nearest(this.disc.p);
  }

  private say(title: string, tone: "good" | "bad"): void { this.said = { title, tone, left: C.saySec }; }
  private tell(what: GameEvents["discGolf"]["what"], speed: number): void { if (this.playing) this.events.emit("discGolf", { what, speed, ...this.disc.p }); }

  // ---- hands ----

  /** A disc at p taken by the side nearest someone's right shoulder. */
  private grip(p: V3, who: Spot, yaw: number): Held {
    const n = this.disc.n, x = who.x + Math.cos(yaw) * 0.2 - p.x, z = who.z - Math.sin(yaw) * 0.2 - p.z;
    return { at: { ...p }, hand: Math.atan2(x, z), up: n.y < 0 ? { x: -n.x, y: -n.y, z: -n.z } : { ...n } };
  }

  /** The hand of whoever a flying disc comes by goes out to it and closes on it. True when they have it, or it went through their fingers. */
  private tryCatch(who: number, feet: number, yaw: number, dt: number): boolean {
    const d = this.disc, me = this.spot(who), hands = who === ME ? null : this.pals[who]!.hands, at = hands ?? me, near = hands ? D.catchM : R.m, arm = this.arm(who), c = passing(d.p, d.v, at, hands ? 0.1 : R.closeM), up = c.at.y - feet;
    if (this.down || (who === this.from && this.airT < C.pick.regrabSec) || c.off > near + 0.3 || (who !== ME && !hands && this.pals[who]!.down) || (hands && Math.abs(c.at.y - hands.y) > near + 0.2) || up < 0 || up > R.high + 0.3 || c.sec > R.sec || (c.sec === 0 && flat(d.p, at) > near)) return false;
    arm.reachFor(this.grip(c.at, me, yaw));
    if (c.sec > dt || flat(d.p, at) > near || up > R.high) return false;
    if (who !== ME && this.rnd() < C.fumble.odds) { // off the fingers
      const pace = Math.hypot(d.v.x, d.v.z) || 1;
      deflect(d, { x: -d.v.x / pace, y: 0, z: -d.v.z / pace, depth: 0 }, C.fumble.back);
      d.v.y = C.fumble.up;
      this.tell("wall", 2);
      this.landed(this.name(who));
      return true;
    }
    arm.grab(this.grip(d.p, me, yaw), d.turn, R.blendSec);
    this.streak++;
    this.best = Math.max(this.best, this.streak);
    this.say(who === ME ? "Caught it!" : `${this.name(who)} caught it`, "good");
    this.tell("catcher", pace3(d.v));
    this.has(who);
    if (this.joined && this.realCount > 1 && (who === ME || this.isHost)) {
      this.host.net?.sendMatchEvent("frisbee", this.spotIndex, { k: "hold", who: this.toWireWho(who), st: this.streak });
    }
    if (who !== ME && !this.isRemote(who)) this.pals[who]!.avatar.face.express("happy", 1, C.smileSec);
    return true;
  }

  /** The hand goes down for a disc on the grass within reach. True while it does. */
  private tryPick(who: number, feet: number, yaw: number, dt: number): boolean {
    const d = this.disc, at = this.spot(who), P = C.pick;
    if (!this.down || (who === this.from && this.airT < P.regrabSec) || flat(d.p, at) > (who === ME ? P.m : P.friendM) || pace3(d.v) > P.speed || Math.abs(d.p.y - feet) > 1 || d.p.y - this.host.floorAt(d.p.x, d.p.z) > 0.4) { if (this.picker === who) this.picker = null; return false; }
    if (this.picker === null) { this.picker = who; this.pickT = 0; this.pickWay = Math.atan2(d.p.x - at.x, d.p.z - at.z); }
    if (this.picker !== who) return false;
    if (who !== ME || Math.hypot(this.control.vel.x, this.control.vel.z) < CONFIG.basketball.pose.moveFrom) this.pickT += dt; // legs bend only once the feet are still
    const h = this.grip(d.p, at, yaw), x = Math.sin(h.hand) * P.tilt, z = Math.cos(h.hand) * P.tilt, n = Math.hypot(x, 1, z);
    h.at.y += P.lift; h.up = { x: -x / n, y: 1 / n, z: -z / n }; // by the near edge
    this.arm(who).reachFor(h);
    if (this.pickT < P.sec) return true;
    this.arm(who).grab(h, d.turn, P.blendSec);
    this.has(who);
    if (this.joined && this.realCount > 1 && (who === ME || this.isHost)) {
      this.host.net?.sendMatchEvent("frisbee", this.spotIndex, { k: "hold", who: this.toWireWho(who), st: this.streak });
    }
    return true;
  }

  /** Where to stand, coming along `way`, to pick up what lies there with the right hand. */
  private over(p: Spot, way: number): Spot {
    const { stopM: m, side: s } = C.pick, x = Math.sin(way), z = Math.cos(way);
    return { x: p.x - x * m - z * s, z: p.z - z * m + x * s };
  }

  // ---- the friends ----

  private friend(p: FrisbeePal, i: number, dt: number): void {
    const d = this.disc, arm = p.arm;
    arm.reachFor(null);
    if (this.holder === i && (!this.joined || this.isHost || this.realCount <= 1)) this.throwing(p, dt);
    else if (this.holder === null && this.chaser === i) {
      if (this.meet?.dive && !this.down) { // flat out for it, and headlong at the last moment
        const m = this.meet.at, left = m.t - this.airT;
        if (this.airT > C.reactSec) p.go(m, C.run, p.toward(m), dt); else p.face(p.toward(d.p));
        if (!p.down && left <= D.sec && p.off(m) > R.m * 0.8) p.dive(m, m.y - this.host.floorAt(m.x, m.z), Math.max(0.2, left));
      } else if (this.meet && !this.down) {
        const m = this.meet.at, before = this.course[Math.max(0, this.course.indexOf(m) - 1)]!, pace = flat(m, before) || 1, x = (m.x - before.x) / pace, z = (m.z - before.z) / pace;
        // A step back along its way and a little to the left of it, so it comes to the right hand.
        if (this.airT > C.reactSec) p.go({ x: m.x + x * R.ahead + z * R.side, z: m.z + z * R.ahead - x * R.side }, C.run, p.toward(d.p), dt); else p.face(p.toward(d.p));
        const left = m.t - this.airT, high = m.y - p.floor - R.hopFrom;
        if (high > 0) p.hop = high * (1 - ease(0.02, 0.3, Math.abs(left)));
      } else {
        const lands = this.down ? d.p : this.course.at(-1) ?? d.p, way = p.toward(lands);
        if (this.airT > C.reactSec && this.picker !== i) p.go(this.over(lands, way), C.run, way, dt); else p.face(p.toward(d.p));
      }
      if ((!this.joined || this.isHost || this.realCount <= 1) && !this.tryCatch(i, p.floor, p.yaw, dt) && !p.down) this.tryPick(i, p.floor, p.yaw, dt);
    } else {
      const look = p.toward(this.holder === null ? d.p : this.holder === i ? this.mid : this.spot(this.holder));
      p.go(p.home, C.walk, look, dt);
    }
    if (!p.update(dt)) return;
    const { dir, power } = tossTo(arm.held.at, this.target(arm.held.at)); // from where the hand really is, to where they are by now
    arm.gone();
    arm.power = power;
    this.letFly(i, arm.held.at, dir, arm);
  }

  /** Back to their place with it, a look at whoever is next, and the throw. */
  private throwing(p: FrisbeePal, dt: number): void {
    const arm = p.arm, to = p.toward(this.spot(this.to));
    if (arm.state === "hold") {
      if (arm.body.low > 0.3) return; // still coming up with it
      const home = p.go(p.home, C.walk * 1.6, to, dt), turn = to - p.yaw;
      this.wait -= dt;
      if (this.wait > 0 || !home || Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > 0.5) return;
      arm.line = { yaw: to, pitch: C.toss.loft / 2 };
      arm.windUp();
      this.power = tossTo(arm.release, this.target(arm.release)).power;
    }
    if (arm.state !== "wind") return;
    const k = arm.t / C.windSec;
    arm.power = Math.min(1, k * 1.2) * (0.45 + this.power); // drawn further back than so soft a throw needs, to be seen
    if (k >= 1) arm.pull();
  }

  // ---- the player ----

  private mine(dt: number): void {
    const c = this.control, d = this.disc, p = this.walker.pose, still = Math.hypot(c.vel.x, c.vel.z) < CONFIG.basketball.pose.moveTo, yaw = this.walker.avatarView.root.rotation.y;
    c.arm.reachFor(null);
    let busy = false;
    c.step = null;
    if (this.holder === null) busy = this.tryCatch(ME, this.feet, yaw, dt) || this.tryPick(ME, this.feet, yaw, dt) || (!this.down && this.to === ME && passing(d.p, d.v, p, R.closeM).sec < R.sec * 2);
    if (this.picker === ME) { // the feet go to it too
      const way = this.pickWay, to = this.over(d.p, way), k = Math.min(C.pick.stepMps / Math.max(1e-3, flat(to, p)), 8);
      c.step = { vx: (to.x - p.x) * k, vz: (to.z - p.z) * k, face: way };
    }
    const at = this.holder === null ? d.p : this.holder === ME ? null : this.spot(this.holder);
    c.face = at && (busy || still) ? Math.atan2(at.x - p.x, at.z - p.z) : null;
    c.act(dt);
    if (this.dropAt && this.holder === null) this.shown.mark({ ...this.dropAt, y: this.host.floorAt(this.dropAt.x, this.dropAt.z) });
  }

  // ---- drawing ----

  private draw(): void {
    const d = this.disc;
    if (this.holder === null) { this.shown.show(d.p, d.n, d.turn, this.host.floorAt(d.p.x, d.p.z)); return; }
    if (this.isRemote(this.holder)) {
      const rs = this.remoteSpot(this.holder);
      if (rs) {
        const at = { x: rs.x + Math.cos(rs.yaw) * 0.25, y: rs.floor + 1.05, z: rs.z - Math.sin(rs.yaw) * 0.25 };
        this.shown.show(at, { x: 0, y: 1, z: 0 }, rs.yaw, rs.floor);
      }
      return;
    }
    this.arm(this.holder).draw(this.shown, this.host.floorAt);
  }

  private show(): void {
    const p = this.walker.pose, { power, tilt } = this.control, to = this.aimed, away = (q: Spot): string => { const way = bearing(p.yaw, p, q); return `${Math.round(flat(p, q))}\u00a0m${way && `\u00a0${way}`}`; };
    const now = power !== null ? (to ? `To ${to.name}, ${away(to)}` : "To nobody at all")
      : this.holder === ME ? "Throw it to anyone"
      : this.holder !== null ? `${this.name(this.holder)} has it${this.to === ME ? ", and is looking at you" : ""}`
      : this.to !== ME ? `${this.name(this.to)} is after it`
      : this.down ? `Pick it up, ${away(this.disc.p)}` : `Yours! ${this.dropAt ? away(this.dropAt) : ""}`;
    const said = this.said.left > 0 && power === null && !(this.holder === null && this.to === ME);
    this.events.emit("discView", { view: { title: said ? this.said.title : now, tone: said ? this.said.tone : "", power, tilt: power === null ? 0 : tilt, score: this.streak, best: this.best, text: `Catches in a row · ${this.count} friends` } });
  }

  dispose(): void { this.stop(); this.clear(); this.shown.dispose(); }
}

const pace3 = (v: V3): number => Math.hypot(v.x, v.y, v.z);

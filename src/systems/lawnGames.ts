// Games on the lawns in good weather: 3 on 3 grass volleyball the player can join, and people with a football beside it.
// The lawn shortcut starts them on the closest lawn or clears them away, and E in the volleyball ring starts a match there. They also turn up by themselves, on another lawn each time. Local only: nothing here is networked.
import { downtown } from "../../shared/broadway/frame";
import type { Scene, TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { venueAt } from "../modes/discGolf";
import { compass } from "../modes/run";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, blendPose, gaitStyle, strideLen, type AvatarPose, type PlayKind } from "../player/avatarAnim";
import { heightScale, randomLook, type Look } from "../player/character";
import { swingSpan, type VolleyAct } from "../player/volleyPose";
import type { Walker } from "../player/walker";
import type { MatchHost, MatchState } from "../net/matches";
import { mulberry32 } from "../props/ambientMath";
import type { Circle } from "../props/colliders";
import { frameAt, goodWeather, nearestVenue, pickSides, randomVenue, SIDE_KINDS, toLocal, toWorld, VOLLEY_RINGS, type Frame, type Sky, type Venue } from "../props/lawnVenues";
import { makeSideGame, type Lawnie, type SideGame, type SideKind } from "../sim/lawnPlay";
import { sideSign, VolleySim, type Aim, type Side, type VolleyEvent, type VolleySnap } from "../sim/volleySim";
import { autoAim, ballGaze, camShare, netGaze, volleyView, type VolleyNow } from "../sim/volleyView";
import { isTouchDevice } from "../ui/touch";
import { LawnGameProps } from "../world/lawnGameProps";
import { levelAt, PeopleRenderer } from "./peopleRenderer";

const G = CONFIG.lawnGames, V = G.volley, EDGE = V.width / 2, HALF = V.length / 2;
const SIDE_SIZE: Record<SideKind, number> = { football: G.football.people };
const PEOPLE = 6 + SIDE_KINDS.reduce((n, k) => n + SIDE_SIZE[k], 0);
const START = ["Six people have decided class is optional.", "Somebody brought a net and nobody has a job.", "Shoes are off. This is serious.", "They need one more. They always need one more."];
const CLEAR = ["Everyone remembered a deadline.", "The net owner has gone home.", "They have all gone to get smoothies."];

/** What the games need to know about the world. */
export interface LawnWorld { heightAt: (x: number, z: number) => number; sky: () => Sky; allowed: () => boolean; hour: () => number; playing: () => boolean; busyLawn: () => string | null; net?: MatchHost } // busyLawn: taken by disc golf
interface SideRun { game: SideGame; venue: string; frame: Frame; first: number; spin: number; last: { x: number; z: number }; yaw: number }
/** Whoever the player replaced, on the way to the side of the court or waiting there. */
interface Sub { u: number; v: number; yaw: number; speed: number }
interface Session { venue: Venue; frame: Frame; sim: VolleySim; sides: SideRun[]; left: number; grow: number; closing: boolean }

export class LawnGames implements System {
  private now: Session | null = null;
  private wait: number;
  private time = 0;
  private me = -1; // which of the six the player is, -1 when watching
  private spotIndex = -1; // VOLLEY_RINGS index when joined online
  private joined = false;
  private isHost = true;
  private seats: (number | null)[] = [null, null, null, null, null, null];
  private lastPhase = "";
  private snapT = 0;
  private charge = -1; // 0..1 while a serve is held
  private act: VolleyAct = { ready: 0, hit: null, mood: null }; // how the player's own body is posed
  private wonBy: Side = 0; // the last point
  private pointT = Infinity; // seconds since
  private sub: Sub = { u: 0, v: 0, yaw: 0, speed: 0 };
  private lastLawn: string | null = null; // where the last match by itself was
  private prompt = "";
  private said: VolleyNow["said"] = null; // how the last point went, for the bar
  private serveT = 0; // seconds into the player's serve
  private near = false;
  private inRing = false; // standing in the ring with no match there
  private readonly phase = new Float32Array(PEOPLE);
  private readonly speed = new Float32Array(PEOPLE);
  private readonly shown: (AvatarPose | null)[] = Array.from({ length: PEOPLE }, () => null);
  private readonly air = new Float32Array(PEOPLE); // seconds left easing between the ground and a jump
  private readonly aloft = new Uint8Array(PEOPLE);
  private readonly styles = Array.from({ length: PEOPLE }, (_, i) => gaitStyle(i + G.looksSeed));
  private people: PeopleRenderer | null = null; // built with the first game
  private looks: Look[] = [];
  private rig!: Avatar;
  private nodes: TransformNode[] = [];
  private props!: LawnGameProps;
  private readonly bodies: Circle[] = Array.from({ length: PEOPLE }, () => ({ x: 0, z: 0, r: G.bodyR, y0: 0, h: 1.8 }));
  private readonly net: Circle[] = Array.from({ length: Math.ceil((V.width + 2 * G.props.postOut) / (G.netR * 2)) + 1 }, () => ({ x: 0, z: 0, r: G.netR, y0: 0, h: V.netH }));

  constructor(private scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private world: LawnWorld, private rnd: () => number = Math.random) {
    this.wait = this.between(G.firstSec);
    events.on("modeStarted", ({ kind }) => {
      if (kind !== "volley") this.leave(kind !== "tag"); // tag has already set its own on foot rule
      if (kind === "disc") this.makeWay(CONFIG.discGolf.venues[venueAt(walker.pose)]!.lawn);
    });
    world.net?.setMatchHandler("volley", {
      onState: (s) => this.onMatchState(s),
      onEvent: (spot, id, ev) => this.onMatchEvent(spot, id, ev),
      onFull: (spot) => { if (this.joined && spot === this.spotIndex) { this.leave(); this.toast("Court full", "Six players are already playing here."); } },
    });
  }

  private get realCount(): number { return this.seats.filter((s) => s !== null).length; }

  private onMatchState(s: MatchState): void {
    const net = this.world.net;
    if (!net || !this.joined || s.spot !== this.spotIndex || !this.now) return;
    const prevCount = this.realCount;
    this.seats = [...s.seats];
    const mySeat = s.seats.indexOf(net.id);
    if (mySeat < 0) return;
    const wasHost = this.isHost;
    this.isHost = s.host === net.id;
    const sim = this.now.sim;
    sim.remoteDriven = !this.isHost;
    if (mySeat !== this.me) {
      if (this.me >= 0) sim.setSeatHuman(this.me, false);
      this.me = mySeat;
      sim.localSeat = mySeat;
    }
    s.seats.forEach((pid, i) => sim.setSeatHuman(i, pid !== null));
    if (this.isHost && (!wasHost || this.realCount > prevCount)) this.sendSnap(this.now, []);
  }

  private onMatchEvent(spot: number, id: number, ev: Record<string, unknown>): void {
    const s = this.now, seat = this.seats.indexOf(id);
    if (!this.joined || spot !== this.spotIndex || !s || seat < 0) return;
    if (this.isHost) {
      const a = ev.a as Partial<Aim> | undefined;
      if (!a || typeof a.du !== "number" || typeof a.dv !== "number" || typeof a.down !== "number") return;
      const aim: Aim = { du: a.du, dv: a.dv, down: a.down };
      if (ev.k === "serve" && typeof ev.p === "number") s.sim.remoteServe(seat, ev.p, aim);
      else if (ev.k === "hit") s.sim.remoteHit(seat, aim, ev.o === true);
    } else if (ev.k === "snap" && ev.s && typeof ev.s === "object") {
      s.sim.applySnapshot(ev.s as VolleySnap);
      if (Array.isArray(ev.ev)) this.applyEvents(s, ev.ev as VolleyEvent[]);
    }
  }

  private sendSnap(s: Session, ev: VolleyEvent[]): void {
    if (!this.joined || !this.isHost || this.realCount <= 1 || this.spotIndex < 0) return;
    this.world.net?.sendMatchEvent("volley", this.spotIndex, { k: "snap", s: s.sim.snapshot(), ...(ev.length ? { ev } : {}) });
  }

  /** Middle of the court while a match is on. */
  get position(): { x: number; z: number } | null { return this.now && !this.now.closing ? this.now.frame : null; }
  private get onCampus(): boolean { return !downtown(this.walker.body.position.x); }
  /** For the key hints: could start, going on, or the player is in it. Nothing in bad weather or indoors. */
  get state(): "off" | "on" | "playing" | undefined {
    if (this.me >= 0) return "playing";
    if (!this.onCampus) return undefined;
    if (this.position) return "on";
    return goodWeather(this.world.sky()) ? "off" : undefined;
  }
  /** Draw calls and people drawn right now, for reports. */
  get stats(): { people: number; drawCalls: number; venue: string | null; sides: string[]; score: readonly number[]; phase: string } {
    const s = this.now;
    return { people: this.near ? this.count(s) : 0, drawCalls: this.near ? this.people?.drawCalls ?? 0 : 0, venue: s?.venue.name ?? null, sides: s?.sides.map((q) => q.game.kind) ?? [], score: s ? [...s.sim.score] : [], phase: s?.sim.phase ?? "" };
  }

  private count(s: Session | null): number { return s ? 6 + s.sides.reduce((n, q) => n + q.game.people.length, 0) : 0; }
  private between([a, b]: readonly [number, number]): number { return a + this.rnd() * (b - a); }
  private pick(list: readonly string[]): string { return list[Math.floor(this.rnd() * list.length)]!; }
  private toast(title: string, body: string): void { this.events.emit("toast", { title, body }); }

  private put(c: Circle | undefined, f: Frame, u: number, v: number, visit: (c: Circle) => void): void {
    if (!c) return;
    const at = toWorld(f, u, v);
    c.x = at.x; c.z = at.z; c.y0 = this.world.heightAt(at.x, at.z);
    visit(c);
  }

  /** The people are solid to walk into. Someone playing passes through them, as in the other sports. */
  peopleSource = (visit: (c: Circle) => void): void => {
    const s = this.now;
    if (!s || !this.near || s.closing) return;
    let n = 0;
    if (this.me < 0) for (const p of s.sim.players) this.put(this.bodies[n++], s.frame, p.u, p.v, visit);
    for (const q of s.sides) for (const p of q.game.people) this.put(this.bodies[n++], q.frame, p.x, p.z, visit);
  };

  /** The net is solid for everyone, so the player stays on their own side. */
  netSource = (visit: (c: Circle) => void): void => {
    const s = this.now;
    if (!s || !this.near || s.closing) return;
    this.net.forEach((c, i) => this.put(c, s.frame, i * G.netR * 2 - EDGE - G.props.postOut, 0, visit));
  };

  update(dt: number): void {
    this.time += dt;
    const playing = this.world.playing();
    if (playing && this.onCampus && this.input.pressed(G.key)) this.toggle();
    if (playing) this.ring();
    if (!this.now) {
      if (playing && this.onCampus && (this.wait -= dt) <= 0) this.startByItself();
      return;
    }
    const s = this.now;
    if (!s.closing && !goodWeather(this.world.sky())) this.clear("Rain delay", "The lawn cleared faster than a fire drill.");
    else if (!s.closing && playing && this.me < 0 && (s.left -= dt) <= 0) this.clear("Game over", this.pick(CLEAR));
    else if (!s.closing && this.me < 0 && this.farOff(s)) { this.drop(); this.wait = G.retrySec; return; }
    s.grow = Math.min(1, Math.max(0, s.grow + (s.closing ? -dt : dt) / G.popSec));
    if (s.closing && s.grow === 0) return this.drop();
    this.step(s, dt);
  }

  /** Disc golf throws across its whole lawn, so whatever is there packs up. */
  private makeWay(lawn: string): void {
    const s = this.now;
    if (!s || s.closing) return;
    if (s.venue.name === lawn) return this.clear("Lawn cleared", "The disc golfers have the lawn now.");
    s.sides = s.sides.filter((q) => q.venue !== lawn);
  }

  private toggle(): void {
    if (this.now && !this.now.closing) return this.clear("Lawn cleared", this.pick(CLEAR));
    if (!goodWeather(this.world.sky())) return this.toast("No games today", "Nobody plays on a wet lawn. Try again when it clears up.");
    const p = this.walker.pose;
    this.start(nearestVenue(p.x, p.z, this.world.busyLawn()));
  }

  /** Out of reach: nobody would find it, so the next one is put near the player. */
  private farOff(s: Session): boolean { const p = this.walker.pose; return Math.hypot(s.frame.x - p.x, s.frame.z - p.z) > G.spawnM[1] + G.drawM; }

  /** E in the ring: the match there if it is on, or a new one with the player serving. */
  private ring(): void {
    const p = this.walker.pose, atIdx = VOLLEY_RINGS.findIndex(({ x, z }) => Math.hypot(p.x - x, p.z - z) <= CONFIG.sportSpots.volleyball.ring.radius), at = atIdx >= 0 ? VOLLEY_RINGS[atIdx] : undefined, on = this.now && !this.now.closing && this.now.venue === at?.venue;
    const here = !!at && this.me < 0 && !on && this.world.allowed() && this.free;
    const m = atIdx >= 0 ? this.world.net?.matchOf("volley", atIdx) : null, count = m ? m.seats.filter((s) => s !== null).length : 0, full = count >= 6;
    if (here || this.inRing) this.setPrompt(here ? (full ? "Volleyball court full (6/6)" : count > 0 ? `Join volleyball (${count}/6)` : "Play volleyball") : "");
    this.inRing = here;
    if (!here || full || !this.input.pressed(G.joinKey)) return;
    if (!goodWeather(this.world.sky())) return this.toast("No games today", "Nobody plays on a wet lawn. Try again when it clears up.");
    this.inRing = false;
    this.start(at.venue, true);
    this.join(this.now!, toLocal(this.now!.frame, p.x, p.z), atIdx);
    this.walker.placeAt(p.x, p.y, p.z, this.now!.frame.yaw); // turned to the net
  }

  private startByItself(): void {
    const [open, close] = G.hours, hour = this.world.hour(), p = this.walker.pose;
    const venue = hour >= open && hour < close && goodWeather(this.world.sky()) ? randomVenue(p.x, p.z, this.rnd, this.world.busyLawn(), this.lastLawn) : null;
    if (venue) { this.lastLawn = venue.name; this.start(venue); } else this.wait = G.retrySec;
  }

  private start(venue: Venue, joining = false): void {
    if (this.now) this.drop();
    this.build();
    const slots = new Map<SideKind, number>();
    let n = 6;
    for (const k of SIDE_KINDS) { slots.set(k, n); n += SIDE_SIZE[k]; }
    const sides = pickSides(venue, this.rnd, this.world.busyLawn()).map(({ kind, spot, venue: lawn }): SideRun => ({ venue: lawn, game: makeSideGame(kind, this.rnd), frame: frameAt(spot), first: slots.get(kind)!, spin: 0, last: { x: 0, z: 0 }, yaw: 0 }));
    this.now = { venue, frame: frameAt(venue.court), sim: new VolleySim(this.rnd), sides, left: this.between(G.playSec), grow: 0, closing: false };
    this.pointT = Infinity;
    this.shown.fill(null);
    if (joining) return; // they are standing in it
    const p = this.walker.pose, d = Math.hypot(this.now.frame.x - p.x, this.now.frame.z - p.z);
    this.toast(`Volleyball on ${venue.name}`, `${this.pick(START)} ${d < V.length ? "Right here." : `${Math.round(d / 10) * 10} m ${compass(p, this.now.frame)}.`}`);
  }

  /** People, balls and the court are built the first time there is a game. */
  private build(): void {
    if (this.people) return;
    const rng = mulberry32(G.looksSeed), deck = new Map<string, number[]>();
    this.looks = Array.from({ length: PEOPLE }, (_, i) => {
      const look: Look = { ...randomLook(rng, deck), bag: 0, cup: 0, scarf: 0, headphones: 0, bottom: 1 }; // dressed to run around
      return i < 6 ? { ...look, top: 0, cloth: i < 3 ? 6 : 2 } : look; // gold against black
    });
    this.rig = new Avatar(this.scene, undefined, "crowd");
    this.nodes = this.rig.root.getDescendants(false) as TransformNode[];
    this.people = new PeopleRenderer(this.scene, this.looks, () => false);
    this.props = new LawnGameProps(this.scene);
  }

  private clear(title: string, body: string): void {
    const s = this.now, p = this.walker.pose;
    if (!s) return;
    this.leave();
    s.closing = true;
    if (Math.hypot(s.frame.x - p.x, s.frame.z - p.z) < G.spawnM[1]) this.toast(title, body);
  }

  /** The games are gone, and the next ones are a while off. */
  private drop(): void {
    this.leave();
    this.now = null;
    this.near = false;
    this.hideAll();
    this.props.clearCourt();
    this.setPrompt("");
    this.wait = this.between(G.gapSec);
  }

  private hideAll(): void {
    for (let i = 0; i < PEOPLE; i++) this.people!.hide(i);
    this.people!.flush();
    this.props.hide();
    this.props.showCourt(false);
  }

  private setPrompt(text: string): void { if (text !== this.prompt) { this.prompt = text; this.events.emit("activityPrompt", { text }); } }

  private step(s: Session, dt: number): void {
    const w = this.walker, p = w.pose, eye = this.scene.activeCamera?.globalPosition ?? p;
    const near = Math.min(Math.hypot(s.frame.x - p.x, s.frame.z - p.z), Math.hypot(s.frame.x - eye.x, s.frame.z - eye.z), ...s.sides.map((q) => Math.hypot(q.frame.x - p.x, q.frame.z - p.z))) < G.drawM;
    if (!near) { // nobody is there to see it
      if (this.near) { this.near = false; this.hideAll(); this.setPrompt(""); }
      return;
    }
    if (!this.near) {
      this.near = true;
      if (!this.props.hasCourt) this.props.layCourt((u, v, h) => { const at = toWorld(s.frame, u, v); return [at.x, this.world.heightAt(at.x, at.z) + h, at.z]; });
      this.props.showCourt(true);
    }
    const at = toLocal(s.frame, p.x, p.z);
    if (this.me >= 0) this.play(s, at, dt); else this.offer(s, at);
    if (this.joined && this.isHost && this.world.net) {
      this.seats.forEach((pid, i) => {
        if (pid === null || i === this.me) return;
        const rp = this.world.net!.poseOf(pid);
        if (!rp) return;
        const loc = toLocal(s.frame, rp.x, rp.z);
        s.sim.setPlayerPose(i, loc.u, loc.v, rp.y - this.world.heightAt(rp.x, rp.z), rp.yaw - s.frame.yaw);
      });
    }
    s.sim.step(dt);
    this.hear(s);
    if (this.joined && this.isHost && this.realCount > 1 && (s.sim.phase !== this.lastPhase || (this.snapT -= dt) <= 0)) {
      this.lastPhase = s.sim.phase;
      this.snapT = 0.5;
      this.sendSnap(s, []);
    }
    for (const q of s.sides) q.game.step(dt);
    this.pointT += dt;
    if (this.me >= 0) this.walkOff(s, dt);
    this.draw(s, eye, dt);
  }

  /** Free to walk on and play: on foot, outdoors, and not busy with something else. */
  private get free(): boolean {
    const w = this.walker;
    return w.enabled && !w.onFootOnly && !w.riding && !w.seated && !w.squirrel && !w.flying && !w.indoors && !w.down && !w.sitting && !w.talkingTo && !w.swimming;
  }

  private offer(s: Session, at: { u: number; v: number }): void {
    const p = this.walker.pose, tee = CONFIG.discGolf.venues[venueAt(p)]!, teeing = Math.hypot(p.x - tee.x, p.z - tee.z) <= CONFIG.discGolf.halo.radius; // E is for the disc in its ring
    const spotIdx = VOLLEY_RINGS.findIndex((r) => r.venue === s.venue);
    const m = spotIdx >= 0 ? this.world.net?.matchOf("volley", spotIdx) : null, count = m ? m.seats.filter((q) => q !== null).length : 0, full = count >= 6;
    const here = !s.closing && !teeing && this.free && Math.abs(at.u) < EDGE + G.promptM && Math.abs(at.v) < HALF + (spotIdx >= 0 ? G.ringBack + CONFIG.sportSpots.volleyball.ring.radius : G.promptM);
    if (!this.inRing) this.setPrompt(here ? (full ? "Volleyball court full (6/6)" : count > 0 ? `Join volleyball (${count}/6)` : "Play volleyball") : "");
    if (here && !full && this.input.pressed(G.joinKey)) this.join(s, at, spotIdx);
  }

  private join(s: Session, at: { u: number; v: number }, spotIdx = VOLLEY_RINGS.findIndex((r) => r.venue === s.venue)): void {
    this.setPrompt("");
    this.events.emit("modeStarted", { kind: "volley" });
    const from = s.sim.players.map((q): Sub => ({ u: q.u, v: q.v, yaw: q.yaw, speed: 0 }));
    this.spotIndex = spotIdx;
    this.joined = spotIdx >= 0 && !!this.world.net?.matchesReady;
    this.isHost = true;
    this.seats = [null, null, null, null, null, null];
    s.sim.remoteDriven = false;
    this.me = s.sim.join(at.u, at.v);
    if (this.joined) this.world.net?.joinMatch("volley", spotIdx);
    this.lastPhase = s.sim.phase;
    this.snapT = 0.5;
    this.sub = from[this.me]!;
    this.charge = -1; this.act = { ready: 0, hit: null, mood: null }; this.pointT = Infinity; this.said = null; this.serveT = 0;
    this.input.clearTaps();
    this.walker.onFootOnly = this.walker.mouseSwingBlocked = true;
    this.walker.swingMode = false;
    this.toast("Volleyball", `${this.walker.reduceMotion ? "" : "The camera follows the ball. "}Run to the gold ring and ${isTouchDevice() ? "tap HIT" : "click"} when the ball comes down.`);
  }

  /** Off the court. The player whose place it was comes back on. mine: put back the walking rules this system set. */
  private leave(mine = true): void {
    const s = this.now, i = this.me;
    if (i < 0) return;
    if (this.joined && this.spotIndex >= 0) this.world.net?.leaveMatch("volley", this.spotIndex);
    this.joined = false; this.isHost = true; this.spotIndex = -1; this.seats = [null, null, null, null, null, null];
    this.me = -1;
    s?.sim.leave();
    if (s) Object.assign(s.sim.players[i]!, this.sub, { jump: 0, vj: 0, touchT: Infinity }); // they run back on
    if (mine) this.walker.onFootOnly = false;
    this.walker.mouseSwingBlocked = false;
    this.walker.sport = this.walker.gaze = null;
    this.events.emit("volleyView", { view: null });
  }

  /** Whoever the player replaced runs to the side, then stands and watches the ball. */
  private walkOff(s: Session, dt: number): void {
    const q = this.sub, to = this.bench(s, this.me), du = to.u - q.u, dv = to.v - q.v, d = Math.hypot(du, dv), step = Math.min(d, V.walk * dt), b = s.sim.ball;
    if (d > 0.01) { q.u += (du / d) * step; q.v += (dv / d) * step; }
    q.speed = d > 0.05 ? V.walk : 0;
    const face = (q.speed ? Math.atan2(du, dv) : Math.atan2(b.u - q.u, b.v - q.v)) - q.yaw;
    q.yaw += Math.atan2(Math.sin(face), Math.cos(face)) * (1 - Math.exp(-V.turn * dt));
  }

  /** Standing around after a point: up in the air about it, or not. */
  private mood(s: Session, i: number, side: Side): VolleyAct { const t = this.pointT - i * 0.07; return { ready: 0, hit: null, mood: s.sim.phase === "dead" && t > 0 && this.pointT < G.cheerSec ? { won: this.wonBy === side, t } : null }; }

  /** Beside the court, where whoever the player replaced waits. */
  private bench(s: Session, i: number): { u: number; v: number } { return { u: EDGE + G.benchOut, v: sideSign(s.sim.players[i]!.side) * HALF * 0.5 }; }

  /** The player's turn at everything: where they are, hitting, serving, the camera, and what the bar says. */
  private play(s: Session, at: { u: number; v: number }, dt: number): void {
    const w = this.walker, I = this.input, sim = s.sim, p = w.pose, side = sim.players[this.me]!.side;
    if (I.pressed(G.leaveKey) || Math.abs(at.u) > EDGE + G.leaveM || Math.abs(at.v) > HALF + G.leaveM || w.indoors || w.riding || w.seated || w.flying || w.squirrel) {
      this.leave();
      return this.toast("You left the match", "Your sub was already stretching.");
    }
    const { dir } = w.aim, f = s.frame;
    sim.setHuman(at.u, at.v, p.y - this.world.heightAt(p.x, p.z), sim.phase === "serve" ? p.yaw - f.yaw : w.netState.yaw - f.yaw);
    const led = !w.reduceMotion && camShare(w.lookIdleSec) > 0; // led: the camera is steering, not the mouse
    const look: Aim = { du: f.cos * dir.x - f.sin * dir.z, dv: f.sin * dir.x + f.cos * dir.z, down: -Math.asin(Math.max(-1, Math.min(1, dir.y))) };
    const flat = I.pressed("Mouse0"), key = I.pressed("KeyF"), click = flat || key, held = I.held("Mouse0") || I.held("KeyF"), over = I.pressed(G.overKey);
    const jumping = p.y - this.world.heightAt(p.x, p.z) > V.spikeJump, behind = Math.abs(at.v) > HALF - G.serveFrom && Math.sign(at.v || 1) === sideSign(side), tossed = sim.humanServes && sim.tossLeft !== null, zone = sim.humanServes && behind && !tossed ? sim.serveZone(look) : null;
    this.serveT = sim.humanServes ? this.serveT + dt : 0;
    if (sim.humanServes) {
      if (!behind || !sim.held) this.charge = -1;
      else if (this.charge < 0) { if (click) this.charge = 0; }
      else if (held) this.charge = Math.min(1, this.charge + dt / V.serve.chargeSec);
      else {
        if (this.joined && !this.isHost) this.world.net?.sendMatchEvent("volley", this.spotIndex, { k: "serve", p: this.charge, a: look });
        else sim.serve(this.charge, look);
        this.charge = -1;
      }
    } else {
      this.charge = -1;
      if ((click || over) && sim.phase === "rally") {
        const aim = led ? autoAim(sim.ball, side, +I.held("KeyD") - +I.held("KeyA")) : look;
        if (this.joined && !this.isHost) this.world.net?.sendMatchEvent("volley", this.spotIndex, { k: "hit", a: aim, o: over });
        else sim.hit(aim, over);
        if (!this.act.hit || this.act.hit.t > 0) this.act.hit = { touch: jumping ? "spike" : "bump", t: -V.swingSec, met: { ...V.stand.bump, up: V.reach.bump } }; // until it is known where they meet, or that they miss
      }
    }
    this.watch(s, at, side);
    this.body(s, at, dt);
    if (sim.phase !== "dead") this.said = null;
    const land = sim.landing(), ours = !!land && Math.sign(land.v || 1) === sideSign(side);
    this.events.emit("volleyView", { view: volleyView({
      phase: sim.phase, touch: isTouchDevice(), mineToServe: sim.humanServes, tossed, ourServe: sim.serving === side, behind, charge: this.charge, zone,
      yours: sim.yours, ours, now: sim.inReach, touchNo: sim.touchNo, spike: sim.contact(this.me)?.touch === "spike", jumping, out: ours && !land.in && sim.touchNo === 1,
      you: sim.score[side], them: sim.score[side ? 0 : 1], said: this.said,
    }) });
  }

  /** The player's own body: ready, holding the ball, or reaching for it, with a step to the right spot as they swing. */
  private body(s: Session, at: { u: number; v: number }, dt: number): void {
    const w = this.walker, sim = s.sim, me = sim.players[this.me]!, side = sideSign(me.side), up = sim.swinging, serve = sim.humanServes ? sim.contact(this.me) : null, hit = this.act.hit;
    let yaw = w.pose.yaw, turn = sim.phase !== "dead" && w.motion.hs < 0.5;
    if (sim.humanServes) this.act.hit = sim.held || serve ? { touch: "serve", t: serve ? -serve.left : -Infinity, met: V.serve.met } : null;
    else if (up) {
      const dir = Math.hypot(up.ball.u - at.u, up.ball.v - at.v) > 0.4 && up.touch !== "spike" ? Math.atan2(up.ball.u - at.u, up.ball.v - at.v) : up.touch === "spike" ? (side > 0 ? Math.PI : 0) : yaw - s.frame.yaw;
      const stand = V.stand[up.touch], to = { u: up.ball.u - Math.sin(dir) * stand.ahead - Math.cos(dir) * stand.side, v: up.ball.v - Math.cos(dir) * stand.ahead + Math.sin(dir) * stand.side };
      to.v = side * Math.max(0.5, to.v * side);
      const du = to.u - at.u, dv = to.v - at.v, d = Math.hypot(du, dv), k = d > 0.01 ? Math.min(d, V.lunge * dt) / d : 0;
      w.body.position.x += (s.frame.cos * du + s.frame.sin * dv) * k; w.body.position.z += (s.frame.cos * dv - s.frame.sin * du) * k;
      yaw = s.frame.yaw + dir; turn = true;
      this.act.hit = { touch: up.touch, t: Math.max(hit ? hit.t : -1, -up.left), met: up.met };
    } else if (me.touchT < swingSpan(me.touch)[1]) { this.act.hit = { touch: me.touch, t: me.touchT, met: me.met }; yaw = w.netState.yaw; turn = true; }
    else if (me.jump > V.spikeJump && sim.contact(this.me)?.touch === "spike" && (!hit || hit.t <= -V.cocked)) this.act.hit = { touch: "spike", t: -V.cocked, met: { ...V.stand.spike, up: V.reach.spike - me.jump } }; // up with the arm drawn back, waiting for the click
    else if (hit && hit.t + dt < swingSpan(hit.touch)[1]) hit.t += dt; // swung at nothing
    else this.act.hit = null;
    this.act.ready = this.eased(this.act.ready, sim.phase === "dead" || sim.humanServes || !w.motion.grounded ? 0 : 1, dt);
    this.act.mood = sim.phase === "dead" && this.pointT < G.cheerSec && !this.act.hit ? { won: this.wonBy === me.side, t: this.pointT } : null;
    w.sport = { kind: "bump", k: turn ? 1 : 0, yaw, volley: { ...this.act } };
  }

  private eased(from: number, to: number, dt: number): number { return from + (to - from) * (1 - Math.exp(-G.turn * dt)); }

  /** The camera turns to the ball by itself, or to the net for a serve, and lets go for a moment whenever the player moves the view. */
  private watch(s: Session, at: { u: number; v: number }, side: Side): void {
    const w = this.walker, C = V.cam, share = w.reduceMotion || this.serveT > C.serveSec ? 0 : camShare(w.lookIdleSec);
    if (!share) { w.gaze = null; return; }
    const to = s.sim.humanServes ? netGaze(side) : ballGaze(s.sim.ball, { ...at, eye: s.sim.players[this.me]!.jump + CONFIG.student.eyeHeight }, side);
    w.gaze = { yaw: s.frame.yaw + to.yaw, pitch: to.pitch, rate: C.rate * share };
  }

  /** What just happened in the match: thumps, calls, points and the final score. */
  private hear(s: Session): void {
    const events = s.sim.drain();
    if (!events.length) return;
    this.applyEvents(s, events);
    if (this.joined && this.isHost && this.realCount > 1) this.sendSnap(s, events);
  }

  private applyEvents(s: Session, events: readonly VolleyEvent[]): void {
    const side = this.me < 0 ? null : s.sim.players[this.me]!.side;
    for (const e of events) {
      if (e.kind === "touch") {
        const at = toWorld(s.frame, s.sim.ball.u, s.sim.ball.v);
        this.events.emit("ballHit", { ...at, hard: e.touch === "spike" ? 1 : e.touch === "serve" ? 0.7 : 0.3 });
      } else if (e.kind === "point") {
        this.wonBy = e.side; this.pointT = 0;
        if (side === null) continue;
        const won = e.side === side;
        this.said = { title: won ? "Your point!" : "Their point", tone: won ? "good" : "bad", hint: e.why === "out" ? "Out" : e.why === "net" ? (won ? "They never got it over" : "It never got over the net") : won ? "Nobody even moved" : "It found the grass" };
      } else if (e.kind === "win" && side !== null) {
        const won = e.side === side, [a, b] = side ? [e.score[1], e.score[0]] : e.score;
        this.said = { title: won ? "You win!" : "You lose", tone: won ? "good" : "bad", hint: "Next match in a moment" };
        this.toast(won ? `You win ${a} to ${b}` : `You lose ${a} to ${b}`, won ? "Scouts from the intramural league saw everything." : "Blame the wind. There was no wind, but blame it.");
      }
    }
  }

  private draw(s: Session, eye: { x: number; z: number }, dt: number): void {
    const P = this.props, sim = s.sim, b = sim.ball, H = this.world.heightAt, pop = s.grow;
    const used = new Set<number>();
    sim.players.forEach((p, i) => {
      if (this.joined && this.seats[i] !== null && i !== this.me) return; // drawn by their own remote avatar
      used.add(i);
      if (i === this.me) return this.person(i, s.frame, this.sub.u, this.sub.v, this.sub.yaw, this.sub.speed, 0, null, this.mood(s, i, p.side), pop, eye, dt);
      const c = sim.contact(i), [before, after] = swingSpan(c?.touch ?? p.touch), serves = sim.phase === "serve" && i === sim.server;
      const hit = p.touchT < swingSpan(p.touch)[1] && !(c && c.left < before) ? { touch: p.touch, t: p.touchT, met: p.met } : c && c.left < before ? { touch: c.touch, t: Math.min(-c.left, after), met: c.met } : serves && sim.held ? { touch: "serve" as const, t: -Infinity, met: V.serve.met } : null;
      this.person(i, s.frame, p.u, p.v, p.yaw, p.speed, p.jump, null, sim.phase === "dead" && !hit ? this.mood(s, i, p.side) : { ready: sim.phase === "dead" || serves ? 0 : 1, hit, mood: null }, pop, eye, dt, p.vj);
    });
    P.hide();
    for (const q of s.sides) {
      q.game.people.forEach((p: Lawnie, i) => {
        used.add(q.first + i);
        this.person(q.first + i, q.frame, p.x, p.z, p.yaw, p.speed, p.jump, { kind: p.act, k: p.k }, null, pop, eye, dt);
      });
      const ball = q.game.ball, at = toWorld(q.frame, ball.x, ball.z), mesh = P.football, dx = at.x - q.last.x, dz = at.z - q.last.z;
      if (Math.hypot(dx, dz) > 0.02) q.yaw = Math.atan2(dx, dz);
      q.last = at; q.spin += dt * G.props.spin;
      mesh.setEnabled(true);
      mesh.scaling.setAll(Math.max(0.01, pop));
      mesh.position.set(at.x, H(at.x, at.z) + ball.y, at.z);
      mesh.rotation.set(ball.pitch, q.yaw, ball.y > 1.2 ? q.spin : 0);
    }
    for (let i = 0; i < PEOPLE; i++) if (!used.has(i)) this.people!.hide(i);
    this.people!.flush();
    const at = toWorld(s.frame, b.u, b.v), ground = H(at.x, at.z);
    P.volleyball.setEnabled(true); P.volleyball.scaling.setAll(Math.max(0.01, pop));
    P.volleyball.position.set(at.x, ground + b.h, at.z);
    P.volleyball.rotation.x += Math.hypot(b.vu, b.vv) * dt; P.volleyball.rotation.y = s.frame.yaw;
    P.shadow.setEnabled(true); P.shadow.position.set(at.x, ground + G.props.lift + 0.01, at.z);
    const land = this.me >= 0 ? sim.landing() : null;
    if (!land) return;
    const to = toWorld(s.frame, land.u, land.v);
    P.ring.setEnabled(true);
    P.ring.position.set(to.x, H(to.x, to.z) + G.props.lift + 0.03, to.z);
    const size = 1 + Math.min(1, land.t) * 0.8; // closes in as the ball comes down
    P.ring.scaling.set(size, 0.3, size);
    P.ringColor(sim.yours ? "yours" : land.in ? "in" : "out");
  }

  private person(i: number, f: Frame, u: number, v: number, yaw: number, speed: number, jump: number, play: { kind: PlayKind; k: number } | null, volley: VolleyAct | null, pop: number, eye: { x: number; z: number }, dt: number, vy = 0): void {
    const { x, z } = toWorld(f, u, v), rig = this.rig, people = this.people!, style = this.styles[i]!, scale = heightScale(this.looks[i]!);
    this.speed[i]! += (speed - this.speed[i]!) * (1 - Math.exp(-10 * dt));
    const moving = this.speed[i]! < 0.05 ? 0 : this.speed[i]!, stride = strideLen(moving, style.stride);
    this.phase[i] = advancePhase(this.phase[i]!, moving, dt, stride);
    rig.root.scaling.setAll(Math.max(0.001, scale * pop));
    rig.place(x, this.world.heightAt(x, z) + jump, z, f.yaw + yaw);
    const pose = avatarPose({ mode: "walk", speed: moving, grounded: jump < 0.02, vy, slide: false, ride: null, phase: this.phase[i]!, time: this.time + i, climbT: 0, stride, scale, style, seed: i, volley, play: play && play.k > 0 ? play : null });
    if (volley) { // ease over a take off, a landing and a change of mood, not over the steps themselves or the feet would skate
      const state = +(jump >= 0.02) + (volley.mood ? 2 : 0) + (volley.hit ? 4 : 0);
      if (state !== this.aloft[i]) { this.air[i] = volley.hit ? G.easeSec : CONFIG.avatar.blendSec; this.aloft[i] = state; } // short in a swing, so the arm is not late to the ball
      this.air[i] = Math.max(0, this.air[i]! - dt);
      const was = this.shown[i];
      this.shown[i] = was && this.air[i]! > 0 ? blendPose(was, pose, 1 - Math.exp(-CONFIG.avatar.blendRate * dt)) : pose;
    }
    rig.apply(volley ? this.shown[i]! : pose);
    rig.root.computeWorldMatrix(true);
    for (const node of this.nodes) node.computeWorldMatrix(true);
    people.write(i, levelAt(Math.hypot(x - eye.x, z - eye.z), people.level(i)), rig, { phone: false, umbrella: false });
  }

  dispose(): void { this.leave(); if (this.people) { this.people.dispose(); this.rig.dispose(); this.props.dispose(); } }
}

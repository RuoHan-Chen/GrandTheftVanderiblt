// Spikeball at its rings around campus and in Centennial Park: four people are always at each, and E in a ring takes the place of one of them, 2 on 2.
// The rules are in src/sim/spikeballSim.ts, the bodies in src/player/spikeballPose.ts. Local only: nothing here is networked.
import type { Scene, TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, gaitStyle, strideLen } from "../player/avatarAnim";
import { heightScale, randomLook, type Look } from "../player/character";
import { SpikeballBody } from "../player/spikeballPose";
import type { Walker } from "../player/walker";
import type { MatchHost, MatchState } from "../net/matches";
import { mulberry32 } from "../props/ambientMath";
import type { Circle } from "../props/colliders";
import { SpikeballSim, type SpikeEvent, type SpikeSnap, type Team, type Why } from "../sim/spikeballSim";
import { netwardGaze, spikeballView, type SpikeNow } from "../sim/spikeballView";
import { camShare } from "../sim/volleyView";
import { isTouchDevice } from "../ui/touch";
import { SpikeballProps } from "../world/spikeballProps";
import { levelAt, PeopleRenderer } from "./peopleRenderer";

const S = CONFIG.spikeball, { ring: RING, spots: SPOTS } = CONFIG.sportSpots.spikeball;
const WON: Record<Why, string> = { down: "They never got to it", short: "They never got it back to the net", rim: "They hit the rim", double: "It hit the net twice", faults: "Two bad serves" };
const LOST: Record<Why, string> = { down: "It found the grass", short: "It never got back to the net", rim: "Off the rim", double: "It hit the net twice", faults: "Two bad serves" };

/** What the game needs to know about the world. */
export interface SpikeballWorld { heightAt: (x: number, z: number) => number; allowed: () => boolean; net?: MatchHost }

/** The bodies of everyone at every ring: one rig to pose them and one set of instanced shapes, so another game costs hardly any draw calls. */
interface Crew { looks: Look[]; rig: Avatar; nodes: TransformNode[]; people: PeopleRenderer }

export class Spikeball implements System {
  readonly courts: readonly Court[];
  private crew: Crew | null = null; // built the first time someone comes near a ring

  constructor(private scene: Scene, events: EventBus, input: Input, walker: Walker, world: SpikeballWorld, rnd: () => number = Math.random) {
    this.courts = SPOTS.map((spot, n) => new Court(n, spot, n * 4, () => (this.crew ??= this.build()), scene, events, input, walker, world, rnd));
    events.on("modeStarted", ({ kind }) => { if (kind !== "spikeball") for (const c of this.courts) c.leave(kind !== "tag"); }); // tag has already set its own on foot rule
    world.net?.setMatchHandler("spike", {
      onState: (s) => this.courts[s.spot]?.onMatchState(s),
      onEvent: (spot, id, ev) => this.courts[spot]?.onMatchEvent(id, ev),
      onFull: (spot) => this.courts[spot]?.onMatchFull(),
    });
  }

  get playing(): boolean { return this.courts.some((c) => c.playing); }

  /** Only the nets are solid: people running about would shove whoever comes to join back out of the ring. */
  netSource = (visit: (c: Circle) => void): void => { for (const c of this.courts) c.netSource(visit); };

  update(dt: number): void {
    let drawn = false;
    for (const c of this.courts) drawn = c.update(dt) || drawn;
    if (drawn) this.crew!.people.flush();
  }

  private build(): Crew {
    const rng = mulberry32(S.looksSeed), deck = new Map<string, number[]>();
    const looks = Array.from({ length: SPOTS.length * 4 }, (_, i): Look => ({ ...randomLook(rng, deck), bag: 0, cup: 0, scarf: 0, headphones: 0, bottom: 1, top: 0, cloth: i % 4 < 2 ? 6 : 2 })); // gold against black, dressed to run around
    const rig = new Avatar(this.scene, undefined, "crowd");
    return { looks, rig, nodes: rig.root.getDescendants(false) as TransformNode[], people: new PeopleRenderer(this.scene, looks, () => false) };
  }

  dispose(): void { for (const c of this.courts) c.dispose(); this.crew?.people.dispose(); this.crew?.rig.dispose(); }
}

/** One net and the four around it. first: where its people start in the crew. */
class Court {
  private readonly sim: SpikeballSim;
  private me = -1; // which of the four the player is, -1 when watching
  private joined = false;
  private isHost = true;
  private seats: (number | null)[] = [null, null, null, null];
  private lastPhase = "";
  private snapT = 0;
  private charge = -1; // 0..1 while a serve is held
  private said: SpikeNow["said"] = null;
  private prompt = "";
  private near = false;
  private time = 0;
  private cheer: [number, number] = [0, 0];
  private readonly own = new SpikeballBody(false);
  private readonly theirs = Array.from({ length: 4 }, () => new SpikeballBody(true));
  private readonly phase = new Float32Array(4);
  private readonly styles: ReturnType<typeof gaitStyle>[];
  private readonly solid: Circle;
  private crew!: Crew;
  private props: SpikeballProps | null = null; // built the first time someone comes near

  constructor(private spotIndex: number, private spot: { x: number; z: number }, private first: number, private meet: () => Crew, private scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private world: SpikeballWorld, rnd: () => number) {
    this.sim = new SpikeballSim(rnd);
    this.styles = Array.from({ length: 4 }, (_, i) => gaitStyle(first + i + S.looksSeed));
    this.solid = { x: spot.x, z: spot.z, r: S.netR, y0: 0, h: S.solidH };
  }

  get playing(): boolean { return this.me >= 0; }
  /** For reports and screenshot scripts. */
  get state(): SpikeballSim { return this.sim; }

  netSource(visit: (c: Circle) => void): void { if (this.near) { this.solid.y0 = this.world.heightAt(this.spot.x, this.spot.z); visit(this.solid); } }

  private get realCount(): number { return this.seats.filter((s) => s !== null).length; }

  onMatchState(s: MatchState): void {
    const net = this.world.net;
    if (!net) return;
    const prevCount = this.realCount;
    this.seats = [...s.seats];
    if (!this.joined) return;
    const mySeat = s.seats.indexOf(net.id);
    if (mySeat < 0) return;
    const wasHost = this.isHost;
    this.isHost = s.host === net.id;
    this.sim.remoteDriven = !this.isHost;
    if (mySeat !== this.me) {
      if (this.me >= 0) this.sim.setSeatHuman(this.me, false);
      this.me = mySeat;
      this.sim.localSeat = mySeat;
    }
    s.seats.forEach((pid, i) => this.sim.setSeatHuman(i, pid !== null));
    if (this.isHost && (!wasHost || this.realCount > prevCount)) {
      this.sendSnap([]);
    }
  }

  onMatchEvent(id: number, ev: Record<string, unknown>): void {
    const seat = this.seats.indexOf(id);
    if (!this.joined || seat < 0) return;
    if (this.isHost) {
      if (ev.k === "serve" && typeof ev.p === "number" && typeof ev.y === "number") this.sim.remoteServe(seat, ev.p, ev.y);
      else if (ev.k === "hit" && typeof ev.y === "number") this.sim.remoteHit(seat, ev.y, ev.n === true);
    } else if (ev.k === "snap" && ev.s && typeof ev.s === "object") {
      this.sim.applySnapshot(ev.s as SpikeSnap);
      if (Array.isArray(ev.ev)) this.applyEvents(ev.ev as SpikeEvent[]);
    }
  }

  onMatchFull(): void {
    if (!this.joined) return;
    this.leave();
    this.events.emit("toast", { title: "Court full", body: "Four players are already playing here." });
  }

  private sendSnap(ev: SpikeEvent[]): void {
    if (!this.joined || !this.isHost || this.realCount <= 1) return;
    this.world.net?.sendMatchEvent("spike", this.spotIndex, { k: "snap", s: this.sim.snapshot(), ...(ev.length ? { ev } : {}) });
  }

  /** Whether its people changed, so the crew has to be sent to the GPU again. */
  update(dt: number): boolean {
    this.time += dt;
    const p = this.walker.pose, near = !this.walker.indoors && Math.hypot(p.x - this.spot.x, p.z - this.spot.z) < S.drawM;
    if (!near && this.me < 0) { // nobody is there to see it
      if (!this.near) return false;
      this.near = false; this.setPrompt(""); this.props!.show(false);
      for (let i = 0; i < 4; i++) this.crew.people.hide(this.first + i);
      return true;
    }
    if (!this.near) { this.near = true; this.crew = this.meet(); (this.props ??= new SpikeballProps(this.scene)).show(true); }
    if (this.me >= 0) this.play(dt); else this.offer();
    if (this.joined && this.isHost && this.world.net) {
      this.seats.forEach((pid, i) => {
        if (pid === null || i === this.me) return;
        const rp = this.world.net!.poseOf(pid);
        if (rp) this.sim.setPlayerPose(i, rp.x - this.spot.x, rp.z - this.spot.z, rp.y - this.world.heightAt(rp.x, rp.z), rp.yaw);
      });
    }
    this.sim.step(dt);
    this.cheer = [Math.max(0, this.cheer[0] - dt), Math.max(0, this.cheer[1] - dt)];
    this.hear();
    if (this.joined && this.isHost && this.realCount > 1 && (this.sim.phase !== this.lastPhase || (this.snapT -= dt) <= 0)) {
      this.lastPhase = this.sim.phase;
      this.snapT = 0.5;
      this.sendSnap([]);
    }
    if (this.me >= 0) this.pose(dt);
    this.draw(dt);
    if (this.me >= 0) this.show();
    return true;
  }

  private setPrompt(text: string): void { if (text !== this.prompt) { this.prompt = text; this.events.emit("activityPrompt", { text }); } }

  private offer(): void {
    const p = this.walker.pose, x = p.x - this.spot.x, z = p.z - this.spot.z, here = Math.hypot(x, z) < RING.radius + S.joinM && this.world.allowed();
    const m = this.world.net?.matchOf("spike", this.spotIndex), count = m ? m.seats.filter((s) => s !== null).length : 0, full = count >= 4;
    this.setPrompt(here ? (full ? "Spikeball court full (4/4)" : count > 0 ? `Join spikeball (${count}/4)` : "Play spikeball") : "");
    if (!here || full || !this.input.pressed(S.joinKey)) return;
    this.setPrompt("");
    this.events.emit("modeStarted", { kind: "spikeball" }); // first: whatever stops now gives the mouse back
    this.joined = !!this.world.net?.matchesReady;
    this.isHost = true;
    this.seats = [null, null, null, null];
    this.sim.remoteDriven = false;
    this.me = this.sim.join(x, z);
    if (this.joined) this.world.net?.joinMatch("spike", this.spotIndex);
    this.sim.drain();
    this.lastPhase = this.sim.phase;
    this.snapT = 0.5;
    this.charge = -1; this.said = null; this.cheer = [0, 0];
    this.input.clearTaps();
    this.walker.onFootOnly = this.walker.mouseSwingBlocked = true;
    this.walker.swingMode = false;
    this.events.emit("toast", { title: "Spikeball", body: `Off the net, three touches, back onto the net. Run to the gold ring and ${isTouchDevice() ? "tap HIT" : "click"} when the ball comes down.` });
  }

  /** Out of the game. The one whose place it was comes back on. mine: put back the walking rules this system set. */
  leave(mine = true): void {
    if (this.me < 0) return;
    if (this.joined) this.world.net?.leaveMatch("spike", this.spotIndex);
    this.joined = false; this.isHost = true; this.seats = [null, null, null, null];
    const p = this.sim.players[this.me]!, w = this.walker;
    this.me = -1;
    this.sim.leave();
    Object.assign(p, this.bench(p));
    if (mine) w.onFootOnly = false;
    w.mouseSwingBlocked = false;
    w.ballAct = w.drive = w.gaze = null;
    this.props!.ring.setEnabled(false);
    this.events.emit("volleyView", { view: null });
  }

  /** The way the player means to hit: the camera looks a little aside of it. */
  private get facing(): number { return this.walker.pose.yaw + (this.walker.reduceMotion ? 0 : S.cam.aside); }

  /** Off to the side, where whoever the player replaced waits. */
  private bench(p: { x: number; z: number }): { x: number; z: number } { const a = Math.atan2(p.x, p.z) + Math.PI / 4; return { x: Math.sin(a) * S.benchM, z: Math.cos(a) * S.benchM }; }

  /** Where the player is, their hits and serves, and the step into the ball. */
  private play(dt: number): void {
    const w = this.walker, I = this.input, sim = this.sim, p = w.pose, x = p.x - this.spot.x, z = p.z - this.spot.z, r = Math.hypot(x, z);
    if (I.pressed(S.leaveKey) || r > S.leaveM || w.indoors || w.riding || w.seated || w.flying || w.squirrel) {
      this.leave();
      this.events.emit("toast", { title: "You left the game", body: "They found a replacement before you put your shoes on." });
      return;
    }
    sim.setHuman(x, z, p.y - this.world.heightAt(p.x, p.z), w.avatarView.root.rotation.y);
    const facing = this.facing, led = !w.reduceMotion && camShare(w.lookIdleSec) > 0, steer = +I.held("KeyD") - +I.held("KeyA"); // led: the camera is steering, not the mouse
    const click = I.pressed("Mouse0") || I.pressed("KeyF"), held = I.held("Mouse0") || I.held("KeyF"), now = I.pressed(S.nowKey);
    if (sim.humanServes) {
      if (r < S.serve.fromM) this.charge = -1;
      else if (this.charge < 0) { if (click) this.charge = 0; }
      else if (held) this.charge = Math.min(1, this.charge + dt / S.serve.chargeSec);
      else {
        if (this.joined && !this.isHost) this.world.net?.sendMatchEvent("spike", this.spotIndex, { k: "serve", p: this.charge, y: facing });
        else sim.serve(this.charge, facing);
        this.charge = -1;
      }
    } else {
      this.charge = -1;
      if ((click || now) && sim.phase === "rally") {
        const yaw = led ? Math.atan2(-sim.ball.x, -sim.ball.z) + steer * S.smash.cut : facing;
        if (this.joined && !this.isHost) this.world.net?.sendMatchEvent("spike", this.spotIndex, { k: "hit", y: yaw, n: now });
        else sim.hit(yaw, now);
      }
    }
    const g = netwardGaze(sim.ball, { x, z }), share = w.reduceMotion ? 0 : camShare(w.lookIdleSec) * g.hold;
    w.gaze = share > 0 ? { yaw: g.yaw, pitch: g.pitch, rate: S.cam.rate * share } : null;
  }

  /** The player's own body: down to the ball, a step into it, and the hands on it. */
  private pose(dt: number): void {
    const SPOT = this.spot, w = this.walker, sim = this.sim, me = sim.players[this.me]!, s = me.stroke, p = w.pose, t = s ? sim.time - s.at : 0, speed = w.motion.hs, serving = sim.server === this.me;
    const holding = serving && (sim.phase === "serve" || (sim.phase === "toss" && t < -S.serve.tossSec * 0.6)), first = w.avatarView.handPos(1) === null;
    let face: number | null = speed < 1.2 && sim.phase !== "dead" ? Math.atan2(SPOT.x - p.x, SPOT.z - p.z) : null;
    if (s && t < 0.2) {
      const dx = SPOT.x + s.x - p.x, dz = SPOT.z + s.z - p.z, d = Math.hypot(dx, dz);
      if (d > 0.15) face = Math.atan2(dx, dz) - Math.asin(Math.min(0.6, S.stand.side / d)); // the ball in front of the right shoulder
    }
    const step = sim.lunge;
    w.drive = step && { ...step, face: face ?? p.yaw };
    const up = Math.max(0, me.jump);
    this.own.step(dt, s, t, speed, up, sim.phase !== "dead", holding);
    w.ballAct = { yaw: face, pose: this.own.pose };
    if (first) return;
    const ground = this.world.heightAt(p.x, p.z);
    this.own.hands(w.avatarView, { x: SPOT.x, y: 0, z: SPOT.z }, ground, holding ? { x: SPOT.x + sim.ball.x, y: ground + sim.ball.h, z: SPOT.z + sim.ball.z } : null, w.avatarView.root.rotation.y);
  }

  /** The bar. */
  private show(): void {
    const sim = this.sim, me = sim.players[this.me]!, m = sim.meeting, serve = sim.server === this.me;
    if (sim.phase === "serve" || sim.phase === "rally") this.said = sim.phase === "rally" || sim.humanServes ? null : this.said;
    this.events.emit("volleyView", { view: spikeballView({
      phase: sim.phase, touch: isTouchDevice(), mineToServe: serve, ourServe: sim.players[sim.server]!.team === me.team, receiving: sim.receiver === this.me, second: sim.secondServe,
      back: Math.hypot(me.x, me.z) >= S.serve.fromM, charge: this.charge, zone: sim.humanServes ? sim.serveZone(this.facing) : null,
      yours: sim.yours, now: sim.inReach, touchNo: sim.touchNo, near: !!m && Math.hypot(m.x, m.z) < S.smash.farM, you: sim.score[me.team], them: sim.score[me.team ? 0 : 1], said: this.said,
    }) });
  }

  /** What just happened: thumps, calls, points and the final score. */
  private hear(): void {
    const events = this.sim.drain();
    if (!events.length) return;
    this.applyEvents(events);
    if (this.joined && this.isHost && this.realCount > 1) this.sendSnap(events);
  }

  private applyEvents(events: readonly SpikeEvent[]): void {
    const sim = this.sim, team: Team | null = this.me < 0 ? null : sim.players[this.me]!.team, at = { x: this.spot.x + sim.ball.x, z: this.spot.z + sim.ball.z };
    for (const e of events) {
      if (e.kind === "touch") this.events.emit("ballHit", { ...at, hard: e.touch === "smash" ? 0.9 : e.touch === "serve" ? 0.6 : 0.25 });
      else if (e.kind === "net") this.events.emit("ballHit", { ...at, hard: 0.3 + 0.5 * e.hard });
      else if (e.kind === "point") {
        this.cheer[e.team] = S.cheerSec;
        if (team !== null) this.said = e.team === team ? { title: "Your point!", tone: "good", hint: WON[e.why] } : { title: "Their point", tone: "bad", hint: LOST[e.why] };
      } else if (e.kind === "fault") { if (team !== null) this.said = { title: "Missed the net", tone: e.team === team ? "bad" : "good", hint: "One more try at the serve" }; }
      else if (team !== null) {
        const won = e.team === team, a = e.score[team], b = e.score[team ? 0 : 1];
        this.said = { title: won ? "You win!" : "You lose", tone: won ? "good" : "bad", hint: "Next game in a moment" };
        this.events.emit("toast", { title: won ? `You win ${a} to ${b}` : `You lose ${a} to ${b}`, body: won ? "Nobody asked, but you are now a roundnet person." : "The net was crooked. Everyone saw it. Nobody said anything." });
      }
    }
  }

  private draw(dt: number): void {
    const SPOT = this.spot, P = this.props!, sim = this.sim, H = this.world.heightAt, b = sim.ball, eye = this.scene.activeCamera?.globalPosition ?? this.walker.pose;
    sim.players.forEach((_, i) => this.person(i, eye, dt));
    P.net.position.set(SPOT.x, H(SPOT.x, SPOT.z), SPOT.z);
    const x = SPOT.x + b.x, z = SPOT.z + b.z, ground = H(x, z), lift = CONFIG.lawnGames.props.lift;
    P.ball.position.set(x, ground + b.h, z);
    P.shadow.position.set(x, ground + lift, z);
    const mine = this.me < 0 ? null : sim.yours ? sim.meeting : sim.phase === "serve" && sim.receiver === this.me ? sim.post(this.me) : sim.touchNo ? sim.landing() : null;
    P.ring.setEnabled(!!mine);
    if (!mine) return;
    P.ring.position.set(SPOT.x + mine.x, H(SPOT.x + mine.x, SPOT.z + mine.z) + lift + 0.03, SPOT.z + mine.z);
    P.ring.scaling.set(1, 0.3, 1);
    P.ringColor(sim.yours ? "yours" : "in");
  }

  private person(i: number, eye: { x: number; z: number }, dt: number): void {
    const SPOT = this.spot, { rig, people, looks, nodes } = this.crew, id = this.first + i;
    const remoteReal = this.joined && this.seats[i] !== null && i !== this.me;
    if (remoteReal) { people.hide(id); return; }
    const sim = this.sim, p = sim.players[i]!, out = i === this.me, style = this.styles[i]!, scale = heightScale(looks[id]!), body = this.theirs[i]!; // out: the player is on in their place
    const at = out ? this.bench(sim.post(i)) : p, x = SPOT.x + at.x, z = SPOT.z + at.z, ground = this.world.heightAt(x, z), yaw = out ? Math.atan2(sim.ball.x - at.x, sim.ball.z - at.z) : p.yaw;
    const speed = out || p.speed < 0.08 ? 0 : p.speed, stride = strideLen(speed, style.stride), s = out ? null : p.stroke, t = s ? sim.time - s.at : 0;
    const holding = !out && sim.server === i && (sim.phase === "serve" || (sim.phase === "toss" && t < -S.serve.tossSec * 0.6));
    this.phase[i] = advancePhase(this.phase[i]!, speed, dt, stride);
    body.step(dt, s, t, speed, 0, !out && sim.phase !== "dead", holding);
    rig.root.scaling.setAll(scale);
    rig.place(x, ground, z, yaw);
    rig.apply(body.pose(avatarPose({ mode: "walk", speed, grounded: true, vy: 0, slide: false, ride: null, phase: this.phase[i]!, time: this.time + i, climbT: 0, stride, scale, style, seed: i, hands: this.cheer[p.team] > 0 && !s && !holding ? "wave" : null })));
    body.hands(rig, { x: SPOT.x, y: 0, z: SPOT.z }, ground, holding ? { x: SPOT.x + sim.ball.x, y: ground + sim.ball.h, z: SPOT.z + sim.ball.z } : null, yaw);
    rig.root.computeWorldMatrix(true);
    for (const node of nodes) node.computeWorldMatrix(true);
    people.write(id, levelAt(Math.hypot(x - eye.x, z - eye.z), people.level(id)), rig, { phone: false, umbrella: false });
  }

  dispose(): void { this.leave(); this.props?.dispose(); }
}

// Beer pong at the fraternity houses' tables (shared/pongTables.ts): someone is always waiting at one end with two people watching, and E at the table plays them.
// The rules and the ball are src/sim/beerPong.ts, the bodies src/player/pongPose.ts, the props src/world/beerPongProps.ts. The winner is sent to Cook Out. Local only: nothing here is networked.
import type { Scene, TransformNode } from "@babylonjs/core";
import { PONG_TABLES, pongPlace, type PongTable } from "../../shared/pongTables";
import { CONFIG } from "../core/config";
import type { EventBus, GameEvents } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { V3 } from "../modes/snow";
import { botName } from "../npc/botNames";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, gaitStyle, strideLen } from "../player/avatarAnim";
import { heightScale, randomLook, type Look } from "../player/character";
import type { Emote } from "../player/emotes";
import { feetAt, toLocal, toWorld, turnOut, type Feet } from "../player/handFrame";
import { PONG_REST, PongBody, type PongAct } from "../player/pongPose";
import type { Walker } from "../player/walker";
import type { MatchHost, MatchState } from "../net/matches";
import { mulberry32 } from "../props/ambientMath";
import type { Circle } from "../props/colliders";
import { BeerPong as Rules, greenZone, meterAt, type Side, type Spot } from "../sim/beerPong";
import { pongView, remark, type PongNow } from "../sim/beerPongView";
import { camShare } from "../sim/volleyView";
import { isTouchDevice } from "../ui/touch";
import { BeerPongProps, type CupAt } from "../world/beerPongProps";
import { levelAt, PeopleRenderer } from "./peopleRenderer";
import type { Tipsy } from "./tipsy";

const P = CONFIG.beerPong, C = P.cup, R = P.pose, CREW = 3; // at a table: the opponent and two who watch
const SUNK_GULPS = [0.5, 0.58, 0.66, 0.74]; // of a drink

export interface PongHost {
  baseOf: (building: string) => number | null; // height of a building's base, null until it is known
  allowed: () => boolean;
  tipsy: Tipsy;
  cookOut: () => void; // passes out, and wakes up at Cook Out. The game goes on until leave(), so the table stays as it is while we fall
  net?: MatchHost;
}

interface Mood { kind: Emote; t: number; sec: number }
/** One of the people at a table, in its frame. */
interface Person { x: number; z: number; yaw: number; speed: number; phase: number; mood: Mood | null; sad: number; body: PongBody }
/** An empty on its way over someone's shoulder, and then on the ground. */
interface Empty { at: V3; v: V3; yaw: number; tip: number; spin: number }

const turnTo = (from: number, to: number, k: number): number => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

export class BeerPong implements System {
  playing = false;
  private table = -1; // the one near the player
  private frame: Feet = feetAt({ x: 0, y: 0, z: 0 }, 0); // side 0 throws along its z
  private yaw = 0;
  private flipped = false; // side 0 is at the far end of the table
  private game: Rules | null = null;
  private people: Person[] = [];
  private names: string[] = [];
  private looks: Look[] = [];
  private crew: { rig: Avatar; nodes: TransformNode[]; people: PeopleRenderer } | null = null; // built the first time someone comes near a table
  private props: BeerPongProps | null = null;
  private readonly own = new PongBody();
  private mine: { mood: Mood | null; sad: number } = { mood: null, sad: 0 };
  private outT: [number, number] = [Infinity, Infinity]; // seconds since each side's arm came forward
  private gather = 0; // seconds spent walking to the ends, -1 once there
  private route: Spot[] = [];
  private charge = -1; // seconds the throw has been held, -1 when it is not
  private mark: Spot = { x: 0, z: C.mid };
  private said: PongNow["said"] = null;
  private endT = 0; // seconds since the game ended
  private card = false;
  private sent = false; // on the way to Cook Out
  private finish: { x: number; z: number } | null = null; // the last cup, for the winner to drink
  private empties: Empty[] = [];
  private gulps = 0;
  private prompt = "";
  private time = 0;
  private joinedTable = -1;
  private mySeat = -1;
  private opponentId = 0;
  private aimSendT = 0;
  private zoom = 1; // of the field of view
  private camK = 0; // how far the camera has come to its place over the shoulder
  private view = 0; // seconds the camera still swings round to the table by itself
  private readonly bodies: Circle[] = Array.from({ length: CREW }, () => ({ x: 0, z: 0, r: 0.3, y0: 0, h: 1.8 }));

  constructor(private readonly scene: Scene, private readonly events: EventBus, private readonly input: Input, private readonly walker: Walker, private readonly host: PongHost, private readonly rnd: () => number = Math.random) {
    events.on("modeStarted", ({ kind }) => { if (kind !== "beerPong") this.leave(kind !== "tag"); }); // tag has already set its own on foot rule
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.leave(); });
    host.net?.setMatchHandler("pong", {
      onState: (s) => this.onMatchState(s),
      onEvent: (spot, id, ev) => this.onMatchEvent(spot, id, ev),
      onFull: (spot) => { if (spot === this.joinedTable) { this.leave(); this.events.emit("toast", { title: "Table full", body: "Two players are already playing here." }); } },
    });
  }

  /** For reports and screenshot scripts. */
  get state(): Rules | null { return this.game; }

  /** The people are solid, but not to someone who is walking to their end of the table. */
  peopleSource = (visit: (c: Circle) => void): void => {
    if (this.table < 0 || this.playing) return;
    this.people.forEach((p, i) => { const c = this.bodies[i]!, at = toWorld(this.frame, { x: p.x, y: 0, z: p.z }); c.x = at.x; c.z = at.z; c.y0 = at.y; visit(c); });
  };

  update(dt: number): void {
    this.time += dt;
    if (!this.playing && !this.choose()) return;
    if (this.playing) this.play(dt); else this.offer();
    this.people.forEach((p, i) => this.live(p, i, dt));
    this.crew!.people.flush();
    if (this.playing) this.show();
  }

  // ---- which table ----

  /** Sets up the table the player is near. False when there is none. */
  private choose(): boolean {
    const p = this.walker.pose;
    let near = -1, best: number = P.showM;
    if (!this.walker.indoors) PONG_TABLES.forEach((t, i) => { const at = pongPlace(t), d = Math.hypot(p.x - at.x, p.z - at.z); if (d < best) { best = d; near = i; } });
    if (near === this.table) return near >= 0;
    this.pack();
    const base = near < 0 ? null : this.host.baseOf(PONG_TABLES[near]!.building);
    if (base === null) return false;
    this.table = near;
    this.setUp(PONG_TABLES[near]!, base);
    return true;
  }

  private pack(): void {
    if (this.table < 0) return;
    this.say("");
    this.props!.hide();
    for (let i = 0; i < this.looks.length; i++) this.crew!.people.hide(i);
    this.crew!.people.flush();
    this.table = -1;
  }

  private setUp(t: PongTable, base: number): void {
    if (!this.crew) {
      const rng = mulberry32(P.looksSeed), deck = new Map<string, number[]>(), taken = new Set<string>();
      this.looks = Array.from({ length: PONG_TABLES.length * CREW }, (_, i): Look => ({ ...randomLook(rng, deck), bag: 0, scarf: 0, headphones: 0, cup: i % CREW ? 1 : 0, ...(i % CREW ? {} : { cloth: 6 }) }));
      this.names = PONG_TABLES.map(() => { const n = botName(rng, taken, false); taken.add(n); return n; });
      const rig = new Avatar(this.scene, undefined, "crowd");
      this.crew = { rig, nodes: rig.root.getDescendants(false) as TransformNode[], people: new PeopleRenderer(this.scene, this.looks, () => false) };
      this.props = new BeerPongProps(this.scene);
    }
    const at = pongPlace(t);
    this.flipped = false;
    this.yaw = at.yaw;
    this.frame = feetAt({ x: at.x, y: base + t.floor, z: at.z }, at.yaw);
    this.game = new Rules(t.top - t.floor, this.rnd);
    this.empties = [];
    const [a, b] = P.fans, person = (x: number, z: number, i: number): Person => ({ x, z, yaw: Math.atan2(-x, -z), speed: 0, phase: 0, mood: null, sad: 0, body: new PongBody(i + 1) });
    this.people = [person(0, P.standM, 0), person(a[0] * t.fans, a[1], 1), person(b[0] * t.fans, b[1], 2)];
  }

  private get name(): string { return this.opponentId && this.host.net ? this.host.net.nameOf(this.opponentId) : this.names[this.table]!; }

  private onMatchState(s: MatchState): void {
    const net = this.host.net;
    if (!net || !this.playing || s.spot !== this.joinedTable) return;
    const mySeat = s.seats.indexOf(net.id);
    if (mySeat < 0) return;
    const otherId = s.seats[1 - mySeat] ?? 0;
    const prevOther = this.opponentId;
    this.mySeat = mySeat;
    this.opponentId = otherId;
    if (otherId > 0 && otherId !== prevOther) {
      if ((mySeat === 1) !== this.flipped) this.turnRound();
      this.fresh(s.seed, mySeat === 1 ? 1 : 0);
      this.game!.manualSide1 = true;
      this.events.emit("toast", { title: `Beer pong vs ${this.name}`, body: mySeat === 0 ? "You shoot first." : `${this.name} shoots first.` });
    } else if (otherId === 0 && prevOther > 0 && this.game) {
      this.game.manualSide1 = false;
      this.events.emit("toast", { title: "Opponent left", body: "A house regular stepped in to finish the game." });
    }
  }

  private onMatchEvent(spot: number, id: number, ev: Record<string, unknown>): void {
    if (!this.playing || spot !== this.joinedTable || id !== this.opponentId || !this.game) return;
    if (ev.k === "shot" && typeof ev.x === "number" && typeof ev.z === "number" && typeof ev.p === "number") {
      const mark = this.flipped ? { x: -ev.x, z: -ev.z } : { x: ev.x, z: ev.z };
      this.game.throwAt(mark, Math.min(1, Math.max(0, ev.p)), 1);
    } else if (ev.k === "aim" && typeof ev.w === "number") {
      this.game.setRemoteWind(ev.w);
    } else if (ev.k === "rematch") {
      const s = this.host.net?.matchOf("pong", this.joinedTable);
      this.fresh(s?.seed, this.mySeat === 1 ? 1 : 0);
      this.game.manualSide1 = true;
    }
  }

  private say(text: string): void { if (text !== this.prompt) { this.prompt = text; this.events.emit("activityPrompt", { text }); } }

  private offer(): void {
    const l = toLocal(this.frame, this.walker.pose), here = Math.hypot(l.x, l.z) < P.joinM && Math.abs(l.y) < 0.9 && this.host.allowed();
    const m = this.host.net?.matchOf("pong", this.table), full = !!m && !m.seats.includes(null);
    const label = full ? "Beer pong table full (2/2)" : m?.host && this.host.net ? `Play beer pong with ${this.host.net.nameOf(m.host)}` : `Play beer pong with ${this.name}`;
    this.say(here ? label : "");
    this.draw([]);
    if (here && !full && this.input.pressed(P.joinKey)) this.start(l);
  }

  // ---- a game ----

  private start(l: V3): void {
    this.say("");
    this.events.emit("modeStarted", { kind: "beerPong" }); // first: whatever stops now gives the mouse back
    if (l.z > 0) this.turnRound();
    this.playing = true;
    this.joinedTable = this.table;
    this.mySeat = -1;
    this.opponentId = 0;
    this.host.net?.joinMatch("pong", this.table);
    this.fresh();
    const x = l.z > 0 ? -l.x : l.x, z = l.z > 0 ? -l.z : l.z, side = Math.sign(x) || 1, home = { x: 0, z: -P.standM };
    // Round the corner of the table, not through it.
    this.route = z > -P.standM + 0.35 ? [{ x: side * Math.max(Math.abs(x), 0.85), z: z }, { x: side * 0.85, z: -P.standM }, home] : [home];
    this.gather = 0;
    const w = this.walker;
    w.onFootOnly = w.mouseSwingBlocked = true;
    w.swingMode = false;
    this.camK = 0; this.zoom = 1;
    w.shot = (camera) => { // over the shoulder, with the table in clear view
      if (w.inFirstPerson) return;
      const [x, y, z] = P.cam.at, at = toWorld(this.frame, { x, y, z }), c = camera.position, k = this.camK;
      c.set(c.x + (at.x - c.x) * k, c.y + (at.y - c.y) * k, c.z + (at.z - c.z) * k);
      camera.fov *= this.zoom;
    };
    this.input.clearTaps();
  }

  /** Swaps the ends, so the player always plays from side 0. */
  private turnRound(): void {
    this.flipped = !this.flipped;
    this.yaw += Math.PI;
    this.frame = feetAt(this.frame, this.yaw);
    for (const p of this.people) { p.x = -p.x; p.z = -p.z; p.yaw += Math.PI; }
  }

  private fresh(seed?: number, firstTurn: Side = 0): void {
    const rng = seed === undefined ? this.rnd : mulberry32(seed);
    this.game = new Rules(this.game!.top, rng);
    this.game.turn = firstTurn;
    this.game.manualSide1 = this.opponentId > 0;
    this.aimSendT = 0;
    this.charge = -1;
    this.said = this.finish = null;
    this.empties = [];
    this.outT = [Infinity, Infinity];
    this.mine = { mood: null, sad: 0 };
    for (const p of this.people) { p.mood = null; p.sad = 0; }
    this.endT = this.gulps = 0;
    this.sent = false;
    this.mark = { x: 0, z: C.mid };
    this.view = 1.2;
    this.setCard(null);
  }

  /** Out of the game. The table is set again for the next one. mine: put back the walking rules this system set. */
  leave(mine = true): void {
    if (!this.playing) return;
    const w = this.walker;
    if (this.joinedTable >= 0) this.host.net?.leaveMatch("pong", this.joinedTable);
    this.joinedTable = -1;
    this.mySeat = -1;
    this.opponentId = 0;
    this.playing = false;
    this.fresh();
    if (mine) w.onFootOnly = false;
    w.mouseSwingBlocked = false;
    w.ballAct = w.drive = w.gaze = null;
    w.shot = null;
    this.props!.setMark(null, false);
    this.props!.setBall(null, 0);
    this.events.emit("volleyView", { view: null });
    this.host.tipsy.soberIn(P.tipsy.leaveSec);
  }

  private setCard(card: GameEvents["pongCard"]["card"]): void { if (card || this.card) this.events.emit("pongCard", { card }); this.card = !!card; }

  private play(dt: number): void {
    const w = this.walker, I = this.input, g = this.game!, p = w.pose;
    if (I.pressed(P.leaveKey) || w.indoors || w.riding || w.seated || w.flying || w.squirrel || w.down || !w.enabled) {
      const over = g.winner !== null;
      this.leave();
      if (!over) this.events.emit("toast", { title: "You left the table", body: `${this.name} is calling that a win.` });
      this.draw([]);
      return;
    }
    this.camK += (1 - this.camK) * (1 - Math.exp(-dt / P.cam.easeSec));
    if (this.gather >= 0) this.walkUp(dt); else this.round(dt);
    if (!this.playing) return;
    const l = toLocal(this.frame, p), there = this.gather < 0;
    w.drive = there ? { ...this.steer(l, { x: 0, z: -P.standM }, 6), face: this.yaw } : w.drive;
    this.look(dt);
    this.body(dt);
  }

  /** The way to walk to a spot in the table's frame, slowing as it gets there. */
  private steer(l: Spot, to: Spot, rate: number): { vx: number; vz: number } {
    const dx = to.x - l.x, dz = to.z - l.z, d = Math.hypot(dx, dz), v = Math.min(P.stepSpeed, d * rate), o = turnOut(this.frame, { x: dx, y: 0, z: dz });
    return d < 0.01 ? { vx: 0, vz: 0 } : { vx: (o.x / d) * v, vz: (o.z / d) * v };
  }

  /** Both players go to their ends. */
  private walkUp(dt: number): void {
    const w = this.walker, l = toLocal(this.frame, w.pose), to = this.route[0]!, last = this.route.length === 1, foe = this.people[0]!;
    this.gather += dt;
    if (Math.hypot(to.x - l.x, to.z - l.z) < (last ? 0.05 : 0.2) && !last) this.route.shift();
    const go = this.steer(l, to, last ? 6 : 20), arrived = last && Math.hypot(l.x, l.z + P.standM) < 0.08;
    w.drive = { ...go, face: arrived ? this.yaw : Math.atan2(go.vx, go.vz) };
    // The one across goes round the table if we came to their end.
    const side = -Math.sign(this.people[1]!.x), legs: Spot[] = foe.z < P.standM - 0.4 ? [{ x: side * 0.95, z: foe.z < -P.table.end ? -P.standM : P.standM }] : [{ x: 0, z: P.standM }];
    if (foe.z < -P.table.end && Math.abs(foe.x) > 0.85) legs[0] = { x: side * 0.95, z: P.standM };
    const q = legs[0]!, dx = q.x - foe.x, dz = q.z - foe.z, d = Math.hypot(dx, dz), home = Math.hypot(foe.x, foe.z - P.standM) < 0.06;
    foe.speed = home ? 0 : Math.min(2, d * 8);
    if (!home) { const k = Math.min(1, (foe.speed * dt) / (d || 1)); foe.x += dx * k; foe.z += dz * k; foe.yaw = turnTo(foe.yaw, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt)); }
    if (this.gather > 7) { // something is in the way: just be there
      const at = toWorld(this.frame, { x: 0, y: 0, z: -P.standM });
      w.placeAt(at.x, at.y + 0.05, at.z, this.yaw);
      Object.assign(foe, { x: 0, z: P.standM, speed: 0 });
    } else if (!arrived || !home) return;
    this.gather = -1;
    foe.speed = 0;
    this.view = 1.2;
    this.events.emit("toast", { title: `Beer pong against ${this.name}`, body: `Ten cups each, two throws a turn. ${isTouchDevice() ? "Hold THROW" : "Hold click"} and let go in the green.` });
  }

  private round(dt: number): void {
    const g = this.game!, I = this.input;
    if (g.phase === "over") return this.ending(dt);
    if (g.phase === "ready" && g.turn === 0) {
      this.aim();
      if (I.pressed(P.cancelKey)) { this.charge = -1; if (this.opponentId > 0) this.host.net?.sendMatchEvent("pong", this.joinedTable, { k: "aim", w: 0 }); }
      else if (this.charge < 0) { if (I.pressed("Mouse0") || I.pressed("KeyF")) { this.charge = 0; this.aimSendT = 0; this.said = null; } }
      else if (I.held("Mouse0") || I.held("KeyF")) {
        this.charge += dt;
        if (this.opponentId > 0 && (this.aimSendT -= dt) <= 0) {
          this.aimSendT = 0.15;
          this.host.net?.sendMatchEvent("pong", this.joinedTable, { k: "aim", w: Math.min(1, this.charge / 0.25) * (0.55 + 0.45 * meterAt(this.charge)) });
        }
      } else {
        const power = meterAt(this.charge);
        g.throwAt(this.mark, power, 0);
        if (this.opponentId > 0) {
          this.host.net?.sendMatchEvent("pong", this.joinedTable, { k: "shot", x: this.flipped ? -this.mark.x : this.mark.x, z: this.flipped ? -this.mark.z : this.mark.z, p: power });
        }
        this.charge = -1;
      }
    } else this.charge = -1;
    const was = g.phase, by = g.turn;
    g.step(dt);
    for (const s of [0, 1] as const) this.outT[s] += dt;
    if (g.phase === "release" && was !== "release") this.outT[by] = 0;
    if (g.phase === "ready" && was !== "ready") this.outT = [Infinity, Infinity];
    if (g.phase === "ready" && g.t > 1.1) this.said = null;
    this.hear();
    if (g.sunk) this.drinks(g.t / P.sec.drink, g.sunk.side);
  }

  /** Where on the far side the player looks, a little adrift when tipsy. */
  private aim(): void {
    const cam = this.scene.activeCamera, g = this.game!, A = P.aim;
    if (!cam) return;
    const eye = toLocal(this.frame, cam.globalPosition), d = cam.getForwardRay(1).direction, fwd = toLocal({ ...this.frame, x: 0, y: 0, z: 0 }, d);
    const k = fwd.y < -0.02 ? (g.rimY - eye.y) / fwd.y : 20, tip = this.host.tipsy.level * A.sway, [rx, rz] = A.swayRate;
    const x = eye.x + fwd.x * k + Math.sin(this.time * rx) * tip, z = eye.z + fwd.z * k + Math.sin(this.time * rz) * tip;
    this.mark = { x: Math.min(A.x, Math.max(-A.x, x)), z: Math.min(A.z[1], Math.max(A.z[0], z)) };
  }

  /** The camera swings to the table at the start and whenever it is not our throw, and is left alone while we aim. */
  private look(dt: number): void {
    const w = this.walker, g = this.game!, ours = this.gather < 0 && g.phase === "ready" && g.turn === 0;
    this.view = ours ? Math.max(0, this.view - dt) : this.view;
    const share = this.view > 0 && w.lookIdleSec > 0.1 ? 1 : ours || w.reduceMotion || g.phase === "flight" ? 0 : camShare(w.lookIdleSec);
    const wide = this.gather >= 0 || g.phase === "over" ? 1 : ours || (g.phase !== "ready" && g.turn === 0 && g.phase !== "drink") ? P.cam.aimZoom : P.cam.zoom;
    this.zoom += (wide - this.zoom) * (1 - Math.exp(-3 * dt));
    if (share <= 0) { w.gaze = null; return; }
    const cam = this.scene.activeCamera!.globalPosition, eye = toLocal(this.frame, cam), dx = -eye.x, dz = C.mid - eye.z;
    w.gaze = { yaw: this.yaw + Math.atan2(dx, dz), pitch: -Math.atan2(eye.y - g.rimY, Math.hypot(dx, dz)), rate: (this.view > 0 ? P.cam.rate : P.cam.watchRate) * share };
  }

  // ---- what happens ----

  private feel(who: number, kind: Emote | null, sec = 1.6): void { // -1 is the player
    const p = who < 0 ? this.mine : this.people[who]!;
    p.mood = kind && { kind, t: 0, sec };
    if (kind) p.sad = 0;
  }

  private sound(what: GameEvents["pong"]["what"], speed: number, local: V3): void { this.events.emit("pong", { what, speed, ...toWorld(this.frame, local) }); }

  private hear(): void {
    const g = this.game!, foe = 0, me = -1;
    for (const e of g.drain()) {
      if (e.kind === "throw" || e.kind === "table" || e.kind === "rim" || e.kind === "floor") this.sound(e.kind, e.speed, e.at);
      else if (e.kind === "sunk") {
        this.sound("sunk", 4, e.at);
        this.said = remark("sunk", e.by, false, this.name, this.rnd);
        this.gulps = 0;
        this.feel(e.by ? foe : me, this.rnd() < 0.3 ? "point" : "cheer", 2);
        this.feel(1, "clap", 1.8); this.feel(2, e.by ? "laugh" : "cheer", 1.9);
      } else if (e.kind === "miss") {
        this.said = remark("miss", e.by, e.close, this.name, this.rnd);
        const who = e.by ? this.people[foe]! : this.mine;
        who.sad = 1;
        if (!e.by && !e.close && this.rnd() < 0.5) this.feel(2, "laugh", 1.6);
      } else if (e.kind === "ballsBack") this.said = remark("ballsBack", e.by, false, this.name, this.rnd);
      else if (e.kind === "over") this.over(e.winner);
    }
  }

  /** Whoever's cup it was drinks it: gulps, and the empty over the shoulder. */
  private drinks(t: number, side: Side): void {
    while (this.gulps < SUNK_GULPS.length && t > SUNK_GULPS[this.gulps]!) {
      this.gulps++;
      this.sound("gulp", 1, { x: 0, y: 1.5, z: side ? P.standM : -P.standM });
      if (!side) this.host.tipsy.set(this.finish ? 1 : this.game!.drunk[0] / 10);
    }
  }

  private over(winner: Side): void {
    this.endT = 0;
    this.sound(winner ? "lose" : "win", 1, { x: 0, y: 1, z: 0 });
    this.feel(winner ? 0 : -1, winner ? "dance" : "cheer", winner ? 30 : P.sec.over);
    this.feel(1, "clap", 2.4); this.feel(2, winner ? "laugh" : "cheer", 2.4);
    (winner ? this.mine : this.people[0]!).sad = 1;
    const g = this.game!;
    if (!winner) this.setCard({ won: true, body: "House rules: the winner finishes the table.", stats: this.stats(g) });
  }

  private stats(g: Rules): (readonly [string, string])[] {
    return [["Cups sunk", String(g.made[0])], ["Accuracy", `${Math.round((100 * g.made[0]) / Math.max(1, g.throws[0]))}%`], ["Cups drunk", String(g.drunk[0])]];
  }

  /** After the last cup: the loser may try again, the winner finishes the table and wakes up at Cook Out. */
  private ending(dt: number): void {
    const g = this.game!;
    this.endT += dt;
    if (g.winner === 1) {
      this.mine.sad = 1;
      if (this.endT < P.sec.over) return;
      if (!this.card) this.setCard({ won: false, body: `${this.name} got all ten of yours. The table is still warm.`, stats: this.stats(g) });
      if (!this.input.pressed(P.joinKey)) return;
      this.host.tipsy.set(0);
      const s = this.host.net?.matchOf("pong", this.joinedTable);
      this.fresh(s?.seed, this.mySeat === 1 ? 1 : 0);
      if (this.opponentId > 0) this.host.net?.sendMatchEvent("pong", this.joinedTable, { k: "rematch" });
      return;
    }
    if (this.endT < P.sec.over) return;
    if (!this.finish) {
      this.setCard(null);
      const cup = g.standing(0)[0] ?? { x: 0, z: -C.mid };
      if ("up" in cup) cup.up = false;
      this.finish = { x: cup.x, z: cup.z };
      this.gulps = 0;
    }
    this.drinks((this.endT - P.sec.over) / P.sec.finish, 0);
    if (this.sent || this.endT < P.sec.over + P.sec.finish) return;
    this.sent = true;
    this.host.cookOut();
  }

  // ---- bodies ----

  /** What someone's arms are doing. */
  private act(side: Side): PongAct {
    const g = this.game!, ready = g.phase === "ready" && g.turn === side && this.gather < 0, wind = side ? g.wind : this.charge < 0 ? 0 : Math.min(1, this.charge / 0.25) * (0.55 + 0.45 * meterAt(this.charge));
    const drink = side === 0 && this.finish ? Math.min(1, (this.endT - P.sec.over) / P.sec.finish) : g.sunk?.side === side && g.phase === "drink" ? g.t / P.sec.drink : -1;
    return { ...PONG_REST, ball: (ready && g.t > 0.12) || (g.phase === "release" && g.turn === side), wind, out: this.outT[side], drink, tipsy: side ? g.drunk[1] / 10 : this.host.tipsy.level };
  }

  /** Lets a mood run its course. */
  private static feelings(who: { mood: Mood | null; sad: number }, act: PongAct, dt: number): PongAct {
    if (who.mood && (who.mood.t += dt) > who.mood.sec) who.mood = null;
    who.sad = Math.max(0, who.sad - dt * 0.8);
    return { ...act, mood: act.drink < 0 && !act.ball ? who.mood : null, sad: act.drink < 0 ? Math.min(1, who.sad * 1.6) : 0 };
  }

  /** The cup someone drinks from: its foot on the table, in the world. */
  private cupOf(side: Side): V3 | null {
    const g = this.game!, c = side === 0 && this.finish ? this.finish : g.sunk?.side === side ? g.sunk.cup : null;
    return c && toWorld(this.frame, { x: c.x, y: g.top, z: c.z });
  }

  /** The player's own body, the ball and all the cups. */
  private body(dt: number): void {
    const w = this.walker, act = BeerPong.feelings(this.mine, this.act(0), dt);
    this.own.step(dt, act, w.motion.hs);
    w.ballAct = { yaw: null, pose: this.own.pose };
  }

  private live(p: Person, i: number, dt: number): void {
    const { rig, nodes, people } = this.crew!, id = this.table * CREW + i, look = this.looks[id]!, scale = heightScale(look), foe = i === 0, style = gaitStyle(id + P.looksSeed);
    const act = BeerPong.feelings(p, foe && this.playing ? this.act(1) : PONG_REST, dt), stride = strideLen(p.speed, style.stride);
    const at = toWorld(this.frame, { x: p.x, y: 0, z: p.z }), b = this.game!.ball.p, me = toLocal(this.frame, this.walker.pose);
    // They watch the ball, the player when there is no game, and always across the table when it is theirs to throw.
    const eye = foe && this.playing ? { x: 0, z: -9 } : this.playing ? (this.game!.phase === "flight" ? b : { x: 0, z: this.game!.turn ? P.standM : -P.standM }) : { x: me.x * 0.4, z: me.z * 0.4 };
    if (p.speed < 0.1) p.yaw = turnTo(p.yaw, Math.atan2(eye.x - p.x, eye.z - p.z), 1 - Math.exp(-5 * dt));
    p.phase = advancePhase(p.phase, p.speed, dt, stride);
    p.body.step(dt, act, p.speed);
    rig.root.scaling.setAll(scale);
    rig.place(at.x, at.y, at.z, p.yaw + this.yaw);
    rig.apply(p.body.pose(avatarPose({ mode: "walk", speed: p.speed, grounded: true, vy: 0, slide: false, ride: null, phase: p.phase, time: this.time + i * 3, climbT: 0, stride, scale, style, seed: id, idleT: this.time, cup: !foe && !act.mood })));
    const held = p.body.hands(rig, foe ? this.cupOf(1) : null);
    rig.root.computeWorldMatrix(true);
    for (const n of nodes) n.computeWorldMatrix(true);
    const cam = this.scene.activeCamera?.globalPosition ?? this.walker.pose;
    if (foe && this.playing && this.opponentId > 0) people.hide(id);
    else people.write(id, levelAt(Math.hypot(at.x - cam.x, at.z - cam.z), people.level(id)), rig, { phone: false, umbrella: false });
    if (foe && this.playing) {
      const own = this.own.hands(this.walker.avatarView, this.cupOf(0));
      this.toss(this.own, own, 0); this.toss(p.body, held, 1);
      this.fall(dt);
      this.draw([own.cup, held.cup].filter((c) => c !== null), own.ball ?? held.ball);
    }
  }

  /** The empty leaves the hand at the end of a drink. */
  private readonly drank: [boolean, boolean] = [false, false];
  private toss(body: PongBody, held: ReturnType<PongBody["hands"]>, side: Side): void {
    const done = body.act.drink >= R.tossAt, cup = this.cupOf(side);
    if (done && !this.drank[side] && cup) {
      const yaw = this.yaw + (side ? Math.PI : 0), feet = feetAt(toWorld(this.frame, { x: 0, y: 0, z: side ? P.standM : -P.standM }), yaw), [x, y, z] = R.tossV, [cx, cy, cz] = R.inHand, k = (): number => 0.5 + this.rnd();
      this.empties.push({ at: toWorld(feet, { x: cx, y: cy, z: cz }), v: turnOut(feet, { x: x * k(), y, z: z * k() }), yaw, tip: 0, spin: 9 + this.rnd() * 5 });
      if (this.empties.length > 9) this.empties.shift();
    }
    this.drank[side] = done && !held.cup;
  }

  private fall(dt: number): void {
    const low = this.frame.y + C.rimR;
    for (const e of this.empties) {
      if (!e.spin) continue;
      e.v.y -= P.ball.gravity * dt;
      e.at.x += e.v.x * dt; e.at.y += e.v.y * dt; e.at.z += e.v.z * dt;
      e.tip += e.spin * dt;
      if (e.at.y > low || e.v.y > 0) continue;
      e.at.y = low;
      this.events.emit("pong", { what: "floor", speed: 1.5, ...e.at });
      if (e.v.y < -1.2) { e.v.x *= 0.5; e.v.y *= -0.3; e.v.z *= 0.5; e.spin *= 0.6; } else { e.spin = 0; e.tip = Math.PI / 2; }
    }
  }

  // ---- what is drawn ----

  private draw(held: readonly NonNullable<ReturnType<PongBody["hands"]>["cup"]>[], ball: V3 | null = null): void {
    const g = this.game!, props = this.props!, list: CupAt[] = [], mid = C.h / 2;
    for (const side of g.cups) for (const c of side) if (c.up) {
      const k = Math.max(0, 1 - c.hitT / C.wobbleSec);
      list.push({ at: toWorld(this.frame, { x: c.x, y: g.top, z: c.z }), yaw: this.yaw, tip: k * C.wobble * Math.sin(c.hitT * 42), roll: k * C.wobble * 0.6 * Math.sin(c.hitT * 35 + 1), full: true });
    }
    const foot = (at: V3, yaw: number, tip: number): V3 => ({ x: at.x + Math.sin(tip) * mid * Math.sin(yaw), y: at.y - Math.cos(tip) * mid, z: at.z + Math.sin(tip) * mid * Math.cos(yaw) });
    for (const c of held) list.push({ at: foot(c.at, c.yaw, c.tip), yaw: c.yaw, tip: c.tip, full: c.tip < 1 });
    for (const e of this.empties) list.push({ at: foot(e.at, e.yaw, e.tip), yaw: e.yaw, tip: e.tip, full: false });
    props.setCups(list);
    if (!this.playing) { props.setBall(null, 0); props.setMark(null, false); return; }
    const fly = g.phase === "flight" || g.phase === "settle", b = fly ? g.ball.p : null, onTable = b && Math.abs(b.x) < P.table.half && Math.abs(b.z) < P.table.end;
    props.setBall(b ? toWorld(this.frame, b) : ball, this.frame.y + (onTable ? g.top : 0));
    props.shadow.setEnabled(fly);
    const aiming = g.phase === "ready" && g.turn === 0 && this.gather < 0, zone = this.zone, m = meterAt(Math.max(0, this.charge));
    props.setMark(aiming ? toWorld(this.frame, { ...this.mark, y: g.rimY + 0.012 }) : null, this.charge >= 0 && m >= zone.from && m <= zone.to);
  }

  private get zone(): { from: number; to: number } { const h = this.game!.hand(0); return greenZone(Math.hypot(this.mark.x - h.x, this.mark.z - h.z)); }

  /** The bar. */
  private show(): void {
    const g = this.game!;
    this.events.emit("volleyView", { view: pongView({
      phase: g.phase, turn: g.turn, shot: g.shot, throws: P.perTurn, touch: isTouchDevice(), name: this.name, charge: this.charge < 0 ? -1 : meterAt(this.charge), zone: this.zone, made: g.made,
      left: [g.standing(0).length, g.standing(1).length], drinking: g.sunk?.side ?? null, gathering: this.gather >= 0, finishing: !!this.finish, winner: g.winner, said: this.said,
    }) });
  }

  dispose(): void { this.leave(); this.pack(); this.props?.dispose(); this.crew?.people.dispose(); this.crew?.rig.dispose(); }
}

import type { Dash, DashRecords } from "../net/dashBoard";
import { mayReceiveToken } from "../core/relayTrust";
import { sphereContact, type V3 } from "../modes/snow";
import { isMountedHit, isSlapHit } from "../player/mountedStrike";
import { sameSeat, type FurnitureSeat } from "../props/furnitureSeats";
import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Look } from "../player/character";
import type { Walker } from "../player/walker";
import { fetchStatus, isFull } from "../net/lobby";
import { hasRoom, seatSpot } from "../net/seat";
import { aboardAny, HELI_COUNT, padHeli, type HeliPose, type HeliState } from "../net/heli";
import type { WeatherKind } from "../world/weatherMath";
import { clockGap, decodeBots, type BotNews, type BotSwing } from "../net/botWire";
import { BITE_HIT, decodeRelayed, encodePose, parseServerMsg, PING, PONG, type Disguise, type FsaeRest, type NetDrone, type NetPose, type RideCode, type SnowThrow, type SnowThrown, type TagInvited, type TagOut, type TagRefused } from "../net/protocol";
import type { KartOut, KartState } from "../net/kart";
import { matchKey, type MatchGame, type MatchState } from "../net/matches";
import type { TagGame } from "../net/tag";
import { leftBehindDone } from "../net/leftBehind";
import { isIdlePose, nearestDist, poseSendHz, remoteDelayMs } from "../net/sendRate";
import type { HoopScore } from "../net/hoops";
import type { Kick, KickScore } from "../net/kickBoard";
import type { DiscScore } from "../net/discBoard";
import type { SportEvent } from "../net/sports";
import type { RaceTime } from "../net/race";
import { Wanderer } from "../npc/wanderMath";
import type { Graph } from "../props/sidewalkGraph";
import { RemoteKit, RemotePlayer } from "./remotePlayer";

const N = CONFIG.net;
const pageHidden = (): boolean => typeof document !== "undefined" && document.hidden;
export type LobbyState = "connecting" | "online" | "full" | "unavailable" | "quota";
/** What the net needs to do with the FSAE car. */
export interface FsaeHooks {
  mine(): boolean; // whether we are the one driving it
  yield(): void; // get out: someone else has it
  follow(p: { x: number; y: number; z: number; yaw: number; speed: number; vy: number; grounded: boolean } | null, dt: number): void;
  rest(at: FsaeRest | null): void;
}
export interface NetOptions { production?: boolean; url: string; name: string; look?: Look; mobile?: boolean }

// Multiplayer client: sends our pose at a rate based on room occupancy, draws everyone else in the room. Idle until join() is called.
// Pose only for now: NPCs, cars and hits are still each player's own.
export class Net implements System {
  runWhenPaused = true; // stay in the room while the menu is open
  /** Called whenever someone joins or leaves, or we connect or drop: the names of the other players here, and whether we are in. */
  onConnected = () => {};
  onDisconnected = () => {};
  adminPacket(packet:object):void {
    if(this.online && this.opts.url===CONFIG.net.url)this.ws!.send(JSON.stringify(packet));
  }
  onChange: (others: readonly string[], online: boolean) => void = () => {};
  /** The relay explicitly reported that its daily quota was exhausted. */
  onQuota: () => void = () => {};
  /** Someone landed a punch or a ram on us: where they were facing, and which move. */
  onHit: (yaw: number, move: number, from: string) => void = () => {};
  /** Someone in the room said something. */
  onChat: (name: string, text: string, from?: { id: number; x: number; y: number; z: number }) => void = () => {};
  /** Someone new, and real, came in after we did. */
  onJoin: (name: string) => void = () => {};
  onSky: (offset: number, weather: WeatherKind | null) => void = () => {};
  onUnsent: () => void = () => {};
  /** Tag: the room's game (null when none), and invites to us or answers to ours. */
  onTag: (game: TagGame | null, left: number, loser: number | undefined) => void = () => {};
  /** The other players in our tag game, marked on the maps. */
  /** The karting room's races. null: not in a room that has them. */
  onKart: (state: KartState | null) => void = () => {};
  /** The fastest go-kart laps of all time, on coming in and after every change. record: the first was set just now. */
  onKartTop: (board: readonly RaceTime[], record: boolean) => void = () => {};
  tagged: ReadonlySet<number> = new Set();
  onTagNote: (note: TagInvited | TagRefused) => void = () => {};
  onKickBoard: (board: KickScore[], top: KickScore | null) => void = () => {};
  onDiscBoard: (board: DiscScore[], top: DiscScore | null, record: boolean) => void = () => {};
  onRaceBoard: (route: string, board: RaceTime[], record: boolean) => void = () => {};
  onHoopBoard: (board: HoopScore[], top: HoopScore | null, record: boolean) => void = () => {};
  onDashBoard: (board: DashRecords, record?: Dash) => void = () => {};
  /** What another player's ball or disc does, `ago` ms before now if we came in after it. Null: that player is gone. */
  onSport: (id: number, event: SportEvent | null, ago: number) => void = () => {};
  /** How far in the past the others are drawn, ms: what they do has to wait for it too. */
  delayMs: number = N.delayMs;
  private sport: { event: SportEvent; at: number } | null = null; // the last thing we told, for a relay we join halfway
  private passesSport = false; // whether this relay knows what to do with it
  private matchesSupported = false; // whether this relay coordinates multiplayer sport matches
  private matchStates = new Map<string, MatchState>();
  private matchHandlers = new Map<MatchGame, { onState: (s: MatchState) => void; onEvent: (spot: number, id: number, ev: Record<string, unknown>) => void; onFull?: (spot: number) => void }>();
  onSnowThrow: (shot: SnowThrown) => void = () => {};
  /** Shared helicopter h changed. `take` is the rider who now flies, 0 otherwise. Also called with the pad state when we leave the room. */
  onHeli: (h: number, state: HeliState, take: number) => void = () => {};
  helis: HeliState[] = Array.from({ length: HELI_COUNT }, padHeli);
  /** Our drone, while we fly it: sent with our pose so the room draws it, and us piloting it. */
  droneSource: () => NetDrone | null = () => null;
  private fsaeHooks: FsaeHooks | null = null;
  private fsaeRest: FsaeRest | null | undefined; // the last word from the room, kept in case the car is not built yet
  /** The one FSAE car, shared by the room. */
  set fsae(hooks: FsaeHooks) {
    this.fsaeHooks = hooks;
    if (this.fsaeRest !== undefined) hooks.rest(this.fsaeRest);
  }
  /** How many helicopters the relay keeps: 1 for a relay from before there were several, until it names one by index. The rest fly by local rules. */
  sharedHelis = 1;
  private ws: WebSocket | null = null;
  private connection: LobbyState = "connecting";
  private quotaUntil = 0;
  private readonly key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join(""); // tells the relay a new connection is us again
  private openedAt = 0; // when the current connection opened, 0 before that
  private downAt = 0; // when the connection was lost, 0 while it is fine
  private quiet = 0; // seconds of play since the relay last said anything
  private pingWait = 0;
  private pings = false; // whether this relay answers PING
  private room: string | null = null;
  private remotes = new Map<number, RemotePlayer>();
  private left: { who: RemotePlayer; age: number; walk: Wanderer | null }[] = []; // players who went: they stay on as wandering NPCs for a while, so nobody blinks out of the world
  private silentLeft = new Map<string, number>(); // players who left before ever sending a pose, so repeat idle kicks do not re-announce them
  private kit: RemoteKit | null = null; // built when the first player appears
  private selfId = 0;
  private social = false;
  private sendT = 0;
  private lastFlags = "";
  private lastPose: NetPose | null = null;
  private seats = new Map<number, number>(); // passenger id to driver id, for everyone in the room
  private boardWait = 0; // seconds until another board request may go out
  private retry: ReturnType<typeof setTimeout> | null = null;
  heightAt: (x: number, z: number, y?: number) => number = () => 0; // y: the height of whoever asks, for the level they are on
  /** Where feet go, patios and bridges included: the relay does not know how high the ground is under a fake player. */
  floorAt: (x: number, z: number) => number = () => 0;
  private struck = new Map<number, number>(); // when we last hit whom, ms
  private botGap = Infinity; // our clock minus the relay's, ms
  private swings: (BotSwing & { due: number })[] = []; // punches fake players throw at us, waiting for the moment we see them
  /** The sidewalks, for players who left to stroll along. Null until the map is loaded: they stand until then. */
  walkGraph: Graph | null = null;

  constructor(private scene: Scene, private walker: Walker, private opts: NetOptions) {
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", this.onVisibility);
  }

  get name(): string { return this.opts.name; }
  /** Our id in the room, 0 when not in one. */
  get id(): number { return this.online ? this.selfId : 0; }
  /** Where another player is drawn now (feet), for the helicopter to follow its pilot. */
  poseOf(id: number): { x: number; y: number; z: number; yaw: number } | null { return this.remotes.get(id)?.shown ?? null; }
  playerOf(id: number): RemotePlayer | undefined { return this.remotes.get(id); }
  nameOf(id: number): string { return this.remotes.get(id)?.name ?? "someone"; }
  /** Whether the relay decides who flies helicopter h. */
  sharesHeli(h: number): boolean { return this.online && h < this.sharedHelis; }
  heliBoard(h: number): void { if (this.sharesHeli(h)) this.ws!.send(JSON.stringify(h ? { t: "hboard", h } : { t: "hboard" })); }
  heliLeave(h: number, grounded: boolean, at: HeliPose | null): void { if (this.sharesHeli(h)) this.ws!.send(JSON.stringify(h ? { t: "hleave", h, grounded, at } : { t: "hleave", grounded, at })); }
  private setHeli(h: number, state: HeliState, take: number): void {
    this.helis[h] = state;
    for (const [id, r] of this.remotes) r.hidden = aboardAny(this.helis, id) >= 0; // they are inside one
    this.onHeli(h, state, take);
  }
  // The socket can open a frame or more before the new room sends our player id.
  get roomSettled(): boolean {
    return this.room === null || this.downAt > 0 || (this.connection === "online" ? this.selfId !== 0 : this.connection !== "connecting");
  }

  get lobbyState(): LobbyState { return this.connection; }
  /** A short connection warning for the HUD, empty while all is well. */
  get notice(): string {
    if (this.connection === "quota") return "";
    if (!this.downAt) return this.online && this.pings && this.quiet > N.weakSec ? "WEAK CONNECTION" : "";
    if (this.connection === "full") return "LOBBY FULL, WAITING";
    return performance.now() - this.downAt > N.warnSec * 1000 ? "RECONNECTING…" : "";
  }
  get online(): boolean { return this.ws?.readyState === WebSocket.OPEN; }
  /** Where each other player is drawn now, for the maps. */
  get positions(): { id: number; name: string; x: number; z: number; mobile: boolean; tag: boolean; bot: boolean }[] {
    return [...this.remotes].flatMap(([id, r]) => (r.shown ? [{ id, name: r.name, x: r.shown.x, z: r.shown.z, mobile: r.mobile, tag: this.tagged.has(id), bot: r.bot }] : []));
  }
  tourSeat: (id: number) => FurnitureSeat | undefined = () => undefined;
  tourOccupied(id: number): boolean {
    for (const player of this.remotes.values()) if (player.tourSeat === id) return true;
    return false;
  }
  furnitureOccupied(x: number, y: number, z: number): boolean {
    for (const player of this.remotes.values()) {
      const p = player.shown;
      if (p?.seatHeight && sameSeat(p, { x, y, z })) return true;
    }
    return false;
  }

  /** Other players driving cars, as drawn now, with which axles slide: for their skid marks and tire smoke on our screen. */
  get cars(): { id: number; x: number; y: number; z: number; yaw: number; speed: number; front: number; rear: number }[] {
    return [...this.remotes].flatMap(([id, r]) => {
      const p = r.shown;
      return p && p.ride === 3 && !r.hidden ? [{ id, x: p.x, y: p.y, z: p.z, yaw: p.yaw, speed: p.speed, front: +!!p.skid?.front, rear: +!!p.skid?.rear }] : [];
    });
  }

  get others(): string[] { return [...this.remotes.values()].map((r) => r.name); }

  /** Enter a room and reconnect if the connection drops, until leave(). */
  join(room: string): void {
    if (this.room === room) return;
    this.leave();
    this.room = room;
    if (Date.now() < this.quotaUntil) {
      this.connection = "quota";
      this.retry = setTimeout(() => this.retryConnect(), this.quotaUntil - Date.now());
    } else this.connect();
  }

  /** Solo players stay offline when crossing a room boundary. */
  transfer(room: string): void {
    if (this.room) this.join(room);
  }

  leave(): void {
    this.room = null;
    this.connection = "connecting";
    this.downAt = 0;
    if (this.retry) clearTimeout(this.retry);
    this.retry = null;
    const ws = this.ws;
    this.ws = null;
    ws?.close();
    this.clear();
    this.changed();
  }

  /** Our own ride as another player would see it, or null on foot. */
  private mine(): { x: number; y: number; z: number; yaw: number; speed: number; ride: RideCode } | null {
    const p = this.walker.pose, s = this.walker.netState;
    return s.ride ? { x: p.x, y: p.y, z: p.z, yaw: s.yaw, speed: s.speed, ride: s.ride } : null;
  }

  /** A driver's ride, wherever they are: ours, or a remote's as drawn now. */
  private rideOf(id: number): { x: number; y: number; z: number; yaw: number; speed: number; ride: RideCode } | null {
    if (id === this.selfId) return this.mine();
    const s = this.remotes.get(id)?.shown;
    return s && s.ride ? s : null;
  }

  /** Server says `id` now sits with driver `on`, or (0) got off. */
  private seated(id: number, on: number): void {
    if (on) this.seats.set(id, on); else this.seats.delete(id);
    const anchor = (d: number) => () => { const r = this.rideOf(d); return r ? { ...r, ...seatSpot(r.x, r.z, r.yaw, r.ride) } : null; };
    if (id === this.selfId) {
      if (!on) { this.walker.leaveSeat(); return; }
      const r = this.rideOf(on);
      if (r) this.walker.board(r.ride === 3 ? CONFIG.car : r.ride === 2 ? CONFIG.bike : CONFIG.scooter, anchor(on));
      else this.seats.delete(id); // their ride is not on our screen yet: stay out and let them ask again
      if (!r && this.online) this.ws!.send(JSON.stringify({ t: "unboard" }));
      return;
    }
    const r = this.remotes.get(id);
    if (r) r.anchor = on ? () => this.rideOf(on) : null;
  }

  private seatedWith(driver: number): number { let n = 0; for (const d of this.seats.values()) if (d === driver) n++; return n; }

  /** The ride of a player close enough to climb onto that has room, if any. */
  private rideTarget(): number {
    if (!this.online || this.walker.onFootOnly || this.seats.has(this.selfId) || this.walker.riding || this.walker.squirrel || this.walker.indoors) return 0;
    const p = this.walker.pose;
    let best = 0, near: number = CONFIG.rides.mountRange;
    for (const [id, r] of this.remotes) {
      const s = r.shown;
      if (!s || !s.ride || s.fsae || s.kart !== undefined || this.seats.has(id) || !hasRoom(s.ride, this.seatedWith(id))) continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < near && Math.abs(s.y - p.y) < 2) { best = id; near = d; }
    }
    return best;
  }

  /** What E would do about another player's ride right now: "Ride with Ann", or "Get off" while seated, or nothing. */
  seatOffer(): string {
    if (this.seats.has(this.selfId)) return "Get off";
    const id = this.rideTarget();
    return id ? `Ride with ${this.remotes.get(id)!.name}` : "";
  }

  /** E: climb onto the nearest ride that has room, or get off. True when it did something. */
  seatAction(): boolean {
    if (this.seats.has(this.selfId)) { if (this.online) this.ws!.send(JSON.stringify({ t: "unboard" })); this.seated(this.selfId, 0); return true; }
    const id = this.rideTarget();
    if (!id || this.boardWait > 0) return false;
    this.boardWait = 0.5;
    this.ws!.send(JSON.stringify({ t: "board", to: id }));
    return true;
  }

  /** The standing player nearest to (x, z) within `reach` and in front (dot of direction with yaw at least cosMin of the distance), on about the same floor as y. */
  private target(x: number, y: number, z: number, reach: number, yaw: number | null, cosMin: number, mounted = false): { id: number; x: number; y: number; z: number } | null {
    let best: { id: number; x: number; y: number; z: number } | null = null, near = reach;
    const floorTolerance = mounted ? CONFIG.avatar.mountedStrike.floorTolerance : CONFIG.colliders.personH;
    for (const [id, r] of this.remotes) {
      const s = r.shown;
      if (!s || s.down || this.seats.has(id) || Math.abs(s.y - y) >= floorTolerance) continue;
      if (mounted && (r.hidden || s.squirrel || s.ride === 3 || (!this.social && s.ride))) continue;
      const dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz);
      if (d < near && (yaw === null || dx * Math.sin(yaw) + dz * Math.cos(yaw) >= d * cosMin)) { best = { id, x: s.x, y: s.y, z: s.z }; near = d; }
    }
    return best;
  }

  /** A standing player within punching reach of feet at (x, y, z), if any: the same test as for the crowd. */
  inReach(x: number, y: number, z: number): { x: number; y: number; z: number } | null {
    return this.online ? this.target(x, y, z, CONFIG.avatar.punch.reach, null, 0) : null;
  }

  /** A swing from (x, y, z) facing yaw lands on the nearest player in front, if any. True when it hit someone. */
  strike(x: number, y: number, z: number, yaw: number, move: number, reach: number, cosMin: number): boolean {
    const mounted = isMountedHit(move);
    const t = this.online ? this.target(x, y, z, reach, yaw, cosMin, mounted) : null;
    if (!t) return false;
    const wireMove = mounted && !this.social ? (isSlapHit(move) ? 2 : 0) : move;
    this.sendHit(t.id, yaw, wireMove);
    return true;
  }

  /** A bike or scooter floors fake players on contact, as it does the crowd. True when it got one. */
  rideInto(x: number, y: number, z: number, yaw: number): boolean {
    const H = CONFIG.crowd.hit, t = this.online ? this.target(x, y, z, H.reach, yaw, H.closing) : null;
    if (!t || !this.remotes.get(t.id)!.bot) return false;
    this.sendHit(t.id, yaw, H.launch);
    return true;
  }

  /** A squirrel at feet (x, y, z) facing yaw bites the nearest player within biteReach. True when it got someone. */
  bite(x: number, y: number, z: number, yaw: number): boolean {
    const t = this.online ? this.target(x, y, z, CONFIG.squirrelActions.biteReach, null, 0) : null;
    if (!t) return false;
    this.sendHit(t.id, yaw, BITE_HIT);
    return true;
  }

  /** Whether this relay supports multiplayer sport matches (pong, spike, volley, frisbee). */
  get matchesReady(): boolean { return this.online && this.matchesSupported; }
  matchOf(game: MatchGame, spot: number): MatchState | null { return this.matchStates.get(matchKey(game, spot)) ?? null; }
  setMatchHandler(game: MatchGame, handler: { onState: (s: MatchState) => void; onEvent: (spot: number, id: number, ev: Record<string, unknown>) => void; onFull?: (spot: number) => void }): void {
    this.matchHandlers.set(game, handler);
  }
  joinMatch(game: MatchGame, spot: number): void { if (this.matchesReady) this.ws!.send(JSON.stringify({ t: "mjoin", game, spot })); }
  leaveMatch(game: MatchGame, spot: number): void { if (this.matchesReady) this.ws!.send(JSON.stringify({ t: "mleave", game, spot })); }
  sendMatchEvent(game: MatchGame, spot: number, ev: Record<string, unknown>): void { if (this.matchesReady) this.ws!.send(JSON.stringify({ t: "mevt", game, spot, ev })); }

  sendKart(msg: KartOut): void {
    if (this.online) this.ws!.send(JSON.stringify(msg));
  }

  sendTag(msg: TagOut): void {
    if (this.online) this.ws!.send(JSON.stringify(msg));
  }

  /** Tell the room what our ball or disc does. */
  tellSport(event: SportEvent): void {
    if (event.g === "off" && !this.sport) return;
    this.sport = event.g === "off" ? null : { event, at: performance.now() };
    if (this.online && this.passesSport) this.ws!.send(JSON.stringify({ t: "sport", ...event }));
  }

  throwSnowball(shot: SnowThrow): void {
    if (this.online) this.ws!.send(JSON.stringify(shot));
  }

  /** The login token to send along, only to a relay we trust with it. */
  private login(token: string | null): { token?: string } { return token && mayReceiveToken(this.opts.url, import.meta.env.DEV) ? { token } : {}; }

  /** Find the first player along the ball's path before it reaches a wall or the ground. */
  snowballContact(from: V3, to: V3, limit: number, thrower: number | null): number | null {
    const C = CONFIG.snow;
    let closestId: number | null = null;
    let closest = limit;
    const check = (id: number, p: V3, sitting: boolean): void => {
      for (const height of C.playerHitCenters) {
        const y = p.y + height * (sitting ? C.seatedHitScale : 1);
        const fraction = sphereContact(from, to, { x: p.x, y, z: p.z }, C.playerHitRadius + C.ballRadius);
        if (fraction !== null && fraction <= 1 && fraction < closest) {
          closest = fraction;
          closestId = id;
        }
      }
    };
    if (thrower !== null && this.walker.enabled && !this.walker.down && !this.walker.riding && !this.walker.squirrel) {
      check(this.selfId, this.walker.pose, !!this.walker.sitting);
    }
    for (const [id, remote] of this.remotes) {
      const p = remote.shown;
      if (id === thrower || !p || p.down || p.ride || p.squirrel || remote.hidden || this.seats.has(id)) continue;
      check(id, p, !!p.seatHeight);
    }
    return closestId;
  }

  snowballHit(id: number, yaw: number): void {
    if (this.online) this.sendHit(id, yaw, 0);
  }

  askDash(): void { if (this.online) this.ws!.send(JSON.stringify({ t: "tdask" })); }
  startDash(dist: Dash): void { if (this.online) this.ws!.send(JSON.stringify({ t: "tdstart", dist })); }
  postDash(dist: Dash, sec: number, token: string | null): void { if (this.online) this.ws!.send(JSON.stringify({ t: "tdtime", dist, sec, ...this.login(token) })); }
  askHoops(): void { if (this.online) this.ws!.send(JSON.stringify({ t: "bask" })); }
  postHoops(points: number, token: string | null): void { if (this.online) this.ws!.send(JSON.stringify({ t: "bscore", points, ...this.login(token) })); }
  askKicks(start = false): void { if (this.online) this.ws!.send(JSON.stringify({ t: "kask", ...(start ? { start } : {}) })); }
  postKick(kick: Kick, token: string | null): void { if (this.online) this.ws!.send(JSON.stringify({ t: "kick", ...kick, ...this.login(token) })); }
  askDiscs(start = false): void { if (this.online) this.ws!.send(JSON.stringify({ t: "dask", ...(start ? { start } : {}) })); }
  postDiscs(throws: readonly number[], token: string | null): void { if (this.online) this.ws!.send(JSON.stringify({ t: "disc", throws, ...this.login(token) })); }
  askRace(route: string): void { if (this.online) this.ws!.send(JSON.stringify({ t: "rask", route })); }
  postRace(route: string, sec: number, token: string | null): void {
    if (this.online) this.ws!.send(JSON.stringify({ t: "rtime", route, sec, ...this.login(token) }));
  }

  private sendHit(id: number, yaw: number, move: number): void {
    const now = performance.now();
    if (now - (this.struck.get(id) ?? -Infinity) < N.hitGapMs) return; // a bumper strikes every frame until they are seen to fall, and the relay cuts off a flood
    this.struck.set(id, now);
    this.ws!.send(JSON.stringify({ t: "hit", to: id, yaw, move }));
  }

  /** Send a chat line to the room with the login token the relay checks. */
  say(text: string, token: string | null): void {
    if (!this.online) return;
    const trusted = mayReceiveToken(this.opts.url, import.meta.env.DEV);
    this.ws!.send(JSON.stringify({ t: "say", text, ...(trusted && token ? { token } : {}) }));
  }

  /** Admin only (the relay checks the token): set the room's clock offset and held weather. */
  setSky(offset: number, weather: WeatherKind | null, token: string | null): void {
    if (this.online && token && mayReceiveToken(this.opts.url, import.meta.env.DEV)) this.ws!.send(JSON.stringify({ t: "sky", offset, weather, token }));
  }

  /** Admin only (the relay checks the token): pose as the Chancellor or Mr. C, or null to restore your own look. */
  setDisguise(disguise: Disguise, token: string | null): void {
    if (!this.online) return;
    if (disguise === null) { this.ws!.send(JSON.stringify({ t: "disguise", disguise: null })); return; }
    if (token && mayReceiveToken(this.opts.url, import.meta.env.DEV)) this.ws!.send(JSON.stringify({ t: "disguise", disguise, token }));
  }

  /** Account identity changed: tell the room. */
  setName(name: string): void {
    this.opts = { ...this.opts, name };
    this.hi();
  }

  /** The character screen changed our look: tell the room. */
  setLook(look: Look): void {
    this.opts = { ...this.opts, look };
    this.hi();
  }

  private hi(): void {
    if (this.online) this.ws!.send(JSON.stringify({ t: "hi", name: this.opts.name, look: this.opts.look ?? null, social: true, ...(this.opts.mobile ? { mobile: true } : {}) }));
  }

  private connect(): void {
    const room = this.room;
    if (room === null) return;
    this.retry = null;
    this.connection = "connecting";
    const ws = (this.ws = new WebSocket(`${this.opts.url}?room=${encodeURIComponent(room)}&key=${this.key}&bots=1${this.opts.production ? "&build=production" : ""}`));
    ws.binaryType = "arraybuffer";
    this.openedAt = this.quiet = this.pingWait = 0;
    this.pings = this.passesSport = this.matchesSupported = false;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.connection = "online";
      this.quotaUntil = 0;
      this.openedAt = performance.now();
      this.sendT = 0;
      this.lastFlags = "";
      this.lastPose = null;
      this.hi();
      this.onConnected();
      this.changed();
    };
    ws.onmessage = (e) => { if (this.ws === ws) this.onMessage(e.data as string | ArrayBuffer); };
    ws.onclose = () => void this.lost(ws, room);
  }

  private readonly onVisibility = (): void => {
    if (pageHidden() || this.room === null || this.ws || this.retry) return;
    this.retryConnect();
  };

  private retryConnect(): void {
    this.retry = null;
    if (this.room === null || this.ws || pageHidden()) return;
    if (Date.now() < this.quotaUntil) {
      this.connection = "quota";
      this.retry = setTimeout(() => this.retryConnect(), this.quotaUntil - Date.now());
      return;
    }
    this.connect();
  }

  /** The connection closed or went dead. Everyone stays where they were for a moment, since most drops are over in a second or two. */
  private async lost(ws: WebSocket, room: string): Promise<void> {
    if (this.ws !== ws) return; // we left on purpose
    this.ws = null;
    ws.close(); // a dead one can take a minute to notice by itself
    this.connection = "connecting";
    this.downAt ||= performance.now();
    this.onDisconnected(); // hold analytics until the next connection, so beats are not dropped
    if (!this.selfId) { this.clear(); this.changed(); } // nothing to hold on to
    if (pageHidden()) { this.connection = "unavailable"; return; } // wait until the tab returns instead of looping idle kicks
    if (this.openedAt && performance.now() - this.openedAt > N.steadySec * 1000) { this.connect(); return; }
    const status = await fetchStatus(this.opts.url, room);
    if (this.room !== room || this.ws || this.retry) return; // the player may have returned to the title during the request
    if (pageHidden()) { this.connection = "unavailable"; return; }
    if (status === "quota") {
      const reset = new Date();
      this.quotaUntil = reset.setUTCHours(24, 0, 0, 0);
      this.connection = "quota";
      this.retry = setTimeout(() => this.retryConnect(), this.quotaUntil - Date.now());
      this.onQuota();
      return;
    }
    this.connection = status && isFull(status) ? "full" : "unavailable";
    this.retry = setTimeout(() => this.retryConnect(), (this.connection === "full" ? N.statusPollSec : N.retrySec) * 1000);
  }

  /** Notice a connection that died without closing, as when a phone changes network, and stop waiting for one that does not come back. */
  private watch(dt: number): void {
    if (this.downAt && this.selfId && performance.now() - this.downAt > N.holdSec * 1000) { this.clear(); this.changed(); }
    const ws = this.ws;
    if (!ws || this.room === null) return;
    this.quiet += dt;
    if (this.quiet > N.deadSec && (this.pings || !this.online)) { void this.lost(ws, this.room); return; }
    this.pingWait -= dt;
    if (this.pings && this.online && this.quiet > N.pingSec && this.pingWait <= 0) { this.pingWait = N.pingSec; ws.send(PING); }
  }

  private onMessage(data: string | ArrayBuffer): void {
    const now = performance.now();
    this.quiet = 0;
    if (data === PONG) return;
    if (typeof data !== "string") {
      const news = decodeBots(data);
      if (news) { this.botNews(news, now); return; }
      const m = decodeRelayed(data);
      if (!m || m.id === this.selfId) return;
      const remote = this.remotes.get(m.id);
      if (!remote) return;
      remote.push(m.pose, now);
      const sitting = this.walker.sitting;
      // Resolve simultaneous arrivals consistently, even before either client has drawn the other sitting.
      if (sitting && m.id < this.selfId && m.pose.seatHeight && (sitting.tour ? sitting.tour.id === m.pose.tourSeat : sameSeat(sitting, m.pose))) this.walker.stand();
      return;
    }
    const m = parseServerMsg(data);
    if (!m) return;
    if (m.t === "seat") { this.seated(m.id, m.on); return; }
    if (m.t === "fsae") { this.fsaeHooks?.rest((this.fsaeRest = m.at)); return; }
    if (m.t === "heli") { if (m.h !== undefined) this.sharedHelis = HELI_COUNT; this.setHeli(m.h ?? 0, m.state, m.take); return; }
    if (m.t === "snow") { if (m.id !== this.selfId) this.onSnowThrow(m); return; }
    if (m.t === "sport") { const { t: _t, id, ago, ...event } = m; if (id !== this.selfId) this.onSport(id, event, ago ?? 0); return; }
    if (m.t === "kboard") { this.onKickBoard(m.board, m.top); return; }
    if (m.t === "dboard") { this.onDiscBoard(m.board, m.top, m.record === true); return; }
    if (m.t === "rboard") { this.onRaceBoard(m.route, m.board, m.record === true); return; }
    if (m.t === "tdboard") { this.onDashBoard(m.board, m.record); return; }
    if (m.t === "bboard") { this.onHoopBoard(m.board, m.top, m.record === true); return; }
    if (m.t === "unsent") { this.onUnsent(); return; }
    if (m.t === "kart") { this.onKart(m.state); return; }
    if (m.t === "match") {
      const { t: _t, ...state } = m, key = matchKey(state.game, state.spot);
      if (state.host === 0) this.matchStates.delete(key); else this.matchStates.set(key, state);
      this.matchHandlers.get(state.game)?.onState(state);
      return;
    }
    if (m.t === "mevt") { if (m.id !== this.selfId) this.matchHandlers.get(m.game)?.onEvent(m.spot, m.id, m.ev); return; }
    if (m.t === "mfull") { this.matchHandlers.get(m.game)?.onFull?.(m.spot); return; }
    if (m.t === "ktop") { this.onKartTop(m.board, m.record === true); return; }
    if (m.t === "tag") { this.onTag(m.game, m.left ?? 0, m.loser); return; }
    if (m.t === "tinvited" || m.t === "trefused") { this.onTagNote(m); return; }
    if (m.t === "sky") { this.onSky(m.offset, m.weather); return; }
    if (m.t === "say") {
      if (m.id === this.selfId) return;
      const who = this.remotes.get(m.id), at = who?.shown;
      who?.say(m.text);
      this.onChat(m.name, m.text, at ? { id: m.id, x: at.x, y: at.y, z: at.z } : undefined);
      return;
    }
    if (m.t === "hit") { this.onHit(m.yaw, m.move, this.nameOf(m.from)); return; }
    if (m.t === "hello") {
      if (this.selfId) { this.clear(); this.changed(); } // back after a drop: the relay now lists everyone afresh
      this.downAt = 0;
      this.pings = m.ping === true;
      this.selfId = m.id;
      this.social = m.social === true;
      this.passesSport = m.sports === true;
      this.matchesSupported = m.matches === true;
      if (this.sport && this.passesSport) this.ws!.send(JSON.stringify({ t: "sport", ...this.sport.event, ago: performance.now() - this.sport.at }));
      return;
    }
    if (m.t === "leave") { this.retire(m.id); this.seats.delete(m.id); this.changed(); return; }
    if (m.id === this.selfId) return;
    // The relay lists who was already there before it sends the car, so a join after that is someone arriving.
    const capMs = CONFIG.leftBehind.capSec * 1000;
    const silentAt = this.silentLeft.get(m.name);
    if (silentAt !== undefined && now - silentAt >= capMs) this.silentLeft.delete(m.name);
    const back = this.left.some((l) => l.who.name === m.name) || this.silentLeft.has(m.name); // they only lost their connection for a moment
    if (!m.bot && !back && !this.remotes.has(m.id) && this.fsaeRest !== undefined) this.onJoin(m.name);
    this.remove(m.id); // a join for someone we know is a new look
    for (const l of this.left) if (l.who.name === m.name) l.age = Infinity; // they are back: the real one replaces the NPC they left (it goes on the next update)
    this.silentLeft.delete(m.name);
    this.kit ??= new RemoteKit(this.scene);
    const rp = new RemotePlayer(this.scene, this.kit, m.id, m.name, m.look, (x, z, y) => this.heightAt(x, z, y), m.disguise ?? null, m.mobile === true, m.bot === true);
    rp.hidden = aboardAny(this.helis, m.id) >= 0;
    const d = this.seats.get(m.id);
    if (d) rp.anchor = () => this.rideOf(d); // they were already riding along when we arrived
    if (!m.bot) { this.lastPose = null; this.lastFlags = ""; } // send an idle pose right away so the newcomer sees us
    this.remotes.set(m.id, rp);
    this.changed();
  }

  /** What the fake players do over the next second. It replaces whatever they were going to do from then on. */
  private botNews({ t, tracks, swings }: BotNews, now: number): void {
    this.botGap = clockGap(this.botGap, t, now);
    const from = t + this.botGap;
    for (const { id, poses } of tracks) {
      const r = this.remotes.get(id);
      if (!r) continue;
      r.cancelFrom(from);
      this.swings = this.swings.filter((s) => s.from !== id || s.due < from);
      poses.forEach(({ h, ...p }, i) => r.push({ ...p, y: this.floorAt(p.x, p.z) + h, glide: false, squirrel: false }, from + i * CONFIG.bot.sampleMs));
    }
    for (const s of swings) if (s.to === this.selfId) this.swings.push({ ...s, due: from + s.at });
  }

  /** A fake player's punch lands if we still stand where it swings, on our screen. */
  private takeSwings(now: number): void {
    if (!this.swings.length) return;
    const due = this.swings.filter((s) => s.due <= now), me = this.walker.pose;
    this.swings = this.swings.filter((s) => s.due > now);
    if (this.seats.has(this.selfId)) return; // nobody gets punched off the back of a ride
    for (const s of due) {
      const p = this.remotes.get(s.from)?.shown;
      if (p && !this.walker.indoors && Math.hypot(p.x - me.x, p.z - me.z) < CONFIG.avatar.punch.reach && Math.abs(p.y - me.y) < CONFIG.colliders.personH) {
        this.onHit(s.yaw, s.move, this.nameOf(s.from));
        if (this.tagged.has(s.from)) this.sendTag({ t: "tgot", from: s.from });
      }
    }
  }

  /** Real players only: fake ones do not make anybody send less or see a smaller crowd. */
  private get people(): RemotePlayer[] { return [...this.remotes.values()].filter((r) => !r.bot); }

  /** Someone came or went, or our connection changed. */
  private changed(): void {
    this.onChange(this.people.map((r) => r.name), this.online);
  }

  private remove(id: number): void {
    this.remotes.get(id)?.dispose();
    this.remotes.delete(id);
  }

  /** Someone left: their avatar turns into an NPC where they stood. */
  private retire(id: number): void {
    const r = this.remotes.get(id);
    this.onSport(id, null, 0);
    this.remotes.delete(id);
    if (!r) return;
    const now = performance.now(), pose = r.retire(now);
    if (!pose) {
      if (!r.bot) {
        const capMs = CONFIG.leftBehind.capSec * 1000;
        for (const [name, at] of this.silentLeft) if (now - at >= capMs) this.silentLeft.delete(name);
        this.silentLeft.set(r.name, now);
      }
      r.dispose();
      return;
    }
    const ground = this.heightAt(pose.x, pose.z, pose.y), L = CONFIG.leftBehind;
    const walks = pose.seatHeight === undefined && Math.abs(pose.y - ground) < 0.6; // not in a chair, not on a roof or bridge
    this.left.push({ who: r, age: 0, walk: walks ? new Wanderer(pose.x, pose.z, pose.yaw, this.walkGraph, L) : null });
  }

  private clear(): void {
    this.onDisconnected();
    this.social = false;
    this.struck.clear();
    this.botGap = Infinity;
    this.swings = [];
    this.onTag(null, 0, undefined);
    this.onKart(null);
    for (const prev of this.matchStates.values()) {
      const empty: MatchState = { ...prev, seats: prev.seats.map(() => null), host: 0 };
      this.matchHandlers.get(prev.game)?.onState(empty);
    }
    this.matchStates.clear();
    this.matchesSupported = false;
    this.selfId = 0;
    this.fsaeRest = undefined;
    this.fsaeHooks?.follow(null, 0);
    this.seats.clear();
    this.sharedHelis = 1;
    this.helis.forEach((s, h) => { if (s.phase !== "parked" || s.pilot) this.setHeli(h, padHeli(), 0); }); // the room is gone: the helicopters are back to their own
    this.walker.leaveSeat();
    for (const [id, r] of this.remotes) { this.onSport(id, null, 0); r.dispose(); }
    this.remotes.clear();
    for (const l of this.left) l.who.dispose();
    this.left = [];
    this.silentLeft.clear();
  }

  update(dt: number): void {
    const now = performance.now();
    this.boardWait = Math.max(0, this.boardWait - dt);
    this.watch(dt);
    const p = this.walker.pose;
    const realCount = this.people.length;
    const closeDelayMs = this.delayMs = remoteDelayMs(0, realCount, N);
    const otherPositions: { x: number; y: number; z: number }[] = [];
    for (const r of this.remotes.values()) {
      const distM = r.shown ? Math.hypot(r.shown.x - p.x, r.shown.y - p.y, r.shown.z - p.z) : Infinity;
      if (!r.bot && r.shown) otherPositions.push(r.shown);
      r.update(dt, now, remoteDelayMs(distM, realCount, N), this.tourSeat);
    }
    const sendHz = poseSendHz(nearestDist(p, otherPositions), realCount, N);
    const sendInterval = 1 / sendHz;
    this.takeSwings(now - closeDelayMs);
    const me = this.walker.body.position;
    this.left = this.left.filter((l) => {
      l.age += dt;
      if (l.walk) {
        const w = l.walk;
        w.step(dt);
        l.who.push({ x: w.x, y: this.floorAt(w.x, w.z), z: w.z, yaw: w.yaw, speed: w.speed, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false }, now);
      }
      const at = l.who.shown;
      const distM = at ? Math.hypot(at.x - me.x, at.y - me.y, at.z - me.z) : Infinity;
      l.who.update(dt, now, remoteDelayMs(distM, realCount, N));
      const gone = leftBehindDone(l.age, at ? Math.hypot(at.x - me.x, at.z - me.z) : Infinity);
      if (gone) l.who.dispose();
      return !gone;
    });
    this.shareFsae(dt);
    if (!this.online) return;
    this.sendT += dt;
    const s = this.walker.netState, pose: NetPose = { x: p.x, y: p.y, z: p.z, ...s };
    if (this.social && this.walker.sitting?.tour) pose.tourSeat = this.walker.sitting.tour.id;
    if (s.ride === 3 && s.kart === undefined && this.fsaeHooks?.mine()) pose.fsae = true;
    const drone = this.droneSource();
    if (drone) { // the body stands parked while the drone flies: no gait, no fall
      pose.drone = drone;
      if (!s.ride) { pose.speed = 0; pose.vy = 0; pose.grounded = true; pose.slide = pose.glide = false; }
    }
    if (!this.social) {
      pose.fsae = undefined;
      pose.kart = undefined;
      pose.seatHeight = undefined;
      pose.emote = undefined;
      pose.mountedStrike = undefined;
    }
    const flags = `${+s.down}${+s.punch}${s.ride}:${pose.seatHeight ?? 0}:${pose.tourSeat ?? -1}:${pose.emote ?? ""}:${pose.mountedStrike ?? ""}:${s.web?.mode ?? 0}${s.web?.hand ?? 0}${s.web?.zip ?? ""}:${s.roll ?? ""}:${drone ? 1 : 0}:${s.kart ?? ""}`; // a swing or a fall is shorter than a send interval, so a change goes out at once
    const idle = s.kart === undefined && isIdlePose(this.lastPose, pose, N);
    const every = s.kart !== undefined ? 1 / CONFIG.kart.sendHz : idle ? N.idleHeartbeatSec : sendInterval; // wheel to wheel, five a second is too coarse
    if (this.sendT < every && flags === this.lastFlags) return;
    this.lastFlags = flags;
    this.lastPose = pose.drone ? { ...pose, drone: { ...pose.drone } } : { ...pose };
    this.sendT = !idle && this.sendT >= every && this.sendT < every * 2 ? this.sendT - every : 0;
    this.ws!.send(encodePose(pose));
  }

  /** Move our copy of the FSAE car with whoever else is driving it. Two who climbed in at once: the lower id keeps it. */
  private shareFsae(dt: number): void {
    const hooks = this.fsaeHooks;
    if (!hooks) return;
    let driver: RemotePlayer | null = null;
    for (const r of this.remotes.values()) if (r.shown?.fsae && (!driver || r.id < driver.id)) driver = r;
    if (driver && hooks.mine() && driver.id < this.selfId) hooks.yield();
    hooks.follow(driver?.shown ?? null, dt);
  }

  dispose(): void {
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", this.onVisibility);
    this.leave();
  }
}

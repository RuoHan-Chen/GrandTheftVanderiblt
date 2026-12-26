import { cleanTagGame, type TagGame } from "./tag";
import type { V3 } from "../modes/snow";
import { DASHES, isDash, type Dash, type DashRecords, type DashTime } from "./dashBoard";
import { HOOP_MAX_POINTS, type HoopScore } from "./hoops";
import type { Kick, KickScore } from "./kickBoard";
import { cleanThrows, type DiscScore } from "./discBoard";
import { cleanAgo, cleanSport, type SportEvent } from "./sports";
import { RACE_MAX_SEC, RACE_MIN_SEC, type RaceTime } from "./race";
import { MOUNTED_KICK, MOUNTED_STRIKES, type MountedStrike } from "../player/mountedStrike";
import { EMOTES, type Emote } from "../player/emotes";
import { BIKES, SCOOTERS } from "../player/rideFit";
import { WEATHER_KINDS, type WeatherKind } from "../world/weatherKinds";
import { heliIndex, type HeliPose, type HeliState } from "./heli";
import { K1_GRID_SLOTS } from "../../shared/k1Track";
import { KART_LAPS, KART_MIN_LAP_SEC, KART_RACE_MAX_SEC, type KartEntry, type KartMode, type KartMsg, type KartOut, type KartRacer, type KartState, type KartTopMsg } from "./kart";
import { parseMatchMsg, type MatchMsg } from "./matches";
// Wire format shared by the game and the multiplayer server. No engine imports. Units are meters and seconds.
// Poses are binary and sent about 10 times a second; everything else is a small JSON message.

export const POSE = 1;
export const POSE_BYTES = 20; // client to server: kind, x, y, z, yaw (f32 each), speed, vy, flags
export const RELAYED_BYTES = 21; // server to clients: kind, id, then the same 19 bytes after kind
export const WEB_BYTES = 33; // a pose while webbing: the 20 above, then a web byte and the anchor (x, y, z f32)
export const RELAYED_WEB_BYTES = 34;
const ACTION_BYTES = 2; // seat height in centimeters, then an animation code (zero means none)
// Animation codes after the emotes and mounted strikes carry a squirrel's build and whether it is climbing: build * 2 + climb.
// The relay never reads this byte, and older clients ignore codes they do not know.
// The first four emotes sit ahead of the mounted strikes; later ones follow the FSAE code, so no code older clients know ever moved.
const FIRST_EMOTES = 4;
const SQUIRREL_ACTION = FIRST_EMOTES + MOUNTED_STRIKES.length, SQUIRREL_CODES = 64;
const FSAE_ACTION = SQUIRREL_ACTION + SQUIRREL_CODES; // a car pose whose car is the one Formula SAE car
const MODEL_ACTION = 240; // a bike other than the city bike, or a scooter other than the electric one: this plus its place in BIKES or SCOOTERS (src/player/rideFit.ts), as the ride bits say.
// At the top, so new emotes do not reach it for a long time
// A car pose that is a go-kart: this plus its number, 1 to 12 (220 to 231). Far above the emotes counting up from FSAE_ACTION, and under the models.
const KART_ACTION = 220, KART_CODES = 12;
// The 4 passenger seats per Broadway vehicle use spare actions. Old clients still see seated players.
const TOUR_ACTION = 200, TOUR_CODES = 12;
const emoteAction = (i: number): number => (i < FIRST_EMOTES ? i : FSAE_ACTION + 1 + i - FIRST_EMOTES);
const emoteOf = (action: number): Emote | undefined =>
  action < FIRST_EMOTES ? EMOTES[action] : action > FSAE_ACTION ? EMOTES[FIRST_EMOTES + action - FSAE_ACTION - 1] : undefined;
const poseSize = (bytes: number): boolean =>
  bytes === POSE_BYTES || bytes === WEB_BYTES || bytes === POSE_BYTES + ACTION_BYTES || bytes === WEB_BYTES + ACTION_BYTES;

/** 0 on foot, 1 scooter, 2 bike, 3 car, 4 onewheel. Only two bits are free for it in a pose, so a onewheel goes out as a scooter with the slide
 * bit set, which means nothing on a scooter: the relay and older clients take it for a plain scooter. */
export type RideCode = 0 | 1 | 2 | 3 | 4;
export interface NetPose {
  x: number; y: number; z: number; yaw: number; // feet position and facing
  speed: number; vy: number; // horizontal speed, vertical speed
  grounded: boolean; slide: boolean; glide: boolean; squirrel: boolean; ride: RideCode;
  down: boolean; punch: boolean; // knocked down, mid-swing
  emote?: Emote;
  mountedStrike?: MountedStrike;
  tourSeat?: number;
  seatHeight?: number; // sitting on furniture, measured from the floor
  web?: NetWeb | null; // webbing right now
  roll?: NetRoll; // flipping right now
  skid?: NetSkid; // in a car: which axles are sliding, for skid marks and smoke
  squirrelBuild?: number; // playing as a squirrel: which build (SQUIRREL_BUILDS index)
  climb?: boolean; // a squirrel clinging to a trunk or wall
  model?: number; // on a bike or scooter: which one (BIKES or SCOOTERS index), absent for the first
  fsae?: boolean; // in a car, and it is the FSAE car
  kart?: number; // in a car that is a K1 go-kart: its number, 1 to 12
  drone?: NetDrone; // flying a drone: where it is. The pose above is the pilot's parked body
}

/** A drone in flight: world position of its frame and its heading. Rides in the free bits of a web pose, see DRONE_FLAG. */
export interface NetDrone { x: number; y: number; z: number; yaw: number }

/** In a car the on-foot slide and glide bits are free, so they carry the rear and front skid. No new bytes: the server is unchanged. */
export interface NetSkid { front: boolean; rear: boolean }

/** mode 1: swinging on a rope to the anchor. 2: hanging on a zip web before the fling. 3: still in the zip pose, no rope. hand: the hand the web leaves.
 * tilt: lean direction. zip (mode 3): "fling" for a zip's fling toward the anchor, "flip" for one that somersaults; absent for a plain superman. */
export interface NetWeb { mode: 1 | 2 | 3; hand: 0 | 1; tilt: 1 | -1; ax: number; ay: number; az: number; zip?: "fling" | "flip" }

/** A flip in progress: 0 front, 1 back, 2 side left, 3 side right (the avatar's FlipKind). */
export type NetRoll = 0 | 1 | 2 | 3;

// The web byte (20): bits 0-1 mode, 2 hand, 3 tilt, 6 rolling. Bits 4-5 are the roll kind while rolling, else the zip state
// (1 fling, 2 flip). A flip with no web still sends the web bytes with mode 0. Older clients ignore all of it.
const ZIP_BITS = { fling: 1, flip: 2 } as const;
// A pilot's drone: the web byte is DRONE_FLAG alone (bit 7, which nothing else uses; mode 0 and no roll, so older clients read it as a flip-less pose
// with no web and ignore the rest). The three anchor floats are free then: x (f32), z (f32), and a 32-bit word of y (high 16 bits, DRONE_Y_STEP
// meters above DRONE_Y_MIN) and yaw (low 16 bits, a turn in 65536ths). Still a 33 byte pose, so the relay needs no change.
export const DRONE_FLAG = 128, DRONE_Y_MIN = -100, DRONE_Y_STEP = 0.01;
const DRONE_Y_MAX = DRONE_Y_MIN + 0xffff * DRONE_Y_STEP, YAW_STEPS = 65536;

const SPEED_SCALE = 8, VY_SCALE = 4, TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function encodePose(p: NetPose): ArrayBuffer {
  const roll = p.roll ?? null, d = p.drone, drone = !p.web && roll === null && d && [d.x, d.y, d.z, d.yaw].every(Number.isFinite) ? d : null;
  const base = p.web || roll !== null || drone ? WEB_BYTES : POSE_BYTES;
  const squirrel = p.squirrel && p.squirrelBuild !== undefined ? clamp(Math.round(p.squirrelBuild), 0, SQUIRREL_CODES / 2 - 1) * 2 + +!!p.climb : -1;
  const kart = p.ride === 3 && p.kart !== undefined ? clamp(Math.round(p.kart), 1, KART_CODES) : 0;
  const fsae = !kart && p.ride === 3 && !!p.fsae, model = p.ride === 1 || p.ride === 2 ? p.model ?? 0 : 0;
  const b = new DataView(new ArrayBuffer(base + (p.seatHeight || p.emote || p.mountedStrike || squirrel >= 0 || kart || fsae || model ? ACTION_BYTES : 0)));
  if (p.seatHeight) b.setUint8(base, Math.round(clamp(p.seatHeight * 100, 1, 255)));
  if (squirrel >= 0) b.setUint8(base + 1, SQUIRREL_ACTION + squirrel + 1);
  else if (kart) b.setUint8(base + 1, KART_ACTION + kart); // the number counts from 1, which is the byte's own offset
  else if (fsae) b.setUint8(base + 1, FSAE_ACTION + 1);
  else if (p.mountedStrike) b.setUint8(base + 1, FIRST_EMOTES + MOUNTED_STRIKES.indexOf(p.mountedStrike) + 1);
  else if (model) b.setUint8(base + 1, MODEL_ACTION + model + 1); // a strike takes the byte for a moment: receivers keep the one they last saw
  else if (p.seatHeight && !p.ride && p.tourSeat !== undefined && Number.isInteger(p.tourSeat) && p.tourSeat >= 0 && p.tourSeat < TOUR_CODES)
    b.setUint8(base + 1, TOUR_ACTION + p.tourSeat + 1);
  else if (p.emote) b.setUint8(base + 1, emoteAction(EMOTES.indexOf(p.emote)) + 1);
  if (base === WEB_BYTES) {
    const w = p.web, extra = roll !== null ? roll | 4 : w?.zip ? ZIP_BITS[w.zip] : 0;
    b.setUint8(20, (w ? w.mode | (w.hand << 2) | (+(w.tilt < 0) << 3) : 0) | (extra << 4));
    b.setFloat32(21, w?.ax ?? 0); b.setFloat32(25, w?.ay ?? 0); b.setFloat32(29, w?.az ?? 0);
    if (drone) {
      b.setUint8(20, DRONE_FLAG);
      b.setFloat32(21, drone.x); b.setFloat32(25, drone.z);
      b.setUint16(29, Math.round((clamp(drone.y, DRONE_Y_MIN, DRONE_Y_MAX) - DRONE_Y_MIN) / DRONE_Y_STEP));
      b.setUint16(31, Math.round((((drone.yaw / TAU) % 1) + 1) % 1 * YAW_STEPS) % YAW_STEPS);
    }
  }
  b.setUint8(0, POSE);
  b.setFloat32(1, p.x); b.setFloat32(5, p.y); b.setFloat32(9, p.z); b.setFloat32(13, p.yaw);
  b.setUint8(17, Math.round(clamp(p.speed, 0, 31.9) * SPEED_SCALE));
  b.setInt8(18, Math.round(clamp(p.vy, -31, 31) * VY_SCALE));
  const car = p.ride === 3, slide = car ? !!p.skid?.rear : p.ride === 4 || (p.ride !== 1 && p.slide), glide = car ? !!p.skid?.front : p.glide;
  b.setUint8(19, +p.grounded | (+slide << 1) | (+glide << 2) | (+p.squirrel << 3) | ((p.ride === 4 ? 1 : p.ride) << 4) | (+p.down << 6) | (+p.punch << 7));
  return b.buffer;
}

/** Reads the pose that starts at byte `at` (the kind byte). Null when the buffer is too short or not a pose. */
function readPose(b: DataView, at: number): NetPose | null {
  if (b.byteLength < at + POSE_BYTES || b.getUint8(at) !== POSE) return null;
  const f = b.getUint8(at + 19);
  const p: NetPose = {
    x: b.getFloat32(at + 1), y: b.getFloat32(at + 5), z: b.getFloat32(at + 9), yaw: b.getFloat32(at + 13),
    speed: b.getUint8(at + 17) / SPEED_SCALE, vy: b.getInt8(at + 18) / VY_SCALE,
    grounded: !!(f & 1), slide: !!(f & 2), glide: !!(f & 4), squirrel: !!(f & 8), ride: ((f >> 4) & 3) as RideCode, down: !!(f & 64), punch: !!(f & 128),
  };
  if (p.ride === 3) { p.skid = { front: p.glide, rear: p.slide }; p.slide = p.glide = false; }
  if (p.ride === 1 && p.slide) { p.ride = 4; p.slide = false; }
  const bytes = b.byteLength - at;
  const base = bytes >= WEB_BYTES ? WEB_BYTES : POSE_BYTES;
  if (bytes === base + ACTION_BYTES) {
    const height = b.getUint8(at + base);
    if (height) p.seatHeight = height / 100;
    const action = b.getUint8(at + base + 1) - 1;
    if (height && !p.ride && action >= TOUR_ACTION && action < TOUR_ACTION + TOUR_CODES) p.tourSeat = action - TOUR_ACTION;
    const emote = emoteOf(action);
    if (emote) p.emote = emote;
    const mounted = MOUNTED_STRIKES[action - FIRST_EMOTES];
    if (mounted && (p.ride === 1 || p.ride === 2)) p.mountedStrike = mounted;
    const sq = action - SQUIRREL_ACTION;
    if (p.squirrel && sq >= 0 && sq < SQUIRREL_CODES) { p.squirrelBuild = sq >> 1; p.climb = !!(sq & 1); }
    if (p.ride === 3 && action === FSAE_ACTION) p.fsae = true;
    if (p.ride === 3 && action >= KART_ACTION && action < KART_ACTION + KART_CODES) p.kart = action - KART_ACTION + 1;
    const models = p.ride === 1 ? SCOOTERS.length : p.ride === 2 ? BIKES.length : 0;
    if (action > MODEL_ACTION && action < MODEL_ACTION + models) p.model = action - MODEL_ACTION;
  }
  if (base === WEB_BYTES) {
    const w = b.getUint8(at + 20), mode = w & 3, rolling = !!(w & 64), low = (w >> 4) & 3;
    const web: NetWeb = { mode: mode as NetWeb["mode"], hand: ((w >> 2) & 1) as 0 | 1, tilt: w & 8 ? -1 : 1, ax: b.getFloat32(at + 21), ay: b.getFloat32(at + 25), az: b.getFloat32(at + 29) };
    if (!rolling && mode === 3 && low) web.zip = low === ZIP_BITS.flip ? "flip" : "fling";
    if (mode && [web.ax, web.ay, web.az].every(Number.isFinite)) p.web = web;
    if (rolling) p.roll = low as NetRoll;
    if (!mode && !rolling && w & DRONE_FLAG) {
      const x = b.getFloat32(at + 21), z = b.getFloat32(at + 25);
      if (Number.isFinite(x) && Number.isFinite(z)) p.drone = { x, y: DRONE_Y_MIN + b.getUint16(at + 29) * DRONE_Y_STEP, z, yaw: (b.getUint16(at + 31) / YAW_STEPS) * TAU };
    }
  }
  return [p.x, p.y, p.z, p.yaw].every(Number.isFinite) ? p : null;
}

export const decodePose = (buf: ArrayBuffer): NetPose | null => readPose(new DataView(buf), 0);

/** The server prefixes the sender's id so the others know who moved: [POSE, id, ...19 bytes]. */
export function relayPose(buf: ArrayBuffer, id: number): ArrayBuffer | null {
  if (!poseSize(buf.byteLength) || new Uint8Array(buf)[0] !== POSE) return null;
  const out = new Uint8Array(buf.byteLength + 1);
  out[0] = POSE; out[1] = id; out.set(new Uint8Array(buf, 1), 2);
  return out.buffer;
}

/** Strip furniture and emote fields for clients on the previous pose format. */
export function legacyRelayedPose(buf: ArrayBuffer): ArrayBuffer {
  const base = buf.byteLength >= RELAYED_WEB_BYTES ? RELAYED_WEB_BYTES : RELAYED_BYTES;
  return buf.byteLength > base ? buf.slice(0, base) : buf;
}

export function decodeRelayed(buf: ArrayBuffer): { id: number; pose: NetPose } | null {
  if (!poseSize(buf.byteLength - 1) || new Uint8Array(buf)[0] !== POSE) return null;
  const v = new DataView(buf), id = v.getUint8(1);
  // Rebuild the client layout so one reader serves both.
  const c = new Uint8Array(buf.byteLength - 1);
  c[0] = POSE; c.set(new Uint8Array(buf, 2), 1);
  const pose = readPose(new DataView(c.buffer), 0);
  return pose ? { id, pose } : null;
}

// JSON messages
export interface Hi { t: "hi"; name: string; look: unknown; social?: true; mobile?: true }
export interface Hello { t: "hello"; id: number; social?: true; ping?: true; sports?: true; matches?: true } // ping: this relay answers PING with PONG. sports: it passes SportEvents on. matches: it coordinates multiplayer sport matches
/** Whole messages: a client that has heard nothing for a while checks that the connection still works. */
export const PING = "ping", PONG = "pong";
/** The random key a client reconnects with, or null. It takes over that client's old connection, which the relay may not know is dead. */
export const cleanKey = (raw: string | null): string | null => (raw && /^[0-9a-f]{32}$/.test(raw) ? raw : null);
export type Disguise = "chancellor" | "mrC" | null;
export const cleanDisguise = (raw: unknown): Disguise => (raw === "chancellor" || raw === "mrC" ? raw : null);
export interface Join { t: "join"; id: number; name: string; look: object | null; disguise?: Disguise; mobile?: true; bot?: true } // mobile: they play on a phone or tablet. bot: a fake player the relay runs
export interface DisguiseOut { t: "disguise"; disguise: Disguise; token: string }
export interface Leave { t: "leave"; id: number }
/** A landed punch or ram. Client to server it names the victim (`to`); the server passes it to that player alone, naming the attacker (`from`). */
export interface HitOut { t: "hit"; to: number; yaw: number; move: number }
export interface Hit { t: "hit"; from: number; yaw: number; move: number }
/** Someone sits on another player's ride (`on` is the driver's id) or gets off (`on` is 0). The server decides who fits and tells everyone. */
export interface Seat { t: "seat"; id: number; on: number }
/** A chat line. Client to server it is the text and the sender's login token; the server records it, then adds who said it. */
export interface SayOut { text: string; token: string } // token "" when none was sent
/** Only to the sender: the line could not be recorded, so nobody saw it. */
export interface Unsent { t: "unsent" }
export interface Say { t: "say"; id: number; name: string; text: string }
/** A shared helicopter after any change (and each one to everyone who joins). `h` is which (src/net/heli.ts HELI_COUNT); a relay that leaves it out
 * only knows one. `take` is the rider who now flies after the pilot left, 0 otherwise; `state.at` then carries the pose to continue from. */
export interface Heli { t: "heli"; h?: number; state: HeliState; take: number }
/** Where the one FSAE car was left: the driver's spot (the car's center of mass) and facing. at null: still where it started.
 * Sent to everyone who joins, and to the whole room when its driver gets out or drops. */
export interface FsaeRest { x: number; z: number; yaw: number }
export interface Fsae { t: "fsae"; at: FsaeRest | null }
/** The sky an admin set for the room: hours added to the shared clock, and a held weather (null: the schedule). */
export interface Sky { t: "sky"; offset: number; weather: WeatherKind | null }
export interface SkyOut { offset: number; weather: WeatherKind | null; token: string }
export interface SnowThrow { t: "snow"; origin: V3; direction: V3 }
export interface SnowThrown extends SnowThrow { id: number }
export const SNOW_RELAY_MIN_MS = 250;
/** Tag. Client to server: invite a player (with where we stand, the center of a new ring), answer an invite, quit, or say that fake player `from` landed a punch on us, which only we can tell. */
export type TagOut = { t: "tinvite"; to: number; x: number; z: number } | { t: "tanswer"; from: number; yes: boolean } | { t: "tquit" } | { t: "tgot"; from: number };
/** To the invited player alone. */
export interface TagInvited { t: "tinvited"; from: number }
/** To the inviter alone: they said no, or (busy) a game they are not in is running. */
export interface TagRefused { t: "trefused"; id: number; busy: boolean }
/** The room's game after any change, and to everyone who joins while one runs. */
/** `left`: seconds left in the round. `loser`: who was "it" when time ran out (only with a null game). */
export interface TagState { t: "tag"; game: TagGame | null; left?: number; loser?: number }
export function parseTagOut(text: string): TagOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; to?: unknown; from?: unknown; yes?: unknown; x?: unknown; z?: unknown };
    if (m.t === "tquit") return { t: "tquit" };
    if (m.t === "tanswer") return Number.isInteger(m.from) ? { t: "tanswer", from: m.from as number, yes: m.yes === true } : null;
    if (m.t === "tgot") return Number.isInteger(m.from) ? { t: "tgot", from: m.from as number } : null;
    return m.t === "tinvite" && Number.isInteger(m.to) && finite(m.x) && finite(m.z) ? { t: "tinvite", to: m.to as number, x: m.x, z: m.z } : null;
  } catch { return null; }
}
const kartMode = (v: unknown): v is KartMode => v === "trial" || v === "grid";
export function parseKartOut(text: string): KartOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; mode?: unknown; lap?: unknown; sec?: unknown };
    if (m.t === "kjoin" || m.t === "kleave" || m.t === "kquit") return { t: m.t };
    if (m.t === "kvote") return kartMode(m.mode) ? { t: "kvote", mode: m.mode } : null;
    return m.t === "klap" && Number.isInteger(m.lap) && (m.lap as number) >= 1 && (m.lap as number) <= KART_LAPS && finite(m.sec) && m.sec >= KART_MIN_LAP_SEC && m.sec <= KART_RACE_MAX_SEC
      ? { t: "klap", lap: m.lap as number, sec: m.sec } : null;
  } catch { return null; }
}
const KART_PHASES: readonly string[] = ["open", "countdown", "grid", "lights", "race", "results"];
function cleanKartState(raw: unknown): KartState | null {
  const m = raw as Partial<KartState> | null;
  const count = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
  const sec = (v: unknown): v is number => finite(v) && v >= 0, time = (v: unknown): boolean => v === null || sec(v);
  if (!m || !KART_PHASES.includes(m.phase as string) || !kartMode(m.mode) || !time(m.left) || !Array.isArray(m.next) || m.next.length > MAX_PLAYERS || !Array.isArray(m.racers) || m.racers.length > K1_GRID_SLOTS) return null;
  const who = (e: Partial<KartEntry> | null): boolean => !!e && Number.isInteger(e.id) && typeof e.name === "string";
  const next = m.next as Partial<KartEntry>[], racers = m.racers as Partial<KartRacer>[];
  if (!next.every((e) => who(e) && (e.vote === null || kartMode(e.vote)))) return null;
  if (!racers.every((r) => who(r) && count(r.slot, K1_GRID_SLOTS - 1) && count(r.laps, KART_LAPS) && time(r.last) && time(r.best) && sec(r.total) && sec(r.penalty) && typeof r.done === "boolean" && typeof r.out === "boolean")) return null;
  return {
    phase: m.phase!, mode: m.mode, left: m.left!,
    next: (next as KartEntry[]).map((e) => ({ id: e.id, name: cleanName(e.name), vote: e.vote })),
    racers: (racers as KartRacer[]).map((r) => ({ id: r.id, name: cleanName(r.name), slot: r.slot, laps: r.laps, last: r.last, best: r.best, total: r.total, penalty: r.penalty, done: r.done, out: r.out })),
  };
}

export type RaceOut = { t: "rask"; route: string } | { t: "rtime"; route: string; sec: number; token?: string };
export interface RaceBoard { t: "rboard"; route: string; board: RaceTime[]; record?: true } // record: board[0] was set just now and is today's new fastest
const ROUTE = /^[\w/-]{1,40}>[\w/-]{1,40}$/;
export function parseRaceOut(text: string): RaceOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; route?: unknown; sec?: unknown; token?: unknown };
    if (typeof m.route !== "string" || !ROUTE.test(m.route)) return null;
    if (m.t === "rask") return { t: "rask", route: m.route };
    return m.t === "rtime" && typeof m.sec === "number" && m.sec >= RACE_MIN_SEC && m.sec <= RACE_MAX_SEC ? { t: "rtime", route: m.route, sec: m.sec, ...(typeof m.token === "string" && m.token.length <= TOKEN_MAX ? { token: m.token } : {}) } : null;
  } catch { return null; }
}

/** The sender's login token, when one of a sane length came along: the score history is kept under it. */
const loginToken = (m: object): { token?: string } => { const t = (m as { token?: unknown }).token; return typeof t === "string" && t.length <= TOKEN_MAX ? { token: t } : {}; };

/** Basketball: ask for the board, or report a streak that ended. */
export type HoopOut = { t: "bask" } | { t: "bscore"; points: number; token?: string };
export interface HoopBoardMsg { t: "bboard"; board: HoopScore[]; top: HoopScore | null; record?: true } // board: this week. top: the best ever. record: it was set just now
export function parseHoopOut(text: string): HoopOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; points?: unknown; token?: unknown };
    if (m.t === "bask") return { t: "bask" };
    return m.t === "bscore" && Number.isInteger(m.points) && (m.points as number) >= 2 && (m.points as number) <= HOOP_MAX_POINTS ? { t: "bscore", points: m.points as number, ...loginToken(m) } : null;
  } catch { return null; }
}

/** Field goals: ask for the week's best visits, or tell the relay about a kick. It works the points out itself. */
export type DashOut = { t: "tdask" } | { t: "tdstart"; dist: Dash } | { t: "tdtime"; dist: Dash; sec: number; token?: string };
export interface DashBoardMsg { t: "tdboard"; board: DashRecords; record?: Dash } // board: the best ever at each distance. record: the one just set
export function parseDashOut(text: string): DashOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; dist?: unknown; sec?: unknown };
    if (m.t === "tdask") return { t: "tdask" };
    if (!isDash(m.dist)) return null;
    if (m.t === "tdstart") return { t: "tdstart", dist: m.dist };
    return m.t === "tdtime" && finite(m.sec) && m.sec > 0 ? { t: "tdtime", dist: m.dist, sec: m.sec, ...loginToken(m) } : null;
  } catch { return null; }
}

export type KickOut = { t: "kask"; start?: true } | // start: a new visit, whose points count from zero
  ({ t: "kick"; token?: string } & Kick);
export interface KickBoard { t: "kboard"; board: KickScore[]; top: KickScore | null } // top: the most points anyone ever made in one visit
export function parseKickOut(text: string): KickOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; end?: unknown; x?: unknown; z?: unknown; needle?: unknown; upright?: unknown; start?: unknown };
    if (m.t === "kask") return { t: "kask", ...(m.start === true ? { start: true as const } : {}) };
    return m.t === "kick" && (m.end === 1 || m.end === -1 || m.end === 2) && finite(m.x) && finite(m.z) && finite(m.needle) && Math.abs(m.needle) <= 1
      ? { t: "kick", end: m.end, x: m.x, z: m.z, needle: m.needle, ...(m.upright === true ? { upright: true } : {}), ...loginToken(m) } : null;
  } catch { return null; }
}

/** Disc golf: ask for today's board, or tell the relay a round began (start) or how many throws each target of a finished one took. It works out the points and the time itself. */
export type DiscOut = { t: "dask"; start?: true } | { t: "disc"; throws: number[]; token?: string };
export interface DiscBoard { t: "dboard"; board: DiscScore[]; top: DiscScore | null; record?: true } // top: the best round anyone ever threw. record: the first of the board was set just now
export function parseDiscOut(text: string): DiscOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; start?: unknown; throws?: unknown };
    if (m.t === "dask") return { t: "dask", ...(m.start === true ? { start: true as const } : {}) };
    const throws = m.t === "disc" ? cleanThrows(m.throws) : null;
    return throws && { t: "disc", throws, ...loginToken(m) };
  } catch { return null; }
}

/** What someone's basketball, field goal or disc golf is doing (src/net/sports.ts). Client to server without the id. ago: how long since it happened, ms, when it is told late:
 * the relay keeps the last one of each player for those who join after it. Older clients and relays ignore it. */
export type SportOut = { t: "sport"; ago?: number } & SportEvent;
export type Sport = SportOut & { id: number };
export function parseSportOut(text: string): { event: SportEvent; ago: number } | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; ago?: unknown }, event = m.t === "sport" ? cleanSport(m) : null;
    return event && { event, ago: cleanAgo(m.ago) };
  } catch { return null; }
}

export type ServerMsg = MatchMsg | DashBoardMsg | Sport | DiscBoard | KickBoard | RaceBoard | HoopBoardMsg | Hello | Join | Leave | Hit | Seat | Say | Heli | SnowThrown | Fsae | Unsent | Sky | TagInvited | TagRefused | TagState | KartMsg | KartTopMsg;
export type SeatOut = { t: "board"; to: number } | { t: "unboard" };

export function parseSeatOut(text: string): SeatOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; to?: unknown };
    if (m.t === "unboard") return { t: "unboard" };
    return m.t === "board" && Number.isInteger(m.to) ? { t: "board", to: m.to as number } : null;
  } catch { return null; }
}
const cleanSky = (m: { offset?: unknown; weather?: unknown }): Omit<Sky, "t"> | null =>
  finite(m.offset) && (m.weather === null || WEATHER_KINDS.includes(m.weather as WeatherKind))
    ? { offset: ((m.offset % 24) + 24) % 24, weather: m.weather as WeatherKind | null } : null;
/** An admin's request to set the room's sky. The relay checks the token before it believes it. */
export function parseSkyOut(text: string): SkyOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; token?: unknown; offset?: unknown; weather?: unknown };
    const sky = m.t === "sky" ? cleanSky(m) : null, t = m.token;
    return sky && typeof t === "string" && t.length <= TOKEN_MAX && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(t) ? { ...sky, token: t } : null;
  } catch { return null; }
}
/** An admin's request to pose as the Chancellor or Mr. C (or null to clear). Non-null disguises require a valid JWT for server-side admin check. */
export function parseDisguiseOut(text: string): DisguiseOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; disguise?: unknown; token?: unknown };
    if (m.t !== "disguise") return null;
    if (m.disguise !== null && m.disguise !== "chancellor" && m.disguise !== "mrC") return null;
    const t = typeof m.token === "string" ? m.token : "";
    if (m.disguise === null) return { t: "disguise", disguise: null, token: t };
    return t.length <= TOKEN_MAX && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(t) ? { t: "disguise", disguise: m.disguise, token: t } : null;
  } catch { return null; }
}
/** A squirrel's ankle bite: the bitten player hops, nobody falls over. Only a player who is a squirrel may send it. */
export const BITE_HIT = MOUNTED_KICK + 1;
export const HIT_MOVES = BITE_HIT + 1; // 0 jab, 1 uppercut, 2 slap, 3 car, then mounted slap and kick, then a squirrel bite

export function parseHitOut(text: string): HitOut | null {
  try {
    const m = JSON.parse(text) as Partial<HitOut>;
    return m && m.t === "hit" && Number.isInteger(m.to) && Number.isFinite(m.yaw) && Number.isInteger(m.move) && m.move! >= 0 && m.move! < HIT_MOVES ? { t: "hit", to: m.to!, yaw: m.yaw!, move: m.move! } : null;
  } catch { return null; }
}

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
function snowVector(value: unknown): V3 | null {
  const p = value as Partial<V3> | undefined;
  return p && finite(p.x) && finite(p.y) && finite(p.z) ? { x: p.x, y: p.y, z: p.z } : null;
}

function snowThrow(m: Record<string, unknown>): SnowThrow | null {
  const origin = snowVector(m.origin), direction = snowVector(m.direction);
  if (!origin || !direction) return null;
  const length = Math.hypot(direction.x, direction.y, direction.z);
  if (!Number.isFinite(length) || length < 0.99 || length > 1.01) return null;
  return { t: "snow", origin, direction };
}

export function parseSnowThrow(text: string): SnowThrow | null {
  try {
    const m = JSON.parse(text) as Record<string, unknown>;
    return m?.t === "snow" ? snowThrow(m) : null;
  } catch { return null; }
}

export function cleanHeliPose(raw: unknown): HeliPose | null {
  const m = raw as Partial<HeliPose> | null;
  return m && [m.x, m.y, m.z, m.yaw, m.vx, m.vy, m.vz].every(finite) ? { x: m.x!, y: m.y!, z: m.z!, yaw: m.yaw!, vx: m.vx!, vy: m.vy!, vz: m.vz! } : null;
}
/** Client to server: climb into helicopter h (0 when left out). */
export function parseHeliBoard(text: string): { h: number } | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; h?: unknown };
    const h = m && m.t === "hboard" ? heliIndex(m.h) : null;
    return h === null ? null : { h };
  } catch { return null; }
}
/** Client to server: get out, with whether it is on the ground and where it is (a pilot's pose, which a rider taking over continues from). */
export function parseHeliLeave(text: string): { h: number; grounded: boolean; at: HeliPose | null } | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; h?: unknown; grounded?: unknown; at?: unknown };
    const h = m && m.t === "hleave" ? heliIndex(m.h) : null;
    return h === null ? null : { h, grounded: m.grounded === true, at: cleanHeliPose(m.at) };
  } catch { return null; }
}
function cleanHeliState(raw: unknown): HeliState | null {
  const m = raw as Partial<HeliState> | null;
  if (!m || (m.phase !== "parked" && m.phase !== "flying" && m.phase !== "wreck") || !Number.isInteger(m.pilot) || !Array.isArray(m.riders) || !m.riders.every(Number.isInteger)) return null;
  return { phase: m.phase, pilot: m.pilot!, riders: m.riders as number[], at: m.at ? cleanHeliPose(m.at) : null };
}

export const CHAT_MAX = 140;
/** A chat line the server will relay: control characters dropped, trimmed, at most CHAT_MAX. Empty when nothing is left. */
export const cleanSay = (raw: unknown): string => (typeof raw === "string" ? raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, CHAT_MAX) : "");
const TOKEN_MAX = 4096;
export function parseSayOut(text: string): SayOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; text?: unknown; token?: unknown };
    if (!m || m.t !== "say") return null;
    const line = cleanSay(m.text), t = m.token;
    const token = typeof t === "string" && t.length <= TOKEN_MAX && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(t) ? t : "";
    return line ? { text: line, token } : null;
  } catch { return null; }
}

export const NAME_MAX = 16, LOOK_MAX_CHARS = 1500;
/** Players per room. Each remote player is a few draw calls (body, name plate, gear) against the 500 budget, so 16 is the ceiling. */
export const MAX_PLAYERS = 50;

/** What the server says about a room without joining it. */
export interface Status { online: number; productionOnline?: number; max: number }
export function parseStatus(raw: unknown): Status | null {
  const m = raw as Partial<Status> | null;
  return m && Number.isInteger(m.online) && Number.isInteger(m.max) && m.online! >= 0 && m.max! > 0 ? { online: m.online!, max: m.max! } : null;
}

/** A name the server will relay: printable characters only, trimmed, at most NAME_MAX. Empty when nothing usable is left. */
export const tidyName = (raw: unknown): string => (typeof raw === "string" ? raw.replace(/[^\p{L}\p{N} _.-]/gu, "").trim().slice(0, NAME_MAX) : "");
export function randomGuestName(random = Math.random): string {
  return `Commodore${Math.floor(random() * 10_000).toString().padStart(4, "0")}`;
}

export const cleanName = (raw: unknown): string => tidyName(raw) || "Student";

/** A look the server will relay: a plain object of modest size, or null (the client then normalizes it). */
export function cleanLook(raw: unknown): object | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  return JSON.stringify(raw).length <= LOOK_MAX_CHARS ? raw : null;
}

export function parseHi(text: string): Hi | null {
  try {
    const m = JSON.parse(text) as Partial<Hi>;
    return m && m.t === "hi" ? { t: "hi", name: cleanName(m.name), look: cleanLook(m.look), ...(m.social === true ? { social: true as const } : {}), ...(m.mobile === true ? { mobile: true as const } : {}) } : null;
  } catch { return null; }
}

export function parseServerMsg(text: string): ServerMsg | null {
  try {
    const m = JSON.parse(text) as Record<string, unknown>;
    if (m.t === "hit") return typeof m.from === "number" && Number.isFinite(m.yaw) && Number.isInteger(m.move) && (m.move as number) >= 0 && (m.move as number) < HIT_MOVES ? { t: "hit", from: m.from, yaw: m.yaw as number, move: m.move as number } : null;
    if (m.t === "heli") {
      const state = cleanHeliState(m.state), h = heliIndex(m.h);
      return state && h !== null && Number.isInteger(m.take) ? { t: "heli", ...(m.h === undefined ? {} : { h }), state, take: m.take as number } : null;
    }
    if (m.t === "rboard") {
      const rows = m.board as Partial<RaceTime>[];
      return typeof m.route === "string" && Array.isArray(rows) && rows.every((e) => typeof e?.name === "string" && finite(e.sec))
        ? { t: "rboard", route: m.route, board: rows.map((e) => ({ name: cleanName(e.name), sec: e.sec! })), ...(m.record === true ? { record: true as const } : {}) } : null;
    }
    if (m.t === "ktop") {
      const rows = m.board as Partial<RaceTime>[];
      return Array.isArray(rows) && rows.every((e) => typeof e?.name === "string" && finite(e.sec))
        ? { t: "ktop", board: rows.map((e) => ({ name: cleanName(e.name), sec: e.sec! })), ...(m.record === true ? { record: true as const } : {}) } : null;
    }
    if (m.t === "bboard") {
      const rows = m.board as Partial<HoopScore>[], top = m.top as Partial<HoopScore> | null, sound = (e: Partial<HoopScore> | null): boolean => typeof e?.name === "string" && finite(e.points);
      return Array.isArray(rows) && rows.every(sound) && (top === null || sound(top))
        ? { t: "bboard", board: rows.map((e) => ({ name: cleanName(e.name), points: e.points! })), top: top && { name: cleanName(top.name), points: top.points! }, ...(m.record === true ? { record: true as const } : {}) } : null;
    }
    if (m.t === "tdboard") {
      const rows = m.board as (Partial<DashTime> | null)[], sound = (e: Partial<DashTime> | null): boolean => e === null || (typeof e?.name === "string" && finite(e.sec));
      return Array.isArray(rows) && rows.length === DASHES.length && rows.every(sound)
        ? { t: "tdboard", board: rows.map((e) => e && { name: cleanName(e.name), sec: e.sec! }), ...(isDash(m.record) ? { record: m.record } : {}) } : null;
    }
    if (m.t === "kboard") {
      const rows = m.board as Partial<KickScore>[], score = (e: Partial<KickScore> | null | undefined): KickScore | null => (typeof e?.name === "string" && finite(e.pts) ? { name: cleanName(e.name), pts: e.pts } : null);
      return Array.isArray(rows) && rows.every(score) ? { t: "kboard", board: rows.map((e) => score(e)!), top: score(m.top as Partial<KickScore> | null) } : null;
    }
    if (m.t === "dboard") {
      const rows = m.board as Partial<DiscScore>[], score = (e: Partial<DiscScore> | null | undefined): DiscScore | null => (typeof e?.name === "string" && finite(e.pts) && finite(e.sec) ? { name: cleanName(e.name), pts: e.pts, sec: e.sec } : null);
      return Array.isArray(rows) && rows.every(score) ? { t: "dboard", board: rows.map((e) => score(e)!), top: score(m.top as Partial<DiscScore> | null), ...(m.record === true ? { record: true as const } : {}) } : null;
    }
    if (m.t === "fsae") {
      const at = m.at as Partial<FsaeRest> | null;
      if (at === null) return { t: "fsae", at };
      return at && finite(at.x) && finite(at.z) && finite(at.yaw) ? { t: "fsae", at: { x: at.x, z: at.z, yaw: at.yaw } } : null;
    }
    if (m.t === "unsent") return { t: "unsent" };
    if (m.t === "tag") {
      if (m.game === null) return { t: "tag", game: null, ...(Number.isInteger(m.loser) ? { loser: m.loser as number } : {}) };
      const game = cleanTagGame(m.game);
      return game && { t: "tag", game, ...(finite(m.left) ? { left: m.left } : {}) };
    }
    if (m.t === "kart") { const state = cleanKartState(m.state); return state && { t: "kart", state }; }
    if (m.t === "match" || m.t === "mfull" || m.t === "mevt") return parseMatchMsg(m);
    if (m.t === "tinvited") return Number.isInteger(m.from) ? { t: "tinvited", from: m.from as number } : null;
    if (m.t === "sky") { const sky = cleanSky(m); return sky && { t: "sky", ...sky }; }
    if (typeof m.id !== "number") return null;
    if (m.t === "sport") { const event = cleanSport(m), ago = cleanAgo(m.ago); return event && { t: "sport", id: m.id, ...event, ...(ago ? { ago } : {}) }; }
    if (m.t === "snow") { const shot = snowThrow(m); return shot && { ...shot, id: m.id }; }
    if (m.t === "trefused") return { t: "trefused", id: m.id, busy: m.busy === true };
    if (m.t === "say") { const text = cleanSay(m.text); return text ? { t: "say", id: m.id, name: cleanName(m.name), text } : null; }
    if (m.t === "seat") return typeof m.on === "number" ? { t: "seat", id: m.id, on: m.on } : null;
    if (m.t === "hello") return { t: "hello", id: m.id, ...(m.social === true ? { social: true as const } : {}), ...(m.ping === true ? { ping: true as const } : {}), ...(m.sports === true ? { sports: true as const } : {}), ...(m.matches === true ? { matches: true as const } : {}) };
    if (m.t === "leave") return { t: "leave", id: m.id };
    if (m.t === "join") {
      const disguise = cleanDisguise(m.disguise);
      return { t: "join", id: m.id, name: cleanName(m.name), look: cleanLook(m.look), ...(disguise ? { disguise } : {}), ...(m.mobile === true ? { mobile: true as const } : {}), ...(m.bot === true ? { bot: true as const } : {}) };
    }
  } catch { /* not ours */ }
  return null;
}

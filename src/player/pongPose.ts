import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import type { Avatar } from "./avatar";
import type { AvatarPose } from "./avatarAnim";
import { ballPose, BODY_REST, ease, easeBody, mixV, type BallBody, type HandTarget } from "./ballPose";
import { emotePose } from "./emotePose";
import type { Emote } from "./emotes";
import { addMood } from "./facePose";
import { feetAt, layHand, toLocal, toWorld } from "./handFrame";

// How a body plays beer pong: the ball held and drawn back, the throw with a flick at the end, and a cup picked up, drunk and tossed over the shoulder.
// The same for the player and the computer players. The legs come from ballPose, the arm from Avatar.reach. Points are from the feet, x right, y up, z ahead.
const B = CONFIG.beerPong, P = B.pose, C = B.cup;
const v = ([x, y, z]: readonly [number, number, number]): V3 => ({ x, y, z });
const unit = (a: V3): V3 => { const n = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / n, y: a.y / n, z: a.z / n }; };
const HOLD = v(P.hold), WOUND = v(P.wound), OVER = v(P.over), CHEST = v(P.inHand);
/** Where the ball leaves the hand: the same spot the rules throw it from. */
export const LET_GO: V3 = { x: B.throw.from[0], y: B.throw.from[1], z: B.throw.from[2] + B.standM };

export interface PongAct {
  ball: boolean; // it is in the hand
  wind: number; // 0..1 drawn back
  out: number; // seconds since the arm came forward, Infinity when it has not
  drink: number; // 0..1 through a cup, -1 without one
  mood: { kind: Emote; t: number } | null;
  sad: number; // 0..1
  tipsy: number; // 0..1
}
export const PONG_REST: Readonly<PongAct> = { ball: false, wind: 0, out: Infinity, drink: -1, mood: null, sad: 0, tipsy: 0 };

/** Where the ball, or the hand after it is gone, is. */
export function ballSpot({ wind, out }: Pick<PongAct, "wind" | "out">): V3 {
  if (out === Infinity) return mixV(HOLD, WOUND, wind);
  const go = B.throw.releaseSec;
  return out < go ? mixV(mixV(HOLD, WOUND, Math.max(wind, 0.6)), LET_GO, (out / go) ** 1.6) : mixV(LET_GO, OVER, 1 - Math.exp(-(out - go) / 0.07));
}

/** How far a cup at the lips is tipped, radians, t of the way through a drink. */
export function tipAt(t: number): number { const [a, b, c, d] = P.pour; return P.tip * ease(a, b, t) * (1 - ease(c, d, t)); }

/** The middle of the cup t of the way through a drink, from the table to the mouth, until it is tossed. */
export function cupSpot(t: number, table: V3, mouth: V3): { at: V3; tip: number } {
  const tip = tipAt(t), [from, to] = P.lift, half = (from + to) / 2, s = Math.sin(tip), c = Math.cos(tip);
  // The near edge of the rim stays on the lips while the cup turns about it.
  const lips: V3 = { x: mouth.x, y: mouth.y - c * (C.h / 2) + s * C.rimR, z: mouth.z + s * (C.h / 2) + c * C.rimR };
  const up = mixV(mixV(table, CHEST, ease(from, half + 0.02, t)), lips, ease(half, to, t));
  return { at: mixV(up, CHEST, ease(P.pour[3] - 0.02, P.tossAt, t)), tip };
}

/** A hand round a cup from its right. */
export function onCup({ at, tip }: { at: V3; tip: number }, weight: number): HandTarget {
  const out: V3 = { x: 0, y: Math.sin(tip), z: Math.cos(tip) };
  return { wrist: { x: at.x + P.palm, y: at.y - out.y * P.fist, z: at.z - out.z * P.fist }, palm: { x: -1, y: 0, z: 0 }, fingers: out, pole: { x: 0.8, y: -1, z: -0.1 }, weight };
}

/** Fingertips on the ball, palm up at rest, turning to face the throw. */
export function onBall(at: V3, act: Pick<PongAct, "wind" | "out">, weight: number): HandTarget {
  const go = B.throw.releaseSec, gone = act.out === Infinity ? 0 : ease(go, go + 0.16, act.out), up = act.out === Infinity ? act.wind : 1;
  const fingers = unit(mixV(mixV({ x: -0.15, y: 0.35, z: 1 }, { x: -0.05, y: 1, z: 0.15 }, up), { x: -0.1, y: -0.75, z: 0.8 }, gone));
  const palm = unit(mixV(mixV({ x: -0.2, y: 1, z: -0.2 }, { x: 0, y: 0.1, z: 1 }, up), { x: 0, y: -0.8, z: -0.4 }, gone));
  return { wrist: { x: at.x - fingers.x * P.pinch, y: at.y - fingers.y * P.pinch, z: at.z - fingers.z * P.pinch }, palm, fingers, pole: { x: 0.7, y: -1, z: 0.1 }, weight };
}

export class PongBody {
  act: PongAct = { ...PONG_REST };
  private body: BallBody = { ...BODY_REST };
  private planted = 1;
  private arm = 0; // how much of the right arm the ball or cup has
  private at: V3 = HOLD; // where the hand last held the ball
  private time: number;

  constructor(seed = 0) { this.time = seed * 1.7; }

  step(dt: number, act: PongAct, speed: number): void {
    this.act = act;
    this.time += dt;
    const go = B.throw.releaseSec, threw = act.out !== Infinity, push = threw ? ease(0, go, act.out) * (1 - ease(go + 0.2, go + 0.6, act.out)) : 0, tip = act.drink < 0 ? 0 : tipAt(act.drink) / P.tip;
    this.body = easeBody(this.body, { drop: 0.015 + P.windDrop * act.wind * (threw ? 0 : 1), rise: P.throwRise * push, lean: 0.05 + P.windLean * act.wind + P.throwLean * push + (P.drinkLean - 0.05) * tip, twist: -0.12 * act.wind, nod: 0, low: 0 }, dt, 14);
    this.planted += (Math.max(0, 1 - speed / 1.2) - this.planted) * (1 - Math.exp(-10 * dt));
    const want = act.ball || (threw && act.out < go + 0.4) || (act.drink >= P.reach[0] && act.drink < P.tossAt + 0.03) ? 1 : 0;
    this.arm += (want - this.arm) * (1 - Math.exp(-(want ? 11 : 7) * dt));
  }

  /** Lays the body over a pose of its own. */
  pose = (p: AvatarPose): AvatarPose => {
    const a = this.act, tip = a.drink < 0 ? 0 : tipAt(a.drink) / P.tip, s = Math.sin(this.time * P.swayRate) * P.sway * a.tipsy;
    let o = ballPose(p, this.body, this.planted, [0, this.arm]);
    if (a.mood) o = emotePose(o, { kind: a.mood.kind, elapsed: a.mood.t, upperOnly: true });
    o = { ...o, bank: o.bank + s, nod: o.nod + 0.4 * a.sad + 0.06 * a.tipsy * (1 + Math.sin(this.time * 0.9)), neckX: o.neckX - P.headBack * tip, chestX: o.chestX - 0.12 * tip + 0.14 * a.sad, shrugL: o.shrugL - 0.08 * a.sad, shrugR: o.shrugR - 0.08 * a.sad,
      mouthOpen: o.mouthOpen + 0.35 * tip, eyeClose: Math.min(1, o.eyeClose + 0.35 * a.tipsy + 0.5 * tip) };
    return a.sad > 0 ? addMood(o, "sad", a.sad) : o;
  };

  /** Puts the hand where it goes, after the body has been posed. cup: the foot of the one to drink, in the world. Gives back where the ball or the cup in the hand is now, in the world. */
  hands(a: Avatar, cup: V3 | null): { ball: V3 | null; cup: { at: V3; tip: number; yaw: number } | null } {
    const yaw = a.root.rotation.y, f = feetAt(a.root.position, yaw), act = this.act;
    if (act.drink >= 0 && act.drink < P.tossAt && cup) {
      const table = toLocal(f, { ...cup, y: cup.y + C.h / 2 }), m = toLocal(f, a.mouthPos()), held = cupSpot(act.drink, table, m);
      layHand(a, 1, onCup(held, this.arm * ease(P.reach[0], P.reach[1], act.drink)), f);
      return { ball: null, cup: { at: toWorld(f, held.at), tip: held.tip, yaw } };
    }
    if (this.arm < 0.01) return { ball: null, cup: null };
    if (act.ball || act.out !== Infinity) this.at = ballSpot(act);
    layHand(a, 1, onBall(this.at, act, this.arm), f);
    return { ball: act.ball ? toWorld(f, this.at) : null, cup: null };
  }
}

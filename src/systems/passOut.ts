import { CONFIG } from "../core/config";
import type { System } from "../core/game";

const P = CONFIG.beerPong.passOut;
const smooth = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** One move of the eyelids: seconds it takes, and how far shut they end up, 0..1. */
export type LidMove = readonly [sec: number, shut: number];

/** Pure: how far shut the eyes are t seconds into some moves that began at from. */
export function lidsAt(moves: readonly LidMove[], t: number, from: number): number {
  for (const [sec, shut] of moves) {
    if (t < sec) return from + (shut - from) * smooth(t / sec);
    t -= sec;
    from = shut;
  }
  return from;
}
export const lidsSec = (moves: readonly LidMove[]): number => moves.reduce((sum, [sec]) => sum + sec, 0);

/** Pure: how far over the body is, 0..1, t seconds after it starts to go: slow to tip, quick to land. */
export const fallAt = (t: number): number => Math.min(1, Math.max(0, t / P.fallSec)) ** P.fallPower;

export interface PassOutHost {
  /** What the player sees: eyes 0 open to 1 shut, body 0 upright to 1 on the ground, and the camera 0 where it was to 1 stepped back. */
  show: (shut: number, fall: number, back: number) => void;
  doze: (on: boolean) => void; // the keys are off while this is on
  go: () => void; // starts the trip, once the eyes are shut
  moving: () => boolean; // still on the way, or the place is not drawn yet
  settle: () => boolean; // sits down there, true once done
  wake: () => void; // the eyes start to open
}

/** Too much to drink: two blinks, over we go, eyes shut, and two blinks awake again somewhere else. */
export class PassOut implements System {
  private phase: "idle" | "down" | "away" | "wake" = "idle";
  private t = 0;
  private calm = false;

  constructor(private readonly host: PassOutHost) {}

  get busy(): boolean { return this.phase !== "idle"; }

  /** calm: a plain fade in place of the blinks. */
  start(calm: boolean): void {
    if (this.busy) return;
    this.calm = calm;
    this.to("down");
    this.host.doze(true);
  }

  /** Eyes open and on our feet, wherever this had got to. */
  cancel(): void {
    if (!this.busy) return;
    this.to("idle");
    this.host.show(0, 0, 0);
    this.host.doze(false);
  }

  update(dt: number): void {
    if (!this.busy) return;
    const { host } = this, moves = this.calm ? P.calm : P.blink;
    if (this.phase === "away" && host.moving()) return; // ends by itself, see DoorTransition
    this.t += Math.min(dt, CONFIG.entrances.transition.maxStep); // a long frame must not swallow a blink
    if (this.phase === "down") {
      const done = this.t >= lidsSec(moves.down);
      host.show(lidsAt(moves.down, this.t, 0), done ? 0 : fallAt(this.t - moves.fallAt), smooth(this.t / P.backSec));
      if (!done) return;
      this.to("away");
      try { host.go(); } catch (e) { console.error("Could not leave for Cook Out", e); } // wake up here instead
    } else if (this.phase === "away") {
      if (this.t < P.shutSec || (!host.settle() && this.t < P.settleSec)) return;
      this.to("wake");
      host.wake();
    } else {
      host.show(lidsAt(moves.wake, this.t, 1), 0, 0);
      if (this.t >= lidsSec(moves.wake)) this.cancel();
    }
  }

  private to(phase: PassOut["phase"]): void { this.phase = phase; this.t = 0; }

  dispose(): void { this.cancel(); }
}

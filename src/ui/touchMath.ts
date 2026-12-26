// What each phone button says and sends, from what the player is doing. Pure so it can be tested. Same situations as hintMath.ts.
import { CONFIG } from "../core/config";
import type { HintCtx } from "./hintMath";

export interface TouchCtx extends HintCtx { aiming: boolean } // aiming: the meteor is lined up
export interface TouchBtn { label: string; code: string }
export type Slot = "use" | "act" | "slide" | "down" | "jump";
export type TouchLayout = Record<Slot, TouchBtn | null>; // null hides the button

const b = (label: string, code: string): TouchBtn => ({ label, code });
const NONE: TouchLayout = { use: null, act: null, slide: null, down: null, jump: null };

/** First match wins, like hintsFor. Slot positions never move, so a button keeps its place when its job changes. */
export function touchLayout(c: TouchCtx): TouchLayout {
  const boost = b("BOOST", "ShiftLeft");
  if (c.kart) return { ...NONE, use: b("LEAVE", "KeyL"), slide: b("RESET", "KeyK") };
  if (c.drone) return { ...NONE, use: b("LAND", "KeyP"), slide: boost, down: b("DESCEND", "KeyC"), jump: b("ASCEND", "Space") };
  if (c.heli === "pilot") return { ...NONE, use: b("EXIT", "KeyE"), slide: boost, down: b("DESCEND", "KeyC"), jump: b("ASCEND", "Space") };
  if (c.heli === "rider") return { ...NONE, use: b("EXIT", "KeyE") };
  if (c.squirrel) return { use: null, act: b("BITE", "Mouse0"), slide: b("SEARCH", "KeyX"), down: b("EAT", "KeyB"), jump: b("HOP", "Space") };
  if (c.broadwaySeat) return { ...NONE, use: b(c.broadwaySeat === "bull" ? "BAIL" : c.broadwaySeat === "tour" ? "GET OFF" : "STAND", "KeyE") };
  if (c.seated) return { ...NONE, use: b("GET OFF", "KeyE") };
  if (c.ride === 3) return { ...NONE, use: b("EXIT", "KeyE"), act: b("HONK", "KeyN"), jump: b("DRIFT", "Space") };
  if (c.ride === 4) return { ...NONE, use: b("GET OFF", "KeyE"), jump: b("HOP", "Space") };
  if (c.ride) return { ...NONE, use: b("GET OFF", "KeyE"), act: b("SLAP", "Mouse0"), slide: b("KICK", "Mouse2"), jump: b("HOP", "Space") };
  if (c.lawn === "playing") return { ...NONE, use: b("LEAVE", CONFIG.lawnGames.leaveKey), act: b("HIT", "Mouse0"), slide: b("OVER", CONFIG.lawnGames.overKey), jump: b("JUMP", "Space") };
  if (c.spike) return { ...NONE, use: b("LEAVE", CONFIG.spikeball.leaveKey), act: b("HIT", "Mouse0"), slide: b("SMASH", CONFIG.spikeball.nowKey), jump: b("JUMP", "Space") };
  if (c.pong) return { ...NONE, use: b("LEAVE", CONFIG.beerPong.leaveKey), act: b("THROW", "Mouse0"), slide: b("CANCEL", CONFIG.beerPong.cancelKey) };
  if (c.flying) return { ...NONE, down: b("DOWN", "KeyC"), jump: b("UP", "Space") };
  if (c.disc) return { ...NONE, act: b("THROW", "Mouse0"), slide: b("CANCEL", "Mouse2"), jump: b("JUMP", "Space") };
  if (c.ball) return { ...NONE, use: b(c.ball === "held" ? "DROP" : "FETCH", "KeyE"), act: b("SHOOT", "Mouse0"), jump: b("JUMP", "Space") };
  const toy = (t: keyof HintCtx["fun"]["toys"]): boolean => c.swingMode && c.fun.toys[t];
  const act = c.aiming ? b("DROP", "Mouse0") : c.snowballs === "held" ? b("THROW", "Mouse0") : toy("swing") ? b("WEB", "Mouse0") : b("PUNCH", "Mouse0");
  const down = toy("glider") ? b("GLIDE", c.fun.keys.glider || "KeyZ") : c.swingMode ? null : b("ZOOM", "KeyC");
  return { use: b(c.indoors ? "DOOR" : "USE", "KeyE"), act, slide: b("SLIDE", "KeyX"), down, jump: b("JUMP", "Space") };
}

/** A stable string for a layout, so the buttons are touched only when it changes. */
export const layoutId = (l: TouchLayout): string => (Object.keys(l) as Slot[]).map((s) => `${s}:${l[s] ? `${l[s]!.label}/${l[s]!.code}` : ""}`).join(",");

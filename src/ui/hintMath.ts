import { CONFIG } from "../core/config";
// Which key hints to show bottom right, from where the player is and what they are doing. Pure so it can be tested.
import type { FunSettings } from "../core/save";

export type Hint = readonly [string, string];

export interface HintCtx {
  broadwaySeat?: "tour" | "bull" | "chair";
  squirrel: boolean;
  kart?: boolean; // racing a go-kart at K1 Speed
  indoors: boolean;
  ride: 0 | 1 | 2 | 3 | 4; // 0 on foot, 1 scooter, 2 bike, 3 car, 4 onewheel
  seated: boolean; // riding along on another player's ride
  heli: "none" | "pilot" | "rider";
  drone: boolean;
  snowballs?: "pickup" | "held";
  flying: boolean; // dev flight
  lawn?: "off" | "on" | "playing"; // lawn games: could start, are going on, or the player is in the match; omitted when they cannot start
  spike?: boolean; // playing spikeball
  pong?: boolean; // playing beer pong
  ball?: "held" | "loose"; // playing basketball, and where the ball is
  disc?: boolean; // playing disc golf
  inHand?: "food" | "drink"; // from the cafe
  swingMode: boolean; // the swing slot of the hotbar is chosen: web swing, double jump and glider
  fun: FunSettings;
}

const SQUIRREL: readonly Hint[] = [["W", "Run, climb a tree"], ["Space", "Hop, leap off"], ["Shift", "Dash"], ["Click / F", "Bite"], ["X", "Search bin"], ["B", "Eat for speed"], ["S", "Climb down"], ["V", "First person"], ["K", "Reset if stuck"]];
const FLY: readonly Hint[] = [["W A S D", "Fly"], ["Space", "Up"], ["C", "Down"], ["Shift", "Fast"]];

/** First match wins: the most specific thing the player is doing. `label` turns a key code into its name. */
export function hintsFor(c: HintCtx, label: (code: string) => string): Hint[] {
  if (c.kart) return [["W S", "Gas, brake"], ["A D", "Steer"], ["K", "Back on the track"], ["L", "Leave (laps saved)"], ["V", "First person"]];
  if (c.drone) return [...FLY, ["Esc", "Land the drone"]]; // 6 and P land it too
  if (c.heli === "pilot") return [["W A S D", "Fly"], ["Mouse", "Turn"], ["Space", "Spin up, climb"], ["C", "Down"], ["Shift", "Fast"], ["E", "Climb out, or jump in the air"]];
  if (c.heli === "rider") return [["E", "Climb out, or jump in the air"], ["Mouse", "Look around"]];
  if (c.squirrel) return [...SQUIRREL];
  // The tour tip, bull meter and stand-up prompt already show how to leave.
  if (c.broadwaySeat) return c.broadwaySeat === "bull" ? [] : [["Mouse", "Look around"]];
  if (c.seated) return [["E", "Get off"], ["Mouse", "Look around"]];
  if (c.ride === 3) return [["W S", "Gas, brake"], ["A D", "Steer"], ["Space", "Drift"], ["N", "Honk"], ["E", "Get out"], ["K", "Reset if stuck"]];
  const type: Hint = [`Hold ${c.ride === 2 ? 2 : 5}`, "Scroll to change type"];
  if (c.ride === 4) return [["W S", "Lean forward, back"], ["A D", "Lean to carve"], ["Space", "Hop"], ["E", "Step off"], type, ["K", "Reset if stuck"]];
  if (c.ride) return [["W S", "Speed up, brake"], ["A D", "Steer"], ["Space", "Hop"], ["Click or J", "Slap to the side"], ["Right click", "Kick to the side"], ["E", "Get off"], type, ["K", "Reset if stuck"]];
  if (c.lawn === "playing") return [["Click / F", "Hit, hold to serve"], [label(CONFIG.lawnGames.overKey), "Send it over"], ["Space", "Jump, click to spike"], ["A D", "Aim, holding as you hit"], ["Mouse", "Look or aim yourself"], ["Shift", "Run"], [label(CONFIG.lawnGames.leaveKey), "Leave the match"], [label(CONFIG.lawnGames.key), "Call the game off"]];
  if (c.spike) return [["Click / F", "Hit, hold to serve"], [label(CONFIG.spikeball.nowKey), "Smash it right away"], ["Space", "Jump, higher hits harder"], ["A D", "Aim, holding as you hit"], ["Mouse", "Look or aim yourself"], ["Shift", "Run"], [label(CONFIG.spikeball.leaveKey), "Leave the game"]];
  if (c.pong) return [["Mouse", "Aim at a cup"], ["Hold click", "Power, let go in the green"], ["Right click", "Lower your arm"], [label(CONFIG.beerPong.leaveKey), "Leave the game"]];
  if (c.flying) return [["Space", "Up"], ["C", "Down"], ["Space x2", "Stop flying"], ["K", "Reset if stuck"]];
  if (c.ball) return [["Hold click", "Shoot, let go in the green"], ["Space", "Jump"], c.ball === "held" ? ["E", "Put the ball down"] : ["E / Right click", "Get the ball back"], ["L", "Stop"], ["Shift", "Run"]];
  const sip: Hint[] = c.inHand ? [[label(CONFIG.alumniInterior.cafeOrder.sipKey), c.inHand === "food" ? "Take a bite" : "Sip your drink"]] : [];
  if (c.indoors) return [...sip, ["E", "Doors and lifts"], ["Shift", "Run"], ["X", "Slide"], ["K", "Reset if stuck"]];
  if (c.disc) return [["Hold click", "Power, then let go"], ["A D", "Curve, holding"], ["Right click", "Cancel"], ["E", "Disc back now"], ["L", "Stop"], ["Shift", "Run"]];
  const f = c.fun, on = (t: keyof FunSettings["toys"]): boolean => c.swingMode && f.toys[t];
  const key = (t: keyof FunSettings["keys"], fallback: string): string => { const k = f.keys[t]; return k ? label(k) : fallback; };
  const out: Hint[] = [...sip, ["Shift", "Run"], ["X", "Slide"]]; // the map, drone and bikes are on the hotbar
  if (c.snowballs) out.push([label(CONFIG.snow.throwKey), c.snowballs === "held" ? "Throw snowball" : "Look down to pick up snow"]);
  if (c.lawn) out.push([label(CONFIG.lawnGames.key), c.lawn === "on" ? "Clear the lawn games" : "Start lawn games"]);
  if (!c.swingMode) return [...out, ["C", "Zoom (hold)"], ["K", "Reset if stuck"]];
  if (on("swing")) out.push(["Click", "Web swing"]);
  if (on("doubleJump")) out.push(["Space", "Double jump, in the air"]);
  if (on("glider")) out.push([key("glider", "Z"), "Glider, in the air"]);
  if (on("dive")) out.push([key("dive", "Q"), "Dive, hold in the air"]);
  out.push(["K", "Reset if stuck"]);
  return out;
}

/** A stable string for a hint list, so the HUD rebuilds its rows only when they change. */
export const hintId = (h: readonly Hint[]): string => h.map(([k, t]) => `${k}|${t}`).join("\n");

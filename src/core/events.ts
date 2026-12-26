import type { SportEvent } from "../net/sports";
import type { CONFIG } from "./config";
import type { LoadTaskId, LoadTaskState } from "./loadTasks";
import type { Mix } from "./mixer";
import type { FunSettings } from "./save";
import type { DiscView, TargetKind } from "../modes/discGolf";
import type { KickView } from "../modes/kick";
import type { VolleyView } from "../sim/volleyView";
import type { PongCard } from "../ui/pongHud";
import type { DialogueSpeech } from "../systems/voiceMath";

// Typed event bus so systems never import each other. Add events to GameEvents as systems appear.
export interface GameEvents {
  screenChanged: { screen: string }; // a menu screen opened or closed, "none" means the world
  accountChanged: { name: string | null }; // signed in, signed out, renamed or a session restored; name is null without an account name
  modeChanged: { mode: "student" | "scooter" | "squirrel" | "drone" };
  hijack: { by: "player"; victimId: string };
  timeChanged: { hour: number };
  hijackProgress: { t: number }; // 0 hides the ring, 1 is complete
  landmarkFound: { id: string; name: string };
  squirrelFound: { found: number; total: number }; // a golden squirrel was collected
  loadProgress: { done: number; total: number };
  areaLoaded: { part: number }; // share of the starting area's chunks built so far, 0 to 1
  loadTask: { id: LoadTaskId; state: LoadTaskState }; // one startup job began or finished, for the loading screen checklist
  racePrompt: { text: string }; // the start ring of the daily race, empty hides it
  ballHit: { x: number; z: number; hard: number }; // a volleyball was hit at a place; hard is 0..1
  sport: SportEvent; // what our ball or disc does, for the other players
  activityPrompt: { text: string }; // what E does at a sports activity, empty hides it
  questPrompt: { text: string }; // what E does for the quest you are on, empty hides it
  questFound: { title: string }; // the player came near a quest they have not heard of
  questThief: { on: boolean }; // the player is after the quest's thief, or it is still sitting there
  raceTimer: { time: string; text: string }; // empty time hides the clock
  kickView: { view: KickView | null }; // the field goal meter, null hides it
  bullWin: { bull: string }; // somebody stayed on a mechanical bull for the full eight seconds
  fieldGoal: { what: "kick" | "post" | "bar" | "good" | "perfect" | "noGood"; speed: number; x: number; y: number; z: number }; // speed: of the ball off the foot, into the upright or bar, or at the call; at the ball
  discView: { view: DiscView | null }; // the disc golf panel, null hides it
  hoopView: { view: { title: string; tone: "" | "good" | "bad"; hint: string; score: number; best: number; text: string } | null }; // the basketball bar, null hides it
  /** Beer pong, for sound: the throw, what the ball met at speed m/s, a gulp, and the end of a game. */
  pong: { what: "throw" | "table" | "rim" | "floor" | "sunk" | "gulp" | "win" | "lose"; speed: number; x: number; y: number; z: number };
  pongCard: { card: PongCard | null }; // the win or lose card, null hides it
  volleyView: { view: VolleyView | null }; // the volleyball, spikeball and beer pong bar, null hides it
  /** Disc golf on the lawn, for sound: the throw, what the disc met at speed m/s, a target popping up, and the end of a round. */
  discGolf: { what: "throw" | "ground" | "wall" | "pop" | "round" | "best" | TargetKind; speed: number; x: number; y: number; z: number };
  modeStatus: { text: string }; // solo mode line for the HUD, empty hides it
  furniturePrompt: { text: string };
  feedPrompt: { text: string }; // a squirrel near enough to feed, empty hides it
  cafePrompt: { text: string }; // ordering or picking up at the Alumni cafe hatch, empty hides it
  doorPrompt: { text: string; info?: boolean }; // info: nothing to press
  ridePrompt: { text: string }; // what E does to a nearby ride or car, empty hides it
  aboardTip: { text: string }; // a corner tip such as "Jump out" while aboard the helicopter, "" hides it
  elevatorMenu: { floors: string[]; current?: string; destination?: string }; // empty closes it
  elevatorSelect: { floor: string };
  fade: { on: boolean };
  indoorsChanged: { indoors: boolean; room?: string };
  modeStarted: { kind: string }; // solo modes are exclusive: starting one stops the others
  sportGuide: { id: string }; // first-time play popup for a sport
  meteorApproach: { strength: number };
  rubble: { force: number }; // something heavy landed at the demolition lot
  meteorImpact: { strength: number; x: number; z: number; y: number; radius: number };
  bop: { slap: boolean; mine?: boolean }; // a punch or slap connected; mine: the player landed it on someone
  talkPrompt: { text: string; talking?: boolean }; // E talks to someone in reach, empty hides it; talking: a conversation has E
  speech: { text: string; x: number; y: number; z: number; seed: number; dialogue?: DialogueSpeech }; // someone says a line at a place; seed picks their voice
  honk: { x: number; y: number; z: number }; // a car horn at a place; the player's own, or a traffic car
  crash: { x: number; z: number; force: number }; // the player's car hit something hard; force is 0..1
  scrape: { x: number; z: number; force: number }; // the player's car brushed a wall or a kart; force is 0..1
  /** The basketball touched something, at speed m/s: for sound. net is a basket. */
  basketballHit: { what: "floor" | "ring" | "board" | "pole" | "wall" | "net"; speed: number; x: number; y: number; z: number };
  toast: { title: string; body: string };
  earn: { kind: keyof typeof CONFIG.cash.pay }; // something worth Commodore Cash happened
  cash: { balance: number; gained: number }; // the balance to show; gained is 0 when nothing was just paid
  pauseChanged: { paused: boolean };
  settingsChanged: { sensitivity: number; volume: number; mix?: Mix; fov?: number; speedFov?: boolean; reduceMotion?: boolean; firstPerson: boolean; renderDistance?: number; fun?: FunSettings };
  openScreen: { screen: "settings" | "map" }; // HUD buttons ask the menus to open
  waypointChanged: { waypoint: { x: number; z: number; name: string | null } | null }; // the map placed, moved or cleared the waypoint, or the player arrived (null)
}

type Handler<T> = (payload: T) => void;

export class EventBus {
  private handlers = new Map<keyof GameEvents, Handler<never>[]>();

  on<K extends keyof GameEvents>(type: K, fn: Handler<GameEvents[K]>): () => void {
    const list = this.handlers.get(type) ?? [];
    this.handlers.set(type, list);
    list.push(fn as Handler<never>);
    return () => { list.splice(list.indexOf(fn as Handler<never>), 1); };
  }

  emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void {
    this.handlers.get(type)?.slice().forEach((fn) => (fn as Handler<GameEvents[K]>)(payload));
  }
}

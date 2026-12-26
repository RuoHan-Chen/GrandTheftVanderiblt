// The shuttle between campus and Lower Broadway: walk up to a stop or the bus waiting at it, press E, the screen fades and you step off at the other one.
import { downtown } from "../../shared/broadway/frame";
import { gridPoint } from "../../shared/grid";
import { CORNER_GRID } from "../../shared/midtownCorner";
import { STOPS, type Stop } from "../../shared/broadway/street";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Walker } from "../player/walker";
import { DoorTransition } from "./doorTransition";

/** Pure: the stop whose shelter or waiting bus is within reach of (x, z), if any. */
export const stopNear = <Id extends string = Stop["id"]>(x: number, z: number, reach: number = CONFIG.broadway.street.shuttleReach, stops: readonly Stop<Id>[] = STOPS as unknown as readonly Stop<Id>[]): Stop<Id> | undefined => stops.find((s) => Math.hypot(s.at.x - x, s.at.z - z) < reach || (s.bus && Math.hypot(s.bus.x - x, s.bus.z - z) < CONFIG.broadway.street.busReach));

type Point = { x: number; z: number };
const street = CONFIG.broadway.street;
const campus = STOPS.find(s => s.id === "campus")!;

/** The signs can be moved to clear a driveway, so use the finished placements. */
export function campusStops(poles: readonly Point[], signs: readonly (Point & { art: string })[]): Point[] {
  const shelter = CONFIG.midtown.shelter;
  const [x, z] = gridPoint(CORNER_GRID, shelter.z, shelter.x);
  const stops = [{ x, z }];
  for (const p of [...poles, ...signs.filter(f => f.art === "bus")]) {
    if (!downtown(p.x) && !stops.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.1)) stops.push({ x: p.x, z: p.z });
  }
  return stops;
}

export function roadExit(x: number, z: number): boolean {
  return street.exits.some(e => {
    const dx = x - e.x, dz = z - e.z, ahead = dx * e.dx + dz * e.dz;
    return ahead >= -e.approach && ahead <= 0 && Math.abs(dx * e.dz - dz * e.dx) <= e.width / 2;
  });
}

export class Shuttle<Id extends string = Stop["id"]> implements System {
  private readonly through: DoorTransition;
  private prompt = "";
  stops: readonly Point[] = [];
  waitingBus?: Point;
  releaseRide?: () => boolean;
  allowed: () => boolean = () => true;

  constructor(private input: Input, private walker: Walker, private events: EventBus, private heightAt: (x: number, z: number) => number, ready: () => boolean, private places: readonly Stop<Id>[] = STOPS as unknown as readonly Stop<Id>[]) {
    this.through = new DoorTransition({ dolly: (s) => { walker.dolly = s; }, fade: (on) => events.emit("fade", { on }), ready });
  }

  update(dt: number): void {
    if (this.through.busy) return this.through.update(dt);
    const w = this.walker, p = w.pose;
    if (!w.enabled || w.seated || w.sitting || w.airborne || w.flying || w.down || w.squirrel || w.indoors || w.talkingTo !== null || !this.allowed()) return this.say("");
    const main = (this.places as readonly unknown[]) === STOPS, exit = main && roadExit(p.x, p.z); // only the shuttle itself takes the roads and the other bus stops
    const near = (q: Point): boolean => Math.hypot(q.x - p.x, q.z - p.z) < street.shuttleReach;
    const home = campus as unknown as Stop<Id>;
    const stop = exit ? home : w.riding ? undefined : stopNear(p.x, p.z, undefined, this.places)
      ?? (main && (this.stops.some(near) || (this.waitingBus && near(this.waitingBus))) ? home : undefined);
    if (!stop || Math.abs(p.y - this.heightAt(p.x, p.z)) > street.shuttleHeight) return this.say("");
    this.say(exit ? (w.riding ? "Get off and travel to Broadway" : "Continue to Broadway") : stop.prompt);
    if (!this.input.pressed(CONFIG.entrances.interaction.key)) return;
    if (w.riding && !this.releaseRide?.()) return;
    this.say("");
    this.ride(stop);
  }

  ride(from: Stop<Id>): void {
    const to = this.places.find((s) => s.id === from.to)!.arrive;
    this.through.start(() => this.walker.placeAt(to.x, this.heightAt(to.x, to.z), to.z, to.yaw));
  }

  private say(text: string): void {
    if (text === this.prompt) return;
    this.prompt = text;
    this.events.emit("doorPrompt", { text });
  }
}

// Headless traffic: cars cruising the wider roads near any number of players. No engine imports, so the same code
// runs in the solo game (via systems/traffic.ts) and on a multiplayer server. Units are meters and seconds.
import { CONFIG } from "../core/config";
import { type Crossing, lightFor, stopLine, turnBetween } from "../props/junctions";
import { LEVEL_GAP } from "../../shared/roadBridges";
import { mulberry32 } from "../props/ambientMath";
import { advance, buildRoadNet, exitsFrom, inPath, lanePose, lanesFor, type Road, type RoadNet, type Spot, type Turns } from "../props/roadMath";

const T = CONFIG.traffic;
const J = CONFIG.junctions;
/** y: the height of whatever asks, which picks the level where one road passes over another. */
type HeightAt = (x: number, z: number, y?: number) => number;
export interface Pt { x: number; z: number; y?: number }
/** False when one of the two is on a bridge and the other below it. */
const sameLevel = (a: Pt, b: Pt): boolean => a.y === undefined || b.y === undefined || Math.abs(a.y - b.y) < LEVEL_GAP;

export interface SimCar {
  active: boolean; // in the world (false: waiting to respawn)
  x: number; y: number; z: number; yaw: number;
  spot: Spot | null; // null: parked or driven by a player
  driven: boolean; waited: number; passed: Crossing | null; speed: number; next?: Spot | null; // where it goes at the end of this road, settled as it turns in
  stopped: number; offX: number; offZ: number;
  pinned?: boolean; // a parked special: never recycled or sent into traffic, stays where it was last left
  fixed?: boolean; // a shuttle waiting at its stop: nobody drives it off
  label?: string; // what E says beside it, instead of the usual car prompt
  special?: "fsae"; // a one-off model the player sits in view in
  home?: CarSpot; // where a parked special started
  away?: boolean; // another player in the room is driving it
  bus?: { gone: number; dwell: number }; // the campus shuttle: meters since the last stop, and seconds left at this one
  rest?: CarSpot; // where the room says it was left, applied once they are out
}

export interface CarSpot { x: number; z: number; yaw: number }

export class TrafficSim {
  /** Cruising speed multiplier: cars take it slowly in snow. */
  speedMul = 1;
  private rng = mulberry32(T.seed);
  private net: RoadNet;
  private spots: Spot[] = [];
  readonly cars: SimCar[] = [];
  private time = 0;

  constructor(
    roads: readonly Road[], private heightAt: HeightAt, private loaded: (x: number, z: number) => boolean = () => true,
    private junctions: readonly Crossing[] = [], private clock: () => number = () => 0, count: number = T.count, turns: readonly Turns[] = [], shuttle = false,
  ) {
    this.net = buildRoadNet(roads.filter((r) => r.width >= T.minRoadWidth && r.points.length > 1), turns);
    this.net.lines.forEach((l, road) => { for (let s = T.spotSpacing / 2; s < l.length; s += T.spotSpacing) {
      const dir = this.rng() < 0.5 ? 1 : -1;
      this.spots.push({ road, s, dir: lanesFor(l, dir) ? dir : dir > 0 ? -1 : 1 });
    } });
    for (let i = 0; i < (this.spots.length ? count : 0); i++) {
      this.cars.push({ active: false, x: 0, y: 0, z: 0, yaw: 0, spot: null, driven: false, waited: 0, passed: null, speed: 0, stopped: 0, offX: 0, offZ: 0 });
    }
    if (shuttle && this.cars.length) this.cars[0]!.bus = { gone: 0, dwell: 0 };
  }

  /** Closest car within horizontal range (and optional vertical reach around y), or null. */
  nearest(x: number, z: number, range: number, y?: number, heightTol: number = CONFIG.rides.verticalReach): SimCar | null {
    let best: SimCar | null = null, bestD = range;
    for (const c of this.cars) {
      if (!c.active || c.away || c.fixed) continue;
      if (y !== undefined && Math.abs(c.y - y) > heightTol) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < bestD) { best = c; bestD = d; }
    }
    return best;
  }

  /** The shuttle has pulled up at a stop, or is leaving one. */
  onStop: (car: SimCar, leaving: boolean) => void = () => {};

  /** True while the shuttle is at a stop. It makes one every so many meters, clear of junctions. */
  private atStop(car: SimCar, dt: number): boolean {
    const b = car.bus, S = T.shuttle;
    if (!b) return false;
    if (b.dwell > 0) {
      if (car.speed < 0.1 && b.dwell === S.dwellSec) this.onStop(car, false);
      if (car.speed < 0.1 && (b.dwell -= dt) <= 0) { b.gone = 0; b.dwell = 0; this.onStop(car, true); }
    } else if ((b.gone += car.speed * dt) > S.everyM && !this.junctions.some((j) => Math.hypot(j.x - car.x, j.z - car.z) < j.radius + S.clearM)) b.dwell = S.dwellSec;
    return b.dwell > 0;
  }

  /** A driver was dragged out onto the road at (x, z). */
  onEject: (x: number, z: number, car: SimCar) => void = () => {};

  /** Where a driver gets back in (the left door), or null if the car is taken or gone. */
  door(c: SimCar): Pt | null {
    return c.driven || !c.active ? null : { x: c.x - Math.cos(c.yaw) * T.exitSide, z: c.z + Math.sin(c.yaw) * T.exitSide };
  }

  /** A driver is back at the wheel: rejoin the closest lane heading roughly the way the car points, easing over from where it stands. */
  resume(car: SimCar): void {
    if (car.driven || car.spot || car.pinned) return;
    let best: Spot | null = null, bestScore = Infinity;
    this.net.lines.forEach((l, road) => {
      for (let s = 0; s <= l.length; s += 3) for (const dir of [1, -1] as const) {
        if (!lanesFor(l, dir)) continue;
        const q = lanePose(this.net, { road, s, dir }), score = Math.hypot(q.x - car.x, q.z - car.z) + 3 * (1 - Math.cos(q.yaw - car.yaw));
        if (score < bestScore) { best = { road, s, dir }; bestScore = score; }
      }
    });
    if (!best) return;
    const q = lanePose(this.net, best);
    Object.assign(car, { spot: best, next: this.choose(best), offX: car.x - q.x, offZ: car.z - q.z, speed: 0, stopped: 0, waited: 0, passed: null });
  }

  /** Height of a road's pavement at a point on it. */
  private roadY(road: number, x: number, z: number): number { return this.heightAt(x, z, this.net.lines[road]!.deck && Infinity); }

  /** The lane point within range of (x, z) closest to it, facing along its lane, or null when no road is that near. y leaves out roads on another level. */
  laneNear(x: number, z: number, range: number, y?: number): { x: number; y: number; z: number; yaw: number } | null {
    let best: { x: number; y: number; z: number; yaw: number } | null = null, bestD = range;
    for (let road = 0; road < this.net.lines.length; road++) {
      const l = this.net.lines[road]!;
      for (let i = 1; i < l.points.length; i++) { // closest point on each segment first, so far roads cost one projection
        const [ax, az] = l.points[i - 1]!, [bx, bz] = l.points[i]!, len = l.at[i]! - l.at[i - 1]!;
        const t = len > 1e-6 ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (len * len))) : 0;
        if (Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) > range + l.width / 2) continue;
        for (const dir of [1, -1] as const) {
          if (!lanesFor(l, dir)) continue;
          const q = lanePose(this.net, { road, s: l.at[i - 1]! + t * len, dir }), d = Math.hypot(q.x - x, q.z - z);
          if (d > bestD) continue;
          const at = this.roadY(road, q.x, q.z);
          if (y === undefined || Math.abs(at - y) < T.levelM) { best = { ...q, y: at }; bestD = d; }
        }
      }
    }
    const far = best ? null : this.streetNear(x, z, range);
    return far ? { ...far, y: this.heightAt(far.x, far.z, y ?? 0) } : best;
  }

  /** A lane where no traffic runs, for a car to be called to: the open city's streets. */
  streetNear: (x: number, z: number, range: number) => { x: number; z: number; yaw: number } | null = () => null;

  /** Put a car on the closest lane within range of (x, z), facing along it, for the player to drive: one that was out of the world, or else the traffic car farthest from here. Null when no road is that near. */
  summon(x: number, z: number, range: number, y?: number): SimCar | null {
    const q = this.laneNear(x, z, range, y);
    if (!q) return null;
    const free = this.cars.filter((c) => !c.pinned && !c.driven);
    const car = free.find((c) => !c.active) ?? free.reduce<SimCar | null>((far, c) => (!far || Math.hypot(c.x - x, c.z - z) > Math.hypot(far.x - x, far.z - z) ? c : far), null);
    if (!car) return null;
    Object.assign(car, { active: true, spot: null, x: q.x, z: q.z, yaw: q.yaw, y: q.y, speed: 0, stopped: 0, waited: 0, passed: null, offX: 0, offZ: 0 });
    return car;
  }

  /** A player takes the wheel. A car that was in traffic ejects its driver, who is not pleased. */
  take(car: SimCar): void {
    if (car.spot) this.onEject(car.x - Math.cos(car.yaw) * T.exitSide, car.z + Math.sin(car.yaw) * T.exitSide, car); // out of the left door
    car.driven = true;
    car.spot = null;
    car.rest = undefined; // we are moving it now
  }

  /** A driven car follows its player. */
  drive(car: SimCar, p: { x: number; y: number; z: number; yaw: number }): void {
    car.x = p.x; car.y = p.y; car.z = p.z; car.yaw = p.yaw;
  }

  leave(car: SimCar): void { car.driven = false; }

  /** Another player's drive of a parked special: it follows them, or, given null, stays where they got out. */
  follow(car: SimCar, p: { x: number; y: number; z: number; yaw: number } | null): void {
    if (p) {
      if (car.driven && !car.away) return; // we are at the wheel
      car.away = car.driven = true;
      this.drive(car, p);
    } else if (car.away) {
      car.away = car.driven = false;
      if (car.rest) Object.assign(car, car.rest);
      car.rest = undefined;
    }
  }

  /** The room says where a parked special was left (null: where it started). */
  restAt(car: SimCar, at: CarSpot | null): void {
    const spot = at ?? car.home;
    if (!spot || (car.driven && !car.away)) return;
    if (car.away) car.rest = { ...spot }; // they are still drawn driving it, a moment behind
    else Object.assign(car, spot);
  }

  /** Add a parked car that stays put until a player drives it somewhere else. */
  park(x: number, z: number, yaw: number, label?: string, special?: SimCar["special"]): SimCar {
    const car: SimCar = { active: true, x, y: this.heightAt(x, z), z, yaw, spot: null, driven: false, waited: 0, passed: null, speed: 0, stopped: 0, offX: 0, offZ: 0, pinned: true, label, special, home: { x, z, yaw } };
    this.cars.push(car);
    return car;
  }

  /** players anchor the world (cars spawn near any of them and flag down for them); people are extra things a car must not hit. */
  update(dt: number, players: readonly Pt[], people: readonly Pt[] = []): void {
    dt = Math.min(dt, 0.1);
    if (dt <= 0 || !players.length) return;
    this.time += dt;
    const obstacles = [...players, ...people];
    for (const car of this.cars) {
      if (car.pinned && !car.driven) car.y = this.heightAt(car.x, car.z, car.y); // the ground under it may stream in after it was parked
      if (car.driven || car.pinned) continue;
      if (!car.active || this.distToNearest(car, players) > T.recycleRange) this.spawn(car, players);
      else if (car.spot) this.cruise(car, players, obstacles, dt);
    }
  }

  private distToNearest(p: Pt, players: readonly Pt[]): number {
    let d = Infinity;
    for (const q of players) d = Math.min(d, Math.hypot(p.x - q.x, p.z - q.z));
    return d;
  }

  private spawn(car: SimCar, players: readonly Pt[]): void {
    car.active = false;
    for (let tries = 0; tries < T.spawnAttempts; tries++) {
      const at = this.spots[Math.floor(this.rng() * this.spots.length)]!, l = this.net.lines[at.road]!;
      if (l.cars && this.rng() > Math.max(T.quiet, l.cars / T.busy)) continue; // busy streets fill first
      const spot = { ...at, lane: Math.floor(this.rng() * lanesFor(l, at.dir)) };
      const q = lanePose(this.net, spot), d = this.distToNearest(q, players);
      const first = this.time < T.warmSec ? 0.4 : 1; // the opening fill may be closer than later respawns
      if (d < T.spawnMin * first || d > T.range || !this.loaded(q.x, q.z) || this.nearest(q.x, q.z, T.gap)) continue;
      Object.assign(car, { spot, next: this.choose(spot), x: q.x, z: q.z, yaw: q.yaw, y: this.roadY(spot.road, q.x, q.z), speed: this.limit(spot), stopped: 0, waited: 0, passed: null, offX: 0, offZ: 0 });
      car.active = true;
      return;
    }
  }

  /** How fast cars drive here on a dry day. */
  private limit(spot: Spot): number {
    const mph = this.net.lines[spot.road]!.mph;
    return mph ? Math.max(T.minSpeed, mph * 0.44704 * T.limitShare) : T.speed;
  }

  /** Settles the turn at the end of the road a car has just come onto, in a lane that suits it: right turns from the curb, lefts from the middle. */
  private choose(spot: Spot): Spot | null {
    const exits = exitsFrom(this.net, spot), exit = exits[Math.floor(this.rng() * exits.length)];
    if (!exit) return null;
    const lanes = lanesFor(this.net.lines[exit.road]!, exit.dir), way = this.bend(spot, exit);
    return { ...exit, lane: way > 0 ? 0 : way < 0 ? lanes - 1 : Math.min(spot.lane ?? 0, lanes - 1) };
  }

  /** 1 right, -1 left, 0 straight on. */
  private bend(spot: Spot, next: Spot): -1 | 0 | 1 {
    const l = this.net.lines[spot.road]!, a = lanePose(this.net, { ...spot, s: spot.dir > 0 ? l.length : 0 }), look = next.s + next.dir * 2;
    const by = turnBetween(a.yaw, lanePose(this.net, { ...next, s: look }).yaw);
    return Math.abs(by) < T.turnAngle ? 0 : by > 0 ? 1 : -1;
  }

  private cruise(car: SimCar, players: readonly Pt[], obstacles: readonly Pt[], dt: number): void {
    const brake = (car.speed * car.speed) / (2 * T.brake), reach = T.brakeReach + brake;
    // a player can flag a car down just by standing next to it
    const person = players.some((you) => sameLevel(you, car) && Math.hypot(you.x - car.x, you.z - car.z) < T.enterRange + 0.5) || obstacles.some((o) => sameLevel(o, car) && inPath(car, o.x, o.z, reach, T.laneHalf));
    // Two cars can block each other at a junction, so after a while a car noses through.
    const queued = car.stopped < T.patienceSec && this.cars.some((o) => o !== car && o.active && sameLevel(o, car) && inPath(car, o.x, o.z, reach, T.laneHalf));
    const target = this.atStop(car, dt) || person || queued || this.mustStop(car, brake, dt) ? 0 : this.limit(car.spot!) * this.speedMul;
    car.speed += Math.max(-T.brake * dt, Math.min(T.accel * dt, target - car.speed));
    car.stopped = car.speed < 0.1 ? car.stopped + dt : car.stopped > T.patienceSec ? car.stopped - dt : 0;
    const before = car.spot!, after = advance(this.net, before, car.speed * dt, this.rng, car.next);
    if (after.s === before.s && car.speed > 1) { car.active = false; return; } // the end of a one-way road: drives off the map
    const q = lanePose(this.net, after);
    if (!this.loaded(q.x, q.z)) { car.active = false; return; } // past the baked ground there is no height to drive on
    const turned = after.road !== before.road || after.dir !== before.dir, from = turned ? q : lanePose(this.net, before);
    if (turned) car.next = this.choose(after);
    if (turned || Math.hypot(q.x - from.x, q.z - from.z) > 2 * car.speed * dt + 0.1) { car.offX = car.x - q.x; car.offZ = car.z - q.z; } // ease across a junction, or a sharp bend in a wide road, instead of jumping
    const keep = Math.exp(-T.easeRate * dt);
    // Turning off a wide road starts well to the side of the new lane: ease over no faster than the car could steer, and not while it stands.
    const off = Math.hypot(car.offX, car.offZ), ease = off > 0 ? Math.max(keep, 1 - (T.steer * car.speed * dt) / off) : 0;
    car.spot = after;
    car.offX *= ease; car.offZ *= ease;
    car.x = q.x + car.offX; car.z = q.z + car.offZ;
    car.yaw += Math.atan2(Math.sin(q.yaw - car.yaw), Math.cos(q.yaw - car.yaw)) * (1 - keep);
    car.y = this.heightAt(car.x, car.z, car.y);
  }

  /** A red light, a stop sign not yet waited at, or somebody with the right of way. A car already past the line keeps going. */
  private mustStop(car: SimCar, brake: number, dt: number): boolean {
    const at = stopLine(this.junctions, car, J.brakeReach + brake), old = car.passed;
    if (old && at?.j !== old && Math.hypot(old.x - car.x, old.z - car.z) > old.radius + J.giveWay) car.passed = null; // well away: it counts again next time round
    if (!at || at.j === car.passed || at.j.control === "none") return false;
    const l = this.net.lines[car.spot!.road]!, [ex, ez] = l.points[car.spot!.dir > 0 ? l.points.length - 1 : 0]!;
    if (l.freeway && Math.hypot(at.j.x - ex, at.j.z - ez) > at.j.radius) return false; // the light is for the street beside or above it
    const { j, arm, gap } = at, way = car.next ? this.bend(car.spot!, car.next) : 0;
    const waited = (): number => { if (car.speed < 0.2) car.waited += dt; return car.waited; };
    const go = (): boolean => { car.passed = j; car.waited = 0; return false; };
    if (j.plan) {
      const light = lightFor(j, arm, this.clock(), way < 0);
      if (light === "yellow") return gap > brake || car.speed < 1 ? true : go(); // too close to stop: carry on through
      if (light === "red") return way > 0 && waited() > J.stopSec && this.clear(car, j, false) ? go() : true; // right on red, after stopping
      // Left on a plain green gives way to whoever is coming. On the arrow they are all held.
      const facing = way < 0 && j.arms.find((a) => Math.abs(turnBetween(a.yaw, arm.yaw + Math.PI)) < J.armAngle);
      if (!facing || lightFor(j, facing, this.clock()) === "red" || this.clear(car, j, true)) return go();
      return waited() < J.patienceSec ? true : go();
    }
    if (!arm.stops) return false;
    const sat = waited();
    return sat > J.stopSec && (sat > J.stopSec + J.patienceSec || this.clear(car, j, false)) ? go() : true;
  }

  /** Nobody else is moving near the junction from across (or, oncoming, from ahead). */
  private clear(car: SimCar, j: Crossing, oncoming: boolean): boolean {
    return !this.cars.some((o) => {
      if (o === car || !o.active || o.speed < 1 || Math.hypot(o.x - j.x, o.z - j.z) > J.giveWay) return false;
      const by = Math.abs(turnBetween(car.yaw, o.yaw)), leaving = (j.x - o.x) * Math.sin(o.yaw) + (j.z - o.z) * Math.cos(o.yaw) < -J.nose;
      return !leaving && (oncoming ? by > Math.PI - J.armAngle : by > J.armAngle && by < Math.PI - J.armAngle);
    });
  }
}

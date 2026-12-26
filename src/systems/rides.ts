import { type Scene, type TransformNode, Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { isLite } from "../core/gpuMemory";
import { BODY_BACK, bodyMiddle, carBodyAngles } from "../vehicles/carPhysics";
import type { System } from "../core/game";
import type { EventBus } from "../core/events";
import type { Input } from "../core/input";
import { buildRide, type RideRig, turnPedals } from "../world/vehicleMeshes";
import { BIKES, hillPitch, isBike, kindOf, type RideKind as Kind, type RideModel, SCOOTERS, SPECS } from "../player/rideFit";
import { wheelSpin } from "../player/avatarAnim";
import type { Walker } from "../player/walker";
import type { Car, Traffic } from "./traffic";
import type { Rack } from "../world/streetProps";

const R = CONFIG.rides;
const T = CONFIG.traffic;
const NAMES: Record<RideModel, string> = { scooter: "electric scooter", kickScooter: "kick scooter", trailScooter: "off-road scooter", bike: "bike", roadBike: "road bike", mountainBike: "mountain bike", cruiser: "cruiser", bmx: "BMX", onewheel: "onewheel" };

/** A ride put down for the hotbar's drop-in animation: where it rests, and the node to animate. */
export interface Staged { root: TransformNode; x: number; y: number; z: number; yaw: number }
/** What a hotbar dismount left behind. `step` is how far the player moved to get off (old position minus new). */
export interface Left { kind: Kind | "car"; root: TransformNode | null; car: Car | null; ride: Ride | null; step: { x: number; z: number } }
interface Ride extends RideRig { model: RideModel; spin: number; x: number; z: number; y: number; spawned: boolean }

// Parked scooters and bikes at racks, onewheels left around campus, and hijacking cars from Traffic. B calls your own bike to your side. E mounts the nearest one in range, E again dismounts beside it.
// Every ride is a hardware instance of one frame and one wheel mesh per model, whoever rides it (buildRide).
export class Rides implements System {
  private rides: Ride[] = [];
  private current: Ride | null = null;
  private mine: Ride;
  private car: Car | null = null;
  /** Other players' rides: what E would do about them (climb on, get off), and doing it. Set when multiplayer is on. */
  seats: { offer(): string; action(): boolean } | null = null;
  private prompted = "";
  private carSpeed = 0; // last frame's speed while driving, to spot a sudden stop
  private landings = 0;
  private cullClock: number = R.cullEverySec; // cull far parked rides immediately on the first update
  private stolen = new Map<RideModel, Ride>(); // a spare of each model, put under the player when they take someone's ride
  /** The crowd's riders: the nearest within range, and throwing one off. */
  riders: { near: (x: number, z: number, range: number, y?: number) => { i: number; model: RideModel; x: number; z: number; yaw: number } | null; unseat: (i: number) => void } | null = null;
  private own = new Map<RideModel, Ride>(); // your own rides: the bike, and the others made the first time the hotbar asks for one
  private stagedRide: Ride | null = null; // a ride the hotbar has put down and is about to board
  private stagedCar: Car | null = null;

  constructor(private scene: Scene, private input: Input, private walker: Walker, origin: { x: number; z: number }, private heightAt: (x: number, z: number) => number, racks: readonly Rack[] = [], private traffic: Traffic | null = null,
    free: (x: number, z: number, y: number) => boolean = () => true, private events: EventBus | null = null) {
    for (const r of R.racks) {
      const x = origin.x + r.dx, z = origin.z + r.dz;
      this.park(r.kind, x, z, heightAt(x, z), 0);
    }
    for (const { x, z, yaw } of R.onewheels) if (free(x, z, heightAt(x, z))) this.park("onewheel", x, z, heightAt(x, z), yaw);
    const every = isLite(scene) ? CONFIG.lite.rackEvery : 1;
    let bikes = 0, scooters = 0;
    racks.forEach((rack, i) => { // one ride beside each rack, scooters between bikes, every model of each in turn
      if (i % every) return;
      const spot = [R.rackOffset, -R.rackOffset]
        .map((d) => ({ x: rack.x + Math.cos(rack.yaw) * d, z: rack.z - Math.sin(rack.yaw) * d }))
        .find((q) => free(q.x, q.z, heightAt(q.x, q.z)));
      if (!spot) return; // a tree or wall on both sides
      const { x, z } = spot;
      this.park(i % 2 ? SCOOTERS[scooters++ % SCOOTERS.length]! : BIKES[bikes++ % BIKES.length]!, x, z, rack.y ?? heightAt(x, z), rack.yaw);
    });
    this.mine = this.park("bike", 0, 0, 0, 0); // your own bike, summoned with B
    this.own.set("bike", this.mine);
    this.hide(this.mine);
  }

  private park(model: RideModel, x: number, z: number, y: number, yaw: number): Ride {
    const ride: Ride = { ...buildRide(this.scene, model), model, spin: 0, x, z, y, spawned: true };
    this.place(ride, yaw);
    this.rides.push(ride);
    return ride;
  }

  /** B: put your bike on the ground just ahead of you, wherever it was left. */
  private callBike(m: Ride = this.mine): void {
    const p = this.walker.pose, d = R.callDistance;
    m.x = p.x + Math.sin(p.yaw) * d; m.z = p.z + Math.cos(p.yaw) * d; m.y = this.heightAt(m.x, m.z);
    m.spawned = true;
    m.root.setEnabled(true);
    this.place(m, p.yaw);
  }

  private spares = new Map<RideModel, Ride>(); // one of each model an admin has asked for

  /** Admin: put a ride of this model just ahead of you. False while you are on that one. */
  spawn(model: RideModel): boolean {
    let ride = this.spares.get(model);
    if (!ride) this.spares.set(model, (ride = this.park(model, 0, 0, 0, 0)));
    if (ride === this.current) return false;
    this.callBike(ride);
    return true;
  }

  private place(r: Ride, yaw: number, pitch?: number): void {
    const M = CONFIG.rideModel[r.model];
    r.root.position.set(r.x, r.y, r.z);
    r.root.rotation.x = pitch ?? hillPitch(r.x, r.z, yaw, M.frontZ, M.rearZ, this.heightAt);
    r.root.rotation.y = yaw;
    if (r !== this.current) this.setFrozen(r, true);
  }

  private setFrozen(r: Ride, on: boolean): void {
    const meshes = r.root.getChildMeshes();
    for (const m of meshes) m.unfreezeWorldMatrix();
    if (!on) return;
    r.root.computeWorldMatrix(true);
    for (const m of meshes) m.freezeWorldMatrix();
  }

  private hijack(car: Car): void {
    const w = this.walker;
    this.car = car;
    this.traffic!.take(car);
    w.placeAt(car.x + Math.sin(car.yaw) * BODY_BACK, car.y, car.z + Math.cos(car.yaw) * BODY_BACK, car.yaw); // the center of mass, ahead of the model's middle
    w.mount(CONFIG.car);
    w.carRider = car.special === "fsae" ? CONFIG.fsae.rider : null; // open cockpit: we sit in view
  }

  get shadowRoot(): TransformNode | null {
    return this.car ? this.traffic?.rootOf(this.car) ?? null : this.current?.root ?? null;
  }

  get driving(): boolean { return this.car !== null || this.current !== null; }

  /** What the player is on right now, for the hotbar. */
  get rideKind(): Kind | "car" | null { return this.car ? "car" : this.current ? kindOf(this.current.model) : null; }

  /** Which bike or scooter that is, null in a car or on foot. */
  get model(): RideModel | null { return this.car ? null : this.current?.model ?? null; }

  /** Hotbar: another bike or scooter under the player on the move. Your own old one is put away, one you found stays where it is. False when it cannot be done. */
  swap(model: RideModel): boolean {
    const w = this.walker, old = this.current, p = w.pose;
    if (!old || old.model === model || w.airborne || this.stagedRide) return false;
    const ride = this.ownRide(model);
    old.root.rotation.z = 0;
    if (old.wheels[0]) old.wheels[0].rotation.y = 0;
    if ([...this.own.values()].includes(old)) this.hide(old); else this.setFrozen(old, true);
    Object.assign(ride, { x: p.x, y: p.y, z: p.z, spawned: true });
    ride.root.scaling.setAll(1);
    ride.root.setEnabled(true);
    this.current = ride;
    this.setFrozen(ride, false);
    this.place(ride, p.yaw);
    w.swapRide(SPECS[model], model);
    return true;
  }

  /** Your own ride of this model, made the first time. Your own bike is the one B calls, whichever you picked last. */
  private ownRide(model: RideModel): Ride {
    let ride = this.own.get(model);
    if (!ride) this.own.set(model, (ride = this.park(model, 0, 0, 0, 0)));
    if (isBike(model)) this.mine = ride;
    return ride;
  }

  /** Hotbar, step 1 of getting a ride: put your own bike or scooter on the ground just ahead of you, parked, so it can drop in. Null if it cannot be done. */
  stage(model: RideModel): Staged | null {
    const w = this.walker, p = w.pose, d = R.callDistance;
    if (this.stagedRide || this.stagedCar || this.driving) return null;
    const ride = this.ownRide(model);
    const x = p.x + Math.sin(p.yaw) * d, z = p.z + Math.cos(p.yaw) * d;
    Object.assign(ride, { x, z, y: this.heightAt(x, z), spawned: true });
    ride.root.setEnabled(true);
    this.place(ride, p.yaw);
    this.setFrozen(ride, false); // the animation moves it
    this.stagedRide = ride;
    return { root: ride.root, x: ride.x, y: ride.y, z: ride.z, yaw: p.yaw };
  }

  /** Hotbar, step 1 for a car: put one on the closest road lane within range, parked and empty. Null when there is no road that close. */
  stageCar(range: number): Staged | null {
    if (this.stagedRide || this.stagedCar || this.driving) return null;
    const p = this.walker.pose, car = this.traffic?.summon(p.x, p.z, range, p.y), root = car && this.traffic?.rootOf(car);
    if (!car || !root) return null;
    this.stagedCar = car;
    return { root, x: car.x, y: car.y, z: car.z, yaw: car.yaw };
  }

  /** Hotbar, step 2: the player gets on whatever stage() or stageCar() put down. False when there is nothing staged or the player is already on something else. */
  boardStaged(): boolean {
    const w = this.walker, p = w.pose, ride = this.stagedRide, car = this.stagedCar;
    this.stagedRide = this.stagedCar = null;
    if (this.driving || (!ride && !car)) { this.dropStaged(ride, car); return false; }
    if (car) { this.hijack(car); return true; }
    ride!.root.scaling.setAll(1);
    Object.assign(ride!, { x: p.x, y: p.y, z: p.z });
    this.current = ride!;
    this.setFrozen(ride!, false);
    this.place(ride!, p.yaw);
    w.mount(SPECS[ride!.model], ride!.model);
    return true;
  }

  /** Hotbar: a staged ride that is not going to be used (the switch was cancelled) goes away again. */
  unstage(): void {
    const ride = this.stagedRide, car = this.stagedCar;
    this.stagedRide = this.stagedCar = null;
    this.dropStaged(ride, car);
  }

  private dropStaged(ride: Ride | null, car: Car | null): void {
    if (ride && ride !== this.current) { ride.root.scaling.setAll(1); this.hide(ride); }
    if (car && !car.driven) { this.traffic?.resume(car); this.traffic?.rootOf(car)?.scaling.setAll(1); }
  }

  /** One of your own rides (the hotbar bike and scooter, not a rack bike or someone else's) goes back to nowhere until summoned again. */
  private hide(r: Ride): void {
    this.setFrozen(r, true);
    r.root.setEnabled(false);
    r.spawned = false;
  }

  /** Is there a road within range of the player to put a car on? */
  roadNear(range: number): boolean { const p = this.walker.pose; return this.traffic?.roadNear(p.x, p.z, range, p.y) ?? false; }

  /** Hotbar: get off whatever you are riding or driving, and say what was left behind. Null while airborne (E does not allow it either) or when on foot. */
  release(): Left | null {
    const w = this.walker;
    if (w.airborne) return null;
    const car = this.car, ride = this.current, from = w.pose;
    if (car) this.exitCar(-1);
    else if (ride) this.dismount();
    else return null;
    const to = w.pose;
    return { kind: car ? "car" : kindOf(ride!.model), root: car ? this.traffic?.rootOf(car) ?? null : ride!.root, car, ride: ride && [...this.own.values()].includes(ride) ? ride : null, step: { x: from.x - to.x, z: from.z - to.z } };
  }

  /** The ride you left starts to go away: your own bike or scooter is unfrozen so it can shrink, a car goes back into traffic and drives off. Returns the root to animate, if any. */
  retire(left: Left): TransformNode | null {
    if (left.car) { if (!left.car.driven) this.traffic?.resume(left.car); return null; }
    if (!left.ride || left.ride === this.current) return null;
    this.setFrozen(left.ride, false);
    return left.ride.root;
  }

  /** The vanish is over: your own bike or scooter is put away. */
  finishRetire(left: Left): void {
    const r = left.ride;
    if (r && r !== this.current) { r.root.scaling.setAll(1); this.hide(r); }
  }

  get drivingFsae(): boolean { return this.car?.special === "fsae"; }

  /** Take the bike or scooter from the nearest rider in reach: they fall off, and you ride it from where they were. */
  private hijackRider(): boolean {
    const w = this.walker, p = w.pose, r = this.riders?.near(p.x, p.z, R.mountRange, p.y);
    if (!r) return false;
    let ride = this.stolen.get(r.model);
    if (!ride) this.stolen.set(r.model, (ride = this.park(r.model, 0, 0, 0, 0)));
    this.riders!.unseat(r.i);
    w.placeAt(r.x, this.heightAt(r.x, r.z), r.z, r.yaw);
    Object.assign(ride, { x: r.x, z: r.z, y: this.heightAt(r.x, r.z) });
    ride.root.setEnabled(true);
    this.current = ride;
    this.setFrozen(ride, false);
    this.place(ride, r.yaw);
    w.mount(SPECS[r.model], r.model);
    return true;
  }

  private dismount(): void {
    const w = this.walker, p = w.pose, c = this.current!;
    if (w.airborne) c.y = this.heightAt(c.x, c.z); // knocked off mid jump: it does not hang in the air
    w.dismount();
    c.root.rotation.z = 0; // parked rides stand straight
    c.wheels[0]!.rotation.y = 0;
    this.current = null;
    this.setFrozen(c, true);
    w.body.computeWorldMatrix(true);
    w.body.moveWithCollisions(new Vector3(Math.cos(p.yaw) * R.dismountSide, 0, -Math.sin(p.yaw) * R.dismountSide));
  }

  /** Someone at (x, z) drags the player out of the car, on their side of it. */
  pullOut(x: number, z: number): void {
    if (this.current && !this.car) return this.dismount(); // dragged off a bike or scooter
    if (!this.car) return;
    const p = this.walker.pose;
    this.exitCar((x - p.x) * Math.cos(p.yaw) - (z - p.z) * Math.sin(p.yaw) > 0 ? 1 : -1);
  }

  /** Step out to the right (1) or left (-1), sliding along anything in the way. */
  private exitCar(side: 1 | -1): void {
    const w = this.walker, p = w.pose, { yaw } = p;
    if (w.airborne) this.traffic!.drive(this.car!, { ...p, ...bodyMiddle(p.x, p.z, yaw), y: this.heightAt(p.x, p.z) });
    w.dismount();
    this.traffic!.leave(this.car!);
    this.car = null;
    w.body.moveWithCollisions(new Vector3(Math.cos(yaw) * T.exitSide * side, 0, -Math.sin(yaw) * T.exitSide * side));
  }

  /** What E would do right now, shown like the door prompt. */
  private offer(): string {
    const w = this.walker, p = w.pose;
    if (w.sitting?.tour) return "";
    if (w.seated) return this.seats?.offer() ?? "";
    if (this.car || this.current || this.stagedRide || this.stagedCar || w.squirrel || w.indoors || w.flying || !w.enabled) return "";
    const ride = this.nearestRide(p);
    if (ride) return `Ride ${NAMES[ride.model]}`;
    const rider = this.riders?.near(p.x, p.z, R.mountRange, p.y);
    if (rider) return `Hijack ${NAMES[rider.model]}`;
    const car = this.traffic?.nearest(p.x, p.z, T.enterRange, p.y);
    return car ? (car.label ?? (car.spot ? "Hijack car" : "Drive car")) : this.seats?.offer() ?? "";
  }

  private nearestRide(p: { x: number; y: number; z: number }): Ride | null {
    let best: Ride | null = null; let bestD: number = R.mountRange;
    for (const r of this.rides) {
      if (Math.abs(r.y - p.y) > R.verticalReach) continue;
      const d = Math.hypot(r.x - p.x, r.z - p.z);
      if (d < bestD && r.root.isEnabled() && r !== this.stagedRide) { best = r; bestD = d; }
    }
    return best;
  }

  private cullParked(px: number, pz: number): void {
    const maxSq = R.cullDist * R.cullDist;
    for (const r of this.rides) {
      if (!r.spawned || r === this.current) continue;
      const dx = r.x - px, dz = r.z - pz;
      const want = dx * dx + dz * dz <= maxSq;
      if (r.root.isEnabled() !== want) r.root.setEnabled(want);
    }
  }

  update(dt = 1 / 60): void {
    const w = this.walker, text = this.offer();
    this.cullClock += dt;
    if (this.cullClock >= R.cullEverySec) { this.cullClock = 0; this.cullParked(w.pose.x, w.pose.z); }
    if (text !== this.prompted) this.events?.emit("ridePrompt", { text: (this.prompted = text) });
    const landed = w.landing.n !== this.landings;
    if (landed) { // a hard touchdown off a jump thuds
      this.landings = w.landing.n;
      const A = CONFIG.airtime, hit = w.landing.speed;
      if (w.riding && hit > A.thudSpeed) this.events?.emit("crash", { x: w.landing.x, z: w.landing.z, force: Math.min(1, hit / A.thudFullSpeed) });
    }
    if (this.car) {
      const p = w.pose, speed = Math.abs(w.motion.hs), A = CONFIG.audio.crash, drop = this.carSpeed - speed, scrape = w.consumeCarScrape();
      if (this.input.pressed("KeyN")) this.events?.emit("honk", { x: p.x, y: p.y, z: p.z });
      if (drop > A.minDrop && !landed) this.events?.emit("crash", { x: p.x, z: p.z, force: Math.min(1, drop / A.fullDrop) });
      else if (scrape > 0.08) this.events?.emit("scrape", { x: p.x, z: p.z, force: scrape });
      this.carSpeed = speed;
      const cs = w.carState;
      const ang = cs ? carBodyAngles(cs.ax, cs.ay) : { pitch: 0, roll: 0 };
      this.traffic!.drive(this.car, { ...p, ...bodyMiddle(p.x, p.z, p.yaw) }, cs ? { steer: cs.steer, pitch: ang.pitch, roll: ang.roll, vLong: cs.vLong, dt, slope: w.pitchOfRide, squat: w.squat } : undefined); // the model's wheels on the physics axles
    } else this.carSpeed = 0;
    if (this.current) {
      const p = w.pose, c = this.current;
      c.spin = wheelSpin(c.spin, Math.hypot(p.x - c.x, p.z - c.z), CONFIG.rideModel[c.model].wheelR);
      for (const wh of c.wheels) wh.rotation.x = c.spin;
      Object.assign(c, { x: p.x, y: p.y, z: p.z });
      this.place(c, p.yaw, w.pitchOfRide);
      c.root.rotation.z = w.lean;
      turnPedals(c.pedals, c.model, w.crank);
      if (c.model !== "onewheel") c.wheels[0]!.rotation.y = w.steer * R.steerAngle; // front wheel
    }
    if (this.input.pressed("KeyB") && !w.onFootOnly && !w.squirrel && !w.indoors && !this.current && !this.car && !this.stagedRide && !this.stagedCar && w.enabled) this.callBike();
    if (!this.input.pressed("KeyE") || w.onFootOnly || w.squirrel || w.indoors || w.flying || !w.enabled || w.airborne || this.stagedRide || this.stagedCar) return; // no stepping off mid jump, and no grabbing a ride the hotbar is bringing in
    if (w.seated) { this.seats?.action(); return; }
    if (this.car) return this.exitCar(-1); // out of the driver's side
    if (this.current) {
      return this.dismount(); // step off to the right, leaving it where it stands
    }
    const p = w.pose;
    const best = this.nearestRide(p);
    if (best) {
      this.current = best;
      this.setFrozen(best, false);
      best.x = p.x; // so the first frame of riding does not spin the wheels by the walk to the ride
      best.z = p.z;
      w.mount(SPECS[best.model], best.model);
      return;
    }
    if (this.hijackRider()) return;
    const car = this.traffic?.nearest(p.x, p.z, T.enterRange, p.y);
    if (car) this.hijack(car);
    else this.seats?.action();
  }
}

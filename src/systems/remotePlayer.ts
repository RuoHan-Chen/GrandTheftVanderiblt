import type { FurnitureSeat } from "../props/furnitureSeats";
import { swimAt } from "../world/lake";
import type { MountedAction } from "../player/mountedStrike";
import { EmoteRelease, type PlayingEmote } from "../player/emotes";
import { Color3, LinesMesh, Mesh, MeshBuilder, Vector3, type InstancedMesh, type Scene, TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { speechBeats } from "./voiceMath";
import { BODY_BACK } from "../vehicles/carPhysics";
import { Avatar } from "../player/avatar";
import { ragdollPose, restFor } from "../player/knock";
import { advancePhase, avatarPose, poseKind, strideLen, wheelSpin, type AvatarPose, type AvatarState } from "../player/avatarAnim";
import type { Look } from "../player/character";
import { disguiseName, disguiseTagLift, type Disguise } from "../player/disguise";
import { push, sample, type Snap } from "../net/interp";
import { newWebTrack, remoteWebState } from "../player/remoteWebPose";
import { BIKES, hillPitch, type RideModel, SCOOTERS, SPECS } from "../player/rideFit";
import { kickStep } from "../player/moves";
import { movingPitch } from "../vehicles/airtime";
import type { NetPose, NetSkid, RideCode } from "../net/protocol";
import { seatSpot } from "../net/seat";
import { kartLead } from "../vehicles/kartContact";
import { buildCarMesh, buildRide, turnPedals } from "../world/vehicleMeshes";
import { SquirrelRig } from "../world/squirrelMesh";
import { npcName, standingPose } from "../net/leftBehind";
import { disposeTag, makeNameTag, placeTag } from "./nameTag";
import { DroneKit, RemotePilot } from "./remoteDrone";
import { KartView } from "./kartView";
import { pilotFacing, pilotGaze, turnPilot } from "./remoteDroneMath";

const A = CONFIG.avatar;
const N = CONFIG.net;
const TAU = Math.PI * 2;
/** Which ride a pose shows, or null on foot and in a car. */
const rideModel = (ride: RideCode, model: number): RideModel | null => (ride === 1 ? SCOOTERS[model] ?? "scooter" : ride === 2 ? BIKES[model] ?? "bike" : ride === 4 ? "onewheel" : null);

/** Meshes every remote player shares: one car, one drone. */
export class RemoteKit {
  readonly car: Mesh;
  private droneKit: DroneKit | null = null;
  constructor(private scene: Scene) {
    this.car = buildCarMesh(scene, CONFIG.traffic.colors[0]);
  }
  /** The drone and pilot gear every remote pilot shares, built the first time someone flies. */
  get drone(): DroneKit { return (this.droneKit ??= new DroneKit(this.scene)); }
}

// Another player: their avatar, the bike or car under them, and a name above. Drawn from snapshots about delayMs in the past.
export class RemotePlayer {
  private emote: PlayingEmote | undefined;
  private readonly emoteRelease = new EmoteRelease(CONFIG.emotes.releaseSec);
  private mountedAction: MountedAction | undefined;
  private avatar: Avatar;
  private buf: Snap[] = [];
  private smoothedDelayMs: number | null = null;
  get tourSeat(): number | undefined { return this.buf.at(-1)?.pose.tourSeat; }
  private koT = -1; private punchT = -1; // seconds into a knockdown / a swing, -1 when not
  private phase = 0; private crank = 0; private time = 0; private spin = 0;
  private kind = ""; private blendT = 0;
  private gait = { speed: 0, yaw: NaN, accel: 0, yawRate: 0, grounded: true, airVy: 0, landT: Infinity, landVy: 0 }; // weight inputs, as the walker tracks its own
  private ride: { what: RideModel | "car"; root: TransformNode; wheels: TransformNode[]; pedals: TransformNode[] } | null = null;
  private kart: { number: number; view: KartView; yaw: number } | null = null; // their go-kart, and the way it faced last frame, for the front wheels
  private model = 0; // which bike or scooter they ride, kept through a strike, which takes its place in the pose
  private modelOf: RideCode = 0; // the ride that is one of
  private tag: Mesh;
  private readonly pilot: RemotePilot; // their drone, and the goggles and radio they fly it with, while they fly
  private faceYaw = 0; private facing = false; // how a pilot is turned toward their drone; facing: faceYaw is in use
  private rope: LinesMesh | null = null; // the web line, made the first time they web
  private squirrel: { rig: SquirrelRig; build: number; y: number } | null = null; // their squirrel, while they play as one
  private webTrack = newWebTrack(); private ropeMode = 0; private ropeT = 0; // web poses and flips; rope mode and seconds in it

  constructor(private scene: Scene, private kit: RemoteKit, readonly id: number, readonly name: string, look: object | null, private heightAt: (x: number, z: number, y?: number) => number = () => 0, private disguise: Disguise = null, readonly mobile = false, readonly bot = false) {
    this.avatar = new Avatar(scene, (look ?? undefined) as Look | undefined, true, disguise);
    this.avatar.setVisible(false); // until the first snapshot says where
    this.tag = this.makeTag();
    this.pilot = new RemotePilot(scene, () => kit.drone, this.avatar, id, name);
  }

  push(pose: NetPose, now: number): void { push(this.buf, { t: now, pose }); }

  /** Forget what they were going to do from t on: they are doing something else. */
  cancelFrom(t: number): void { while (this.buf.length && this.buf[this.buf.length - 1]!.t >= t) this.buf.pop(); }

  private makeTag(npc = false): Mesh {
    const shown = this.disguise ? disguiseName(this.disguise) : this.name;
    return makeNameTag(this.scene, npc ? `${this.id}npc` : `${this.id}${this.disguise ?? ""}`, npc ? npcName(shown) : shown, npc || this.disguise ? undefined : this.mobile ? "phone" : "laptop"); // a disguise or an NPC shows no device
  }

  /** Mouths a chat line. */
  say(text: string): void { this.avatar.face.talk(speechBeats(text, this.id)); }

  /** They left. Stand where they were, on foot, as an NPC with its own name plate. Null when they were never drawn: nothing to leave behind. */
  retire(now: number): NetPose | null {
    const s = this.shown;
    if (!s) return null;
    const pose = standingPose(s, (x, z) => this.heightAt(x, z, s.y));
    this.anchor = this.sport = null;
    this.hidden = false;
    this.buf = [{ t: now, pose }];
    disposeTag(this.tag);
    this.tag = this.makeTag(true);
    return pose;
  }

  private setRide(what: RideModel | "car" | null): void {
    if ((this.ride?.what ?? null) === what) return;
    this.ride?.root.dispose();
    this.ride = null;
    if (!what) return;
    const rig = what === "car" ? { root: new TransformNode("remoteRide", this.scene), wheels: [], pedals: [] } : buildRide(this.scene, what);
    if (what === "car") {
      const car = this.kit.car.createInstance("remoteCar") as InstancedMesh;
      car.parent = rig.root;
      car.position.z = -BODY_BACK; // the pose is the center of mass; the model's middle sits behind it
    }
    for (const m of rig.root.getChildMeshes()) m.layerMask = CONFIG.render.sharedLayerMask;
    this.ride = { what, ...rig };
  }

  /** Inside the shared helicopter: not drawn, no name tag. */
  hidden = false;

  /** Where this player is drawn right now, and whether they are down (nothing to hit then). Null before their first update. */
  shown: { x: number; y: number; z: number; yaw: number; speed: number; ride: RideCode; down: boolean; squirrel: boolean; seatHeight?: number; skid?: NetSkid; fsae?: boolean; kart?: number; vy: number; grounded: boolean } | null = null;
  /** Set while this player rides along with a driver: the driver's pose, which this player then sits on. */
  anchor: (() => { x: number; y: number; z: number; yaw: number; speed: number; ride: RideCode } | null) | null = null;

  /** What a ball or disc in their hands adds to the pose, while they play with one. */
  sport: ((pose: AvatarPose) => AvatarPose) | null = null;
  get body(): Avatar { return this.avatar; }
  /** Drawn, on their own two feet. */
  get upright(): boolean { const s = this.shown; return !!s && !s.ride && !s.down && !s.squirrel && !s.seatHeight && !this.hidden && !this.anchor; }

  update(dt: number, now: number, delayMs: number, tourSeat?: (id: number) => FurnitureSeat | undefined): void {
    const targetLate = this.buf[this.buf.length - 1]?.pose.kart === undefined ? delayMs : Math.min(delayMs, CONFIG.kart.delayMs); // karts send often enough to be drawn nearer now
    if (this.smoothedDelayMs === null || this.buf[this.buf.length - 1]?.pose.kart !== undefined) this.smoothedDelayMs = targetLate;
    else this.smoothedDelayMs += (targetLate - this.smoothedDelayMs) * (1 - Math.exp(-Math.max(0, dt) * N.delayEaseRate));
    const late = this.smoothedDelayMs;
    let s = sample(this.buf, now - late, N.teleportM, N.stallMs);
    if (!s) return;
    const a = this.anchor?.() ?? null; // riding along: take the driver's pose, sit behind them
    // Resolve the seat against the local vehicle so interpolation delay never drags a rider behind it.
    const chair = !a && s.tourSeat !== undefined ? tourSeat?.(s.tourSeat) : undefined;
    if (chair) s = { ...s, x: chair.x, y: chair.y, z: chair.z, yaw: chair.yaw, seatHeight: chair.height };
    if (a) s = { ...s, ...seatSpot(a.x, a.z, a.yaw, a.ride), y: a.y, yaw: a.yaw, speed: a.speed, ride: a.ride, grounded: true, slide: false, glide: false, squirrel: false };
    this.time += dt;
    const fsae = s.ride === 3 && !!s.fsae && !a; // the FSAE car is the shared one in the world, and its driver sits in view
    const kart = s.ride === 3 && !a ? s.kart : undefined;
    if (kart !== undefined) { const m = kartLead(s.yaw, this.gait.yawRate, s.speed, late / 1000 + CONFIG.kart.netSec); s = { ...s, x: s.x + m.dx, z: s.z + m.dz }; }
    const rider = kart !== undefined ? CONFIG.kartModel.rider : fsae ? CONFIG.fsae.rider : null; // sitting in an open cockpit
    this.shown = { vy: s.vy, grounded: s.grounded, x: s.x, y: s.y, z: s.z, yaw: s.yaw, speed: s.speed, ride: s.ride, down: s.down, squirrel: s.squirrel, seatHeight: s.seatHeight, ...(s.skid && !a ? { skid: s.skid } : {}), ...(fsae ? { fsae } : {}), ...(kart !== undefined ? { kart } : {}) };
    if (s.ride !== this.modelOf || !s.mountedStrike) this.model = s.model ?? 0;
    this.modelOf = s.ride;
    const onRide = s.ride !== 0, kind = rideModel(s.ride, this.model), kick = kind ? SPECS[kind].kick : undefined;
    this.setRide(s.squirrel || a || fsae || kart !== undefined || this.hidden ? null : s.ride === 3 ? "car" : kind); // the driver's screen-mate draws the ride; a passenger only sits on it
    if (kick) this.crank = kickStep(this.crank, this.gait.accel > 0.3, dt, kick.sec); // speeding up is all we see of their pushing
    else if (onRide) this.crank = (this.crank + (s.speed * dt) / CONFIG.rideModel.bike.metersPerCrank * TAU) % TAU;
    else this.phase = advancePhase(this.phase, s.speed, dt, strideLen(s.speed));
    const piloting = !!s.drone && !onRide && !a && !s.squirrel && !s.down && !s.seatHeight; // standing there flying it: the body is parked
    const emote = !onRide && !a && !s.squirrel && !s.down && !piloting ? s.emote : undefined;
    if (!emote) this.emote = undefined;
    else if (this.emote?.kind !== emote) this.emote = { kind: emote, elapsed: 0 };
    else this.emote.elapsed += dt;
    const mounted = kind && !a && !s.down ? s.mountedStrike : undefined;
    if (!mounted) this.mountedAction = undefined;
    else if (this.mountedAction?.kind !== mounted) this.mountedAction = { kind: mounted, elapsed: 0 };
    else this.mountedAction.elapsed += dt;
    const g = this.gait, ease = 1 - Math.exp(-A.inputRate * dt);
    if (dt > 0 && !Number.isNaN(g.yaw)) {
      g.accel += ((s.speed - g.speed) / dt - g.accel) * ease;
      g.yawRate += (Math.atan2(Math.sin(s.yaw - g.yaw), Math.cos(s.yaw - g.yaw)) / dt - g.yawRate) * ease;
    }
    if (s.grounded && !g.grounded) { g.landT = 0; g.landVy = g.airVy; } else g.landT += dt;
    if (!s.grounded) g.airVy = s.vy;
    g.speed = s.speed; g.yaw = s.yaw; g.grounded = s.grounded;
    const state: AvatarState = {
      accel: g.accel, yawRate: g.yawRate, landT: g.landT, landVy: g.landVy,
      mountedStrike: this.mountedAction,
      emote: this.emoteRelease.track(this.emote, dt),
      pedalAngle: chair?.tour?.crank,
      seat: rider ? "racecar" : s.seatHeight ? "chair" : undefined, seatHeight: rider?.hipY ?? s.seatHeight,
      swim: s.grounded && !s.ride && !s.squirrel ? swimAt(s.x, s.y, s.z) : 0,
      mode: "walk", speed: s.speed, grounded: s.grounded, vy: s.vy, slide: s.slide, ride: kind,
      phase: onRide ? this.crank : this.phase, time: this.time, climbT: 0, glide: s.glide,
      stride: strideLen(s.speed), scale: this.avatar.root.scaling.y,
    };
    const web = s.web ?? null;
    const rm = web && web.mode < 3 ? web.mode : 0;
    if (rm !== this.ropeMode) { this.ropeMode = rm; this.ropeT = 0; } else this.ropeT += dt;
    if (piloting) { state.pilot = true; state.pilotUp = pilotGaze(s, s.drone!); }
    Object.assign(state, remoteWebState(this.webTrack, web, s.roll, s.x, s.y, s.z, s.speed, s.vy, dt));
    this.koT = s.down ? Math.max(0, this.koT) + dt : -1; // the victim reports being down; we play the fall from when we first see it
    this.punchT = s.punch ? Math.max(0, this.punchT) + dt : -1;
    if (this.punchT >= 0) { state.punchP = Math.min(1, this.punchT / A.punch.sec); state.punchMove = 0; }
    // Same easing rule as the player: blend across a change of state, never while walking (feet would skate) or riding.
    const k = poseKind(state);
    if (k !== this.kind) { this.kind = k; this.blendT = A.blendSec; }
    this.blendT = Math.max(0, this.blendT - dt);
    this.avatar.apply(this.koT >= 0 ? ragdollPose(0, Math.max(0, this.koT), restFor(0.5)) : this.sport ? this.sport(avatarPose(state)) : avatarPose(state), onRide || this.blendT <= 0 || this.koT >= 0 ? 0 : dt);
    this.avatar.setGlider(s.glide);
    this.avatar.setRiding(onRide);
    const back = rider?.back ?? 0; // in the seat, behind the driving point
    let yaw = s.yaw;
    if (piloting || this.facing) { // a pilot turns toward their drone, and back to the body's own facing once it lands
      if (!this.facing) this.faceYaw = s.yaw;
      this.faceYaw = turnPilot(this.faceYaw, piloting ? pilotFacing(s, s.drone!) : s.yaw, dt);
      this.facing = piloting || Math.abs(Math.atan2(Math.sin(this.faceYaw - s.yaw), Math.cos(this.faceYaw - s.yaw))) > 0.02;
      yaw = this.facing ? this.faceYaw : s.yaw;
    }
    this.avatar.place(s.x - Math.sin(s.yaw) * back, s.y, s.z - Math.cos(s.yaw) * back, yaw);
    this.pilot.update(s.drone, dt, this.hidden, piloting);
    this.avatar.setVisible(!s.squirrel && (s.ride !== 3 || !!rider) && !this.hidden); // a driver is hidden inside a closed car
    this.drawKart(kart, s, dt);
    this.drawRope(web, rm);
    this.drawSquirrel(s.squirrel && !a && !this.hidden ? s : null, dt);
    if (this.ride) {
      const under = (x: number, z: number): number => this.heightAt(x, z, s.y), pitch = movingPitch(s.vy, s.speed, !s.grounded) ?? (kind
        ? hillPitch(s.x, s.z, s.yaw, CONFIG.rideModel[kind].frontZ, CONFIG.rideModel[kind].rearZ, under)
        : hillPitch(s.x, s.z, s.yaw, CONFIG.traffic.axle, -CONFIG.traffic.axle, under));
      this.ride.root.position.set(s.x, s.y, s.z);
      this.ride.root.rotation.x = pitch;
      this.ride.root.rotation.y = s.yaw;
      this.avatar.root.rotation.x = kind ? pitch : 0;
      if (kind) { this.spin = wheelSpin(this.spin, s.speed * dt, CONFIG.rideModel[kind].wheelR); for (const w of this.ride.wheels) w.rotation.x = this.spin; turnPedals(this.ride.pedals, kind, this.crank); }
      if (kind) { // lean into the turn, as far as their own screen does at that rate
        const spec = SPECS[kind];
        this.ride.root.rotation.z = -Math.max(-1, Math.min(1, g.yawRate / spec.turnRate)) * (spec.leanAngle ?? CONFIG.rides.leanAngle) * Math.min(1, s.speed / 3);
        this.avatar.root.rotation.z += this.ride.root.rotation.z;
      }
    } else {
      this.avatar.root.rotation.x = 0;
    }
    const head = s.squirrel && !a ? CONFIG.squirrel.eyeHeight * N.squirrelTagLift // a squirrel's tag floats just over it
      : kart !== undefined ? CONFIG.kart.tagHeight
      : (s.seatHeight ?? CONFIG.student.height) * this.avatar.root.scaling.y + (s.seatHeight ? CONFIG.furniture.seatedTagLift : 0);
    const tagLift = this.disguise && !s.squirrel && !s.seatHeight ? disguiseTagLift(this.disguise) : N.tagHeight;
    placeTag(this.scene, this.tag, s.x, s.y + head + tagLift, s.z, this.hidden);
  }

  /** Their go-kart and helmet. The pose carries no steering, so the front wheels follow how fast they turn. */
  private drawKart(number: number | undefined, s: NetPose, dt: number): void {
    if (number !== this.kart?.number) {
      this.kart?.view.dispose();
      this.kart = number === undefined ? null : { number, view: new KartView(this.scene, number), yaw: s.yaw };
    }
    const k = this.kart;
    if (!k) return;
    const P = CONFIG.kartPhysics, turn = Math.atan2(Math.sin(s.yaw - k.yaw), Math.cos(s.yaw - k.yaw));
    const angle = dt > 0 && s.speed > 1 ? Math.atan((turn / dt) * (P.cgToFront + P.cgToRear) / s.speed) : 0;
    k.yaw = s.yaw;
    k.view.setVisible(!this.hidden);
    k.view.wear(this.avatar);
    k.view.update(s.x, s.y, s.z, s.yaw, Math.max(-1, Math.min(1, angle / P.maxSteer)), s.speed, dt);
  }

  /** Their squirrel, built for their build on first sight and rebuilt if it changes. Climbing speed comes from how fast they rise. */
  private drawSquirrel(s: NetPose | null, dt: number): void {
    if (!s) { this.squirrel?.rig.dispose(); this.squirrel = null; return; }
    const build = s.squirrelBuild ?? 0;
    if (this.squirrel?.build !== build) {
      this.squirrel?.rig.dispose();
      const rig = new SquirrelRig(this.scene, build);
      for (const m of rig.meshes) m.layerMask = CONFIG.render.sharedLayerMask;
      this.squirrel = { rig, build, y: s.y };
    }
    const q = this.squirrel, climbSpeed = dt > 0 ? Math.abs(s.y - q.y) / dt : 0;
    q.y = s.y;
    q.rig.place(s.x, s.y, s.z, s.yaw, s.climb ? Math.PI / 2 : 0);
    q.rig.animate(s.climb ? climbSpeed : s.speed, s.grounded, !!s.climb, dt);
  }

  /** The web line from their hand to the anchor, shooting out the way it does for the player. */
  private drawRope(web: NetPose["web"], mode: number): void {
    const S = CONFIG.funMode.swing;
    if (!web || !mode) { this.rope?.setEnabled(false); return; } // mode 2 is the zip catch: the web stays up through it
    const hand = this.avatar.handPos(web.hand);
    if (!hand) { this.rope?.setEnabled(false); return; }
    const anchor = new Vector3(web.ax, web.ay, web.az);
    const end = mode === 1 ? Vector3.Lerp(anchor, hand, Math.max(0, S.shootSec - this.ropeT) / S.shootSec) : Vector3.Lerp(hand, anchor, Math.min(1, this.ropeT / (S.shootSec * 0.75)));
    if (!this.rope) {
      this.rope = MeshBuilder.CreateLines("remoteRope", { points: [hand, end], updatable: true }, this.scene);
      this.rope.color = new Color3(0.95, 0.95, 0.95);
      this.rope.isPickable = false; this.rope.checkCollisions = false;
      this.rope.alwaysSelectAsActiveMesh = true; // bounds are not refreshed when the points move
      this.rope.layerMask = CONFIG.render.sharedLayerMask;
    }
    MeshBuilder.CreateLines("remoteRope", { points: [hand, end], instance: this.rope });
    this.rope.setEnabled(true);
  }

  dispose(): void {
    this.kart?.view.dispose(); // before the avatar: the helmet hangs from it
    this.rope?.dispose();
    this.squirrel?.rig.dispose();
    this.pilot.dispose(); // before the avatar: the goggles and radio hang from it
    this.avatar.dispose();
    this.ride?.root.dispose();
    disposeTag(this.tag);
  }
}

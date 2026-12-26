import { canCollide, MeshList } from "../world/collisionTwin";
import { hitNormal } from "../world/packedMesh";
import { MOUNTED_KICK, MOUNTED_SLAP, mountedStrike, strikeIsKick, strikeSide, type MountedAction, type MountedStrike } from "./mountedStrike";
import { EmoteRelease, type Emote, type PlayingEmote } from "./emotes";
import type { FurnitureSeat } from "../props/furnitureSeats";
import type { Colliders } from "../props/colliders";
import { knockAt, launch, ragdollPose, restFor } from "./knock";
import { type AbstractMesh, Color3, type LinesMesh, Matrix, Mesh, MeshBuilder, Ray, Scene, UniversalCamera, Vector3, VertexBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { ActorRef } from "./actorCue";
import { Avatar } from "./avatar";
import { HeldFood } from "./heldFood";
import type { Look } from "./character";
import type { Disguise } from "./disguise";
import { advancePhase, avatarPose, type AvatarPose, type FlipKind, type PlayKind, poseKind, smoothYaw, strideLen, type AvatarState } from "./avatarAnim";
import type { VolleyAct } from "./volleyPose";
import { defaultFun, type FunSettings, type FunToy } from "../core/save";
import { capSpeed, diveVy, glideVelocity, releaseVelocity, swingPivot, swingRopeLen, swingStep, type V3, webKind, zipCatchDamp, zipLaunch } from "./funMoves";
import { jumpSpeed, moveDir } from "./math";
import { airStep, cutJump, fallStep, landDip } from "./jumpPhysics";
import { waterY } from "../../shared/villagePool";
import { fordAt, lakeOut, swimAt } from "../world/lake";
import { PoolWake } from "./poolWake";
import { approachVel, groundStep, paceSpeed } from "./locomotion";
import type { NetRoll, NetSkid, NetWeb, RideCode } from "../net/protocol";
import { carAfterHit, carAir, carAt, carChaseYaw, carStep, type CarState, type CarTuning } from "../vehicles/carPhysics";
import { type KartAt, kartContact, kartGlance } from "../vehicles/kartContact";
import { KartView } from "../systems/kartView";
import { airAfter, airFall, airHop, airNew, landKeep, movingPitch } from "../vehicles/airtime";
import { rampContact } from "../vehicles/ramps";
import { canStartSlide, slideStep, type SlopeNormal } from "./slide";
import { classifyLedge, vaultPos } from "./mantle";
import { type RideSpec, rideSpeed, rideTurn, canJump, climbPos, hangFeetY, kickOn, kickStep, landSpin, onSoftGround, slideSpeed, tick, wallRight } from "./moves";
import { SquirrelRig } from "../world/squirrelMesh";
import { climbHeight, leap, scurry } from "./squirrelMoves";
import { BIKES, hillPitch, isBike, isScooter, kindOf, type RideKind, type RideModel, SCOOTERS } from "./rideFit";
import { climbPull, gradeAlong, hillPull, wheelY } from "../vehicles/slope";
import { blendedDistance, blendedFov, stepBlend } from "./viewBlend";
import { dollyScale, SpeedFov, stateFovExtra, swingCamRollRad, swingPullBack, widenedFov } from "./speedFov";
import { CameraFollow, ease, recenterYaw, shoulderAt } from "./cameraRig";
import { FixedStep, lerpAngle } from "./fixedStep";
import { type AnchorCand, fanRay, fanSize, pickAnchor, swingHeading } from "./swingAnchor";
import { type Body, SolidTris } from "./freeSpot";
import { trianglesIn } from "./solidTris";
import { WallStop } from "./wallStop";

const F = CONFIG.flight;
const Q = CONFIG.squirrel;
const S = CONFIG.student;
const M = CONFIG.moves;
const C = CONFIG.camera;
const A = CONFIG.avatar;
const TIPSY = CONFIG.beerPong.tipsy, PASS_OUT = CONFIG.beerPong.passOut;
const FM = CONFIG.funMode;
const AU = FM.swing.auto;
const AU_SLOTS = 32; // remembered anchor hits
const DEG = Math.PI / 180;

// On-foot player: WASD, shift sprint, space jump, mouse look, third-person camera that does not clip walls.
/** A web target: where it lands, the wall normal facing us, and whether the surface is a floor. */
interface WebHit { pt: Vector3; nx: number; nz: number; floor: boolean; wall?: boolean; aimPoint?: Vector3; top?: Vector3; track?: () => V3 | null } // wall: top still needs lazy roofline lookup

export class Walker implements System {
  readonly body: Mesh;
  readonly camera: UniversalCamera;
  private yaw = 0; // where the camera looks
  private heading = 0; // where the ride points
  private carS: CarState | null = null; // the car's physics state while driving it
  private carScrape = 0;
  private kartNo: number | null = null; // the plate of the go-kart we are in: the car ride with the kart's numbers
  private kartView: KartView | null = null;
  /** 0 to 1: scales the kart's throttle. At 0 the brakes hold it too, parked on the grid. */
  kartPower = 1;
  /** The karts we can bump into. */
  kartOthers: () => readonly KartAt[] = () => [];
  /** 0 to 1: how much snow lies on the ground, for car grip. Set by main from the weather. */
  snowCover: () => number = () => 0;
  squirrel: SquirrelRig | null = null; // set while playing as a squirrel
  private squirrelBuild = 0; // which SQUIRREL_BUILDS entry, sent to the other players
  private squirrelStunT = 0; // seconds left tumbling after being hit as a squirrel: no steering
  paved: (x: number, z: number) => number = () => -Infinity; // drawn pavement height, see roadSurface.pavedTop
  rideHeightAt: (x: number, z: number) => number = () => 0; // ground surface height under vehicles, ramps included, for hill pitch
  terrainAt: (x: number, z: number) => number = () => 0; // the same without the ramps, for standing on them
  private orbit = { yaw: 0, tip: 0, dist: 1, panX: 0, panY: 0 };
  private frontFrame: { x: number; y: number; h: number } | null = null; // see frameFront
  private trunk: { x: number; z: number; ground: number; perch: number } | null = null; // being climbed
  private regrabT = 0;
  steer = 0; // eased steering, -1 left to 1 right
  lean = 0; // radians of roll into the turn, negative leans right
  private pitch = -10 * DEG; // negative looks down
  private vx = 0;
  private vz = 0;
  private vy = 0;
  private grounded = false;
  private air = airNew(); // the ride's vertical motion
  private ridePitch = 0;
  /** 0 to 1: how far the hold-C binocular zoom has eased in. */
  spy = 0;
  private spyMag: number = CONFIG.camera.spy.mag;
  private camZoom = 1; // third person distance multiplier, eased toward zoomTarget
  private zoomTarget = 1;
  private shots = 0; // webs fired so far
  private collided = false;
  private readonly wall = new WallStop();
  private pushHeld = false; // this step repeats a push a wall already stopped
  private wallBlocked = false; // horizontal motion was impeded by a collision this step
  private groundT = 0; // time since the last real ground hit
  private coyote = 0;
  private buffer = 0;
  private jumped = false; // this air time began with a jump: the apex floats
  private jumpCuttable = false; // still rising from a jump that letting go of Space can cut short
  private jumpT = 0; // seconds since that jump
  private landSpeed = 0; // the last landing's downward speed, and when it was, for the dip and the dust
  private landAt = -Infinity;
  /** The last landing, for the dust: n counts them. */
  readonly landing = { n: 0, x: 0, y: 0, z: 0, speed: 0 };
  /** Settings: no camera dip, roll or kick. */
  reduceMotion = false;
  /** 0..1, set by systems/tipsy.ts: the camera rolls and our own walk sways. */
  tipsy = 0;
  /** Toppling over sideways, set by main.ts for systems/passOut.ts: radians the body and the camera are over, positive to our left. */
  fall = { body: 0, roll: 0 };
  meteorRumble = 0;
  get meteorRig() { return { head: this.avatar.bones.head[0]!, hand: this.avatar.rightHand, skin: this.avatar.skinTone }; }
  private regrab = 0;
  private slideT = 0;
  private slideCool = 0;
  private ride: RideSpec | null = null;
  private rideModel: RideModel = "scooter"; // which one it is, for the pose and the others' screens
  private emote: PlayingEmote | undefined;
  private readonly emoteRelease = new EmoteRelease(CONFIG.emotes.releaseSec);
  private furniture: { seat: FurnitureSeat; returnTo: Walker["pose"]; bullPose?: Partial<AvatarPose> } | null = null;
  private seatFollow: (() => { x: number; y: number; z: number; yaw: number; speed: number } | null) | null = null; // riding along: where the driver's seat spot is
  private rideV = 0;
  private sprinting = false; // Shift held on foot on the ground, for the sprint field of view
  private mode: "walk" | "hang" | "climb" = "walk";
  private ledge = { top: 0, nx: 0, nz: 0, px: 0, pz: 0 }; // wall contact point and outward normal
  private lastX = 0;
  private lastZ = 0;
  private climbT = 0;
  private climbDur: number = M.climbSec;
  private vaultPeak = 0;
  private vaultKeep: { vx: number; vz: number } | null = null;
  private climbFrom: [number, number, number] = [0, 0, 0];
  private climbTo: [number, number, number] = [0, 0, 0];
  fun: FunSettings = defaultFun();
  /** The swing slot of the hotbar is chosen: web swing, double jump and the glider work. Set by ModeSwitch. */
  swingMode = false;
  private jumpsLeft = 0;
  private airT = 0; // seconds since last grounded
  flying = false;
  noFly = false; // multiplayer: no flight (the drone is still allowed)
  onFootOnly = false; // in a game of tag or volleyball: walking and running only, no rides, flight, web swing or teleport
  admin = false; // flies anywhere, the lobby included
  /** Flight is for admins, and for everyone on dev and localhost while alone. */
  get canFly(): boolean { if (this.onFootOnly || this.ballAct) return false; return this.admin || (CONFIG.features.flight && !this.noFly); }
  private gliding = false;
  private swinging = false;
  private swingPivot: V3 = { x: 0, y: 0, z: 0 };
  private swingHit = Vector3.Zero(); // where the rope meets the building, for the line
  private swingLen = 0;
  private swingTarget = 0;
  /** Something that can carry a web anchor, like a flying helicopter: the nearest hit along a ray (distance, the anchor now, and where the anchor is later, null once it is gone). */
  hooks: ((o: Vector3, look: Vector3, reach: number) => { t: number; pt: Vector3; track: () => V3 | null } | null) | null = null;
  private swingTrack: (() => V3 | null) | null = null;
  private pivotV: V3 = { x: 0, y: 0, z: 0 }; // how fast a moving anchor is going
  private swingShoot = 0; // seconds until the fired web reaches the anchor
  private webBuffer = 0; // time remaining to catch an anchor after a fresh press
  private scan: (WebHit | null)[] = []; // latest result per scan grid slot
  private scanIdx = 0;
  private webCool = 0; // seconds until the next web may be fired
  private webTilt: 1 | -1 = 1; // which way the body leans while swinging: away from the anchor
  private webHand: 0 | 1 = 1; // alternates each web, so they leave the left and right hands in turn
  private zipPoseT = 0; // seconds left in the flying squirrel pose
  private zipFlyT = 0; // seconds since the zip fling started
  private zipCatch = 0; // seconds left hanging on a zip web before the fling
  private zipCool = 0; // seconds until another zip may fire
  private zipSec = 0; // flight time of the current zip fling (0 for a plain superman, a leap from a vehicle)
  private zipFlip = false; // this fling somersaults
  private flipKind: FlipKind = 0; // which way the current roll goes
  private rollT = 0; // seconds left in the current roll (landing roll or double-jump flip)
  private rollDur = 1; // total seconds of that roll
  private webAir = false; // a web launched us and we have not landed yet
  private wasGrounded = true;
  private webFlash = 0; // seconds left drawing a zip web
  private swingFly = false; // keep release momentum: no air drag until we land or start another move
  private rPrev = false;
  private webAuto = false; // the last fresh web press was the swing key (automatic anchor), not a click
  private needFresh = false; // jumped off a web with the swing key still held: no new web until it is pressed again
  private anchors: AnchorCand[] = []; // remembered anchor fan hits
  private anchorSlot = 0;
  private fanIdx = 0;
  private anchorSide = 0; // side of the last swing anchor, +1 right, -1 left, so swings alternate
  private simT = 0; // seconds of physics run so far
  private releaseAt = -Infinity; // simT of the last web release
  /** Diving: falling fast on purpose (charge key held in the air). */
  diving = false;
  /** Set while the player has a basketball (src/systems/basketball.ts): lays the ball handling over the pose. yaw: where to face, null to face the way we walk. */
  ballAct: { pose(p: AvatarPose): AvatarPose; yaw: number | null } | null = null;
  /** Set while lugging something big in both arms (src/systems/quests.ts): the pose, no going faster than maxSpeed, turning at a share of the usual rate, and what to face when standing still. */
  load: { maxSpeed: number; turn: number; face: { x: number; z: number } | null; pose(p: AvatarPose): AvatarPose } | null = null;
  /** On foot with both hands free for a ball. */
  get canPlayBall(): boolean {
    return this.enabled && !this.load && !this.squirrel && !this.ride && !this.flying && !this.down && !this.furniture && !this.seatFollow && !this.swimDepth && !this.gliding && !this.swinging && !this.droneAct && this.mode === "walk";
  }
  /** True while a sport is being played: nobody can knock us down, startle us, or push us about with their body or car. */
  shielded: () => boolean = () => false;
  mouseSwingBlocked = false; // set by the snowball fight and the lawn games, which own left click while they run
  /** Set while playing a lawn game: the hit being made (k is 0..1) and the way to face for it. */
  sport: { kind: PlayKind; k: number; yaw: number; volley?: VolleyAct } | null = null; // volley: posed by volleyPose instead
  meteorAiming: () => boolean = () => false; // set by meteor sandbox while aiming, so clicks/ACT drop meteors instead of punching
  private rope: LinesMesh;
  sensitivityScale = 1; // from the settings menu
  fovDeg: number = C.fovThirdDeg; // third person vertical field of view from the settings menu, first person keeps its offset
  speedFovOn = true; // settings menu: widen the view with speed
  private speedFov = new SpeedFov(C.speedFov);
  private chaseFov = new SpeedFov(C.speedFov); // for the drone and helicopter chase cameras
  private camRig = new CameraFollow(); // trailing follow point, shoulder offset and wall easing
  private shoulderSign: 1 | -1 = 1;
  private mouseIdleT = 0;
  private camRoll = 0;
  private lookAhead = { x: 0, y: 0, z: 0 };
  private camDt = 0; // this frame's dt while placeCamera runs from update; 0 for out of band placements
  private camWallMemo: { x: number; y: number; z: number; yaw: number; pitch: number; sideSign: number; indoors: boolean; wantSide: number; wantDist: number; sideDist: number; backDist: number } | null = null;
  private speedExtra = 0; // eased extra degrees this frame
  snowPickupLook: () => boolean = () => false;
  enabled = true; // false while another system (the drone) owns input and camera
  /** The drone system's hold on the avatar while it throws a drone and flies it: the throw arm (0..1), the radio pose, where to face and how high to look. Null otherwise. */
  droneAct: { throwP: number | null; pilot: boolean; at: { x: number; z: number }; gaze: number } | null = null;
  indoors = false;
  dolly = 1; // third person distance multiplier for door transitions
  private firstPerson = false;
  private blend = 0; // 0 third person, 1 first person
  /** A scene's own shot of us standing still: where to put the camera, given it where the player has it. */
  shot: ((camera: UniversalCamera) => void) | null = null;
  private fixedView: { pos: Vector3; target: Vector3 } | null = null;
  private avatar: Avatar;
  private lastLook?: Look;
  private disguise: Disguise = null;
  private avatarYaw = 0;
  /** Set while aboard the helicopter: the facing the others see, since the body itself does not turn. */
  heliYaw: number | null = null;
  /** Set while driving a car with an open cockpit (the FSAE car): the avatar shows, seated this far back of the driving point, hips this high. */
  carRider: { back: number; hipY: number } | null = null;
  private phase = 0;
  private gait = { speed: 0, accel: 0, yawRate: 0, idleT: 0, landT: Infinity, landVy: 0, airVy: 0, kind: "", blendT: 0 }; // smoothed inputs for the pose, and its last branch
  crank = 0; // pedal angle on a bike
  private time = 0;
  /** Time spent in physics steps last frame, and how many ran, for the F3 overlay. */
  physicsMs = 0;
  physicsSteps = 0;
  private clock = new FixedStep(CONFIG.physics.hz, CONFIG.physics.maxSteps);
  private simPos = Vector3.Zero(); // body center after the last physics step
  private prevPos = Vector3.Zero(); // and after the one before
  private shownPos = Vector3.Zero(); // where the body was left for drawing this frame
  private prevHeading = 0;
  private lastHeading = 0;
  private readonly solids: MeshList;
  private readonly pavement: MeshList;
  private readonly from = new Vector3(); // where the collision step under way began
  private nearby: { x: number; y: number; z: number; tris: SolidTris } | null = null; // what is solid around the body, for this physics step only: gates and doors move
  private shownHeading = 0; // ride heading blended like the position, for drawing

  constructor(private scene: Scene, private input: Input, spawn: { x: number; y: number; z: number }) {
    // The capsule is an invisible collider (ellipsoid), center is half the height above the feet. The avatar is the visual.
    this.body = MeshBuilder.CreateCapsule("player", { height: S.height, radius: S.radius }, scene);
    this.body.isVisible = false;
    this.avatar = new Avatar(scene, undefined, "player");
    this.body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
    this.solids = new MeshList(scene, canCollide);
    this.pavement = new MeshList(scene, (m) => m.name.startsWith("paths_"));
    this.body.checkCollisions = false; // never collide with ourselves in ray picks
    this.body.isPickable = false;
    this.body.onCollideObservable.add(() => { this.collided = true; });
    this.body.position.set(spawn.x, spawn.y + S.height / 2, spawn.z);
    this.simPos.copyFrom(this.body.position); this.prevPos.copyFrom(this.body.position); this.shownPos.copyFrom(this.body.position);
    this.rope = MeshBuilder.CreateLines("swingRope", { points: [Vector3.Zero(), Vector3.Up()], updatable: true }, scene);
    this.rope.color = new Color3(0.95, 0.95, 0.95);
    this.rope.isPickable = false;
    this.rope.checkCollisions = false;
    this.rope.alwaysSelectAsActiveMesh = true; // bounds are not refreshed when the points move
    this.rope.layerMask = CONFIG.render.sharedLayerMask;
    this.rope.setEnabled(false);

    this.camera = new UniversalCamera("walkerCam", Vector3.Zero(), scene);
    this.camera.fov = C.fovThirdDeg * DEG;
    this.camera.minZ = CONFIG.camera.nearM;
    this.camera.maxZ = 5000;
    this.camera.layerMask = CONFIG.render.outdoorLayerMask;
    scene.activeCamera = this.camera;
  }

  setIndoors(on: boolean): void {
    this.indoors = on;
    this.camera.layerMask = on ? CONFIG.render.interiorLayerMask : CONFIG.render.outdoorLayerMask;
  }

  /** Told when the player changes the view with the V key. */
  onViewChange: (first: boolean) => void = () => {};

  get inFirstPerson(): boolean { return this.firstPerson; }

  setFirstPerson(on: boolean, snap = false): void {
    this.firstPerson = on;
    if (snap) this.blend = on ? 1 : 0;
  }

  /** Rebuild the avatar meshes with a new look. Keeps any active admin disguise. */
  setLook(look: Look): void {
    this.lastLook = look;
    this.avatar.dispose();
    this.avatar = new Avatar(this.scene, look, "player", this.disguise);
    this.updateAvatar(0);
  }

  /** Put a cafe menu item in hand, or take it away with null. servings: the sips or bites in it. Local only: the networked look is not touched. */
  hold(item: number | null, servings = 1): void {
    this.held?.dispose();
    this.held = item === null ? null : new HeldFood(this.scene, item, servings);
  }
  /** Part way through a sip or bite. */
  get sipping(): boolean { return !!this.held?.busy; }

  /** Take a sip or bite of what is in hand. False when it is put away, as on a ride or in the web, or still at the mouth. */
  sip(): boolean { return this.heldUp && this.held!.start(); }
  private held: HeldFood | null = null;
  private heldUp = false; // in hand and in view, not put away
  /** Left click is for the food or drink in hand, not a punch. Not while something else owns the click. */
  get clickEats(): boolean { return this.heldUp && !(this.swingMode && !this.indoors) && !this.mouseSwingBlocked && !this.meteorAiming(); }

  /** Running speed and jump strength multipliers from cafe food, set by systems/foodEffects.ts. */
  boost = { speed: 1, jump: 1 };

  /** Admin disguise: pose as the Chancellor or Mr. C, or pass null to restore your own look. */
  setDisguise(disguise: Disguise, look?: Look): void {
    if (look) this.lastLook = look;
    this.disguise = disguise;
    this.avatar.dispose();
    this.avatar = new Avatar(this.scene, this.lastLook, "player", disguise);
    this.updateAvatar(0);
  }

  /** Character screen: aim the camera at the avatar, shifted clear of the panel. Null hands the camera back. */
  showFront(on: boolean): void {
    if (!on) {
      this.fixedView = this.frontFrame = null;
      this.camera.unfreezeProjectionMatrix();
      this.camera.getProjectionMatrix(true); // unfreezing alone keeps the shifted lens until the field of view next changes
      this.placeCamera();
      return;
    }
    const F = CONFIG.avatar.front;
    if (!this.ride) { // the game is paused here, so stand them up now: a fresh spawn is still in its falling pose
      const q = this.body.position, ground = this.topBelow(q.x, q.z, this.feetY() + 0.2, 60);
      if (ground !== null) q.y += ground - this.feetY();
      this.vx = this.vy = this.vz = 0;
      this.grounded = true;
      this.mode = "walk";
      const clear = [0, 1, -1, 2, -2, 3, -3, 4].find((k) => this.frontClear(this.avatarYaw + F.turn + k * Math.PI / 4)); // a tree or wall would hide them, so face the nearest open way
      this.avatarYaw += (clear ?? 0) * Math.PI / 4;
      this.updateAvatar(0);
    }
    this.orbit = { yaw: this.avatarYaw + F.turn, tip: 0.1, dist: F.dist, panX: 0, panY: 1.0 };
    this.orbitFront(0, 0, 1, 0, 0);
  }

  /** Whether nothing stands between the avatar and a character screen camera in this direction. */
  private frontClear(yaw: number): boolean {
    const F = CONFIG.avatar.front, p = this.body.position, from = new Vector3(p.x, this.feetY() + 1, p.z), d = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    return !this.colliders?.rayHit(from, d, F.clearM, F.clearSide, 1) && !this.solids.pick(new Ray(from, d, F.clearM), this.solid)?.hit;
  }

  /** Phones: put the avatar in the part of the screen the panel leaves free. x and y are its middle, as fractions of the screen right of and above the center; h is its height. */
  frameFront(x: number, y: number, h: number): void {
    this.frontFrame = { x, y, h };
    this.orbitFront(0, 0, 1, 0, 0);
  }

  /** Character screen camera: turn and tip around the avatar (radians), zoom (distance multiplier) and pan (screen heights). */
  orbitFront(turn: number, tip: number, zoom: number, panX: number, panY: number): void {
    const o = this.orbit;
    o.yaw += turn;
    o.tip = Math.max(-0.2, Math.min(o.tip + tip, 1.2));
    o.dist = Math.max(0.8, Math.min(o.dist * zoom, 8));
    const F = CONFIG.avatar.front, f = this.frontFrame, seen = 2 * Math.tan(this.camera.fov / 2);
    const dist = o.dist * (f ? Math.max(1, F.fitM / (f.h * seen * F.dist)) : 1), tall = seen * dist; // step back until a person fits the free part; tall: meters the screen's height shows at the avatar
    o.panX = Math.max(-2.55, Math.min(o.panX + panX * tall, 1.45));
    o.panY = Math.max(0.1, Math.min(o.panY + panY * tall, 2));
    const side = o.panX + (f ? 0 : F.panX);
    const p = this.body.position, x = Math.sin(o.yaw), z = Math.cos(o.yaw), flat = Math.cos(o.tip) * dist;
    const target = new Vector3(p.x - z * side, this.feetY() + o.panY, p.z + x * side);
    this.fixedView = { pos: target.add(new Vector3(x * flat, Math.sin(o.tip) * dist, z * flat)), target };
    if (f) { // shift the lens, not the camera: moved off center by the camera, a person is seen from the side and leans when it tips
      this.camera.unfreezeProjectionMatrix();
      this.camera.freezeProjectionMatrix(this.camera.getProjectionMatrix(true).clone().addAtIndex(8, 2 * f.x).addAtIndex(9, 2 * f.y));
    }
    this.placeCamera();
  }

  /** Title screen: hide the avatar while the backdrop camera flies. placeCamera restores it on the first live frame. */
  /** While the drone is flown the walker does not update; this keeps the body standing there as a pilot, turned toward the drone and looking up at it. */
  private pilotTick(dt: number): void {
    const a = this.droneAct!;
    this.time += dt;
    this.avatar.setVisible(true); // first person hid it, but the camera is on the drone now
    this.avatarYaw = smoothYaw(this.avatarYaw, Math.atan2(a.at.x - this.body.position.x, a.at.z - this.body.position.z), dt * 2);
    const state: AvatarState = {
      mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: this.phase, time: this.time, climbT: 0, glide: false,
      stride: strideLen(0), scale: this.avatar.restScale, pilot: a.pilot, pilotUp: a.gaze, throwP: a.throwP,
    };
    this.avatar.apply(avatarPose(state), dt);
    this.avatar.place(this.body.position.x, this.shownFeetY(), this.body.position.z, this.avatarYaw);
    this.avatar.root.rotation.x = 0;
  }

  hideAvatar(): void { this.avatar.setVisible(false); }

  setFun(f: FunSettings): void {
    this.fun = f;
  }

  /** Toy is usable: master switch and its own toggle. ledgeGrab ignores the master switch (DECISIONS.md). */
  private toy(t: FunToy): boolean {
    return t === "ledgeGrab" ? this.fun.toys.ledgeGrab : this.swingMode && this.fun.toys[t];
  }

  private funKey(t: FunToy, held: boolean): boolean {
    const k = this.fun.keys[t];
    return k !== null && (held ? this.input.held(k) : this.input.pressed(k));
  }

  /** Seconds since the last web release (Infinity if none) and whether it was a perfect one, for the camera and HUD. */
  get webReleaseAge(): number {
    return this.simT - this.releaseAt;
  }

  get funState(): "none" | "swing" | "glide" {
    return this.swinging ? "swing" : this.gliding ? "glide" : "none";
  }

  update(dt: number): void {
    // With double jump on, an air Space is a jump. The exception is the second tap of a double tap that began with a ground jump (airborne under the tap window, no air jump used), which toggles flight.
    this.airT = this.grounded ? 0 : this.airT + dt;
    const flightTap = this.canFly && this.airT * 1000 < F.doubleTapMs && this.jumpsLeft === FM.doubleJump.count;
    const airJump = !this.flying && !this.grounded && !this.indoors && this.toy("doubleJump") && !flightTap;
    const flyKey = this.input.pressed("Backspace"), doubleTap = this.input.doubleSpace(F.doubleTapMs) && !airJump;
    const toggleFlight = this.canFly && (flyKey || doubleTap);
    if (!this.enabled && this.droneAct) this.pilotTick(dt); // the camera is on the drone, the body stands there flying it
    if (!this.enabled) { this.heldUp = false; this.poseHeld(); this.mountedAction = undefined; this.emote = undefined; this.webBuffer = 0; this.stopSwing(); this.speedFov.reset(true); this.speedExtra = 0; return; }
    if (toggleFlight && !this.indoors && !this.ride && !this.furniture && !this.squirrel) {
      this.input.pressed("Space");
      this.flying = !this.flying;
      this.mode = "walk";
      this.vx = this.vy = this.vz = 0;
      this.coyote = this.buffer = this.slideT = 0;
      this.grounded = false;
      this.endFun();
    }
    if (this.input.pressed("KeyV")) { this.firstPerson = !this.firstPerson; this.onViewChange(this.firstPerson); }
    if (this.input.pressed(C.rig.shoulderKey)) this.shoulderSign = this.shoulderSign > 0 ? -1 : 1;
    // Keep the whole rider visible through the buck and landing, then restore the chosen view.
    this.blend = stepBlend(this.blend, this.firstPerson && !this.sitting?.ride ? 1 : 0, dt, C.blendSec);
    const { dx, dy } = this.input.look();
    this.mouseIdleT = dx !== 0 || dy !== 0 ? 0 : this.mouseIdleT + dt;
    const spying = this.input.held("KeyC") && !this.flying && !this.sitting?.ride; // C is also fly down, so zoom waits until you land
    this.spy = stepBlend(this.spy, spying ? 1 : 0, dt, C.spy.sec);
    const wheel = this.input.scroll();
    if (spying) this.spyMag = Math.min(C.spy.max, Math.max(C.spy.min, this.spyMag * Math.exp(-wheel * C.spy.wheel))); // while zoomed the wheel changes magnification
    else this.zoomTarget = Math.min(C.zoom.max, Math.max(C.zoom.min, this.zoomTarget * Math.exp(wheel * C.zoom.speed))); // wheel sets where the third person camera wants to be
    this.camZoom += (this.zoomTarget - this.camZoom) * (1 - Math.exp(-C.zoom.smooth * dt)); // and it eases there
    const aim = C.sensitivity * this.sensitivityScale / (1 + (this.spyMag - 1) * this.spy); // slower look while magnified
    this.yaw += dx * aim;
    const minPitch = this.snowPickupLook() ? CONFIG.snow.lookDownPitchDeg : C.pitchMinDeg;
    this.pitch = Math.min(Math.max(this.pitch - dy * aim, minPitch * DEG), C.pitchMaxDeg * DEG);

    if (this.gaze) {
      const k = 1 - Math.exp(-this.gaze.rate * dt);
      this.yaw = lerpAngle(this.yaw, this.gaze.yaw, k);
      this.pitch += (this.gaze.pitch - this.pitch) * k;
    }

    this.near = this.punchTarget(this.body.position.x, this.shownFeetY(), this.body.position.z);
    this.restoreSim();
    const steps = this.clock.advance(dt), t0 = performance.now();
    for (let s = 0; s < steps; s++) {
      this.prevPos.copyFrom(this.body.position);
      this.prevHeading = this.heading;
      this.step(this.clock.h);
    }
    this.physicsMs = performance.now() - t0;
    this.physicsSteps = steps;
    this.showBlended();
    const moving = this.furniture?.seat;
    if (moving?.tour) {
      this.body.position.set(moving.x, moving.y + S.height / 2, moving.z);
      this.simPos.copyFrom(this.body.position);
      this.prevPos.copyFrom(this.body.position);
      this.shownPos.copyFrom(this.body.position);
      this.avatarYaw = moving.yaw;
    }
    if (this.seatFollow && this.ride && this.ko < 0 && !this.flying && !this.squirrel && this.mode === "walk") { // the driver is already smoothed: sit exactly there
      this.updateSeat();
      this.simPos.copyFrom(this.body.position); this.prevPos.copyFrom(this.body.position); this.shownPos.copyFrom(this.body.position);
      this.prevHeading = this.lastHeading = this.shownHeading = this.heading;
    }
    if (this.furniture && this.ko < 0 && !this.flying && !this.ride && !this.squirrel && this.mode === "walk" && !this.clickEats) this.input.pressed("Mouse0"); // seated clicks never queue up a punch
    this.updateMountedStrike(dt);
    if (this.emote) {
      this.emote.elapsed += dt;
      if (!this.canSit || this.punchT > 0 || (!this.drive && Math.hypot(this.vx, this.vz) > A.idleBelow)
        || this.emote.elapsed >= CONFIG.emotes.duration[this.emote.kind]) this.emote = undefined;
    }
    if (this.ride && !this.firstPerson && !this.seatFollow && !this.fixedView) {
      const targetYaw = this.carS ? carChaseYaw(this.heading, this.carS.vLong, this.carS.vLat, this.carS.yawRate, this.tuning) : this.heading;
      const K = CONFIG.kart;
      if (this.kartNo === null) this.yaw = recenterYaw(this.yaw, targetYaw, Math.abs(this.rideV), this.mouseIdleT, dt);
      else if (this.mouseIdleT >= K.camRestSec) this.yaw = lerpAngle(this.yaw, targetYaw, 1 - Math.exp(-K.camRate * dt)); // racing is all keys: the camera stays on the tail, at any speed
    }
    this.updateAvatar(dt);
    this.drawRope();
    const p = this.body.position, gain = this.speedFovOn ? (1 - this.spy) * (1 - (1 - C.speedFov.firstPersonGain) * this.blend) : 0;
    const rel = this.webReleaseAge;
    const stateDeg = stateFovExtra({
      swinging: this.swinging, diving: this.diving, speed: Math.hypot(this.vx, this.vy, this.vz),
      fallSpeed: Math.max(0, -this.vy), releaseAge: rel, reduceMotion: this.reduceMotion, sprinting: this.sprinting && this.mode === "walk",
    });
    this.speedExtra = this.speedFov.step(p.x, p.y, p.z, dt, gain, this.squirrel ? C.speedFov.squirrelMul : 1, stateDeg);
    this.camDt = dt;
    this.placeCamera();
    this.camDt = 0;
    this.updateScan();
    this.updateAnchorScan();
  }

  /** Ride heading to draw: blended between steps, or the new heading at once when it was set from outside since the last frame. */
  private get drawnHeading(): number { return this.heading === this.lastHeading ? this.shownHeading : this.heading; }

  /** One fixed physics step for whatever the player is doing. */
  private step(h: number): void {
    this.simT += h;
    this.nearby = null;
    if (this.ko >= 0) this.updateKnocked(h);
    else if (this.flying) this.updateFlight(h);
    else if (this.mode === "hang") this.updateHang(h);
    else if (this.mode === "climb") this.updateClimb(h);
    else if (this.squirrel) this.updateSquirrel(h);
    else if (this.ride) { if (!this.seatFollow) this.updateRide(h); } // a passenger follows the driver once a frame, in update
    else if (!this.furniture) this.updateWalk(h);
  }

  /**
   * Put the body back at its last physics step before stepping. During the frame it sits at the blended spot; if anything else moved
   * it since (a door, a rescue, a seat), keep that move: a small one shifts the blend, a large one is a teleport and snaps.
   */
  private restoreSim(): void {
    const p = this.body.position, shown = this.shownPos;
    if (this.heading !== this.lastHeading) this.prevHeading = this.heading; // turned from outside (mount, door): no swing across
    if (!p.equalsWithEpsilon(shown, 1e-7)) {
      const d = p.subtract(shown);
      if (d.length() > CONFIG.physics.snapDist) { this.simPos.copyFrom(p); this.prevPos.copyFrom(p); }
      else { this.simPos.addInPlace(d); this.prevPos.addInPlace(d); }
    }
    p.copyFrom(this.simPos);
  }

  /** Remember the stepped state, then draw the body between the last two steps. Everything after this in the frame sees the blend. */
  private showBlended(): void {
    const p = this.body.position, k = this.clock.alpha;
    this.simPos.copyFrom(p);
    this.lastHeading = this.heading;
    Vector3.LerpToRef(this.prevPos, this.simPos, k, p);
    this.shownHeading = lerpAngle(this.prevHeading, this.heading, k);
    this.shownPos.copyFrom(p);
  }

  private updateFlight(dt: number): void {
    const i = this.input;
    i.pressed("Space");
    const dir = moveDir(this.yaw, +i.held("KeyW") - +i.held("KeyS"), +i.held("KeyD") - +i.held("KeyA"));
    const up = +i.held("Space") - +i.held("KeyC");
    this.collide(new Vector3(dir.x * F.speed * dt, up * F.verticalSpeed * dt, dir.z * F.speed * dt));
  }

  /** Called when a punch lands its swing: where the player stands and faces. */
  onPunch: (x: number, z: number, yaw: number, move: number) => void = () => {};
  private punchT = 0;
  private mountedAction: MountedAction | undefined;
  onMountedHit: (x: number, y: number, z: number, yaw: number, move: number) => void = () => {};
  private mousePrev = false;
  /** A standing person within punching reach, if any. */
  punchTarget: (x: number, y: number, z: number) => { x: number; y: number; z: number } | null = () => null;
  private near: { x: number; y: number; z: number } | null = null;
  private punchMove = 0;

  private ko = -1; // seconds into being knocked down, -1 on our feet
  private koMove = 0;
  private koRest = 0;
  get punching(): boolean { return this.punchT > 0; }
  get down(): boolean { return this.ko >= 0; }
  private koV = { x: 0, z: 0 };

  /** Called while driving a car fast enough to bowl people over: where it is, which way it travels, how fast. */
  onRam: (x: number, z: number, yaw: number, speed: number) => void = () => {};

  /** Someone gets even: knock the player down. False when that makes no sense (riding, flying, climbing, already down). */
  hit(yaw: number, move: number): boolean {
    if (this.shielded()) return false;
    if (this.squirrel) return this.squirrelHit(yaw, move);
    if (!this.enabled || this.ride || this.flying || this.mode !== "walk" || this.ko >= 0) return false;
    this.stand();
    this.ko = 0; this.koRest = restFor((S.walk - CONFIG.crowd.speedMin) / (CONFIG.crowd.speedMax - CONFIG.crowd.speedMin)); this.koMove = move; this.koV = launch(move, yaw); // get-up: the same rule as everyone, from our walking speed
    this.avatarYaw = yaw + Math.PI;
    this.punchT = this.slideT = this.vx = this.vy = this.vz = 0;
    this.vaultKeep = null;
    this.endFun();
    return true;
  }

  /** Hit while a squirrel: flung along the punch, off any trunk, tumbling without steering for a moment. */
  private squirrelHit(yaw: number, move: number): boolean {
    if (!this.enabled) return false;
    const QA = CONFIG.squirrelActions, m = move < CONFIG.avatar.knock.launch.length ? move : 0, v = launch(m, yaw);
    this.trunk = null;
    this.vx = v.x * QA.hitLaunchMul; this.vz = v.z * QA.hitLaunchMul; this.vy = CONFIG.avatar.knock.launch[m]!.up * QA.hitLaunchMul;
    this.grounded = false;
    this.squirrelStunT = QA.hitStunSec;
    return true;
  }

  /** A squirrel bit our ankle: a startled hop, when standing on the ground. */
  startle(): boolean {
    if (this.shielded() || !this.enabled || this.ride || this.flying || this.mode !== "walk" || this.ko >= 0 || !this.grounded || this.furniture) return false;
    this.vy = jumpSpeed(CONFIG.squirrelActions.startleHeight, S.gravity);
    this.grounded = false;
    return true;
  }

  private updateKnocked(dt: number): void {
    this.input.pressed("Space"); this.input.pressed("Mouse0"); // presses while down do not queue up
    const before = knockAt(this.koMove, this.ko, this.koRest);
    this.ko += dt;
    const now = knockAt(this.koMove, this.ko, this.koRest), fly = before.q < 1 ? 1 : 0;
    // The arc rises with the launch; once down, a steady pull keeps the capsule on the ground.
    this.collide(new Vector3(this.koV.x * dt * fly, fly ? now.y - before.y : -CONFIG.student.gravity * dt * 0.5, this.koV.z * dt * fly));
    if (now.done) { this.ko = -1; this.grounded = false; }
  }

  /** On a bike, a scooter or a onewheel, not in a car. */
  get ridingTwoWheeler(): boolean {
    return !this.seatFollow && this.ride !== null && this.ride !== CONFIG.car;
  }

  private updateMountedStrike(dt: number): void {
    if (this.canPlayBall && this.mouseSwingBlocked) return; // on foot, the right click brings a basketball back
    const kick = this.input.pressed("Mouse2");
    if (!this.ridingTwoWheeler || this.ride === CONFIG.onewheel || this.mouseSwingBlocked) { this.mountedAction = undefined; return; } // standing sideways on a onewheel there is no side to swing at
    const slap = this.input.pressed("Mouse0");
    const config = A.mountedStrike;
    const action = this.mountedAction;
    if (!action) {
      if (slap || kick) this.mountedAction = { kind: mountedStrike(kick ? "kick" : "slap", this.heading, this.yaw), elapsed: 0 };
      return;
    }
    const before = action.elapsed;
    action.elapsed += dt;
    if (before < config.contactSec && action.elapsed >= config.contactSec) {
      const { x, y, z } = this.pose;
      const sideYaw = this.heading + strikeSide(action.kind) * Math.PI / 2;
      this.onMountedHit(x, y, z, sideYaw, strikeIsKick(action.kind) ? MOUNTED_KICK : MOUNTED_SLAP);
    }
    if (action.elapsed >= config.duration) this.mountedAction = undefined;
  }

  private updatePunch(dt: number): void {
    const P = A.punch, before = this.punchT;
    this.punchT = tick(this.punchT, dt);
    // Left click throws snowballs during a round (mouseSwingBlocked), so leave it to that.
    if (!this.mouseSwingBlocked && !this.meteorAiming() && !this.clickEats && this.input.pressed("Mouse0") && !this.load && this.near && this.ko < 0 && this.punchT === 0 && this.mode === "walk" && !this.ride && !this.flying) {
      this.punchT = P.sec;
      this.avatarYaw = Math.atan2(this.near.x - this.body.position.x, this.near.z - this.body.position.z);
      this.punchMove = Math.floor(Math.random() * P.moves.length);
    }
    // Step in during the windup, tracking them if they are walking, and keep facing them.
    const windupEnd = P.sec * (1 - P.windup), n = this.near, p = this.body.position;
    const hitAt = P.sec * (1 - P.windup - P.strike);
    // Keep tracking through contact, even when strafing past the target.
    if (n && before > hitAt) {
      const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz);
      this.avatarYaw = Math.atan2(dx, dz);
      const step = before > windupEnd ? Math.max(0, d - P.contact) * Math.min(1, dt / (before - windupEnd)) : 0;
      if (step > 0) this.collide(new Vector3((dx / d) * step, 0, (dz / d) * step));
    }
    if (before > hitAt && this.punchT <= hitAt) this.onPunch(this.body.position.x, this.body.position.z, this.avatarYaw, this.punchMove);
  }

  private updateAvatar(dt: number): void {
    if (this.squirrel) {
      this.heldUp = false;
      this.wake.hide();
      const hs = Math.hypot(this.vx, this.vz);
      if (hs > A.turnMinSpeed && !this.trunk) this.avatarYaw = smoothYaw(this.avatarYaw, Math.atan2(this.vx, this.vz), dt);
      if (this.trunk) this.avatarYaw = Math.atan2(this.trunk.x - this.body.position.x, this.trunk.z - this.body.position.z) || this.avatarYaw;
      this.squirrel.place(this.body.position.x, this.shownFeetY(), this.body.position.z, this.avatarYaw, this.trunk ? Math.PI / 2 : 0);
      this.squirrel.animate(this.trunk ? +this.input.held("KeyW") * Q.climbSpeed : hs, this.grounded, !!this.trunk, dt);
      return;
    }
    this.updatePunch(dt);
    const hs = this.mode === "walk" ? (this.ride ? Math.abs(this.rideV) : Math.hypot(this.vx, this.vz)) : 0; // backing up a ride still walks the gait forward
    const scale = this.ride ? 1 : this.avatar.restScale, stride = strideLen(hs); // not root.scaling: a mode switch animation may be squashing it
    const backward = !!this.drive && this.vx * Math.sin(this.avatarYaw) + this.vz * Math.cos(this.avatarYaw) < 0;
    this.phase = advancePhase(this.phase, backward ? -hs : hs, dt, stride);
    const g = this.gait, yaw0 = this.avatarYaw, k = 1 - Math.exp(-A.inputRate * dt);
    if (dt > 0) g.accel += ((hs - g.speed) / dt - g.accel) * k; // smoothed, so a 0.05 s start still reads as a lean
    g.speed = hs;
    g.idleT = hs < A.idleBelow && this.grounded && !this.ride && this.punchT === 0 ? g.idleT + dt : 0;
    if (this.grounded && !this.wasGrounded) { g.landT = 0; g.landVy = g.airVy; } else g.landT += dt;
    if (!this.grounded) g.airVy = this.vy;
    if (this.ride && !this.ride.kick) this.crank = (this.crank + (this.rideV * dt / CONFIG.rideModel.bike.metersPerCrank) * Math.PI * 2) % (Math.PI * 2);
    this.time += dt;
    this.zipPoseT = this.grounded || this.gliding || this.mode !== "walk" ? 0 : tick(this.zipPoseT, dt); // superman until we land, grab a ledge or open the glider
    this.zipFlyT += dt;
    // Landed flat after a web, or from high up: roll out of it.
    if (this.grounded && !this.wasGrounded && !this.ride && !this.load && (this.webAir || g.landVy < -CONFIG.jump.hardLandSpeed) && this.flatBelow()) { this.rollT = this.rollDur = A.tumble.sec; this.flipKind = 0; }
    if (this.grounded) this.webAir = false;
    this.wasGrounded = this.grounded;
    this.rollT = tick(this.rollT, dt);
    // Face the heading while riding, hanging and climbing; otherwise face where we are moving.
    if (this.droneAct && !this.ride) this.avatarYaw = smoothYaw(this.avatarYaw, Math.atan2(this.droneAct.at.x - this.body.position.x, this.droneAct.at.z - this.body.position.z), dt * 2); // turn to the drone being thrown
    else if (this.ride) this.avatarYaw = this.drawnHeading; // locked to the frame so hands stay on the grips
    else if (this.mode !== "walk") this.avatarYaw = smoothYaw(this.avatarYaw, this.yaw, dt);
    else if (this.sport && this.sport.k > 0) this.avatarYaw = smoothYaw(this.avatarYaw, this.sport.yaw, dt * 2);
    else if (this.zipCatch > 0) this.avatarYaw = smoothYaw(this.avatarYaw, Math.atan2(this.swingHit.x - this.body.position.x, this.swingHit.z - this.body.position.z), dt * 2); // turn to the zip before the fling
    else if (this.heldUp && this.firstPerson && !this.furniture && !this.drive) this.avatarYaw = this.yaw; // the hands in view are where we look
    else if (this.drive) this.avatarYaw = smoothYaw(this.avatarYaw, this.drive.face, dt);
    else if (this.ballAct && this.ballAct.yaw !== null) this.avatarYaw = this.firstPerson ? this.ballAct.yaw : smoothYaw(this.avatarYaw, this.ballAct.yaw, dt);
    else if (!this.punching && hs > A.turnMinSpeed) this.avatarYaw = smoothYaw(this.avatarYaw, Math.atan2(this.vx, this.vz), dt * (this.load?.turn ?? 1));
    else if (this.talkingTo ?? this.feedingAt ?? this.load?.face) {
      const at = (this.talkingTo ?? this.feedingAt ?? this.load?.face)!;
      this.avatarYaw = smoothYaw(this.avatarYaw, Math.atan2(at.x - this.body.position.x, at.z - this.body.position.z), dt);
    }
    if (dt > 0) g.yawRate += (Math.atan2(Math.sin(this.avatarYaw - yaw0), Math.cos(this.avatarYaw - yaw0)) / dt - g.yawRate) * k;
    if (this.swinging) { // the arm is fixed when the web fires; only the lean follows which side of us the anchor is on, with a dead zone so it does not flicker
      const side = (this.swingHit.x - this.body.position.x) * Math.cos(this.yaw) - (this.swingHit.z - this.body.position.z) * Math.sin(this.yaw);
      if (Math.abs(side) > 1) this.webTilt = side > 0 ? -1 : 1;
    }
    const state: AvatarState = {
      player: this.avatar.player && !this.avatar.acting,
      pedalAngle: this.furniture?.seat.tour?.crank,
      mountedStrike: this.mountedAction, emote: this.emoteRelease.track(this.emote, dt), seat: this.furniture ? (this.furniture.seat.kind === "bench" ? "bench" : "chair") : this.carRider && this.ride ? "racecar" : undefined, seatHeight: this.furniture?.seat.height ?? (this.carRider && this.ride ? this.carRider.hipY : undefined),
      swim: this.swimDepth, mode: this.mode, speed: hs, grounded: this.grounded, vy: this.vy, slide: this.slideT > 0, slideP: this.slideT > 0 ? 1 - this.slideT / M.slideSec : undefined,
      ride: this.ride ? this.rideModel : null,
      phase: this.ride ? this.crank : this.phase, time: this.time, climbT: this.climbT,
      glide: this.gliding && !this.swinging,
      web: this.swinging ? "swing" : this.zipCatch > 0 ? "zip" : this.zipPoseT > 0 ? "squirrel" : null, zipSec: this.zipSec, zipFlip: this.zipFlip, zipAim: this.zipAim(), flip: this.flipKind, webHand: this.webHand, webTilt: this.webTilt, webSpeed: Math.min(1, Math.hypot(this.vx, this.vy, this.vz) / FM.swing.poseFullSpeed), zipT: this.zipFlyT, tumbleP: this.rollT > 0 ? 1 - this.rollT / this.rollDur : null,
      stride, scale, accel: g.accel, yawRate: g.yawRate, idleT: g.idleT, noStretch: true, landT: g.landT, landVy: g.landVy,
      punchP: this.punchT > 0 ? 1 - this.punchT / A.punch.sec : null, punchMove: this.punchMove,
      play: this.sport && !this.sport.volley && this.sport.k > 0 && this.ko < 0 ? this.sport : null, volley: this.ko < 0 ? this.sport?.volley : null,
      ...(this.droneAct ? { throwP: this.droneAct.throwP, pilot: this.droneAct.pilot, pilotUp: this.droneAct.gaze } : {}),
    };
    this.wake.update(this.scene, this.body.position.x, this.body.position.z, lakeOut(this.body.position.x, this.body.position.z) > 0 ? CONFIG.centennialPark.lake.level : waterY, this.avatarYaw,
      state.swim ?? 0, this.time * 2 * Math.PI * CONFIG.swim.strokeHz, hs);
    const kind = poseKind(state);
    const free = !!state.player && !state.emote && !this.droneAct && !this.ballAct && !this.load && !this.sport && !this.punching && this.ko < 0;
    state.cup = !!this.lastLook?.cup && !this.held && free && kind === "ground";
    this.heldUp = !!this.held && free && !this.flying && !this.ride && (kind === "ground" || kind === "air" || kind === "seat");
    this.held?.step(this.heldUp ? dt : 0);
    const shown = state.volley ? `${kind} volley` : kind; // joining and leaving a match ease too
    if (shown !== g.kind) { g.kind = shown; g.blendT = A.blendSec; }
    g.blendT = Math.max(0, g.blendT - dt);
    // Ease only across a change of state; no easing on a ride (the feet would trail the pedals) or while walking (they would skate).
    const pose = this.heldUp ? this.held!.pose(avatarPose(state)) : avatarPose(state);
    if (this.furniture?.bullPose) Object.assign(pose, this.furniture.bullPose);
    if (this.tipsy && kind === "ground" && !this.ballAct) pose.bank += this.tipsy * TIPSY.body * Math.sin(this.time * TIPSY.rate * 1.7);
    this.avatar.apply(this.ko >= 0 ? ragdollPose(this.koMove, this.ko, this.koRest) : this.ballAct ? this.ballAct.pose(pose) : this.load ? this.load.pose(pose) : pose, this.ride || g.blendT <= 0 || this.ko >= 0 ? 0 : dt, state.cup);
    this.avatar.setGlider(this.gliding && !this.swinging);
    this.avatar.setRiding(!!this.ride);
    this.avatar.place(this.body.position.x, this.shownFeetY(), this.body.position.z, this.avatarYaw);
    if (this.carRider && this.ride) { // in the seat, behind the point the car physics drives
      const b = this.carRider.back;
      this.avatar.root.position.x -= Math.sin(this.avatarYaw) * b;
      this.avatar.root.position.z -= Math.cos(this.avatarYaw) * b;
    }
    if (this.kartView) {
      const p = this.body.position;
      this.kartView.wear(this.avatar);
      this.kartView.update(p.x, this.feetY(), p.z, this.drawnHeading, this.steer, this.rideV, dt);
    } else if (this.ride) { // a kart's floor is flat: nothing to pitch to
      const car = this.ride === CONFIG.car, rm = CONFIG.rideModel[this.rideModel];
      const want = movingPitch(this.air.vy, this.rideV, this.air.airborne)
        ?? hillPitch(this.body.position.x, this.body.position.z, this.avatarYaw, car ? CONFIG.traffic.axle : rm.frontZ, car ? -CONFIG.traffic.axle : rm.rearZ, this.rideHeightAt) + (this.ride.tip ?? 0) * (+this.input.held("KeyW") - +this.input.held("KeyS"));
      this.ridePitch += (want - this.ridePitch) * (1 - Math.exp(-CONFIG.airtime.pitchRate * dt));
    }
    this.avatar.root.rotation.x = this.ride && (!this.ride.seated || this.carRider) ? this.pitchOfRide : 0;
    this.avatar.root.rotation.z += this.lean; // rolls about the ground, with the ride under it, on top of the pose's turn bank
    this.avatar.root.rotation.z += this.fall.body;
    this.avatar.root.position.y += PASS_OUT.liftM * Math.abs(Math.sin(this.fall.body));
  }

  private readonly wake = new PoolWake();

  private get swimDepth(): number {
    if (this.ride || this.squirrel || this.flying || this.ko >= 0 || this.mode !== "walk" || !this.grounded) return 0;
    const p = this.body.position;
    return swimAt(p.x, this.feetY(), p.z);
  }

  private updateWalk(dt: number): void {
    const i = this.input;
    this.coyote = this.grounded ? M.coyoteSec : tick(this.coyote, dt);
    this.buffer = i.pressed("Space") ? M.jumpBufferSec : tick(this.buffer, dt);
    this.regrab = tick(this.regrab, dt);
    this.slideCool = tick(this.slideCool, dt);
    if (!this.grounded && this.slideT > 0) { this.slideT = 0; this.slideCool = M.slideCooldownSec; }

    const dir = moveDir(this.yaw, +i.held("KeyW") - +i.held("KeyS"), +i.held("KeyD") - +i.held("KeyA"));
    if (this.swimDepth > 0) {
      this.endFun();
      this.diving = this.jumped = this.jumpCuttable = this.sprinting = false;
      this.slideT = this.rollT = this.buffer = this.coyote = this.zipPoseT = 0;
      const swim = CONFIG.swim;
      const speed = i.held("ShiftLeft") ? swim.sprint : swim.pace;
      const v = capSpeed(this.vx, this.vz, swim.sprint);
      ({ x: this.vx, z: this.vz } = approachVel({x:v.vx,z:v.vz}, dir.x*speed, dir.z*speed, swim.drag*dt));
      this.move(dt,true);
      return;
    }
    if (this.drive) {
      this.sprinting = false;
      this.buffer = this.slideT = 0; // no jump saved up for when the keys come back
      this.vx = this.drive.vx; this.vz = this.drive.vz;
      this.move(dt);
      return;
    }
    const fun = this.swingMode && !this.indoors;
    if (!fun || this.grounded) this.gliding = false;
    if (this.grounded) { this.jumpsLeft = FM.doubleJump.count; this.swingFly = false; this.jumped = this.jumpCuttable = false; }
    this.diving = false; // set again below unless a swing takes this step
    if (this.updateSwing(dt, fun, dir)) return;
    this.diving = fun && !this.grounded && !this.gliding && this.funKey("dive", true) && this.mode === "walk";
    const sprint = i.held("ShiftLeft");
    this.sprinting = sprint && this.grounded && !this.ride;
    const speed = Math.min(paceSpeed(sprint) * this.boost.speed, this.load?.maxSpeed ?? Infinity);
    const hs = Math.hypot(this.vx, this.vz);
    if (!this.load && canStartSlide(this.grounded, this.slideT, this.slideCool, hs) && i.pressed("KeyX")) {
      const k = Math.min(M.slideMaxSpeed, slideSpeed(hs)) / hs;
      this.vx *= k;
      this.vz *= k;
      this.slideT = M.slideSec;
    }
    if (this.slideT > 0) {
      const s = slideStep({ x: this.vx, z: this.vz }, dir, this.groundNormal(), this.slideT, dt);
      this.vx = s.vx; this.vz = s.vz; this.slideT = s.slideT;
      if (!s.active) this.slideCool = M.slideCooldownSec;
    } else if (this.swingFly) { // ballistic after a swing, light steering only
      this.vx += dir.x * FM.swing.flySteer * dt;
      this.vz += dir.z * FM.swing.flySteer * dt;
    } else {
      const v = { x: this.vx, z: this.vz };
      if (this.grounded && this.rollT > 0) { // a landing roll carries its speed
        const keep = Math.max(speed, hs);
        if (dir.x || dir.z) ({ x: this.vx, z: this.vz } = approachVel(v, dir.x * keep, dir.z * keep, CONFIG.locomotion.groundAccel * dt));
      } else ({ x: this.vx, z: this.vz } = this.grounded ? groundStep(v, dir, speed, dt) : airStep(v, dir, speed, dt));
    }

    if (fun) this.updateFun(dt);
    else this.endFun();
    if (canJump(this.buffer, this.coyote)) {
      if (this.slideT > 0) { this.slideT = 0; this.slideCool = M.slideCooldownSec; } // slide hop: carry slide speed into the jump
      this.vy = jumpSpeed(S.jumpHeight, S.gravity) * this.boost.jump;
      this.buffer = 0;
      this.coyote = 0;
      this.grounded = false;
      this.jumped = this.jumpCuttable = true; this.jumpT = 0;
    } else if (fun && this.buffer > 0 && !this.grounded && this.jumpsLeft > 0 && this.toy("doubleJump")) {
      this.vy = jumpSpeed(FM.doubleJump.height, S.gravity);
      this.jumpsLeft--;
      this.buffer = 0;
      this.rollT = this.rollDur = FM.doubleJump.rollSec; // flip on the second jump
      this.flipKind = 0;
      this.jumped = this.jumpCuttable = true; this.jumpT = 0;
    }
    if (fun) {
      const c = capSpeed(this.vx, this.vz, FM.maxSpeed);
      this.vx = c.vx; this.vz = c.vz;
    }
    if (this.jumpCuttable) {
      this.jumpT += dt;
      const c = cutJump(this.vy, i.held("Space"), this.jumpT);
      this.vy = c.vy;
      if (c.cut || this.vy <= 0) this.jumpCuttable = false;
    }
    if (this.gliding) this.jumped = this.jumpCuttable = false;
    if (this.diving) this.vy = diveVy(this.vy, dt);
    const falls = !this.gliding && !this.diving;
    // In the air on our own the jump curve applies; a swing's momentum keeps plain gravity (a zip's arc depends on it).
    const shaped = falls && !this.grounded && !this.swingFly;
    if (shaped) this.vy = fallStep(this.vy, dt, this.jumped);
    this.move(dt, falls && !shaped);
    if (this.grounded) this.diving = false;

    if (!this.indoors && this.regrab === 0 && !this.pushHeld && !this.ballAct && !this.load && this.toy("ledgeGrab") && ((!this.grounded && (i.held("KeyW") || (this.vy <= 0 && i.held("Space")) || this.funKey("ledgeGrab", false))) || (this.grounded && i.held("KeyW") && hs > 0.8))) {
      this.tryLedge(i.held("KeyW"), hs);
    }
  }

  /** Glider for this frame. Runs after ground steering, before the jump and move. */
  private updateFun(dt: number): void {
    if (!this.grounded && this.toy("glider") && this.funKey("glider", false)) this.gliding = !this.gliding;
    if (this.gliding) {
      const g = glideVelocity(this.vx, this.vy, this.vz, this.yaw, dt);
      this.vx = g.vx; this.vy = g.vy; this.vz = g.vz;
    }
  }

  private endFun(): void {
    this.gliding = this.swingFly = false;
    this.webBuffer = 0;
    this.stopSwing();
  }

  private stopSwing(): void {
    this.swingTrack = null; this.pivotV = { x: 0, y: 0, z: 0 };
    this.swinging = false;
    this.zipCatch = 0;
    this.rope.setEnabled(false);
  }

  /**
   * Web swing. The swing key picks an anchor by itself (and keeps trying while held in the air); a click fires at the crosshair.
   * Holding keeps the web, letting go releases, Space releases with a jump. True when it moved the player.
   */
  private updateSwing(dt: number, fun: boolean, dir: { x: number; z: number }): boolean {
    const r = this.funKey("swing", true), click = this.input.held(FM.keys.swingMouse);
    const m = click && !this.mouseSwingBlocked && !this.meteorAiming() && !this.near && this.punchT === 0; // next to someone the click punches instead
    const freshR = r && !this.rPrev, freshM = m && !this.mousePrev;
    this.rPrev = r; this.mousePrev = click; // the raw button, so a held punch click cannot turn into a web later
    if (freshR) this.webAuto = true;
    else if (freshM) this.webAuto = false;
    if (!r) this.needFresh = false;
    const want = fun && this.toy("swing") && (r || m);
    this.webCool = tick(this.webCool, dt);
    this.zipCool = tick(this.zipCool, dt);
    if (want && (freshR || freshM)) this.webBuffer = FM.swing.inputGrace;
    else this.webBuffer = want ? tick(this.webBuffer, dt) : 0;
    const auto = this.webAuto && r, autoHold = want && auto && !this.swinging && !this.grounded && !this.needFresh; // held in the air: catch the next anchor that shows up
    if ((this.webBuffer > 0 || autoHold) && this.webCool === 0 && this.fireWeb(auto)) this.webBuffer = 0;
    const jumpOff = this.swinging && this.swingShoot === 0 && this.buffer > 0;
    if (this.swinging && (!want || jumpOff)) { // let go: keep the momentum, and the air jumps come back
      if (this.swingShoot === 0) {
        const rel = releaseVelocity({ x: this.vx, y: this.vy, z: this.vz }, jumpOff);
        this.vx = rel.x; this.vy = rel.y; this.vz = rel.z;
        this.jumpsLeft = FM.doubleJump.count;
        this.swingFly = true;
        this.releaseAt = this.simT;
        if (Math.random() < FM.swing.releaseFlipChance) { // a random flip on the way off the web
          this.rollT = this.rollDur = A.releaseFlip.sec;
          this.flipKind = Math.floor(Math.random() * 4) as FlipKind;
        }
      }
      if (jumpOff) { this.buffer = 0; this.needFresh = r; } // still holding the swing key: wait for a new press before the next web
      this.stopSwing();
      return false;
    }
    if (this.webFlash > 0 && !this.swinging) { // a zip web shoots out to the hit, then disappears while we fly (drawn in drawRope)
      this.webFlash = tick(this.webFlash, dt);
      if (this.webFlash === 0) this.rope.setEnabled(false);
    }
    if (this.swinging && this.swingTrack) { // the anchor moves (a helicopter): follow it, and let go when it is gone
      const a = this.swingTrack();
      if (!a) { this.stopSwing(); return false; }
      const o = this.swingPivot;
      this.pivotV = dt > 0 ? { x: (a.x - o.x) / dt, y: (a.y - o.y) / dt, z: (a.z - o.z) / dt } : this.pivotV;
      this.swingPivot = { x: a.x, y: a.y, z: a.z };
      this.swingHit.set(a.x, a.y, a.z);
    }
    if (this.zipCatch > 0) { // hanging on a zip web: no gravity, our speed bleeding away, turning toward the hit
      this.zipCatch = tick(this.zipCatch, dt);
      const v = zipCatchDamp({ x: this.vx, y: this.vy, z: this.vz }, dt);
      this.vx = v.x; this.vy = v.y; this.vz = v.z;
      this.move(dt, false);
      if (this.zipCatch === 0) this.zipFling();
      return true;
    }
    if (!this.swinging) return false;
    const p = this.body.position;
    if (this.swingShoot > 0) { // web still flying out: normal air physics until it lands
      this.swingShoot = tick(this.swingShoot, dt);
      if (this.swingShoot > 0) return false;
      const a = this.swingPivot;
      this.swingLen = Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z);
      this.swingTarget = swingRopeLen(a.y, p.y, this.swingLen);
      if (Math.hypot(this.vx, this.vy, this.vz) < FM.swing.attachBoostBelow) { // the web catches: a kick along the heading gets a slow swing going
        const h = swingHeading(dir, { x: this.vx, y: this.vy, z: this.vz }, this.yaw);
        this.vx += h.x * FM.swing.attachBoost; this.vz += h.z * FM.swing.attachBoost;
      }
    }
    const pv = this.pivotV; // swing in the anchor's frame, so a moving anchor tows us instead of snapping us
    const st = swingStep({ x: p.x, y: p.y, z: p.z }, { x: this.vx - pv.x, y: this.vy - pv.y, z: this.vz - pv.z }, this.swingPivot, this.swingLen, this.swingTarget, dir, dt);
    this.swingLen = st.len;
    this.vx = st.v.x + pv.x; this.vy = st.v.y + pv.y; this.vz = st.v.z + pv.z;
    const d = new Vector3(st.p.x - p.x, st.p.y - p.y, st.p.z - p.z), before = p.clone();
    this.move(dt, false, d);
    const moved = p.subtract(before).length();
    if (this.grounded || (this.collided && moved < d.length() * FM.swing.blockFrac)) { // landed or slammed into something
      this.stopSwing();
      return true;
    }
    return true;
  }

  /** Draw the web from the hand, once a frame after the avatar is placed: a swing rope (still shooting out, or taut), or a zip web flash. */
  private drawRope(): void {
    if (!this.rope.isEnabled() || (!this.swinging && this.webFlash === 0)) return;
    const q = this.avatar.handPos(this.webHand) ?? this.body.position.add(new Vector3(0, S.eyeHeight - S.height / 2 - 0.4, 0)); // webs leave the hand; the chest only when the avatar is hidden
    let end: Vector3;
    if (this.swinging) end = this.swingShoot > 0 ? Vector3.Lerp(this.swingHit, q, this.swingShoot / FM.swing.shootSec) : this.swingHit;
    else {
      const T = FM.swing.shootSec * 1.5;
      end = Vector3.Lerp(q, this.swingHit, Math.min(1, (T - this.webFlash) / (T * 0.5)));
    }
    MeshBuilder.CreateLines("swingRope", { points: [q, end], instance: this.rope });
  }

  /** Swing toy usable right now: Fun Mode on, on foot, outside, in control. */
  private get webReady(): boolean {
    return this.enabled && this.swingMode && this.fun.toys.swing && !this.squirrel && !this.ride && !this.flying && !this.indoors && this.mode === "walk";
  }

  /** The crosshair lights up for the same assisted anchor the next shot would use. */
  get webAim(): "off" | "miss" | "hit" {
    return !this.webReady ? "off" : this.webTarget() ? "hit" : "miss";
  }

  /**
   * Cast a web ray. Hits buildings by mesh, and trees, lamp posts and other tall props by their circle colliders.
   * Terrain/ground is ignored. Hits behind the player's head (between camera and player) or beyond webRange are ignored.
   */
  private castWeb(o: Vector3, look: Vector3): WebHit | null {
    const p = this.body.position, headY = p.y + S.eyeHeight - S.height / 2, reach = FM.swing.webRange + Vector3.Distance(o, p);
    const hit = this.solids.pick(new Ray(o.clone(), look, reach), this.solid);
    const n = hit?.hit ? hitNormal(hit) : null, pt = hit?.pickedPoint, name = hit?.pickedMesh?.name ?? "";
    let cand: WebHit | null = null, t = Infinity;
    if (pt && n) {
      const s = n.x * look.x + n.z * look.z > 0 ? -1 : 1, h = Math.hypot(n.x, n.z) || 1; // face back toward us
      const ground = name === "ground" || name.endsWith("_terrain"), floor = ground || Math.abs(n.y) > FM.swing.floorNy;
      cand = { pt, nx: n.x * s / h, nz: n.z * s / h, floor };
      t = hit!.distance;
      if (ground) cand = null; // the ground is never a target
      else if (!floor) cand.wall = true; // the roofline snap is done lazily, only when picking a swing target
    }
    const prop = this.colliders?.rayHit(o, look, reach, FM.swing.aimAssist, FM.swing.minPropHeight);
    if (prop && prop.t < t) cand = {
      pt: new Vector3(prop.x, prop.y, prop.z),
      top: new Vector3(prop.top.x, prop.top.y, prop.top.z),
      nx: prop.nx, nz: prop.nz, floor: false,
    };
    const hook = this.hooks?.(o, look, reach);
    if (hook && hook.t < Math.min(t, prop ? prop.t : Infinity)) cand = { pt: hook.pt, nx: 0, nz: 0, floor: false, track: hook.track }; // a helicopter in the way of the ray
    if (!cand) return null;
    const raw = cand.aimPoint ?? cand.pt;
    const inFront = (raw.x - p.x) * look.x + (raw.y - headY) * look.y + (raw.z - p.z) * look.z > 0;
    return inFront && Vector3.Distance(raw, p) <= FM.swing.webRange ? cand : null;
  }

  private centerLook(): Vector3 {
    const cp = Math.cos(this.pitch);
    return new Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
  }

  private rayFrame = -1;
  private lastAimUp = false;
  private rayMemo: WebHit | null = null;
  private webRay(fresh = false): WebHit | null { // the HUD reuses the last cast for a few frames, the fire key always casts fresh
    const f = this.scene.getFrameId(), up = this.pitch > 0;
    if (up !== this.lastAimUp) { this.lastAimUp = up; this.rayFrame = -1; }
    if (f - this.rayFrame >= (fresh ? 1 : FM.swing.scan.everyFrames)) { this.rayFrame = f; this.rayMemo = this.castWeb(this.camera.position, this.centerLook()); }
    return this.rayMemo;
  }

  /** Top/roofline anchor for a swing target (lazily computed for walls, precomputed for props), preserving aimPoint for scans and dashes. */
  private topOf(w: WebHit): Vector3 {
    if (w.top) return w.top;
    const raw = w.aimPoint ?? w.pt;
    w.aimPoint = raw;
    if (w.wall) {
      w.wall = false;
      const IN = 0.6, top = this.solids.pick(new Ray(new Vector3(raw.x - w.nx * IN, raw.y + 200, raw.z - w.nz * IN), new Vector3(0, -1, 0), 400), this.solid);
      w.top = top?.hit && top.pickedPoint && top.pickedPoint.y > raw.y ? new Vector3(raw.x, top.pickedPoint.y, raw.z) : raw;
    } else {
      w.top = raw;
    }
    return w.top;
  }

  /** Spread the grid search across frames to bound the cost of aim assistance. */
  private updateScan(): void {
    const K = FM.swing.scan, n = K.cols * K.rows;
    if (!this.webReady) { this.scan.length = 0; return; }
    if (this.scene.getFrameId() % K.everyFrames !== 0) return; // each ray tests every solid mesh, so the grid refreshes at a third of the rate
    const eng = this.scene.getEngine(), hs = eng.getHardwareScalingLevel(), W = eng.getRenderWidth() * hs, H = eng.getRenderHeight() * hs; // picking rays use CSS pixels
    for (let i = 0; i < K.raysPerFrame; i++) {
      const slot = this.scanIdx++ % n, col = slot % K.cols, row = Math.floor(slot / K.cols);
      const u = (col + 0.5) / K.cols - 0.5, v = (row + 0.5) / K.rows - 0.5; // -0.5..0.5 across the window
      const ray = this.scene.createPickingRay(W * (0.5 + u * K.winW), H * (0.5 + v * K.winH), Matrix.Identity(), this.camera);
      this.scan[slot] = this.castWeb(ray.origin, ray.direction);
    }
  }

  private project(pt: Vector3): { x: number; y: number } | null {
    const v = Vector3.TransformCoordinates(pt, this.scene.getTransformMatrix());
    return v.z > 0 && v.z < 1 ? { x: v.x * 0.5 + 0.5, y: 0.5 - v.y * 0.5 } : null;
  }

  /** Points the web can reach inside the window, as screen fractions: circles boost, diamonds swing. `best` is where a click would go. */
  get webMarkers(): { x: number; y: number; kind: "zip" | "swing" | "hit"; best: boolean }[] {
    const n = this.near;
    if (n && this.enabled && !this.mouseSwingBlocked && !this.meteorAiming() && !this.squirrel && !this.ride && !this.flying && this.mode === "walk" && this.ko < 0) {
      const sp = this.project(new Vector3(n.x, n.y + CONFIG.avatar.punch.markY, n.z));
      return sp ? [{ x: sp.x, y: sp.y, kind: "hit", best: true }] : [];
    }
    const t = this.webTarget();
    return t ? [{ x: t.sp.x, y: t.sp.y, kind: t.kind, best: true }] : [];
  }

  /** The one point a click would use: the center ray's hit if it finds something, else the scan point nearest the center inside the window. */
  private targetFrame = -1;
  private targetMemo: { w: WebHit; sp: { x: number; y: number }; kind: "zip" | "swing" } | null = null;
  private webTarget(fresh = false): { w: WebHit; sp: { x: number; y: number }; kind: "zip" | "swing" } | null {
    if (!this.webReady) return null;
    const f = this.scene.getFrameId();
    if (f === this.targetFrame && !fresh) return this.targetMemo;
    this.targetFrame = f;
    this.targetMemo = null;
    const c = this.webRay(fresh), list: { w: WebHit; d: number }[] = [];
    for (const w of this.scan) {
      if (!w) continue;
      const sp = this.project(w.aimPoint ?? w.pt);
      if (!sp) continue;
      const dx = sp.x - 0.5, dy = sp.y - 0.5;
      if (Math.abs(dx) <= FM.swing.scan.winW / 2 && Math.abs(dy) <= FM.swing.scan.winH / 2)
        list.push({ w, d: Math.hypot(dx, dy) });
    }
    if (c) list.unshift({ w: c, d: 0 }); // what the center points at wins
    list.sort((a, b) => a.d - b.d);
    const feet = this.feetY(), lookUp = this.pitch > 0;
    for (const { w } of list) { // the ray picks the object; looking up above horizontal swings from its top, at/below dashes to the spot
      const pt = lookUp ? this.topOf(w) : (w.aimPoint ?? w.pt);
      if (Vector3.Distance(pt, this.body.position) > FM.swing.webRange) continue;
      const kind = webKind(pt.y, feet, this.pitch);
      if (lookUp && kind !== "swing") continue; // looking up never falls back to a low dash circle
      const sp = this.project(pt);
      if (!sp) continue;
      this.targetMemo = {
        w: pt === w.pt ? w : { ...w, pt },
        kind,
        sp: { x: Math.min(0.96, Math.max(0.04, sp.x)), y: Math.min(0.96, Math.max(0.04, sp.y)) }, // kept on screen
      };
      break;
    }
    return this.targetMemo;
  }

  /** Heading for the anchor fan and scoring: the keys, else the motion, else the camera. */
  private anchorHeading(): { x: number; z: number } {
    const i = this.input, keys = moveDir(this.yaw, +i.held("KeyW") - +i.held("KeyS"), +i.held("KeyD") - +i.held("KeyA"));
    return swingHeading(keys, { x: this.vx, y: this.vy, z: this.vz }, this.yaw);
  }

  /** Cast the next n rays of the anchor fan from the chest and remember swingable hits. */
  private castFan(n: number): void {
    const p = this.body.position, o = new Vector3(p.x, p.y + S.eyeHeight - S.height / 2 - 0.4, p.z), dir = this.anchorHeading(), size = fanSize();
    const minY = this.feetY() + S.height;
    for (let k = 0; k < n; k++) {
      const r = fanRay(this.fanIdx++ % size, dir), w = this.castWeb(o, new Vector3(r.x, r.y, r.z));
      if (!w || w.floor) continue;
      const pt = w.top ?? w.pt;
      if (pt.y <= minY || Vector3.Distance(pt, p) > FM.swing.range) continue;
      this.anchors[this.anchorSlot++ % AU_SLOTS] = { x: pt.x, y: pt.y, z: pt.z, nx: w.nx, nz: w.nz, at: this.simT, track: w.track };
    }
  }

  /** Keep the anchor fan fresh, a ray or so a frame, while a swing could start soon: swing key held, or in the air. */
  private updateAnchorScan(): void {
    if (!this.webReady || (this.grounded && !this.funKey("swing", true))) return;
    this.castFan(AU.raysPerFrame);
  }

  /** The best remembered anchor for a swing right now, casting a quick burst first if none is fresh. */
  private autoAnchor(): WebHit | null {
    const pick = () => pickAnchor(this.anchors, this.simT, this.body.position, this.feetY(), this.anchorHeading(), Math.hypot(this.vx, this.vy, this.vz), this.anchorSide);
    let c = pick();
    if (!c) { this.castFan(AU.burst); c = pick(); }
    return c ? { pt: new Vector3(c.x, c.y, c.z), nx: c.nx, nz: c.nz, floor: false, track: c.track } : null;
  }

  /** End of the zip's catch: thrown on an arc that lands on the hit, in the superman pose. */
  private zipFling(): void {
    const p = this.body.position, from = { x: p.x, y: this.feetY(), z: p.z };
    const { v, sec } = zipLaunch(from, { x: this.swingHit.x, y: this.swingHit.y, z: this.swingHit.z }, S.gravity);
    this.vx = v.x; this.vy = v.y; this.vz = v.z;
    this.zipSec = sec;
    this.zipFlip = Math.random() < FM.swing.zip.flipChance;
    this.swingFly = true; // keep the speed, light steering only
    this.grounded = false; this.coyote = this.buffer = 0;
    this.zipPoseT = 600; // held until we land
    this.zipFlyT = 0;
  }

  /** Radians the zip web points above level, from the chest to the hit. */
  private zipAim(): number {
    const p = this.body.position, d = Math.hypot(this.swingHit.x - p.x, this.swingHit.z - p.z);
    return Math.atan2(this.swingHit.y - (p.y + 0.4), Math.max(d, 0.1));
  }

  /** Fire a web at the crosshair (or auto-anchor on KeyR). Looking up swings from the top; level or below dashes (zips) to the spot. */
  private fireWeb(auto = false): boolean {
    const a = auto ? this.autoAnchor() : null;
    const t = a ? null : this.webTarget(true);
    const w = a ?? t?.w ?? null;
    const kind: "zip" | "swing" | null = a ? "swing" : t?.kind ?? null;
    if (!w || !kind || (kind === "zip" && this.zipCool > 0)) return false;
    const p = this.body.position;
    this.rollT = 0; // a new web cuts any flip short
    this.jumpCuttable = false; // the web owns the climb now, not the jump
    this.webCool = FM.swing.cooldownSec;
    const side = (w.pt.x - p.x) * Math.cos(this.yaw) - (w.pt.z - p.z) * Math.sin(this.yaw);
    this.webHand = kind === "swing" && Math.abs(side) > 1 ? (side > 0 ? 1 : 0) : this.webHand === 0 ? 1 : 0; // swings use the arm on the anchor's side, zips alternate; it never changes mid-swing
    this.webTilt = side > 0 ? -1 : 1;
    this.webAir = true;
    this.gliding = false;
    this.swingHit.copyFrom(w.pt);
    if (kind === "zip") { // the web catches: hang on it for a beat (updateSwing), then the fling (zipFling)
      this.stopSwing();
      this.zipCatch = FM.swing.zip.catchSec;
      this.zipCool = FM.swing.zip.cooldownSec;
      this.zipPoseT = 0;
      this.swingFly = false;
      this.shots++;
      this.webFlash = FM.swing.zip.catchSec + FM.swing.shootSec; // the web stays up through the catch and a moment of the fling
      this.rope.setEnabled(true);
      return true;
    }
    if (Math.abs(side) > AU.sideDeadZone) this.anchorSide = side > 0 ? 1 : -1;
    this.swingPivot = w.track ? { x: w.pt.x, y: w.pt.y, z: w.pt.z } : swingPivot(w.pt, w.nx, w.nz, p); // a helicopter is hooked right at its cabin
    this.swingTrack = w.track ?? null;
    this.pivotV = { x: 0, y: 0, z: 0 };
    this.shots++;
    this.swingShoot = FM.swing.shootSec;
    this.swinging = true;
    this.swingFly = false;
    if (w.pt.y - this.feetY() < FM.swing.hopBelow) this.vy = Math.max(this.vy, FM.swing.hopSpeed); // a low anchor: hop so the rope has room to swing
    if (this.grounded) {
      this.vy = Math.max(this.vy, FM.swing.groundPop);
      this.grounded = false;
      this.coyote = this.buffer = 0;
    }
    this.rope.setEnabled(true);
    return true;
  }

  /** Move the body by d with collisions, sub-stepping fast travel so high-speed webs and dives do not tunnel into walls. */
  private collide(d: Vector3): void {
    this.body.surroundingMeshes = this.solids.meshes;
    const len = d.length(), max = S.radius * 0.75;
    const n = len > max ? Math.min(8, Math.ceil(len / max)) : 1;
    const step = n > 1 ? d.scale(1 / n) : d;
    for (let i = 0; i < n; i++) {
      this.body.computeWorldMatrix(true);
      this.from.copyFrom(this.body.position);
      this.body.moveWithCollisions(step);
      const p = this.body.position, lostH = Math.hypot(step.x - p.x + this.from.x, step.z - p.z + this.from.z), lostY = Math.abs(step.y - p.y + this.from.y);
      if (lostH > CONFIG.unstick.lostM || (!this.grounded && lostY > CONFIG.unstick.lostM)) this.pushOut(); // resting on the ground also blocks, and needs none of this
    }
    this.body.surroundingMeshes = null;
  }

  /**
   * Babylon lets a blocked push sink a centimeter or two into what stopped it. At speed, or against a railing, that adds up until the
   * middle of the body is in the wall and every way out is blocked too, so take it back out as soon as it starts.
   */
  private pushOut(): void {
    const p = this.body.position, b = this.bodyShape, y = p.y + this.body.ellipsoidOffset.y, pad = CONFIG.unstick.padM;
    let n = this.nearby;
    if (!n || Math.max(Math.abs(p.x - n.x), Math.abs(y - n.y), Math.abs(p.z - n.z)) > pad) { // one gathering serves every sub-step of a fast move
      const reach = new Vector3(b.r + pad * 2, b.h + pad * 2, b.r + pad * 2), c = new Vector3(p.x, y, p.z);
      n = this.nearby = { x: c.x, y: c.y, z: c.z, tris: new SolidTris(trianglesIn(this.solidMeshes, c.subtract(reach), c.add(reach))) };
    }
    const feet = { x: p.x, y: this.feetY(), z: p.z };
    n.tris.pushOut(feet, b);
    p.set(feet.x, feet.y + S.height / 2, feet.z);
  }

  /** Everything that can stop the player right now. */
  get solidMeshes(): AbstractMesh[] { return this.solids.meshes.filter(this.solid); }

  /** The collider the player has now: a car is wide, a squirrel is small. */
  get bodyShape(): Body {
    const e = this.body.ellipsoid;
    return { r: e.x, h: e.y, mid: S.height / 2 + this.body.ellipsoidOffset.y };
  }

  /** Gravity, then move by d (default velocity times dt) with collisions, curb step-up, and ground detection. */
  private move(dt: number, fall = true, disp?: Vector3): void {
    if (fall) this.vy -= S.gravity * dt;
    const d = disp ?? new Vector3(this.vx * dt, this.vy * dt, this.vz * dt);

    const before = this.body.position.y, bx = this.body.position.x, bz = this.body.position.z, wasAir = !this.grounded, falling = -this.vy;
    this.pushHeld = this.wall.holds(this.body.position, d.x, d.z);
    if (this.pushHeld) d.x = d.z = 0;
    this.collided = false;
    this.collide(d);
    // Small curbs, stairs and thresholds under stepHeight snag the ellipsoid below its equator; step up cleanly on foot.
    const wantH = Math.hypot(d.x, d.z);
    if (this.grounded && !this.ride && !this.squirrel && !disp && wantH > 1e-4) {
      const movedH0 = Math.hypot(this.body.position.x - bx, this.body.position.z - bz);
      if (movedH0 < wantH * 0.5) {
        const save = this.body.position.clone(), saveCol = this.collided;
        this.collide(new Vector3(0, S.stepHeight, 0));
        const up = this.body.position.y - save.y;
        if (up > 0.05) {
          this.collide(new Vector3(d.x, 0, d.z));
          this.collide(new Vector3(0, -up - 0.02, 0));
          const nextH = Math.hypot(this.body.position.x - bx, this.body.position.z - bz);
          const rise = this.body.position.y - before;
          if (!(nextH > movedH0 + 1e-3 && rise >= -0.05 && rise <= S.stepHeight + 0.05)) {
            this.body.position.copyFrom(save);
            this.collided = saveCol;
          }
        } else {
          this.body.position.copyFrom(save);
          this.collided = saveCol;
        }
      }
    }
    this.wall.check(this.body.position, { x: bx, y: before, z: bz }, d.x, d.z, this.collided, () => this.wallAhead(d));
    this.pushOffProps();
    const onRamp = !disp && !this.squirrel && this.onRamp(bx, bz, before - S.height / 2);
    const moved = this.body.position.y - before;
    const movedH = Math.hypot(this.body.position.x - bx, this.body.position.z - bz);
    this.wallBlocked = this.pushHeld || (wantH > 1e-4 && movedH < wantH * 0.85);
    // Babylon discards tiny moves even in midair. Only an actual collision can stop vertical velocity.
    const hit = onRamp || (this.collided && d.y < 0 && moved > d.y + 1e-4);
    this.groundT = hit ? 0 : this.groundT + dt;
    // At high frame rates one frame of gravity is under the collision skin, so contact reports every other frame. Hold grounded through that gap so the pose does not flicker.
    this.grounded = hit || (this.grounded && this.vy <= 0 && this.groundT < M.groundGraceSec);
    if (hit || (this.collided && d.y > 0 && moved < d.y - 1e-4)) this.vy = 0;
    if (hit && wasAir && falling > 0 && !this.ride && !this.squirrel) {
      this.landSpeed = falling; this.landAt = this.simT;
      Object.assign(this.landing, { n: this.landing.n + 1, x: this.body.position.x, y: this.feetY(), z: this.body.position.z, speed: falling });
    }
  }


  /** A moving barrier may have cleared a previously blocked push. */
  clearWallStop(): void { this.wall.clear(); }

  /** Something upright just ahead of the body, across its width, the way d pushes. */
  private wallAhead(d: Vector3): boolean {
    const c = this.body.position.add(this.body.ellipsoidOffset), r = this.body.ellipsoid.x, dir = new Vector3(d.x, 0, d.z).normalize();
    return [0, -0.8, 0.8].some((side) => {
      const hit = this.solids.pick(new Ray(new Vector3(c.x + dir.z * side * r, c.y, c.z - dir.x * side * r), dir, r + 0.6), this.solid);
      return !!hit?.hit && Math.abs(hitNormal(hit)?.y ?? 1) < 0.5;
    });
  }

  private pushOffProps(): void {
    if (!this.colliders) return; // thin-instanced props and the crowd are not meshes, so resolve via collide() to never push into a wall
    const px = this.body.position.x, pz = this.body.position.z;
    const r = this.colliders.resolve(px, pz, this.squirrel ? Q.radius : this.kartNo !== null ? CONFIG.kart.radius : this.ride?.radius ?? S.radius, this.feetY(), !this.shielded()); // shielded: walls still stop us, people and traffic do not push
    if (r.x !== px || r.z !== pz) this.collide(new Vector3(r.x - px, 0, r.z - pz));
  }

  /** Stand on a stunt ramp, or stop at its tall face. True when the ramp holds us up. */
  private onRamp(prevX: number, prevZ: number, prevFeet: number): boolean {
    const p = this.body.position, c = rampContact(CONFIG.ramps, this.terrainAt, p.x, p.z, this.feetY(), prevFeet);
    if (c.kind === "block") { p.x = prevX; p.z = prevZ; }
    if (c.kind !== "lift") return false;
    p.y = c.y + S.height / 2;
    return true;
  }

  /** Move a car, bike or scooter: it follows the ground, and leaves it when the ground falls away (vehicles/airtime). */
  private moveRide(dt: number): void {
    this.air = airFall(this.air, dt);
    // On its wheels a ride is pressed down harder than its own vertical speed. Without that, Babylon reports contact only every few
    // frames and each report eats a centimeter of the way forward, which the car takes for hitting something and crawls.
    const press = this.air.airborne ? 0 : S.gravity * dt * dt;
    const p = this.body.position, bx = p.x, bz = p.z, before = p.y, d = new Vector3(this.vx * dt, this.air.vy * dt - press, this.vz * dt);
    if (this.wall.holds(p, d.x, d.z)) d.x = d.z = 0;
    this.collided = false;
    this.collide(d);
    this.wall.check(p, { x: bx, y: before, z: bz }, d.x, d.z, this.collided, () => this.wallAhead(d));
    this.pushOffProps();
    const onRamp = this.onRamp(bx, bz, before - S.height / 2), rise = p.y - before;
    if (!onRamp && this.collided && d.y > 0 && rise < d.y - 1e-4) this.air = { ...this.air, vy: 0, climb: 0 }; // bumped from above
    this.air = airAfter(this.air, onRamp || (this.collided && rise > d.y + 1e-4), rise, Math.hypot(this.vx, this.vz), dt);
    this.grounded = !this.air.airborne;
    this.vy = this.air.vy;
    this.wallBlocked = false;
    const hit = this.air.landed;
    if (hit <= 0) return;
    this.landSpeed = hit; this.landAt = this.simT;
    Object.assign(this.landing, { n: this.landing.n + 1, x: p.x, y: this.feetY(), z: p.z, speed: hit });
    if (this.ride?.airTurn) this.rideV = landSpin(this.rideV, this.heading - Math.atan2(this.vx, this.vz) + (this.rideV < 0 ? Math.PI : 0)); // off a spin it rolls the way it was flying
    this.rideV *= 1 - (1 - landKeep(hit)) * (this.ride?.land ?? 1);
    if (this.carS) this.carS = { ...this.carS, vLong: this.carS.vLong * landKeep(hit), vLat: this.carS.vLat * landKeep(hit) };
  }

  /** Whether the ride is off the ground, and how far the car body is squatting after a landing (m). */
  get airborne(): boolean { return this.ride !== null && this.air.airborne; }
  get squat(): number { return landDip(this.simT - this.landAt, this.landSpeed) * CONFIG.airtime.squat; }
  /** The ride's nose angle: along the ground on its wheels, along the flight path in the air. */
  get pitchOfRide(): number {
    const r = this.ride, [a, b] = CONFIG.softGround.rattleHz;
    if (!r?.rattle || this.air.airborne || this.reduceMotion) return this.ridePitch;
    return this.ridePitch + r.rattle * this.soft * Math.min(1, Math.abs(this.rideV) / r.maxSpeed) * Math.sin(this.time * a * 2 * Math.PI) * Math.cos(this.time * b); // a big scooter shakes on rough ground
  }

  /** Put the player on solid ground at (x, feetY, z) with no momentum. */
  rescue(x: number, feetY: number, z: number): void {
    this.furniture = null;
    this.emote = undefined;
    this.body.position.set(x, feetY + S.height / 2, z);
    this.vx = this.vy = this.vz = this.rideV = 0;
    this.air = airNew();
    this.speedFov.reset(); // a jump in place is not motion
    this.camRig.reset(); // nor something for the camera to trail
    this.camWallMemo = null;
    if (this.mode !== "walk") this.mode = "walk";
    this.vaultKeep = null;
  }

  /** Arrive on a door threshold facing into the new space. */
  placeAt(x: number, y: number, z: number, yaw: number): void {
    this.rescue(x, y, z);
    this.yaw = this.heading = this.avatarYaw = yaw;
    if (this.kartNo !== null) this.carS = carAt(yaw, 0, CONFIG.kartPhysics); // set down anew: the old way of going is gone
    this.pitch = -10 * DEG;
    this.coyote = this.buffer = this.slideT = 0;
    this.grounded = false;
    this.body.computeWorldMatrix(true);
    this.updateAvatar(0);
    this.placeCamera();
  }

  /** Leave a vehicle in the air: keep its velocity, fall in the zip pose until we land. */
  leap(vx: number, vy: number, vz: number): void {
    this.vx = vx; this.vy = vy; this.vz = vz;
    this.grounded = false; this.gliding = false;
    this.swingFly = true; // keep the speed, light steering only
    this.jumpCuttable = false;
    this.zipPoseT = 600; // the flying squirrel pose, held until we land (it clears when grounded)
    this.zipSec = 0; // the plain superman, not a zip fling
    this.zipFlyT = A.squirrel.shootSec; // arms already ahead, no web to shoot
  }

  /** Eye position and unit look direction, for throwing. */
  get aim(): { origin: Vector3; dir: Vector3 } {
    const cp = Math.cos(this.pitch);
    return {
      origin: this.body.position.add(new Vector3(0, S.eyeHeight - S.height / 2, 0)),
      dir: new Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp),
    };
  }

  setBullPose(yaw: number, pose: Partial<AvatarPose>): void {
    if (!this.furniture?.seat.ride) return;
    this.avatarYaw = yaw;
    this.furniture.bullPose = pose;
  }

  get sitting(): FurnitureSeat | null { return this.furniture?.seat ?? null; }

  get canSit(): boolean {
    return this.enabled && this.grounded && !this.squirrel && !this.ride && !this.flying && !this.down && this.mode === "walk" && !this.swinging;
  }

  playEmote(kind: Emote): void {
    if (!this.canSit || this.punchT > 0 || this.emote?.kind === kind || ((kind === "dance" || kind === "crawl" || kind === "scuba" || kind === "aura") && this.sitting)) return;
    this.emote = { kind, elapsed: 0 };
  }

  get emoteKind(): Emote | undefined { return this.emote?.kind; }
  stopEmote(): void { this.emote = undefined; }
  /** The way the body faces, whatever the camera does. */
  get facing(): number { return this.avatarYaw; }
  /** Where the mouse has the camera: radians, and the wheel's distance multiplier. Set without zoom to leave the wheel alone. */
  get view(): { yaw: number; pitch: number; zoom: number } { return { yaw: this.yaw, pitch: this.pitch, zoom: this.camZoom }; }
  set view(v: { yaw: number; pitch: number; zoom?: number }) { this.yaw = v.yaw; this.pitch = v.pitch; if (v.zoom !== undefined) this.camZoom = this.zoomTarget = v.zoom; }
  /** A field of view (radians) as narrowed by the hold-to-zoom key. */
  spyFov(fov: number): number { return 2 * Math.atan(Math.tan(fov / 2) / (1 + (this.spyMag - 1) * this.spy)); }
  /** Skip to the last sec seconds of the emote playing, its way back to standing. */
  finishEmote(sec: number): void {
    if (this.emote) this.emote.elapsed = Math.max(this.emote.elapsed, CONFIG.emotes.duration[this.emote.kind] - sec);
  }

  sit(seat: FurnitureSeat): void {
    if (!this.canSit || this.furniture) return;
    const returnTo = this.pose;
    this.placeAt(seat.x, seat.y, seat.z, seat.yaw);
    this.furniture = { seat, returnTo };
    this.grounded = true;
    this.endFun();
    this.updateAvatar(0);
  }

  stand(): void {
    const p = this.furniture?.seat.tour?.exit ?? this.furniture?.returnTo;
    if (p) this.placeAt(p.x, p.y, p.z, this.furniture?.seat.ride ? this.furniture.returnTo.yaw : this.yaw);
  }

  /** Riding along with another player on their ride: no steering, the body follows `follow` until leaveSeat(). */
  get seated(): boolean { return this.seatFollow !== null; }

  board(spec: RideSpec, follow: () => { x: number; y: number; z: number; yaw: number; speed: number } | null): void {
    const p = follow();
    if (p) this.placeAt(p.x, p.y, p.z, p.yaw);
    this.mount(spec);
    this.seatFollow = follow;
  }

  /** Get off, stepping to the right of the ride. */
  leaveSeat(): void {
    if (!this.seatFollow) return;
    const yaw = this.heading;
    this.seatFollow = null;
    this.dismount();
    this.rideV = this.vx = this.vz = 0;
    this.body.computeWorldMatrix(true);
    this.body.moveWithCollisions(new Vector3(Math.cos(yaw) * CONFIG.rides.dismountSide, 0, -Math.sin(yaw) * CONFIG.rides.dismountSide));
    this.speedFov.reset(); // the side step is not motion
  }

  private updateSeat(): void {
    const p = this.seatFollow?.();
    this.input.pressed("Space");
    if (!p) return; // the driver's ride is not here yet: stay put, the server will tell us if we are out
    this.body.position.set(p.x, p.y + S.height / 2, p.z);
    this.heading = p.yaw; this.rideV = p.speed; this.vx = this.vz = this.vy = 0;
    this.grounded = true; this.steer = this.lean = 0;
  }

  /** What the others need to draw our web: 1 swinging, 2 hanging on a zip web before the fling, 3 the zip pose with no rope, 0 none. */
  private get webMode(): 0 | 1 | 2 | 3 {
    return this.swinging ? 1 : this.zipCatch > 0 ? 2 : this.zipPoseT > 0 ? 3 : 0;
  }

  get riding(): boolean {
    return this.ride !== null;
  }

  /** Who we are talking to: stand facing them until we move. null lets go. */
  talkingTo: { x: number; z: number } | null = null;
  /** Steps the game takes for the player (the kicker's): a velocity in m/s and the way to face, instead of the keys. */
  drive: { vx: number; vz: number; face: number } | null = null;
  /** Where the game turns the camera (radians), easing there at rate per second, over the mouse. */
  gaze: { yaw: number; pitch: number; rate: number } | null = null;
  /** Seconds since the player last moved the view with the mouse or a finger. */
  get lookIdleSec(): number { return this.mouseIdleT; }
  /** Where food is held out or thrown to, faced the same way. */
  feedingAt: { x: number; z: number } | null = null;

  get swimming(): boolean { return this.swimDepth > 0; }
  get disguised(): boolean { return this.disguise !== null; }

  /** The student's rig, for the mode switch animations to squash, hop and read the hands of. */
  get avatarView(): Avatar { return this.avatar; }
  /** For scene cues. Moving, riding, emoting and the like take the player back at once; a scene never walks them. */
  get actor(): ActorRef {
    return { avatar: () => this.avatar, seated: () => !!this.furniture,
      busy: () => !this.canSit || this.punching || !!this.emote || Math.hypot(this.vx, this.vz) > CONFIG.avatar.turnMinSpeed };
  }

  mount(spec: RideSpec, model: RideModel = spec === CONFIG.bike ? "bike" : spec === CONFIG.onewheel ? "onewheel" : "scooter"): void {
    this.stand();
    this.leaveKart();
    this.ride = spec;
    this.rideModel = model;
    this.crank = 0;
    this.heading = this.yaw;
    this.air = airNew();
    this.ridePitch = 0;
    // shortcut: a car collides as one circle narrower than it is long, so the nose can clip walls. Use two circles if it shows.
    this.body.ellipsoid.x = this.body.ellipsoid.z = spec.radius ?? S.radius;
    this.endFun();
    this.rideV = Math.hypot(this.vx, this.vz) > 0 ? Math.min(Math.hypot(this.vx, this.vz), spec.maxSpeed) : 0;
    this.carS = spec === CONFIG.car ? carAt(this.heading, this.rideV) : null;
    this.slideT = 0;
    this.lastX = this.body.position.x;
    this.lastZ = this.body.position.z;
  }

  /** Into go-kart `number` (1 to 12) where we stand, facing the way we look. It ends with dismount(). */
  mountKart(number: number): void {
    const K = CONFIG.kart;
    this.mount(CONFIG.car);
    this.kartNo = number;
    this.kartPower = 1;
    this.kartView = new KartView(this.scene, number);
    this.carRider = CONFIG.kartModel.rider;
    this.rideV = this.vx = this.vz = 0;
    this.carS = carAt(this.heading, 0, CONFIG.kartPhysics);
    this.body.ellipsoid.set(K.radius, K.colliderY, K.radius);
    this.body.ellipsoidOffset.y = K.colliderY + K.clearance - S.height / 2; // low, so it is widest at barrier height and clear of the floor
    this.wall.clear();
    this.updateAvatar(0);
  }

  /** The number of the go-kart we are in, or null. */
  get kart(): number | null { return this.kartNo; }

  private leaveKart(): void {
    if (this.kartNo === null) return;
    this.kartNo = null;
    this.kartView?.dispose();
    this.kartView = null;
    this.body.ellipsoid.y = S.height / 2;
    this.body.ellipsoidOffset.y = 0;
  }

  /** Another bike or scooter under the player, rolling on as they were. */
  swapRide(spec: RideSpec, model: RideModel): void {
    this.ride = spec;
    this.rideModel = model;
    this.crank = 0;
    this.mountedAction = undefined;
  }

  dismount(): void {
    this.mountedAction = undefined;
    this.leaveKart();
    this.carRider = null;
    const car = this.carS;
    this.ride = null;
    this.carS = null;
    this.steer = this.lean = 0;
    this.body.ellipsoid.x = this.body.ellipsoid.z = S.radius;
    if (car) return; // vx and vz already hold the car's real motion, sideways slide included
    this.vx = Math.sin(this.heading) * this.rideV;
    this.vz = Math.cos(this.heading) * this.rideV;
  }

  /** The car's physics state while driving (speeds, slip, skid amounts per axle, gear and rpm), for marks, sound and the camera. */
  get carState(): Readonly<CarState> | null { return this.seatFollow ? null : this.carS; } // a passenger is not driving
  consumeCarScrape(): number { const v = this.carScrape; this.carScrape = 0; return v; }

  /** Motion summary for sound: horizontal and total speed, whether feet are down, swinging, the bike, scooter or onewheel under us (a go-kart hums like the electric scooter), and a counter that ticks each time a web is fired. */
  get motion(): { hs: number; speed: number; grounded: boolean; swinging: boolean; riding: boolean; wheels: RideKind | null; shots: number } {
    return { hs: Math.hypot(this.vx, this.vz), speed: Math.hypot(this.vx, this.vy, this.vz), grounded: this.grounded && !this.swimDepth, swinging: this.swinging, riding: !!this.ride, wheels: this.kartNo !== null ? "scooter" : this.ridingTwoWheeler && !this.ride?.kick ? kindOf(this.rideModel) : null, shots: this.shots };
  }

  /** What other players need to draw us: facing, speeds and the flags the pose depends on. ride: a RideCode (src/net/protocol.ts). */
  get netState(): { kart?: number; yaw: number; speed: number; vy: number; grounded: boolean; slide: boolean; glide: boolean; squirrel: boolean; squirrelBuild?: number; climb?: boolean; ride: RideCode; bikeModel?: number; down: boolean; punch: boolean; web: NetWeb | null; roll?: NetRoll; seatHeight?: number; emote?: Emote; mountedStrike?: MountedStrike; skid?: NetSkid } {
    const r = this.ride, car = this.seatFollow ? null : this.carS;
    return {
      yaw: this.heliYaw ?? this.avatarYaw, speed: this.mode === "walk" ? (r ? this.rideV : Math.hypot(this.vx, this.vz)) : 0, vy: this.vy,
      grounded: this.grounded, slide: this.slideT > 0, glide: this.gliding && !this.swinging, squirrel: !!this.squirrel,
      ...(this.squirrel ? { squirrelBuild: this.squirrelBuild, climb: !!this.trunk } : {}),
      ride: r === null || this.seatFollow ? 0 : r === CONFIG.car ? 3 : isBike(this.rideModel) ? 2 : this.rideModel === "onewheel" ? 4 : 1, // a passenger is drawn by the others on the driver's ride, not on a ride of their own
      ...(this.kartNo !== null ? { kart: this.kartNo } : {}),
      ...(r && r !== CONFIG.car && !this.seatFollow ? { model: isBike(this.rideModel) ? BIKES.indexOf(this.rideModel) : isScooter(this.rideModel) ? SCOOTERS.indexOf(this.rideModel) : 0 } : {}),
      seatHeight: this.furniture?.seat.height, emote: this.emote?.kind, mountedStrike: this.mountedAction?.kind,
      down: this.ko >= 0, punch: this.punchT > 0,
      web: this.webMode ? { mode: this.webMode, hand: this.webHand, tilt: this.webTilt, ax: this.swingHit.x, ay: this.swingHit.y, az: this.swingHit.z,
        ...(this.webMode === 3 && this.zipSec > 0 ? { zip: this.zipFlip ? "flip" as const : "fling" as const } : {}) } : null,
      ...(this.rollT > 0 ? { roll: this.flipKind } : {}),
      ...(car ? { skid: { front: car.skidF >= CONFIG.skid.from, rear: car.skidR >= CONFIG.skid.from } } : {}),
    };
  }

  /** Feet position and heading, for the ride mesh to follow. */
  get pose(): { x: number; y: number; z: number; yaw: number } {
    return { x: this.body.position.x, y: this.ride ? this.rideFeetY() : this.feetY(), z: this.body.position.z, yaw: this.ride ? this.drawnHeading : this.yaw };
  }

  /** Turn into a squirrel of the given build, or back into the student with null. */
  setSquirrel(build: number | null): void {
    if (build === null && !this.squirrel) return; // already a student: leave a ride or flight alone
    this.stand();
    this.squirrel?.dispose();
    this.squirrel = build === null ? null : new SquirrelRig(this.scene, build);
    this.squirrelBuild = build ?? 0;
    this.squirrelStunT = 0;
    this.trunk = null;
    if (this.ride) this.dismount();
    this.endFun();
    this.flying = false;
    this.mode = "walk";
    const r = build === null ? S.radius : Q.radius;
    this.body.ellipsoid.set(r, build === null ? S.height / 2 : Q.radius, r);
    this.body.ellipsoidOffset.y = build === null ? 0 : Q.radius - S.height / 2; // the small collider rides at the feet
    this.avatar.setVisible(build === null);
    if (build !== null) return;
    // stand the student where the squirrel was, now: the character screen is paused and would never place them
    this.vx = this.vy = this.vz = 0;
    this.grounded = true;
    this.updateAvatar(0);
  }

  squirrelBoost = false;
  private updateSquirrel(dt: number): void {
    const i = this.input, p = this.body.position;
    this.squirrelStunT = tick(this.squirrelStunT, dt);
    const stunned = this.squirrelStunT > 0; // flung by a hit: ride it out
    const forward = stunned ? 0 : +i.held("KeyW") - +i.held("KeyS"), dir = moveDir(this.yaw, forward, stunned ? 0 : +i.held("KeyD") - +i.held("KeyA"));
    const jump = i.pressed("Space") && !stunned;
    this.regrabT = tick(this.regrabT, dt);
    if (this.trunk) {
      const t = this.trunk;
      const y = climbHeight(this.feetY(), forward, t.ground, t.perch, dt);
      p.y = y + S.height / 2;
      this.vx = this.vz = this.vy = 0;
      this.grounded = false;
      if (jump || (forward < 0 && y <= t.ground)) {
        if (jump) ({ vx: this.vx, vy: this.vy, vz: this.vz } = leap(this.yaw));
        this.trunk = null;
        this.regrabT = M.jumpBufferSec * 3;
      }
      return;
    }
    ({ vx: this.vx, vz: this.vz } = scurry(this.vx, this.vz, dir, this.grounded, i.held("ShiftLeft"), dt, this.squirrelBoost));
    if (jump && this.grounded) {
      this.vy = jumpSpeed(Q.jumpHeight, S.gravity);
      this.grounded = false;
    }
    if (forward > 0 && this.regrabT === 0 && this.grabTrunk()) return;
    this.move(dt);
  }

  /** Running into a tree trunk, or a wall, starts a climb. */
  private grabTrunk(): boolean {
    const p = this.body.position, feet = this.feetY(), d = { x: Math.sin(this.yaw), y: 0, z: Math.cos(this.yaw) };
    const from = { x: p.x, y: feet + 0.2, z: p.z };
    const tree = this.colliders?.rayHit(from, d, Q.radius + Q.grabReach, Q.radius, 2);
    const wall = tree ? null : this.solids.pick(new Ray(new Vector3(from.x, from.y, from.z), new Vector3(d.x, 0, d.z), Q.radius + Q.grabReach), this.solid);
    if (tree) {
      // cling to the face you ran into: rayHit's own normal points sideways, which is right for web aiming only
      const c = tree.c, out = Math.hypot(p.x - c.x, p.z - c.z) || 1, k = (c.r + Q.radius) / out;
      this.trunk = { x: c.x, z: c.z, ground: feet, perch: feet + (tree.top.y - feet) * Q.perchFrac };
      p.x = c.x + (p.x - c.x) * k; p.z = c.z + (p.z - c.z) * k;
    } else if (wall?.hit && wall.pickedPoint) {
      const top = this.topBelow(wall.pickedPoint.x + d.x * 0.2, wall.pickedPoint.z + d.z * 0.2, feet + 30, 30);
      if (top === null || top - feet < 0.5) return false; // low steps are just run up
      this.trunk = { x: p.x, z: p.z, ground: feet, perch: top + 0.05 };
    } else return false;
    return true;
  }

  private get tuning(): CarTuning { return this.kartNo === null ? CONFIG.carPhysics : CONFIG.kartPhysics; }

  /** The car or go-kart: tire model step, then move with collisions, and a wall takes away only the motion into it. */
  private updateCar(dt: number): void {
    const i = this.input, steerIn = +i.held("KeyD") - +i.held("KeyA"), kart = this.kartNo !== null, T = this.tuning;
    if (!this.carS) this.carS = carAt(this.heading, this.rideV, T);
    const before = this.carS.heading, p = this.body.position;
    const res = kart && this.kartPower <= 0 ? this.holdKart(steerIn, dt)
      : this.air.airborne ? carAir(this.carS, steerIn, dt)
      : carStep(this.carS, { throttle: +i.held("KeyW") * (kart ? this.kartPower : 1), brake: +i.held("KeyS"), steer: steerIn, handbrake: i.held("Space"), grip: kart ? 1 : this.surfaceGrip(p.x, p.z),
        hill: this.hillAt(this.carS.heading, CONFIG.traffic.axle), camber: this.hillAt(this.carS.heading + Math.PI / 2, CONFIG.traffic.axle) }, dt, T);
    const keep = this.fordKeep(dt);
    this.carS = keep < 1 ? { ...res.s, vLong: res.s.vLong * keep, vLat: res.s.vLat * keep } : res.s;
    this.heading = res.s.heading;
    if (this.firstPerson) this.yaw += res.s.heading - before; // seen from the seat the view turns with the car
    this.rideV = res.s.vLong;
    this.steer = res.s.steer / T.maxSteer; // for the wheel and the HUD, -1 to 1 at full lock
    this.lean = 0;
    this.vx = res.vx; this.vz = res.vz;
    const bump = kart && this.kartPower > 0 ? kartContact({ x: p.x, z: p.z, yaw: this.heading, vx: this.vx, vz: this.vz }, this.kartOthers()) : null;
    if (bump) {
      this.setCarVelocity(this.vx + bump.dvx, this.vz + bump.dvz);
      this.carScrape = Math.max(this.carScrape, Math.hypot(bump.dvx, bump.dvz) / CONFIG.kart.contact.maxKick);
    }
    const vx = this.vx, vz = this.vz, speed = Math.hypot(vx, vz);
    if (!kart && speed > CONFIG.avatar.ram.minSpeed && !this.air.airborne) this.onRam(p.x, p.z, Math.atan2(vx, vz), speed); // before moving, so the car does not stop against them
    const x0 = p.x, z0 = p.z;
    if (kart) this.moveKart(dt); else this.moveRide(dt);
    // Only at speed: creeping away from a stop, a prop circle pushing back every frame must not pin the car.
    const gx = (p.x - x0) / dt, gz = (p.z - z0) / dt, lost = Math.hypot(gx - vx, gz - vz);
    if (kart) {
      const g = kartGlance(this.carS, vx, vz, gx, gz);
      if (g.hit > 0) {
        if (this.firstPerson) this.yaw += g.s.heading - this.heading;
        this.carS = g.s;
        this.heading = g.s.heading;
        this.rideV = g.s.vLong;
        this.vx = Math.sin(this.heading) * g.s.vLong + Math.cos(this.heading) * g.s.vLat;
        this.vz = Math.cos(this.heading) * g.s.vLong - Math.sin(this.heading) * g.s.vLat;
        this.carScrape = Math.max(this.carScrape, Math.min(1, g.hit / Math.max(speed, 4)));
      }
      if (bump) this.shiftKart(new Vector3(bump.dx, 0, bump.dz)); // after the wall check, which must not take a shove for a barrier
    } else if (speed > (CONFIG.car.stallMin ?? 0) && lost > Math.max(0.5, speed * 0.1)) {
      this.carS = carAfterHit(this.carS, gx, gz);
      this.carScrape = Math.max(this.carScrape, Math.min(1, lost / Math.max(speed, 4)));
    }
  }

  private setCarVelocity(vx: number, vz: number): void {
    const s = this.carS!, fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    this.carS = { ...s, vLong: vx * fx + vz * fz, vLat: vx * fz - vz * fx };
    this.vx = vx; this.vz = vz; this.rideV = this.carS.vLong;
  }

  /** No power: brake to a stop and stay. Not through carStep, where a held brake key turns into reverse. */
  private holdKart(steerIn: number, dt: number): { s: CarState; vx: number; vz: number } {
    const s = this.carS!, T = CONFIG.kartPhysics, speed = Math.hypot(s.vLong, s.vLat);
    const k = speed > 0 ? Math.max(0, 1 - (T.brakeForce / T.mass) * dt / speed) : 0;
    const next = { ...carAt(s.heading, s.vLong * k, T), vLat: s.vLat * k, steer: steerIn * T.maxSteer };
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    return { s: next, vx: fx * next.vLong + fz * next.vLat, vz: fz * next.vLong - fx * next.vLat };
  }

  /** A kart's floor is flat and it never leaves it, so it only moves across. Nothing of the campus far below applies. */
  private moveKart(dt: number): void {
    const p = this.body.position, from = { x: p.x, y: p.y, z: p.z }, d = new Vector3(this.vx * dt, 0, this.vz * dt);
    if (this.wall.holds(p, d.x, d.z)) d.x = d.z = 0;
    this.collided = false;
    this.shiftKart(d);
    this.wall.check(p, from, d.x, d.z, this.collided, () => this.wallAhead(d));
    this.pushOffProps();
    p.y = from.y;
    this.air = airNew();
    this.grounded = true;
    this.vy = 0;
    this.wallBlocked = false;
  }

  private shiftKart(d: Vector3): void {
    const y = this.body.position.y;
    this.collide(d);
    this.body.position.y = y;
  }

  /** Gravity's pull on the ride along a bearing: none unless its wheels are on the ground (a deck or bridge above a slope is flat). */
  private hillAt(yaw: number, half: number): number {
    const p = this.body.position;
    if (this.kartNo !== null) return 0;
    // A wide vehicle rests on the uphill side of its body, so on a steep bank its middle stands well clear of the ground.
    if (Math.abs(this.feetY() - this.rideHeightAt(p.x, p.z)) > CONFIG.hills.contact + (this.ride?.radius ?? 0)) return 0;
    return hillPull(gradeAlong(this.rideHeightAt, p.x, p.z, yaw, half));
  }

  /** Whether (x, z) is grass or dirt rather than anything laid or built. */
  softAt: (x: number, z: number) => boolean = () => false;
  private soft = 0; // how soft the ground under the ride is, 0 pavement to 1 grass
  private softT = 0;

  private feelGround(dt: number): void {
    const G = CONFIG.softGround, p = this.body.position;
    if (this.air.airborne || (this.softT -= dt) > 0) return;
    this.softT = G.everySec;
    const grass = Math.abs(this.feetY() - this.rideHeightAt(p.x, p.z)) < G.deckM && this.softAt(p.x, p.z);
    this.soft = Math.max(+grass, G.snow * Math.min(1, Math.max(0, this.snowCover())));
  }

  /** Road or grass grip under (x, z), lowered by snow on the ground. */
  private surfaceGrip(x: number, z: number): number {
    const G = CONFIG.carPhysics.surface, base = this.paved(x, z) === -Infinity ? G.grass : G.road;
    return base * (1 - (1 - G.snow) * Math.min(1, Math.max(0, this.snowCover())));
  }

  private updateRide(dt: number): void {
    const i = this.input, r = this.ride;
    if (!r) return;
    if (r === CONFIG.car) return this.updateCar(dt);
    this.coyote = this.grounded ? M.coyoteSec : tick(this.coyote, dt);
    this.buffer = i.held("Space") ? M.jumpBufferSec : tick(this.buffer, dt); // hold Space to keep hopping
    const key = +i.held("KeyD") - +i.held("KeyA");
    this.steer += (key - this.steer) * (1 - Math.exp(-(r.carve ?? CONFIG.rides.steerRate) * dt));
    this.lean = r.seated ? 0 : -this.steer * (r.leanAngle ?? CONFIG.rides.leanAngle) * Math.max(0, Math.min(this.rideV / 3, 1)); // upright when standing still
    const flying = this.air.airborne;
    const turned = rideTurn(this.rideV, r.carve ? this.steer : key, r, dt) * (flying ? r.airTurn ?? 1 : 1);
    this.heading += turned;
    if (this.firstPerson) this.yaw += turned; // seen from the seat the view turns with the ride; in third person only the mouse moves it
    if (!flying) { // in the air the path is set: the bars still turn, and it lands going where it points
      const drive = +i.held("KeyW") - +i.held("KeyS"), top = r.maxSpeed * CONFIG.hills.rideTop;
      this.feelGround(dt);
      const spec = onSoftGround(r, this.soft, CONFIG.softGround.drag, this.rideV);
      if (r.kick) this.crank = kickStep(this.crank, drive > 0 && this.rideV < spec.maxSpeed * 0.97, dt, r.kick.sec); // at top speed it rolls until it needs another push
      const push = r.kick && drive > 0 ? +kickOn(this.crank, r.kick) : drive;
      const pull = climbPull(this.hillAt(this.heading, CONFIG.rideModel.bike.frontZ), drive), hill = pull * drive < 0 ? pull * (r.climb ?? 1) : pull;
      this.rideV = Math.max(-top, Math.min(top, (rideSpeed(this.rideV, push, spec, dt) + hill * dt) * this.fordKeep(dt)));
      this.vx = Math.sin(this.heading) * this.rideV;
      this.vz = Math.cos(this.heading) * this.rideV;
    }
    if (r.hopHeight > 0 && canJump(this.buffer, this.coyote)) {
      this.air = airHop(this.air, jumpSpeed(r.hopHeight, CONFIG.airtime.gravity));
      this.buffer = 0;
      this.coyote = 0;
      this.grounded = false;
    }
    this.moveRide(dt);
    // Hitting something head on stops the ride.
    const wanted = Math.abs(this.rideV * dt);
    // Only at speed: creeping away from a stop, a prop circle pushing back every frame must not zero the speed and pin the car.
    if (wanted > 0 && Math.abs(this.rideV) > (r.stallMin ?? 0) && Math.hypot(this.body.position.x - this.lastX, this.body.position.z - this.lastZ) < wanted * 0.3) this.rideV = 0;
    this.lastX = this.body.position.x;
    this.lastZ = this.body.position.z;
  }

  colliders: Colliders | null = null;
  private solid = (m: { checkCollisions: boolean }): boolean => m.checkCollisions && m !== this.body;

  /** Upward surface normal under the feet, or straight up when nothing solid is below. */
  private groundNormal(): SlopeNormal {
    const p = this.body.position, hit = this.solids.pick(new Ray(new Vector3(p.x, this.feetY() + 0.4, p.z), new Vector3(0, -1, 0), 1.2), this.solid);
    const n = hit?.hit ? hitNormal(hit) : null;
    return n && n.y > 0.3 ? { x: n.x, y: n.y, z: n.z } : { x: 0, y: 1, z: 0 };
  }

  /** The color of the porch, deck, roof or field under the feet, or null on the ground itself. A surface with no colors of its own is a plain grey. */
  builtUnder(): readonly [number, number, number] | null {
    const p = this.body.position, hit = this.solids.pick(new Ray(new Vector3(p.x, this.feetY() + 0.4, p.z), new Vector3(0, -1, 0), 1.2), this.solid), mesh = hit?.pickedMesh;
    if (!hit?.hit || !mesh || mesh.name.endsWith("terrain")) return null;
    const colors = mesh.getVertexBuffer(VertexBuffer.ColorKind)?.getData(), at = (mesh.getIndices()?.[hit.faceId * 3] ?? 0) * 4; // raw: Babylon would unpack the whole mesh to read one
    if (!(Array.isArray(colors) || colors instanceof Float32Array || colors instanceof Uint8Array)) return [0.6, 0.6, 0.6];
    const k = colors instanceof Uint8Array ? 1 / 255 : 1;
    return [colors[at]! * k, colors[at + 1]! * k, colors[at + 2]! * k];
  }

  /** True when the ground under the feet is flat enough to roll on. */
  private flatBelow(): boolean {
    const p = this.body.position, hit = this.solids.pick(new Ray(new Vector3(p.x, this.feetY() + 0.4, p.z), new Vector3(0, -1, 0), 1.2), this.solid);
    return !hit?.hit || (hitNormal(hit)?.y ?? 1) >= 0.9; // no mesh under us means a prop or flat ground
  }

  /** Where to draw the feet: on the pavement when standing on it, since only the ground below it collides. */
  private shownFeetY(): number {
    if (this.ride) return this.rideFeetY();
    const feet = this.feetY(), p = this.body.position, nominal = this.paved(p.x, p.z);
    if (!this.grounded || nominal === -Infinity) return feet;
    // ribbons run straight between their points and can ride above the nominal height, so measure the drawn one
    const hit = this.pavement.pick(new Ray(new Vector3(p.x, feet + S.stepHeight, p.z), Vector3.Down(), S.stepHeight * 2));
    const top = hit?.pickedPoint?.y ?? nominal;
    return top > feet && top - feet < S.stepHeight ? top : feet; // a bigger gap means we are under it, as on a bridge
  }

  /** How deep the ride stands in the lake, 0 to 1. */
  private get ford(): number {
    const p = this.body.position;
    return this.air.airborne || this.kartNo !== null ? 0 : fordAt(p.x, this.feetY(), p.z);
  }

  /** Share of a ride's speed the water leaves it this step. */
  private fordKeep(dt: number): number { return Math.exp(-CONFIG.centennialPark.lake.ford.drag * this.ford * dt); }

  private feetY(): number {
    return this.body.position.y - S.height / 2;
  }

  /** The bottom of the wheels, for drawing and for other players. */
  private rideFeetY(): number {
    const p = this.body.position;
    if (this.air.airborne || this.kartNo !== null) return this.feetY();
    return wheelY(this.rideHeightAt, p.x, p.z, this.feetY(), this.body.ellipsoid.x, this.body.ellipsoid.y) - this.ford * CONFIG.centennialPark.lake.ford.sink[this.ride === CONFIG.car ? "car" : "bike"];
  }

  /** Height of the first collidable surface straight below (x, fromY, z), or null. */
  private topBelow(x: number, z: number, fromY: number, len: number): number | null {
    const hit = this.solids.pick(new Ray(new Vector3(x, fromY, z), new Vector3(0, -1, 0), len), this.solid);
    return hit?.hit && hit.pickedPoint ? hit.pickedPoint.y : null;
  }

  /** Probe for a bench, low wall or ledge ahead and vault, auto-mantle, or hang-grab based on height, thickness and motion. */
  private tryLedge(movingIn: boolean, speed: number): void {
    const p = this.body.position, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), feet = this.feetY();
    const reach = S.radius + M.wallProbe;
    // Check thin-instanced street props (benches, bollards, racks) first, then mesh walls at waist and chest height.
    const prop = this.colliders?.rayHit(new Vector3(p.x, feet + 0.45, p.z), new Vector3(fx, 0, fz), reach, 0, M.mantleMin);
    if (prop && !prop.c.tree && prop.nx * fx + prop.nz * fz <= -0.35) {
      const top = prop.c.y0 + prop.c.h;
      const roof = this.solids.pick(new Ray(new Vector3(prop.c.x, top + 0.05, prop.c.z), new Vector3(0, 1, 0), S.height), this.solid);
      const thickness = prop.c.r * 2;
      const act = classifyLedge({ feetY: feet, topY: top, headRoomOk: !roof?.hit, thickness, movingIn, speed, grounded: this.grounded });
      if (act === "vault" || act === "mantle") {
        const farX = prop.c.x + fx * (prop.c.r + S.radius + 0.15), farZ = prop.c.z + fz * (prop.c.r + S.radius + 0.15);
        const farY = this.topBelow(farX, farZ, top + 0.3, 4) ?? feet;
        if (!this.spotClear(prop.c.x, prop.c.z, farX, farY, farZ)) return;
        return this.beginVault(farX, farY, farZ, top, speed, act === "vault" ? M.vaultSec : M.mantleSec);
      }
    }
    // Skip expensive mesh raycasts while running across open ground; still probe when airborne or when a wall impeded motion.
    if (this.grounded && !this.wallBlocked) return;
    const meshReach = this.grounded ? S.radius + 0.22 : reach;
    const low = this.solids.pick(new Ray(new Vector3(p.x, feet + 0.48, p.z), new Vector3(fx, 0, fz), meshReach), this.solid);
    const high = low?.hit ? low : this.solids.pick(new Ray(new Vector3(p.x, feet + 1.0, p.z), new Vector3(fx, 0, fz), meshReach), this.solid);
    const n = high?.hit ? hitNormal(high) : null;
    if (!high?.pickedPoint || !n || Math.abs(n.y) > 0.3) return;
    const len = Math.hypot(n.x, n.z) || 1, nx = n.x / len, nz = n.z / len;
    if (nx * fx + nz * fz > -0.35) return;
    const px = high.pickedPoint.x, pz = high.pickedPoint.z;
    // Stairs have an intermediate step between our feet and the riser we touched; never mantle or vault up a staircase.
    const stepMid = this.grounded ? this.topBelow((p.x + px) / 2, (p.z + pz) / 2, feet + S.stepHeight + 0.1, S.stepHeight + 0.2) : null;
    if (stepMid !== null && stepMid > feet + 0.08) return;
    const top = this.topBelow(px - nx * M.ledgeInset, pz - nz * M.ledgeInset, feet + M.ledgeReach + 0.6, M.ledgeReach + 0.6);
    if (top === null) return;
    const roof = this.solids.pick(new Ray(new Vector3(px - nx * M.ledgeInset, top + 0.05, pz - nz * M.ledgeInset), new Vector3(0, 1, 0), S.height), this.solid);
    let thickness = Infinity, farX = px - nx * (M.ledgeInset + S.radius + 0.05), farZ = pz - nz * (M.ledgeInset + S.radius + 0.05), farY = top;
    if (top - feet <= M.vaultMax) {
      const span = M.vaultMaxThickness + 0.2;
      const back = this.solids.pick(new Ray(new Vector3(px - nx * span, Math.max(feet + 0.4, top - 0.15), pz - nz * span), new Vector3(nx, 0, nz), span), this.solid);
      if (back?.hit && back.distance > 0.05) {
        const t = span - back.distance;
        const fxOut = px - nx * (t + S.radius + 0.2), fzOut = pz - nz * (t + S.radius + 0.2);
        const dropY = this.topBelow(fxOut, fzOut, top + 0.3, 4);
        if (dropY !== null && dropY < top - 0.2) { thickness = t; farX = fxOut; farZ = fzOut; farY = dropY; }
      }
    }
    const act = classifyLedge({ feetY: feet, topY: top, headRoomOk: !roof?.hit, thickness, movingIn, speed, grounded: this.grounded });
    if (act === "none") return;
    if (act === "vault") {
      if (!this.spotClear(px - nx * M.ledgeInset, pz - nz * M.ledgeInset, farX, farY, farZ)) return;
      return this.beginVault(farX, farY, farZ, top, speed, M.vaultSec);
    }
    const over = M.ledgeInset + S.radius + 0.05;
    const climbX = px - nx * over, climbZ = pz - nz * over;
    if (act === "mantle" && !this.spotClear(px - nx * 0.1, pz - nz * 0.1, climbX, top, climbZ)) return;
    this.ledge = { top, nx, nz, px, pz };
    this.endFun();
    this.vx = this.vy = this.vz = 0;
    this.slideT = 0;
    this.yaw = Math.atan2(-nx, -nz);
    if (act === "mantle") return this.startClimb(M.mantleSec);
    this.mode = "hang";
    this.body.position.set(px + nx * (S.radius + 0.05), hangFeetY(top) + S.height / 2, pz + nz * (S.radius + 0.05));
  }

  /** True when the vault/mantle landing spot has room for the player capsule and is free of trees, props and blocking walls. */
  private spotClear(fromX: number, fromZ: number, toX: number, toY: number, toZ: number): boolean {
    const dx = toX - fromX, dz = toZ - fromZ, dist = Math.hypot(dx, dz);
    if (dist > 1e-4) {
      const hit = this.solids.pick(new Ray(new Vector3(fromX, toY + S.height * 0.5, fromZ), new Vector3(dx / dist, 0, dz / dist), dist + S.radius), this.solid);
      if (hit?.hit) return false;
    }
    const head = this.solids.pick(new Ray(new Vector3(toX, toY + 0.1, toZ), new Vector3(0, 1, 0), S.height - 0.1), this.solid);
    if (head?.hit) return false;
    if (this.colliders) {
      const r = this.colliders.resolve(toX, toZ, S.radius, toY, false);
      if (Math.hypot(r.x - toX, r.z - toZ) > 0.15) return false;
    }
    return true;
  }

  private beginVault(farX: number, farY: number, farZ: number, top: number, speed: number, dur: number): void {
    const p = this.body.position;
    this.endFun();
    this.slideT = 0;
    this.vy = 0;
    this.climbDur = dur;
    this.vaultPeak = top + S.height / 2 + M.vaultClear;
    const keep = Math.max(speed, S.run);
    this.vaultKeep = { vx: Math.sin(this.yaw) * keep, vz: Math.cos(this.yaw) * keep };
    this.climbFrom = [p.x, p.y, p.z];
    this.climbTo = [farX, farY + S.height / 2 + 0.02, farZ];
    this.climbT = 0;
    this.mode = "climb";
  }

  private updateHang(dt: number): void {
    const i = this.input;
    const L = this.ledge;
    if (i.pressed("Space") || i.held("KeyW")) return this.startClimb();
    if (i.held("KeyS") || this.funKey("ledgeGrab", false)) {
      this.mode = "walk";
      this.regrab = M.regrabSec;
      return;
    }
    const side = +i.held("KeyD") - +i.held("KeyA");
    if (side === 0) return;
    const r = wallRight(L.nx, L.nz);
    const step = side * M.shimmySpeed * dt;
    const px = L.px + r.x * step, pz = L.pz + r.z * step;
    const top = this.topBelow(px - L.nx * M.ledgeInset, pz - L.nz * M.ledgeInset, L.top + 0.3, 0.6);
    if (top === null || Math.abs(top - L.top) > 0.15) return; // edge ran out or changed height
    this.ledge = { ...L, px, pz, top };
    this.body.position.set(px + L.nx * (S.radius + 0.05), hangFeetY(top) + S.height / 2, pz + L.nz * (S.radius + 0.05));
  }

  private startClimb(dur: number = M.climbSec): void {
    const L = this.ledge, p = this.body.position;
    const over = M.ledgeInset + S.radius + 0.05;
    const toX = L.px - L.nx * over, toZ = L.pz - L.nz * over;
    if (!this.spotClear(L.px - L.nx * 0.1, L.pz - L.nz * 0.1, toX, L.top, toZ)) {
      this.mode = "walk";
      this.regrab = M.regrabSec;
      return;
    }
    this.vaultKeep = null;
    this.climbDur = dur;
    this.climbFrom = [p.x, p.y, p.z];
    this.climbTo = [toX, L.top + S.height / 2 + 0.02, toZ];
    this.climbT = 0;
    this.mode = "climb";
  }

  private updateClimb(dt: number): void {
    this.climbT += dt / this.climbDur;
    const [x, y, z] = this.vaultKeep
      ? vaultPos(this.climbFrom, this.climbTo, this.vaultPeak, this.climbT)
      : climbPos(this.climbFrom, this.climbTo, this.climbT);
    this.body.position.set(x, y, z);
    if (this.climbT >= 1) {
      this.mode = "walk";
      this.grounded = true;
      this.regrab = M.regrabSec;
      if (this.vaultKeep) { this.vx = this.vaultKeep.vx; this.vz = this.vaultKeep.vz; this.vaultKeep = null; }
    }
  }

  /**
   * For systems that borrow this camera to chase something else (drone, helicopter): ease the speed view for the chased thing at (x, y, z),
   * set the camera's field of view, and return the distance multiplier the chase camera should use (the dolly half of the zoom).
   */
  chaseView(x: number, y: number, z: number, dt: number): number {
    const base = this.fovDeg, extra = this.chaseFov.step(x, y, z, dt, this.speedFovOn ? 1 : 0);
    const fov = widenedFov(base, extra, C.speedFov);
    this.camera.fov = fov * DEG;
    return dollyScale(base, fov, C.speedFov.dolly);
  }

  /** Forget the chased thing's last spot (call when a chase camera starts or ends). */
  resetChaseView(): void { this.chaseFov.reset(true); }

  /** Meters from a point along a unit direction to the first solid thing or tree, up to max. side: how wide of its trunk a tree still counts. */
  openDistance(from: Vector3, dir: Vector3, max: number, side = 0): number {
    const wall = this.solids.pick(new Ray(from, dir, max), this.solid), tree = this.colliders?.rayHit(from, dir, max, side, 2);
    return Math.min(max, wall?.hit ? wall.distance : max, tree?.t ?? max);
  }

  /** Pin the camera to a fixed view (screenshot harness). Pass null to hand control back to the player. */
  setFixedView(view: { pos: [number, number, number]; target: [number, number, number] } | null): void {
    this.fixedView = view && { pos: new Vector3(...view.pos), target: new Vector3(...view.target) };
  }

  private placeCamera(): void {
    if (this.fixedView) {
      this.camera.position.copyFrom(this.fixedView.pos);
      this.camera.upVector.set(0, 1, 0);
      this.camera.setTarget(this.fixedView.target);
      this.avatar.setVisible(true);
      this.avatar.setHeadless(false);
      this.poseHeld();
      return;
    }
    const seat = this.furniture?.seat;
    const kart = this.kartNo === null ? null : CONFIG.kart;
    const eye = kart ? kart.camHeight + (kart.eye - kart.camHeight) * this.blend : seat ? seat.height + CONFIG.furniture.seatedEyeLift : this.squirrel ? Q.eyeHeight + Q.camLift : S.eyeHeight - this.swimDepth * (S.eyeHeight - CONFIG.swim.eye);
    const head = this.body.position.add(new Vector3(0, eye - S.height / 2, 0));
    if (kart) { // first person: at the driver's eyes, behind the point the physics drives
      const back = CONFIG.kartModel.rider.back * this.blend, h = this.drawnHeading;
      head.x -= Math.sin(h) * back;
      head.z -= Math.cos(h) * back;
    }
    const cp = Math.cos(this.pitch);
    const look = new Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    const speed = Math.hypot(this.vx, this.vy, this.vz);
    const baseFov = blendedFov(this.fovDeg, this.fovDeg + C.fovFirstDeg - C.fovThirdDeg, this.blend);
    const fov = widenedFov(baseFov, this.speedExtra, C.speedFov); // speed widens the view and the camera eases in to match (dolly zoom)
    const pull = swingPullBack(this.swinging, speed);
    let dist = blendedDistance(((this.squirrel ? C.distance.squirrel : kart ? kart.camDistance : this.ride ? this.ride.camDistance ?? C.distance.scooter : this.indoors ? C.distance.indoor : C.distance.student) + pull) * this.camZoom * this.dolly * (1 - this.spy) * dollyScale(baseFov, fov, C.speedFov.dolly), this.blend);
    // The camera orbits a point that trails the head (so motion shows on screen) and sits off the right shoulder (so the player
    // stands left of the crosshair). Neither in first person or zoomed in, where the aim has to be exact.
    const walls = (m: AbstractMesh) => m.checkCollisions && m !== this.body && !m.name.includes("roof")
      && !(m.metadata as { cameraPassThrough?: boolean } | null)?.cameraPassThrough;
    const exact = 1 - Math.max(this.blend, this.spy);
    const f = this.camRig.follow(head, this.camDt, exact);
    const dip = this.reduceMotion ? 0 : landDip(this.simT - this.landAt, this.landSpeed) * exact;
    const SC = C.swingCam;
    const airSwing = (this.swinging || this.swingFly || this.diving) && !this.reduceMotion && speed > 1;
    const leadAmt = airSwing ? Math.min(SC.lookAheadM, (speed / SC.swingFullSpeed) * SC.lookAheadM) * exact : 0;
    const lx = airSwing ? (this.vx / speed) * leadAmt : 0, ly = (airSwing ? (this.vy / speed) * leadAmt * 0.5 : 0) + (this.diving && !this.reduceMotion ? SC.diveLiftM * exact : 0), lz = airSwing ? (this.vz / speed) * leadAmt : 0;
    if (this.camDt > 0) {
      this.lookAhead.x = ease(this.lookAhead.x, lx, SC.lookAheadRate, this.camDt);
      this.lookAhead.y = ease(this.lookAhead.y, ly, SC.lookAheadRate, this.camDt);
      this.lookAhead.z = ease(this.lookAhead.z, lz, SC.lookAheadRate, this.camDt);
      this.camRoll = ease(this.camRoll, swingCamRollRad(this.swinging, this.webTilt, speed, this.reduceMotion) * exact, SC.rollRate, this.camDt);
    } else {
      this.lookAhead.x = lx; this.lookAhead.y = ly; this.lookAhead.z = lz;
      this.camRoll = swingCamRollRad(this.swinging, this.webTilt, speed, this.reduceMotion) * exact;
    }
    const right = new Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    let side = this.camRig.shoulder(this.ride?.seated ? 0 : shoulderAt(dist, this.spy > 0.5, this.camera.getEngine().getAspectRatio(this.camera)) * exact * this.shoulderSign, this.camDt);
    const pivot = new Vector3(f.x + this.lookAhead.x, f.y - dip + this.lookAhead.y, f.z + this.lookAhead.z);
    const tipsy = this.reduceMotion ? 0 : this.tipsy;
    pivot.y += tipsy * TIPSY.bob * Math.sin(this.time * TIPSY.rate * 1.4);
    if (this.fall.roll) { // in first person the eyes go down with the head
      const over = this.fall.body, reach = eye * this.blend;
      pivot.addInPlace(right.scale(-Math.sin(over) * reach));
      pivot.y -= (1 - Math.cos(over)) * reach;
    }
    if (this.carS && !this.reduceMotion) {
      const cs = Math.hypot(this.carS.vLong, this.carS.vLat), CP = CONFIG.carPhysics;
      if (cs > CP.chaseShakeFrom) {
        const amp = Math.min(CP.chaseShakeAmp, (cs - CP.chaseShakeFrom) * CP.chaseShakePerSpeed) * exact;
        pivot.x += Math.sin(this.simT * 47) * amp;
        pivot.y += Math.cos(this.simT * 63) * amp * 0.7;
      }
    }
    const absSide = Math.abs(side), sideSign = Math.sign(side), m = this.camWallMemo;
    const stale = !m || m.sideSign !== sideSign || m.indoors !== this.indoors
      || Math.hypot(pivot.x - m.x, pivot.y - m.y, pivot.z - m.z) > 0.12
      || Math.abs(this.yaw - m.yaw) > 0.02 || Math.abs(this.pitch - m.pitch) > 0.02
      || absSide > m.wantSide + 0.05 || dist > m.wantDist + 0.1;
    let sideDist = m?.sideDist ?? Infinity, backDist = m?.backDist ?? Infinity;
    if (stale) {
      if (absSide > 0.01) { // horizontal shoulder ray never needs ground terrain chunks
        const sideWalls = (mesh: AbstractMesh) => walls(mesh) && !mesh.name.startsWith("chunk_terrain");
        const hit = this.solids.pick(new Ray(pivot, right.scale(sideSign), absSide + 0.25), sideWalls);
        sideDist = hit?.hit && Number.isFinite(hit.distance) ? hit.distance : Infinity;
      } else sideDist = Infinity;
      if (dist > 0) {
        const hit = this.solids.pick(new Ray(pivot, look.scale(-1), dist + 0.3), walls);
        backDist = hit?.hit && Number.isFinite(hit.distance) ? hit.distance : Infinity;
      } else backDist = Infinity;
      this.camWallMemo = { x: pivot.x, y: pivot.y, z: pivot.z, yaw: this.yaw, pitch: this.pitch, sideSign, indoors: this.indoors, wantSide: absSide, wantDist: dist, sideDist, backDist };
    }
    if (absSide > 0.01) { // a wall beside the player pulls the shoulder in, so the camera never starts inside it
      if (Number.isFinite(sideDist)) side = sideSign * Math.min(absSide, Math.max(0, sideDist - 0.25));
      pivot.addInPlace(right.scale(side));
    }
    // Pull the camera in front of any wall between the pivot and where it wants to be, straight in, easing back out.
    if (dist > 0 && Number.isFinite(backDist)) {
      dist = Math.min(dist, Math.max(backDist - 0.3, 0.3));
    }
    dist = this.camRig.distance(dist, this.camDt);
    this.camera.position.copyFrom(pivot.subtract(look.scale(dist)));
    this.camera.fov = this.spyFov(fov * DEG);
    // Hide the avatar once the camera is inside it, so it never fills the screen.
    const inside = dist <= S.radius + 0.3, holding = inside && (!!this.ballAct || this.heldUp); // with a ball, food or a drink our own arms stay in view, the body a little behind the eye
    this.avatar.setVisible(!this.squirrel && (!this.ride?.seated || (!!this.carRider && !this.seatFollow)) && (!inside || holding));
    this.avatar.setHeadless(holding);
    if (holding) {
      const back = CONFIG.basketball.pose.bodyBack, p = this.body.position;
      this.avatar.root.position.x = p.x - Math.sin(this.avatarYaw) * back;
      this.avatar.root.position.z = p.z - Math.cos(this.avatarYaw) * back;
    }
    this.squirrel?.setVisible(dist > Q.radius + 0.3);
    const roll = this.camRoll - this.fall.roll + tipsy * TIPSY.roll * (Math.sin(this.time * TIPSY.rate) + 0.5 * Math.sin(this.time * TIPSY.rate * 2.3));
    if (Math.abs(roll) > 1e-4) {
      this.camera.upVector.set(right.x * Math.sin(roll), Math.cos(roll), right.z * Math.sin(roll));
    } else {
      this.camera.upVector.set(0, 1, 0);
    }
    this.camera.setTarget(this.camera.position.add(look)); // aim along the look vector, valid even at distance 0
    if (!this.reduceMotion && this.meteorRumble) {
      this.camera.rotation.x += this.meteorRumble;
      this.camera.rotation.z += this.meteorRumble * CONFIG.meteor.shakeRoll;
    }
    if (this.shot) {
      this.shot(this.camera);
      if (Vector3.Distance(this.camera.position, head) > S.radius + 0.3) { this.avatar.setVisible(true); this.avatar.setHeadless(false); }
    }
    this.poseHeld(holding && this.firstPerson);
  }

  /** Moves the food or drink in hand and the arms that hold it. Last of all, since it goes by where the body and, in first person, the camera ended up. */
  private poseHeld(first = false): void {
    this.held?.place(this.heldUp ? this.avatar : null, this.avatarYaw, !!this.furniture, first ? { eye: this.camera.position, yaw: this.yaw, pitch: this.pitch } : null);
  }
}

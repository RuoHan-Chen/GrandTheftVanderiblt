import type { CrowdLook } from "./broadwayLook";
import { Color3, MaterialPluginBase, Matrix, Mesh, Quaternion, Scene, StandardMaterial, TransformNode, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
const A = CONFIG.avatar;
import { blendPose, JOINT_REST, type AvatarPose } from "./avatarAnim";
import { isHyper } from "../world/hyperMaterial";
import { roundedBoxData } from "./roundedBox";
import { smoothNormals } from "./smoothNormals";
import { defaultLook, heightScale, normalizeLook, SKIN_TONES, TOPS, type Look } from "./character";
import { lookPieces, pieceGeo, PLAYER_NECK, PLAYER_PALM, scaleGeo, slotColor, type Bone, type Geo } from "./bodyShapes";
import { disguiseParts, disguiseScale, type Disguise } from "./disguise";
import { MR_C_COLORS } from "./mrCShape";
import { skinBody, type SkinGroup, type SkinRamp } from "./avatarSkin";
import { FINGER_JOINTS, FINGERS, PALM, type Finger } from "./hand";
import { Cape } from "./cape";
import { faceRig, MOUTH_COLOR, MOUTH_GEO, TONGUE_COLOR, TONGUE_GEO, TONGUE_GROOVE_GEO, TONGUE_OUT_COLOR, TONGUE_OUT_GEO, type FaceRig } from "./avatarFace";
import { FACE_REST, FaceState, type FacePose } from "./facePose";
import { realPeople } from "./realBody";
import { realJoints, realRig, type RealJoints } from "./realAvatar";
import { personTextures } from "../world/personLook";

type RGB = readonly [number, number, number];
const PACK: RGB = [0.72, 0.22, 0.15], GLIDER_A: RGB = [0.15, 0.6, 0.65], GLIDER_B: RGB = [0.95, 0.85, 0.3];

// Rig proportions in meters at scale 1, total height about 1.76. Pivots sit at the hip and shoulders. CONFIG.riderBody mirrors these.
const LIPS = new Vector3(0, 0.128, 0.102); // on the head, of the bodies that have no moving face
const HIP_Y = 0.85, SHOULDER_Y = 0.5, SHOULDER_X = 0.2, HIP_X = 0.1, NECK_Y = 0.58;
const THIGH = 0.43, SHIN = 0.34, UPPER_ARM = 0.3; // knee sits THIGH below the hip, ankle SHIN below the knee, elbow UPPER_ARM below the shoulder
const HAND = 0.36; // fingers below the elbow; the palm centers about riderBody.forearm down
const CHEST_Y = 0.25, NECK_JOINT_Y = 0.54, CLAVICLE_X = 0.05, WRIST = 0.255, TOE_Y = -0.06, TOE_Z = 0.11;
const clamp = (v: number, [lo, hi]: readonly [number, number]): number => Math.min(hi, Math.max(lo, v));
const REST: AvatarPose = { legL: 0, legR: 0, armL: 0, armR: 0, armOut: 0, outR: 0, lean: 0, drop: 0, shiftZ: 0, kneeL: 0, kneeR: 0, elbowL: 0, elbowR: 0, twist: 0, roll: 0, hipX: 0, tilt: 0, tumble: 0, spin: 0, pitch: 0, legIn: 0, flat: 0, footL: 0, footR: 0, sway: 0, stance: 0, look: 0, nod: 0, bank: 0, ...JOINT_REST };
/** Mesh from body geometry (no colors yet), flat shaded (the Hyper style rounds it off): each triangle has its own corners and normal, so every face takes one shade. */
export function geoMesh(scene: Scene, name: string, g: Geo): Mesh {
  const m = new Mesh(name, scene), vd = new VertexData(), normals: number[] = [];
  const positions = g.indices.flatMap((i) => g.positions.slice(i * 3, i * 3 + 3)), indices = g.indices.map((_, i) => i);
  VertexData.ComputeNormals(positions, indices, normals);
  vd.positions = positions; vd.indices = indices; vd.normals = isHyper(scene) ? smoothNormals(positions, normals, CONFIG.hyper.bodySmoothCos) : normals;
  vd.applyToMesh(m);
  return m;
}

/** Pure: shade for a surface facing nz along the body's own forward axis (-1 back, 0 side, 1 front). */
export const partShade = (nz: number, lo = CONFIG.foliage.charShadeLow, hi = CONFIG.foliage.charShadeHigh) => lo + (hi - lo) * Math.min(1, Math.max(0, (nz + 1) / 2));

/** Paint a part one color and place it, ready to be merged. With shade, bakes a light from the front and a little from one side, then points
 * every normal up so the scene lights all parts alike: shading depends only on facing, so no seam shows where two parts meet.
 * The Hyper style lights bodies for real, so there it keeps the normals and bakes nothing. */
export function paint(m: Mesh, c: RGB, x = 0, y = 0, z = 0, shade = false): Mesh {
  const col: number[] = [], normals = shade && !isHyper(m.getScene()) ? m.getVerticesData(VertexBuffer.NormalKind)! : null;
  for (let i = 0, n = m.getTotalVertices(); i < n; i++) {
    let k = 1;
    if (normals) {
      const flat = Math.hypot(normals[i * 3]!, normals[i * 3 + 2]!);
      if (flat > 0.3) k = partShade(normals[i * 3 + 2]! / flat) + CONFIG.foliage.charShadeSide * (normals[i * 3]! / flat); // ignore the up or down tilt, which differs from part to part
      else k = partShade(0);
    }
    col.push(c[0] * k, c[1] * k, c[2] * k, 1);
  }
  m.setVerticesData(VertexBuffer.ColorKind, col);
  if (normals) m.setVerticesData(VertexBuffer.NormalKind, Array.from({ length: normals.length }, (_, i) => (i % 3 === 1 ? 1 : 0)));
  m.position.set(x, y, z);
  return m;
}

export function merge(parts: Mesh[], name: string, mat: StandardMaterial): Mesh {
  const m = Mesh.MergeMeshes(parts, true, true, undefined, false, false) as Mesh;
  m.name = name;
  m.material = mat;
  m.isPickable = false;
  m.checkCollisions = false;
  return m;
}

export function vertexColorMaterial(scene: Scene, name: string): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.specularColor = Color3.Black(); // diffuse stays white so vertex colors show as is
  return mat;
}

/** paint(shade) bakes front and side shading into the colors and points every normal up, so the scene lights all parts alike.
 * Bones and instances turn that normal with the limb (a raised arm went black), so it is pointed up again after them. */
class UpLitPlugin extends MaterialPluginBase {
  constructor(mat: StandardMaterial) { super(mat, "UpLit", 200); this._enable(true); }
  getClassName(): string { return "UpLitPlugin"; }
  getCustomCode(shaderType: string): { [point: string]: string } | null {
    return shaderType === "vertex" ? { CUSTOM_VERTEX_MAIN_END: "#ifdef NORMAL\nvNormalW = vec3(0.0, 1.0, 0.0);\n#endif" } : null;
  }
}

/** The material for people, whose parts are all painted with shade. */
export function personMaterial(scene: Scene, name: string): StandardMaterial {
  const mat = vertexColorMaterial(scene, name);
  if (!isHyper(scene)) new UpLitPlugin(mat);
  return mat;
}

let faces = 0; // each face gets its own blink timing

/** Procedural low-poly student: one skinned mesh over jointed TransformNodes (torso, head, and per side an upper arm, forearm,
 * thigh, shin, foot), plus the glider. Pieces come from bodyShapes.lookPieces, so the crowd draws the same body. */
export class Avatar {
  readonly skinTone: RGB;
  readonly root: TransformNode; // at the feet, rotation.y is the facing
  meshes: readonly Mesh[] = []; // a new array when a mesh joins, so the shadows notice
  private cape: Cape | null = null;
  /** Joint nodes per bone: one for torso and head, left then right for limbs and feet. */
  readonly bones: Readonly<Record<Bone, readonly TransformNode[]>>;
  private body: TransformNode;
  private torso: TransformNode;
  private head: TransformNode;
  private arms: [TransformNode, TransformNode];
  private elbows: [TransformNode, TransformNode];
  private legs: [TransformNode, TransformNode];
  private knees: [TransformNode, TransformNode];
  private feet: [TransformNode, TransformNode];
  private chest: TransformNode;
  private neck: TransformNode;
  private cup?: TransformNode;
  private readonly stowed: TransformNode[] = []; // what a race helmet and a bucket seat leave no room for: hair, hat, headphones and bag
  private clavicles: [TransformNode, TransformNode];
  private wrists: [TransformNode, TransformNode];
  /** Only a skinned body has these (the crowd's posing rig has no fingers or toes). */
  private fingers: Record<Finger, readonly [TransformNode, TransformNode]>[] = [];
  private toes: TransformNode[] = [];
  /** The realistic body of the Hyper style, in place of the pieces above. */
  private real: RealJoints | null = null;
  /** Talk and express through this; the body pose (emotes) sets the face underneath. */
  readonly face = new FaceState(++faces);
  private faceRig: FaceRig | null = null;
  private faceMoved = false;
  private tongue?: Mesh; // built the first time it is stuck out
  /** Set while a scene performance (actorCue.ts) has this character: lays its pose over the owner's, who should not walk them off. */
  acting: ((pose: AvatarPose) => AvatarPose) | null = null;
  private shown: AvatarPose = REST;
  private headless = false;
  private headSize = Vector3.One();
  private readonly glider: TransformNode;
  private readonly hands: TransformNode[] = []; // left then right, at the fingertips
  private readonly height: number;

  readonly player: boolean;

  /** withMeshes false builds only the jointed rig, for posing; "crowd" adds the joints the Hyper style's crowd bodies have. disguise replaces the meshes with a special NPC look. */
  constructor(scene: Scene, look: CrowdLook = defaultLook(), withMeshes: boolean | "player" | "crowd" = true, disguise: Disguise = null) {
    this.player = withMeshes === "player" && !disguise;
    look = { ...look, ...normalizeLook(look) }; // the character screen passes merged looks that were never normalized
    const node = (name: string, parent: TransformNode, x = 0, y = 0): TransformNode => {
      const n = new TransformNode(name, scene);
      n.parent = parent;
      n.position.set(x, y, 0);
      return n;
    };
    this.root = new TransformNode("avatar", scene);
    this.height = disguise ? disguiseScale(disguise) : heightScale(look);
    this.skinTone = SKIN_TONES[look.skin]!;
    this.root.scaling.setAll(this.height);
    this.body = node("avatarBody", this.root, 0, HIP_Y);
    this.torso = node("avatarTorso", this.body);
    this.chest = node("avatarChest", this.torso, 0, CHEST_Y);
    this.neck = node("avatarNeck", this.chest, 0, NECK_JOINT_Y - CHEST_Y);
    this.head = node("avatarHead", this.neck, 0, NECK_Y - NECK_JOINT_Y);
    const arm = (side: -1 | 1): [TransformNode, TransformNode, TransformNode, TransformNode] => {
      const cl = node("avatarClavicle", this.chest, side * CLAVICLE_X, SHOULDER_Y - CHEST_Y);
      const sh = node("avatarArm", cl, side * (SHOULDER_X - CLAVICLE_X), 0), el = node("avatarElbow", sh, 0, -UPPER_ARM), wr = node("avatarWrist", el, 0, -WRIST);
      this.hands.push(node("avatarHand", wr, 0, WRIST - HAND));
      return [cl, sh, el, wr];
    };
    const leg = (side: -1 | 1): [TransformNode, TransformNode, TransformNode] => {
      const hip = node("avatarLeg", this.body, side * HIP_X, 0), kn = node("avatarKnee", hip, 0, -THIGH);
      return [hip, kn, node("avatarFoot", kn, 0, -SHIN)];
    };
    const [c0, a0, e0, w0] = arm(-1), [c1, a1, e1, w1] = arm(1), [l0, k0, f0] = leg(-1), [l1, k1, f1] = leg(1);
    this.arms = [a0, a1]; this.elbows = [e0, e1]; this.clavicles = [c0, c1]; this.wrists = [w0, w1];
    this.legs = [l0, l1]; this.knees = [k0, k1]; this.feet = [f0, f1];
    this.bones = { torso: [this.torso], head: [this.head], upperArm: this.arms, forearm: this.elbows, thigh: this.legs, shin: this.knees, foot: this.feet };
    this.glider = node("avatarGlider", this.torso, 0, 0.95); // a wing held overhead, shown only while gliding
    this.glider.setEnabled(false);
    if (!withMeshes) return;
    if (withMeshes === "crowd") { if (realPeople() && isHyper(scene)) { this.real = realJoints(scene, this.root, this.realNodes(), look); this.toes = this.real.toes; this.cup = this.real.cup; } return; }

    if (!disguise && realPeople() && isHyper(scene)) { this.addReal(look); this.addGlider(personMaterial(scene, "avatar")); return; }
    const mat = personMaterial(scene, "avatar");
    // A full avatar wears the bare forearm and an articulated hand instead of the crowd's fixed hand.
    const custom = disguise ? disguiseParts(disguise).filter((p) => !/^(hand|glove)$/.test(p.key)) : null;
    const pieces = custom ? [] : lookPieces(look, false, this.player).filter((p) => !(p.key === "forearm.skin" && TOPS[look.top]!.longSleeve))
      .map((p) => (p.key === "forearm.skin" ? { ...p, key: "forearm.arm" } : p));
    const mine = (p: { bone: Bone; side?: number }, bone: Bone, side: number) => p.bone === bone && (p.side === undefined || p.side === side);
    this.addBody((bone, side) => (custom
      ? custom.filter((p) => mine(p, bone, side)).map((p) => paint(geoMesh(scene, `${disguise}.${p.key}`, p.geo), p.color, 0, 0, 0, true))
      : pieces.filter((p) => mine(p, bone, side))
        .map((p) => paint(geoMesh(scene, p.key, scaleGeo(pieceGeo(p.key, this.player), p.scale, p.pivot)), slotColor(look, p.slot), 0, 0, 0, true))), mat,
      disguise === "mrC" ? MR_C_COLORS.gloveWhite : this.skinTone, look.female);
    if (this.player) {
      // Scale after binding so the face and finger joints follow with their features.
      const fit = look.female ? A.player.female : A.player;
      this.head.scaling.fromArray(fit.headScale);
      for (const wrist of this.wrists) wrist.scaling.fromArray(fit.handScale);
    }
    if (disguise === "mrC") this.fitGloves();
    this.addGlider(mat);
  }

  private realNodes(): Map<string, TransformNode> {
    const sides = (name: string, two: readonly TransformNode[]) => [[`${name}L`, two[0]!], [`${name}R`, two[1]!]] as const;
    return new Map<string, TransformNode>([["body", this.body], ["torso", this.torso], ["chest", this.chest], ["neck", this.neck], ["head", this.head],
      ...sides("clavicle", this.clavicles), ...sides("arm", this.arms), ...sides("elbow", this.elbows), ...sides("wrist", this.wrists), ...sides("leg", this.legs), ...sides("knee", this.knees), ...sides("foot", this.feet)]);
  }

  private addReal(look: Look): void {
    const scene = this.root.getScene(), mat = vertexColorMaterial(scene, "realAvatar");
    personTextures(scene);
    mat.backFaceCulling = false; // sleeves, hems and hair show their inside
    const rig = this.real = realRig(scene, this.root, this.realNodes(), look, mat);
    this.toes = rig.toes;
    this.cup = rig.cup;
    this.wearFace(rig.face, rig.mesh);
  }

  private addGlider(mat: StandardMaterial): void {
    const scene = this.root.getScene();
    const RB = (w: number, h: number, d: number, r = 0.025): Mesh => { // rounded box: soft edges and corners
      const v = roundedBoxData(w, h, d, r);
      return geoMesh(scene, "rb", { positions: v.positions, indices: v.indices });
    };
    const P = (m: Mesh, c: RGB, x = 0, y = 0, z = 0) => paint(m, c, x, y, z, true);
    const glider = merge([
      P(RB(2.4, 0.05, 0.95, 0.025), GLIDER_A, 0, 0.1, 0.1),
      P(RB(0.7, 0.052, 0.96, 0.025), GLIDER_B, 0, 0.1, 0.1),
      P(RB(0.06, 0.06, 1.0, 0.025), GLIDER_B, -1.2, 0.1, 0.1),
      P(RB(0.06, 0.06, 1.0, 0.025), GLIDER_B, 1.2, 0.1, 0.1),
      P(RB(0.04, 0.9, 0.04, 0.015), PACK, -0.2, -0.35, 0.05),
      P(RB(0.04, 0.9, 0.04, 0.015), PACK, 0.2, -0.35, 0.05),
    ], "avatarGliderMesh", mat);
    glider.parent = this.glider;
    glider.layerMask = CONFIG.render.sharedLayerMask;
    this.meshes = [...this.meshes, glider];
  }

  /** Mr. C's mascot gloves are bigger than a hand. Call after addBody. */
  fitGloves(): void { for (const w of this.wrists) w.scaling.set(1.6, 1.15, 1.2); }

  /** Skins the painted parts of each joint, plus hands of the given color, into the one body mesh. Call once, on a rig still at rest. */
  addBody(partsFor: (bone: Bone, side: number) => Mesh[], mat: StandardMaterial, handColor: RGB, female = false): void {
    const order: Bone[] = ["torso", "head", "upperArm", "forearm", "thigh", "shin", "foot"]; // parents first
    const scene = this.torso.getScene(), groups: SkinGroup[] = order.flatMap((bone) => this.bones[bone].map((joint, side) => ({ joint, parts: partsFor(bone, side) })));
    const node = (name: string, parent: TransformNode, [x, y, z]: readonly [number, number, number]): TransformNode => {
      const n = new TransformNode(name, scene);
      n.parent = parent;
      n.position.set(x, y, z);
      return n;
    };
    const skin = (joint: TransformNode, g: Geo) => ({ joint, parts: [paint(geoMesh(scene, "hand", g), handColor, 0, 0, 0, true)] });
    if (this.player) {
      groups.push(skin(this.neck, female ? scaleGeo(PLAYER_NECK, A.player.female.neckScale, [0, 0, 0]) : PLAYER_NECK));
      groups.find((g) => g.joint === this.torso)!.bind = (part) => {
        // The waistband stays with the pelvis. Each side of the hem follows its own thigh.
        if (part.name === "torso.skirt") return (v) => {
          const w = clamp((HIP_Y - v.y) / A.player.skirtBlend, [0, 1]);
          const right = clamp(0.5 + v.x / (2 * HIP_X), [0, 1]);
          return [[this.torso, 1 - w], [this.legs[0], w * (1 - right)], [this.legs[1], w * right]];
        };
      };
      const left = groups.find((g) => g.joint === this.elbows[0])!;
      if (left.parts.some((p) => p.name === "forearm.cup")) {
        this.cup = node("avatarCup", this.elbows[0], [0, 0, 0]);
        left.bind = (part) => part.name === "forearm.cup" ? () => [[this.cup!, 1]] : undefined;
      }
    }
    this.fingers = this.wrists.map((wrist) => {
      groups.push(skin(wrist, this.player ? PLAYER_PALM : PALM));
      return Object.fromEntries(FINGERS.map((f) => {
        const j = FINGER_JOINTS[f], base = node(`avatar_${f}`, wrist, j.base), tip = node(`avatar_${f}Tip`, base, j.tip);
        groups.push(skin(base, j.geo), skin(tip, j.tipGeo));
        return [f, [base, tip] as const];
      })) as Record<Finger, readonly [TransformNode, TransformNode]>;
    });
    this.toes = this.feet.map((foot) => node("avatarToe", foot, [0, TOE_Y, TOE_Z]));
    const B = A.skinBand, ramps: SkinRamp[] = [{ parent: this.torso, child: this.chest, axis: "y", dir: 1, band: B.chest }];
    for (const i of [0, 1] as const) ramps.push(
      { parent: this.arms[i], child: this.elbows[i], axis: "y", dir: -1, band: B.elbow },
      { parent: this.legs[i], child: this.knees[i], axis: "y", dir: -1, band: B.knee },
      { parent: this.feet[i], child: this.toes[i]!, axis: "z", dir: 1, band: B.toe });
    const joints = [this.body, this.torso, this.chest, this.neck, this.head, ...this.clavicles, ...this.arms, ...this.elbows, ...this.wrists,
      ...this.fingers.flatMap((h) => FINGERS.flatMap((f) => [...h[f]])), ...this.legs, ...this.knees, ...this.feet, ...this.toes];
    if (this.cup) joints.push(this.cup);
    const headGroup = groups.find((g) => g.joint === this.head)!;
    const face = faceRig(scene, this.head, headGroup.parts);
    const headwear = node("avatarHeadwear", this.head, [0, 0, 0]), bag = node("avatarBag", this.chest, [0, 0, 0]), torsoGroup = groups.find((g) => g.joint === this.torso)!, bindTorso = torsoGroup.bind;
    this.stowed.push(headwear, bag);
    headGroup.bind = (part) => (/^head\.(hair|hat|phones)/.test(part.name) ? () => [[headwear, 1]] : face.bindFor(part));
    torsoGroup.bind = (part) => (part.name.startsWith("torso.bag.") ? () => [[bag, 1]] : bindTorso?.(part));
    joints.push(...face.joints, ...this.stowed);
    if (face.mouth) groups.push({ joint: face.mouth, parts: [paint(geoMesh(scene, "mouth", MOUTH_GEO), MOUTH_COLOR), paint(geoMesh(scene, "tongue", TONGUE_GEO), TONGUE_COLOR)] });
    this.wearFace(face, skinBody(scene, "avatarBodyMesh", this.root, joints, groups, ramps, mat));
  }

  /** The finished body mesh and the face that moves on it. */
  private wearFace(face: FaceRig, m: Mesh): void {
    const scene = this.root.getScene();
    this.faceRig = face;
    m.layerMask = CONFIG.render.sharedLayerMask;
    this.meshes = [...this.meshes, m];
    face.pose(FACE_REST); // closes the dark mouth, which is bound at full size
    const tick = scene.onBeforeRenderObservable.add(() => this.updateFace(scene.getEngine().getDeltaTime() / 1000));
    m.onDisposeObservable.add(() => scene.onBeforeRenderObservable.remove(tick));
  }

  /** Runs every rendered frame for a skinned body. A face far from the camera stays neutral. */
  updateFace(dt: number): void {
    if (!this.faceRig || !this.root.isEnabled()) return;
    const keys = Object.keys(FACE_REST) as (keyof FacePose)[], base = { ...FACE_REST };
    for (const k of keys) base[k] = this.shown[k];
    const acting = this.face.step(dt, base);
    const camera = this.root.getScene().activeCamera;
    const near = !camera || Vector3.Distance(camera.globalPosition, this.root.getAbsolutePosition()) <= A.face.nearbyM;
    const moving = near && keys.some((k) => acting[k] !== 0);
    if (!moving && !this.faceMoved) return; // nothing to do for a still face
    this.faceRig.pose(moving ? acting : FACE_REST);
    this.poseTongue(moving ? acting : FACE_REST);
    this.faceMoved = moving;
  }

  private poseTongue(f: FacePose): void {
    const out = f.tongueOut > 0.02; // an easing pose only creeps toward zero
    if (out && !this.tongue) {
      const scene = this.root.getScene();
      this.tongue = merge([paint(geoMesh(scene, "tongue", TONGUE_OUT_GEO), TONGUE_OUT_COLOR, 0, 0, 0, true), paint(geoMesh(scene, "groove", TONGUE_GROOVE_GEO), TONGUE_COLOR, 0, 0, 0, true)], "avatarTongue", this.meshes[0]!.material as StandardMaterial);
      this.tongue.parent = this.head;
      this.tongue.layerMask = CONFIG.render.sharedLayerMask;
    }
    if (!this.tongue) return;
    this.tongue.setEnabled(out);
    const mouth = this.faceRig!.mouth, size = (mouth?.scaling.x ?? 1) * f.tongueOut * A.face.tongueSize; // a mascot's bigger mouth gets a bigger tongue
    this.tongue.position.copyFrom(mouth?.position ?? this.real!.get("lipUp").position);
    this.tongue.scaling.setAll(size);
    this.tongue.rotation.z = f.tongueSide * A.face.tongueSwing;
  }

  /** Riding a bike or scooter needs scale 1, the scale CONFIG.riderBody is measured at. Call with true while seated, false after. */
  setRiding(on: boolean): void { this.root.scaling.setAll(on ? 1 : this.height); }

  /** The scale the rig rests at when on foot (the character's height). An animation may squash the root; this is what the pose maths should use. */
  get restScale(): number { return this.height; }

  /** Total triangle count across the avatar meshes. */
  get triangles(): number {
    return this.meshes.reduce((s, m) => s + m.getTotalIndices() / 3, 0);
  }

  /** World position of a hand (0 left, 1 right) or null while the avatar is hidden (first person). */
  handPos(side: 0 | 1): Vector3 | null {
    const h = this.hands[side];
    if (!h || !this.root.isEnabled()) return null;
    h.computeWorldMatrix(true);
    return h.getAbsolutePosition().clone();
  }

  /** World position of the middle of the lips, for the pose shown. */
  mouthPos(): Vector3 {
    for (const n of [this.root, this.body, this.torso, this.chest, this.neck, this.head]) n.computeWorldMatrix(true);
    const at = (n: TransformNode): Vector3 => { n.computeWorldMatrix(true); return n.getAbsolutePosition(); };
    return this.real ? Vector3.Center(at(this.real.get("cornerL")), at(this.real.get("cornerR"))) : this.faceRig?.mouth ? at(this.faceRig.mouth).clone() : Vector3.TransformCoordinates(LIPS, this.head.getWorldMatrix());
  }

  /** World position of the chest joint, which leans and rides with the body. */
  chestPos(): Vector3 {
    for (const n of [this.root, this.body, this.torso, this.chest]) n.computeWorldMatrix(true);
    return this.chest.getAbsolutePosition();
  }

  get rightHand(): TransformNode { return this.hands[1]!; }

  /**
   * Put a hand (0 left, 1 right) on something: bends the arm so the wrist is at a point, with the palm facing one way and the fingers pointing another.
   * pole is the way the elbow points. All in world space. weight blends from the pose shown. Call after apply, every frame: the next apply undoes it.
   */
  reach(side: 0 | 1, wrist: Vector3, palm: Vector3, fingers: Vector3, pole: Vector3, weight = 1): void {
    if (weight <= 0) return;
    const arm = this.arms[side], elbow = this.elbows[side], hand = this.wrists[side], shoulder = this.clavicles[side];
    for (const n of [this.root, this.body, this.torso, this.chest, shoulder]) n.computeWorldMatrix(true);
    const blend = (n: TransformNode, to: Quaternion): void => {
      const from = Quaternion.FromEulerVector(n.rotation);
      n.rotation.copyFrom(Quaternion.Slerp(from, to, weight).toEulerAngles());
      n.computeWorldMatrix(true);
    };
    const inShoulder = Matrix.Invert(shoulder.getWorldMatrix());
    const t = Vector3.TransformCoordinates(wrist, inShoulder).subtract(arm.position), p = Vector3.TransformNormal(pole, inShoulder);
    const a = UPPER_ARM, b = WRIST, d = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, t.length()));
    const flex = Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), [-1, 1]));
    // The bent arm has the wrist along f and the elbow off to g. Turn those onto the way to the target and the side the pole is on.
    const f = new Vector3(0, -(a + b * Math.cos(flex)) / d, b * Math.sin(flex) / d), g = new Vector3(0, -f.z, f.y);
    const F = t.normalizeToNew(), G = p.subtract(F.scale(Vector3.Dot(p, F))).normalize(), H = Vector3.Cross(F, G), h = Vector3.Cross(f, g);
    const axis = (x: number, y: number, z: number): Vector3 => F.scale(f.x * x + f.y * y + f.z * z).addInPlace(G.scale(g.x * x + g.y * y + g.z * z)).addInPlace(H.scale(h.x * x + h.y * y + h.z * z));
    blend(arm, Quaternion.RotationQuaternionFromAxis(axis(1, 0, 0), axis(0, 1, 0), axis(0, 0, 1)));
    elbow.rotation.x += (-flex - elbow.rotation.x) * weight;
    elbow.computeWorldMatrix(true);
    const inElbow = Matrix.Invert(elbow.getWorldMatrix()), y = Vector3.TransformNormal(fingers, inElbow).normalize().scaleInPlace(-1); // fingers hang down -y
    const x = Vector3.TransformNormal(palm, inElbow).scaleInPlace(side ? -1 : 1); // the palm faces the body
    x.subtractInPlace(y.scale(Vector3.Dot(x, y))).normalize();
    blend(hand, Quaternion.RotationQuaternionFromAxis(x, y, Vector3.Cross(x, y)));
  }

  /** First person with the body in view: no head around the camera. */
  setHeadless(on: boolean): void {
    if (this.headless === on) return;
    this.headless = on;
    if (on) this.headSize = this.head.scaling.clone();
    this.head.scaling.copyFrom(on ? Vector3.Zero() : this.headSize);
    this.neck.scaling.setAll(on ? 0 : 1);
  }

  /** What moves a resting realistic body onto these joints (realAvatar.ts). Only in the Hyper style. */
  palette(out: Float32Array, at: number): void { this.real?.palette(out, at); }
  setGlider(on: boolean): void { this.glider.setEnabled(on); }
  /** In a race helmet and seat: hair, hat and bag are put away. */
  stow(on: boolean): void { for (const n of this.stowed) n.scaling.setAll(on ? 0 : 1); }

  dispose(): void { this.root.dispose(false, true); }

  setVisible(on: boolean): void {
    this.root.setEnabled(on);
  }

  /** Feet position and facing. */
  place(x: number, y: number, z: number, yaw: number): void {
    this.root.position.set(x, y, z);
    this.root.rotation.y = yaw;
  }

  /** Babylon x rotation is positive backward for a hanging limb, so forward swing is negated; knees bend the shin backward, elbows the forearm forward.
   * With dt the shown pose eases toward the target so state changes do not snap; without it the pose is set at once. */
  apply(target: AvatarPose, dt = 0, carrying = false): void {
    this.cup?.scaling.setAll(carrying && !this.acting ? 1 : 0);
    if (this.acting) target = this.acting(target);
    const p = this.shown = dt > 0 ? blendPose(this.shown, target, 1 - Math.exp(-A.blendRate * dt)) : target;
    p.tongueSide = target.tongueSide; // too quick to ease
    this.body.position.set(p.hipX, HIP_Y + p.drop, p.shiftZ);
    this.body.rotation.z = p.tilt + target.spin; // spin and tumble come straight from the target so a finished flip does not unwind
    this.body.rotation.x = target.tumble + p.pitch;
    this.body.rotation.y = p.stance;
    this.root.rotation.z = p.bank; // the caller may add its own roll (a ride's lean) after this
    this.torso.rotation.set(p.lean, p.twist, p.roll);
    // The head stays level and looks where the body goes: it cancels part of the lean and the shoulder twist.
    this.head.rotation.set(-p.lean * A.headFollow + p.nod, -p.twist * A.headTwist + p.look, -p.roll);
    const sides = [[p.legL, p.kneeL, p.armL, p.elbowL, -p.armOut, p.footL], [p.legR, p.kneeR, p.armR, p.elbowR, p.armOut + p.outR, p.footR]] as const;
    sides.forEach(([leg, knee, arm, elbow, out, foot], i) => {
      this.legs[i]!.rotation.x = -leg;
      this.legs[i]!.rotation.z = (i === 0 ? p.legIn : -p.legIn) + p.sway;
      this.knees[i]!.rotation.x = knee;
      // Cancel the leg and knee angles, then roll back through the step: toes lift at heel strike, heel lifts at toe off. foot adds pitch, toes up.
      this.feet[i]!.rotation.x = leg * (1 - A.footRoll * (1 - p.flat)) - knee - foot;
      this.arms[i]!.rotation.set(-arm, 0, out);
      this.elbows[i]!.rotation.x = -elbow;
    });
    this.applyJoints(p);
    if (p.cape > 0 && !this.cape && this.meshes.length) {
      this.cape = new Cape(this.chest);
      this.meshes = [...this.meshes, this.cape.mesh];
    }
    this.cape?.show(this.headless ? 0 : p.cape, performance.now() / 1000);
  }

  private applyJoints(p: AvatarPose): void {
    const L = A.limits;
    this.chest.position.y = CHEST_Y + p.chestLift;
    this.chest.rotation.set(clamp(p.chestX, L.chest), clamp(p.chestY, L.chestTurn), 0);
    this.neck.rotation.set(clamp(p.neckX, L.neck), clamp(p.neckY, L.neckTurn), 0);
    const sides = [[-1, p.shrugL, p.turnL, p.twistL, p.wristL, p.thumbL, p.indexL, p.curlL, p.toeL], [1, p.shrugR, p.turnR, p.twistR, p.wristR, p.thumbR, p.indexR, p.curlR, p.toeR]] as const;
    sides.forEach(([side, shrug, turn, twist, wrist, thumb, index, mitten, toe], i) => {
      this.clavicles[i]!.rotation.z = side * clamp(shrug, L.shrug);
      this.arms[i]!.rotation.y = side * clamp(turn, L.turn); // the raised arm swinging in or out across the chest
      this.wrists[i]!.rotation.x = 0; // only reach() bends it this way
      this.wrists[i]!.rotation.y = side * clamp(twist, L.twist); // about the forearm: turns the palm
      this.wrists[i]!.rotation.z = -side * clamp(wrist, L.wrist); // the palm faces the body, so bending toward it turns inward
      const t = this.toes[i], h = this.fingers[i];
      if (t) t.rotation.x = -clamp(toe, L.toe);
      if (this.real) {
        this.real.twists[i]!.rotation.y = this.wrists[i]!.rotation.y / 2; // the forearm turns along its length
        for (const k of this.real.knuckles[i]!) {
          const a = -side * k.share * (k.thumb ? clamp(thumb, L.curl) * A.thumbBend : clamp(k.finger === "index" ? index : mitten, L.curl) * A.fingerBend);
          k.node.rotation.z = a;
        }
      }
      if (!h) return;
      for (const [f, curl, bend] of [["thumb", thumb, A.thumbBend], ["index", index, A.fingerBend], ["mitten", mitten, A.fingerBend]] as const) {
        const a = -side * clamp(curl, L.curl) * bend;
        h[f][0].rotation.z = a;
        h[f][1].rotation.z = a;
      }
      h.thumb[0].rotation.x = clamp(thumb, L.curl) * A.thumbOppose; // across the palm toward the index
    });
  }
}

// The things of a beer pong game that move: the plain red cups (one thin instanced mesh for every one), the ball with its shadow, and the mark a throw is aimed with.
import { Color3, Matrix, Mesh, MeshBuilder, Quaternion, StandardMaterial, Vector3, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import { merge, paint, vertexColorMaterial } from "../player/avatar";

const P = CONFIG.beerPong, C = P.cup, K = P.colors;
/** A cup by the middle of its foot. tip: turned about its own side to side line, for drinking and wobbling. */
export interface CupAt { at: V3; yaw: number; tip: number; roll?: number; full: boolean }
const MAX = 32;

/** The cup, origin at its foot: a red outside, a rolled white lip and a pale inside. */
function cupMesh(scene: Scene): Mesh {
  const lathe = (pts: [number, number][], c: readonly [number, number, number]): Mesh =>
    paint(MeshBuilder.CreateLathe("cup", { shape: pts.map(([r, y]) => new Vector3(r, y, 0)), tessellation: 16, sideOrientation: Mesh.DOUBLESIDE }, scene), c);
  const r = (y: number): number => C.baseR + ((C.rimR - C.baseR) * y) / C.h, w = 0.0012;
  return merge([
    lathe([[0, 0.002], [C.baseR, 0], [r(C.h * 0.32), C.h * 0.32], [r(C.h * 0.34) + 0.0015, C.h * 0.34], [r(C.h * 0.62), C.h * 0.62], [r(C.h * 0.64) + 0.0015, C.h * 0.64], [C.rimR, C.h - 0.004]], K.cup),
    lathe([[C.rimR, C.h - 0.006], [C.rimR + C.rim, C.h - 0.003], [C.rimR + C.rim, C.h], [C.rimR, C.h + 0.001], [C.rimR - w * 2, C.h - 0.002]], K.inside),
    lathe([[C.rimR - w * 2, C.h - 0.002], [r(0.006) - w * 2, 0.006], [0, 0.006]], K.inside),
  ], "pongCup", vertexColorMaterial(scene, "pongCup"));
}

export class BeerPongProps {
  readonly ball: Mesh;
  readonly shadow: Mesh;
  readonly mark: Mesh;
  private readonly cups: Mesh;
  private readonly drinks: Mesh;
  private readonly cupAt = new Float32Array(MAX * 16);
  private readonly drinkAt = new Float32Array(MAX * 16);
  private readonly glow: StandardMaterial;

  constructor(scene: Scene) {
    this.cups = this.host(cupMesh(scene), this.cupAt);
    const top = paint(MeshBuilder.CreateDisc("pongDrink", { radius: C.baseR + (C.rimR - C.baseR) * C.fill - 0.001, tessellation: 14 }, scene), K.drink);
    top.rotation.x = Math.PI / 2;
    top.bakeCurrentTransformIntoVertices();
    top.material = this.cups.material;
    this.drinks = this.host(top, this.drinkAt);
    this.ball = this.dress(paint(MeshBuilder.CreateSphere("pongBall", { diameter: P.ball.r * 2.5, segments: 10 }, scene), K.ball)); // a little big, or nobody could follow it
    this.ball.material = this.cups.material;
    const dark = new StandardMaterial("pongShadow", scene);
    dark.disableLighting = true; dark.emissiveColor = Color3.Black(); dark.alpha = 0.4; dark.zOffset = -2;
    this.shadow = this.dress(MeshBuilder.CreateDisc("pongShadow", { radius: P.ball.r * 1.5, tessellation: 14 }, scene));
    this.shadow.rotation.x = Math.PI / 2;
    this.shadow.material = dark;
    this.glow = new StandardMaterial("pongMark", scene);
    this.glow.disableLighting = true;
    this.mark = this.dress(MeshBuilder.CreateTorus("pongMark", { diameter: P.aim.ringR * 2, thickness: 0.014, tessellation: 28 }, scene));
    this.mark.material = this.glow;
    this.hide();
  }

  private dress(m: Mesh): Mesh { m.isPickable = false; m.layerMask = CONFIG.render.sharedLayerMask; return m; }
  private host(m: Mesh, buf: Float32Array): Mesh {
    this.dress(m);
    m.thinInstanceSetBuffer("matrix", buf, 16, false);
    m.alwaysSelectAsActiveMesh = true;
    return m;
  }

  /** Draws these cups and no others. */
  setCups(list: readonly CupAt[]): void {
    let full = 0;
    const n = Math.min(MAX, list.length);
    for (let i = 0; i < n; i++) {
      const c = list[i]!, turn = Quaternion.RotationYawPitchRoll(c.yaw, -c.tip, c.roll ?? 0), up = new Vector3(0, 1, 0).applyRotationQuaternion(turn);
      Matrix.Compose(Vector3.OneReadOnly, turn, new Vector3(c.at.x, c.at.y, c.at.z)).copyToArray(this.cupAt, i * 16);
      if (c.full) Matrix.Compose(Vector3.OneReadOnly, turn, new Vector3(c.at.x, c.at.y, c.at.z).addInPlace(up.scale(C.h * C.fill))).copyToArray(this.drinkAt, full++ * 16);
    }
    for (const [m, k] of [[this.cups, n], [this.drinks, full]] as const) { m.thinInstanceCount = k; m.isVisible = k > 0; if (k) m.thinInstanceBufferUpdated("matrix"); }
  }

  /** The mark: green when letting go now would land on it. */
  setMark(at: V3 | null, good: boolean): void {
    this.mark.setEnabled(!!at);
    if (!at) return;
    this.mark.position.set(at.x, at.y, at.z);
    const [r, g, b] = good ? K.good : K.mark;
    this.glow.emissiveColor.set(r, g, b);
  }

  /** The ball, and its shadow on whatever is under it. */
  setBall(at: V3 | null, under: number): void {
    this.ball.setEnabled(!!at); this.shadow.setEnabled(!!at);
    if (!at) return;
    this.ball.position.set(at.x, at.y, at.z);
    this.shadow.position.set(at.x, under + 0.006, at.z);
  }

  hide(): void { this.setCups([]); this.setMark(null, false); this.setBall(null, 0); }

  dispose(): void {
    const mats = [this.cups.material, this.shadow.material, this.glow];
    for (const m of [this.cups, this.drinks, this.ball, this.shadow, this.mark]) m.dispose();
    for (const m of mats) m?.dispose();
  }
}

import { CONFIG } from "../core/config";
import { type StandardMaterial, type UniformBuffer } from "@babylonjs/core";
import { LatePlugin, type PluginCode, type PluginUniforms } from "./latePlugin";

/** What every snow-covered material shares: Weather writes these each frame. */
export interface SnowState { cover: number; light: number } // cover 0..1 lying snow, light 0..1 how bright it reads (dark at night)

/** How one kind of surface takes snow: it whitens where the normal points up between flatFrom and flatTo (0 = sideways wall, 1 = flat), and patch 0..1 breaks the edge into patches. */
export interface SnowLook { flatFrom: number; flatTo: number; patch: number; strength: number; lift: number; bare?: boolean } // bare: only vertices marked in CONFIG.weather.snowMark take snow

export const GROUND_SNOW: SnowLook = { flatFrom: 0.3, flatTo: 0.6, patch: 0.3, strength: 1, lift: CONFIG.weather.depthGround };
export const ROOF_SNOW: SnowLook = { flatFrom: 0.5, flatTo: 0.85, patch: 0.1, strength: 1, lift: CONFIG.weather.depthRoof };
export const DETAIL_SNOW: SnowLook = { ...ROOF_SNOW, bare: true };
export const LEAF_SNOW: SnowLook = { flatFrom: 0.45, flatTo: 0.95, patch: 0.7, strength: 0.85, lift: 0 }; // only the tops of crowns frost over

/** Pure: how much of a surface is snow, 0..1. Mirrors the GLSL below. up is the normal's y, noise a 0..1 hash of where it is. */
export function snowAmount(cover: number, up: number, noise: number, look: SnowLook): number {
  const t = Math.min(1, Math.max(0, (up - look.flatFrom) / (look.flatTo - look.flatFrom))), flat = t * t * (3 - 2 * t);
  const e = Math.min(1, Math.max(0, (cover * 1.4 - noise * look.patch) / (1 - look.patch + 1e-4)));
  const edge = e * e * (3 - 2 * e); // patches fill in as cover grows
  return Math.min(1, flat * edge * look.strength * Math.min(1, cover * 1.5));
}

export const isGroundSnowMaterial = (name: string): boolean => /^(terrainMat|city|paths\d*|brickPaths|grass\w*Mat)$/.test(name);

/** Sample the shader's ground patch noise at a pick point. */
export function groundSnowAt(cover: number, x: number, z: number, up: number): number {
  const hash = (a: number, b: number): number => {
    const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };
  const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
  const noise = (a: number, b: number): number => {
    const i = Math.floor(a), j = Math.floor(b), dx = a - i, dz = b - j;
    const u = dx * dx * (3 - 2 * dx), v = dz * dz * (3 - 2 * dz);
    return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
  };
  const a = x * 0.35, b = z * 0.35;
  const patch = 0.6 * noise(a, b) + 0.3 * noise(a * 2.3 + 7.1, b * 2.3 + 7.1) + 0.1 * noise(a * 5.1 + 3.7, b * 5.1 + 3.7);
  return snowAmount(cover, up, patch, GROUND_SNOW);
}

/** Whitens upward-facing surfaces by the shared cover, lit by the shared brightness, before fog so it still fades into the haze. */
export class SnowPlugin extends LatePlugin {
  constructor(mat: StandardMaterial, private state: SnowState, private look: SnowLook) {
    super(mat, "Snow", 210, {});
    this._enable(true);
  }
  getClassName(): string { return "SnowPlugin"; }
  protected uniforms(): PluginUniforms {
    return { ubo: [{ name: "snowCover", size: 1, type: "float" }, { name: "snowLight", size: 1, type: "float" }, { name: "snowLook", size: 4, type: "vec4" }, { name: "snowLift", size: 1, type: "float" }, { name: "snowBare", size: 1, type: "float" }],
      fragment: "uniform float snowCover; uniform float snowLight; uniform vec4 snowLook;", vertex: "uniform float snowCover; uniform float snowLift; uniform float snowBare;" };
  }
  bindForSubMesh(ub: UniformBuffer): void {
    ub.updateFloat("snowCover", this.state.cover);
    ub.updateFloat("snowLight", this.state.light);
    ub.updateFloat("snowLift", this.look.lift);
    ub.updateFloat("snowBare", this.look.bare ? 1 : 0);
    ub.updateFloat4("snowLook", this.look.flatFrom, this.look.flatTo, this.look.patch, this.look.strength);
  }
  protected code(shaderType: string): PluginCode {
    if (shaderType === "vertex") {
      // The layer has depth: up-facing surfaces rise with the cover, so it builds up and melts down slowly instead of just changing colour.
      return { CUSTOM_VERTEX_DEFINITIONS: "varying float vSnowTakes;",
        CUSTOM_VERTEX_UPDATE_POSITION: `
        float sStill = 0.0, sRise = 0.0;
        #ifdef VERTEXCOLOR
        sStill = 1.0 - step(0.005, abs(color.a - ${CONFIG.weather.snowMark.still.toFixed(3)}));
        sRise = 1.0 - step(0.005, abs(color.a - ${CONFIG.weather.snowMark.rise.toFixed(3)}));
        #endif
        vSnowTakes = max(1.0 - snowBare, max(sStill, sRise));
        #ifdef NORMAL
        positionUpdated.y += snowLift * snowCover * smoothstep(0.3, 0.9, normalUpdated.y) * vSnowTakes * (1.0 - sStill);
        #endif` };
    }
    if (shaderType !== "fragment") return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        varying float vSnowTakes;
        float snowHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float snowVal(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(snowHash(i), snowHash(i + vec2(1.0, 0.0)), f.x), mix(snowHash(i + vec2(0.0, 1.0)), snowHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float snowFbm(vec2 p) { return 0.6 * snowVal(p) + 0.3 * snowVal(p * 2.3 + 7.1) + 0.1 * snowVal(p * 5.1 + 3.7); }`,
      CUSTOM_FRAGMENT_BEFORE_FOG: `
        if (snowCover > 0.001 && vSnowTakes > 0.5) {
          float sUp = clamp((normalW.y - snowLook.x) / (snowLook.y - snowLook.x), 0.0, 1.0);
          sUp = sUp * sUp * (3.0 - 2.0 * sUp);
          float sNoise = snowFbm(vPositionW.xz * 0.35);
          float sEdge = smoothstep(0.0, 1.0, clamp((snowCover * 1.4 - sNoise * snowLook.z) / (1.0 - snowLook.z + 0.0001), 0.0, 1.0)); // soft melt-edge, no hard cells
          float sK = sUp * sEdge * snowLook.w * min(1.0, snowCover * 1.5);
          float sLum = dot(color.rgb, vec3(0.33));
          vec3 sSnow = vec3(0.92, 0.95, 1.0) * snowLight * (0.7 + 0.3 * clamp(sLum * 2.0, 0.0, 1.0));
          color.rgb = mix(color.rgb, sSnow, sK);
        }`,
    };
  }
}

// Lawn sculptures (opt-in Massing.sculptures): round bars leaving one joint, wrapped there by a moulded collar.
// Tubes (opt-in Massing.tubes) reuse the same bar for stacks, tanks and pipes.
import type { Sculpture, Tube } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { icosphere } from "./boulderGeometry";
import { tri, vert, type MeshData, type V } from "./buildingGeometry";

const M = CONFIG.massing;
const S = M.sculpture;
const RAD = Math.PI / 180;

const add = (a: V, b: V, t: number): V => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export interface Bar { dir: V; end: V }

/** Pure: each bar's direction and far end. A bar with no length is cut so the rim of its end rests on the ground. */
export function sculptureBars(grid: number, s: Sculpture, groundAt: (x: number, z: number) => number): { joint: V; bars: Bar[] } {
  const [x, z] = gridPoint(grid, ...s.at);
  const joint: V = [x, groundAt(x, z) + s.joint, z];
  const bars = s.bars.map(({ az, pitch, length }): Bar => {
    const [hx, hz] = gridPoint(grid, Math.cos(az * RAD), Math.sin(az * RAD));
    const c = Math.cos(pitch * RAD), rise = Math.sin(pitch * RAD);
    const dir: V = [hx * c, rise, hz * c];
    let l = length ?? 0;
    if (length === undefined) {
      // Repeat: the ground under the end depends on how far the bar reaches.
      for (let pass = 0; pass < 3; pass++) {
        const tip = add(joint, dir, l);
        l = (groundAt(tip[0], tip[2]) - S.sink + s.radius * c - joint[1]) / rise;
      }
    }
    return { dir, end: add(joint, dir, l) };
  });
  return { joint, bars };
}

/** Pure: how far the collar reaches from the joint toward `dir`: a tapered sleeve up each arm, blended where they meet. */
export function collarRadius(dir: V, arms: readonly V[], collar: { radius: number; endRadius: number; length: number }): number {
  const { radius, endRadius, length } = collar;
  const taper = (radius - endRadius) / length;
  const reach = arms.map((arm) => {
    const along = Math.min(1, dot(dir, arm));
    if (along <= 0) return radius;
    return Math.min(radius / (Math.sqrt(1 - along * along) + taper * along), length / along);
  });
  return reach.reduce((sum, t) => sum + t ** S.blend, 0) ** (1 / S.blend);
}

export function addBar(mesh: MeshData, from: V, to: V, radius: number, color: readonly number[], end = radius): void {
  const axis = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
  const side = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const up = cross(side, axis);
  const out = Array.from({ length: S.segments }, (_, i): V => {
    const a = (i / S.segments) * Math.PI * 2;
    return add(add([0, 0, 0], side, Math.cos(a)), up, Math.sin(a));
  });
  const cap = vert(mesh, to, axis, [0, 0], color);
  const rim = out.map((n) => vert(mesh, add(to, n, end), axis, [0, 0], color));
  for (let i = 0; i < out.length; i++) {
    const j = (i + 1) % out.length, n = unit(add(out[i]!, out[j]!, 1));
    tri(mesh, cap, rim[i]!, rim[j]!, axis);
    const [a, b, c, d] = [add(from, out[i]!, radius), add(from, out[j]!, radius), add(to, out[j]!, end), add(to, out[i]!, end)]
      .map((p, k) => vert(mesh, p, k === 0 || k === 3 ? out[i]! : out[j]!, [0, 0], color));
    tri(mesh, a!, b!, c!, n);
    tri(mesh, a!, c!, d!, n);
  }
}

function addCollar(mesh: MeshData, joint: V, arms: readonly V[], collar: Sculpture["collar"]): void {
  const { points, faces } = icosphere(S.collarLevel);
  const placed = points.map((p): V => add(joint, p, collarRadius(p, arms, collar)));
  const normals = placed.map((): V => [0, 0, 0]);
  const flat = faces.map((f) => {
    const [a, b, c] = f.map((i) => placed[i]!) as [V, V, V];
    let n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    if (dot(n, points[f[0]]!) < 0) n = [-n[0], -n[1], -n[2]];
    for (const i of f) normals[i] = add(normals[i]!, n, 1);
    return unit(n);
  });
  const color = M.tones[collar.tone];
  const ids = placed.map((p, i) => vert(mesh, p, unit(normals[i]!), [0, 0], color));
  faces.forEach((f, i) => tri(mesh, ids[f[0]]!, ids[f[1]]!, ids[f[2]]!, flat[i]!));
}

export function addSculpture(mesh: MeshData, grid: number, s: Sculpture, groundAt: (x: number, z: number) => number): void {
  const { joint, bars } = sculptureBars(grid, s, groundAt);
  for (const bar of bars) addBar(mesh, joint, bar.end, s.radius, M.tones[s.tone]);
  addCollar(mesh, joint, bars.map((b) => b.dir), s.collar);
}

/** Opt-in Massing.tubes: a round stack, fan, tank or pipe between two points, with an optional dark open end. */
export function addTube(mesh: MeshData, grid: number, t: Tube, baseY: number): void {
  const at = ([u, w, y]: Tube["from"]): V => { const [x, z] = gridPoint(grid, u, w); return [x, baseY + y, z]; };
  const from = at(t.from), to = at(t.to), end = t.endRadius ?? t.radius;
  addBar(mesh, from, to, t.radius, M.tones[t.tone], end);
  if (t.mouth) addBar(mesh, to, add(to, unit(add(to, from, -1)), M.tube.lip), end * M.tube.mouth, M.tones[t.mouth]);
}

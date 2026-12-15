// Pure grass tuft mesh generation: a clump of thin leaning blades for planted beds (ornamental grasses, sedges).
// Axes: +x east, +y up, +z north. No Babylon imports.
import { CONFIG } from "../core/config";
import type { MeshData, V } from "./buildingGeometry";
import { tri, vert } from "./buildingGeometry";
import { rng } from "./boulderGeometry";

export interface TuftSpec {
  x: number; y: number; z: number; // base centre on the ground
  height: number; // tallest blade tip in meters
  radius: number; // spread of the blade feet
  seed: number;
  dry?: boolean; // straw coloured, late season
  copper?: boolean; // copper ornamental grass, opt-in for planting beds
}

/** One tuft: each blade is a thin three-sided spike from a small base out to a leaning tip. */
export function addGrassTuft(m: MeshData, t: TuftSpec): void {
  const G = CONFIG.grassTufts;
  const rand = rng(t.seed);
  const base = t.copper ? G.copper : t.dry ? G.dry : G.green;
  const blades = G.blades + (t.copper ? G.copperBlades : 0);
  for (let i = 0; i < blades; i++) {
    const a = rand() * Math.PI * 2, r = t.radius * Math.sqrt(rand()) * 0.5;
    const fx = t.x + Math.sin(a) * r, fz = t.z + Math.cos(a) * r;
    const h = t.height * (G.minHeight + (1 - G.minHeight) * rand());
    const lean = (t.copper ? G.copperLean : G.lean) * h * (0.4 + rand()); // tips arch outward from the clump centre
    const tip: V = [fx + Math.sin(a) * lean, t.y + h, fz + Math.cos(a) * lean];
    const w = G.bladeWidth * (t.copper ? G.copperBladeWidth : 1), b0 = rand() * Math.PI * 2;
    const foot = [0, 1, 2].map((k): V => [fx + Math.sin(b0 + (k * 2 * Math.PI) / 3) * w, t.y - 0.02, fz + Math.cos(b0 + (k * 2 * Math.PI) / 3) * w]);
    const shade = 1 - G.jitter / 2 + rand() * G.jitter;
    const rgba = [base[0] * shade, base[1] * shade, base[2] * shade, 1];
    for (let k = 0; k < 3; k++) {
      const p = foot[k]!, q = foot[(k + 1) % 3]!;
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2];
      const vx = tip[0] - p[0], vy = tip[1] - p[1], vz = tip[2] - p[2];
      const raw: V = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const len = Math.hypot(raw[0], raw[1], raw[2]);
      if (len < 1e-12) continue;
      let n: V = [raw[0] / len, raw[1] / len, raw[2] / len];
      const mx = (p[0] + q[0]) / 2 - fx, mz = (p[2] + q[2]) / 2 - fz;
      if (n[0] * mx + n[2] * mz < 0) n = [-n[0], -n[1], -n[2]]; // face away from the blade axis
      const ia = vert(m, p, n, [0, 0], rgba), ib = vert(m, q, n, [0, 0], rgba), ic = vert(m, tip, n, [0, 0], rgba);
      tri(m, ia, ib, ic, n);
    }
  }
}

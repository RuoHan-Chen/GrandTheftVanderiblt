// The beer pong tables at the fraternity houses: where each stands on its house's grid. The houses build the tables from these records
// (shared/offcampus) and the game (src/systems/beerPong.ts) puts the cups and the people at them, so the two always line up.
import { gridPoint } from "./grid";

export interface PongTable {
  house: string;
  building: string;
  grid: number;
  u: number; w: number; // the middle
  axis: "u" | "w"; // the way the long side runs
  floor: number; top: number; // meters above the building base: what the players stand on, and the table top
  fans: 1 | -1; // the long side with room for people to watch: 1 is to the right of someone looking along +axis
}

export const PONG = {
  sae: { house: "Sigma Alpha Epsilon", building: "way/544597251", grid: 60.1, u: -538.28, w: -26.03, axis: "w", floor: 0.59, top: 1.35, fans: 1 },
  ato: { house: "Alpha Tau Omega", building: "way/544597218", grid: 58.5, u: -478.7, w: -53.15, axis: "w", floor: 0.23, top: 0.99, fans: -1 },
  sigmaNu: { house: "Sigma Nu", building: "way/544597216", grid: 58.8, u: -420.95, w: -49.6, axis: "w", floor: 0.46, top: 1.22, fans: -1 },
  phiPsi: { house: "Phi Kappa Psi", building: "way/544597229", grid: 58.9, u: -313.7, w: -24.7, axis: "u", floor: 2.76, top: 3.552, fans: 1 },
  kappaSigma: { house: "Kappa Sigma", building: "way/1052134889", grid: 60.2, u: -321.35, w: 96.78, axis: "w", floor: 1.8, top: 2.56, fans: 1 },
} as const satisfies Record<string, PongTable>;

export const PONG_TABLES: readonly PongTable[] = Object.values(PONG);

/** The middle of a table in the world, and the yaw of its long side. */
export function pongPlace(t: PongTable): { x: number; z: number; yaw: number } {
  const [x, z] = gridPoint(t.grid, t.u, t.w);
  return { x, z, yaw: ((t.grid + (t.axis === "w" ? 90 : 0)) * Math.PI) / 180 };
}

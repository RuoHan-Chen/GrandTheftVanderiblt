import { toLocal } from "../../../shared/coords";
import { gridPoint } from "../../../shared/grid";
import type { View } from "../views";

// Greek row middle block. Views stand on the bearing of each Google Earth 3D reference in data/reference/greek-mid
// (heading h looks from the opposite side), at eye height, aimed at the house centre.
const HOUSES = {
  pibetaphi: { lat: 36.146669, lon: -86.806676 },
  sigmanu: { lat: 36.146515, lon: -86.806911 },
  zta: { lat: 36.146149, lon: -86.806376 },
  nphc: { lat: 36.146283, lon: -86.806167 },
};

const look = (house: keyof typeof HOUSES, angle: string, heading: number, dist: number, y = 2.5, aim = 4): View => {
  const c = toLocal(HOUSES[house]);
  const h = heading * Math.PI / 180;
  return { name: `fit-greek-mid-${house}-${angle}`, pos: [c.x - dist * Math.sin(h), y, c.z - dist * Math.cos(h)], target: [c.x, aim, c.z] };
};
const lookGrid = (house: keyof typeof HOUSES, angle: string, heading: number, dist: number, du: number, dw: number, y = 2.5, aim = 4): View => {
  const c0 = toLocal(HOUSES[house]);
  const [ox, oz] = gridPoint(58.9, du, dw);
  const c = { x: c0.x + ox, z: c0.z + oz };
  const h = heading * Math.PI / 180;
  return { name: `fit-greek-mid-${house}-${angle}`, pos: [c.x - dist * Math.sin(h), y, c.z - dist * Math.cos(h)], target: [c.x, aim, c.z] };
};
// Street View 2017 pano on the old street, same spot and heading as the sv2017 references.
const pano = (angle: string, heading: number, aim = 4, reach = 20): View => {
  const { x, z } = toLocal({ lat: 36.1464074, lon: -86.8065409 });
  const h = heading * Math.PI / 180;
  return { name: `fit-greek-mid-${angle}`, pos: [x, 2.5, z], target: [x + reach * Math.sin(h), aim, z + reach * Math.cos(h)] };
};
const mid = toLocal({ lat: 36.14638, lon: -86.80654 });

export const GREEK_MID_VIEWS: View[] = [
  pano("pibetaphi-front", 330),
  look("pibetaphi", "ne", 220, 30),
  look("sigmanu", "front", 330, 28),
  look("sigmanu", "front-oblique", 292, 28, 2.5, 3.8),
  look("sigmanu", "rear", 150, 30, 2.5, 3.8),
  pano("sigmanu-east", 275, 3),
  look("zta", "nw", 130, 30),
  look("zta", "south", 330, 32),
  look("zta", "front-promenade", 150, 27, 2.2, 4.2),
  look("zta", "front-oblique", 118, 30, 2.2, 4.0),
  look("zta", "rear-green", 330, 31, 2.2, 4.0),
  lookGrid("nphc", "front", 329, 28, 2, 17.2, 2.2, 5.0),
  lookGrid("nphc", "front-oblique", 351, 30, 2, 17.2, 2.2, 5.0),
  lookGrid("nphc", "side-oblique", 291, 31, 2, 17.2, 2.4, 5.0),
  look("nphc", "rear-green", 72, 32, 2.5, 4.5),
  { name: "fit-greek-mid-nphc-top", pos: [toLocal(HOUSES.nphc).x + 3, 88, toLocal(HOUSES.nphc).z + 3], target: [toLocal(HOUSES.nphc).x, 0, toLocal(HOUSES.nphc).z] },
  { name: "fit-greek-mid-zta-top", pos: [toLocal(HOUSES.zta).x + 3, 85, toLocal(HOUSES.zta).z + 3], target: [toLocal(HOUSES.zta).x, 0, toLocal(HOUSES.zta).z] },
  { name: "fit-greek-mid-sigmanu-top", pos: [toLocal(HOUSES.sigmanu).x + 3, 72, toLocal(HOUSES.sigmanu).z + 3], target: [toLocal(HOUSES.sigmanu).x, 0, toLocal(HOUSES.sigmanu).z] },
  { name: "fit-greek-mid-bird-ssw", pos: [mid.x - 70, 75, mid.z - 120], target: [mid.x, 0, mid.z] },
  { name: "fit-greek-mid-bird-zta-nw", pos: [mid.x - 30, 45, mid.z + 35], target: [mid.x + 15, 3, mid.z - 25] },
  { name: "fit-greek-mid-bird-top", pos: [mid.x, 140, mid.z + 0.5], target: [mid.x, 0, mid.z] },
];

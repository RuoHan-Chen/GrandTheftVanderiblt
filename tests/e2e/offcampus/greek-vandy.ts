import { toLocal } from "../../../shared/coords";
import { gridPoint } from "../../../shared/grid";
import type { View } from "../views";

// Greek row on 24th Ave S (Tri Delt, Theta, KA, KD). Eye-level views stand at the snapped Street View pano positions saved in
// data/reference/greek-vandy and look along the same heading.
const pano = (angle: string, lat: number, lon: number, heading: number, aim = 4, reach = 20): View => {
  const { x, z } = toLocal({ lat, lon });
  const h = heading * Math.PI / 180;
  return { name: `fit-greek-vandy-${angle}`, pos: [x, 2.5, z], target: [x + reach * Math.sin(h), aim, z + reach * Math.cos(h)] };
};
const kdView = (angle: string, camera: [number, number], target: [number, number], aim = 4.2, eye = 2.2): View => {
  const cp = gridPoint(58.9, camera[0], camera[1]), tp = gridPoint(58.9, target[0], target[1]);
  return { name: `fit-greek-vandy-${angle}`, pos: [cp[0], eye, cp[1]], target: [tp[0], aim, tp[1]] };
};
const kaView = (angle: string, camera: [number, number], target: [number, number], aim = 4.2, eye = 2.2): View => {
  const cp = gridPoint(59.4, camera[0], camera[1]), tp = gridPoint(59.4, target[0], target[1]);
  return { name: `fit-greek-vandy-${angle}`, pos: [cp[0], eye, cp[1]], target: [tp[0], aim, tp[1]] };
};
const thetaView = (angle: string, camera: [number, number], target: [number, number], aim = 4.2, eye = 2.2): View => {
  const cp = gridPoint(58.8, camera[0], camera[1]), tp = gridPoint(58.8, target[0], target[1]);
  return { name: `fit-greek-vandy-${angle}`, pos: [cp[0], eye, cp[1]], target: [tp[0], aim, tp[1]] };
};
const mid = toLocal({ lat: 36.14668, lon: -86.80555 }); // middle of the four houses
const pkp = toLocal({ lat: 36.14685951, lon: -86.80608749 });
const pkpView = (angle: string, heading: number, dist: number, y = 2.2, aim = 3.4): View => {
  const h = heading * Math.PI / 180;
  return { name: `fit-greek-vandy-pkp-${angle}`, pos: [pkp.x - dist * Math.sin(h), y, pkp.z - dist * Math.cos(h)], target: [pkp.x, aim, pkp.z] };
};

export const GREEK_VANDY_VIEWS: View[] = [
  pkpView("front", 330, 24, 2.1, 3.4),
  pkpView("front-oblique", 60, 31, 17, 3.2),
  pkpView("rear-service", 120, 35, 28, 3.2),
  { name: "fit-greek-vandy-pkp-top", pos: [pkp.x + 2, 72, pkp.z + 2], target: [pkp.x, 0, pkp.z] },
  pano("trid-front", 36.1469666, -86.8057624, 59),
  pano("trid-northwest", 36.1471221, -86.8058747, 110),
  pano("trid-rear", 36.1473073, -86.8051639, 239),
  { name: "fit-greek-vandy-trid-close", pos: [-258.1, 2.4, -135.9], target: [-247.8, 4.7, -129.6] },
  { name: "fit-greek-vandy-trid-top", pos: [-240.4, 82, -126.4], target: [-240.4, 0, -126.9] },
  pano("theta-front", 36.1465298, -86.8054363, 59),
  pano("theta-south", 36.146306, -86.8052589, 20),
  thetaView("theta-front-match", [-291.0, 39.8], [-280.0, 39.8], 3.8, 2.0),
  thetaView("theta-entry", [-286.4, 39.8], [-280.0, 39.8], 2.8, 1.7),
  thetaView("theta-right", [-296.0, 53.0], [-280.0, 39.8], 3.8, 2.2),
  thetaView("theta-left", [-289.0, 31.0], [-280.0, 39.8], 3.6, 2.1),
  { name: "fit-greek-vandy-theta-overhead", pos: [gridPoint(58.8, -269.0, 39.8)[0], 38, gridPoint(58.8, -269.0, 39.8)[1] + 0.5], target: [gridPoint(58.8, -269.0, 39.8)[0], 0, gridPoint(58.8, -269.0, 39.8)[1]] },
  pano("kd-ka-southeast", 36.146306, -86.8052589, 262),
  pano("kd-front", 36.1464566, -86.805374, 239),
  kaView("ka-front", [-291.5, 25.5], [-316.0, 21.5], 4.0, 2.4),
  kaView("ka-porch", [-307.2, 23.4], [-316.0, 20.5], 4.4),
  kaView("ka-ramp", [-313.2, 35.5], [-323.8, 30.0], 3.8),
  kaView("ka-rear-oblique", [-356.5, 5.5], [-329.5, 20.5], 5.0, 3.0),
  { name: "fit-greek-vandy-ka-overhead", pos: [gridPoint(59.4, -330.5, 20)[0], 48, gridPoint(59.4, -330.5, 20)[1] + 0.5], target: [gridPoint(59.4, -330.5, 20)[0], 0, gridPoint(59.4, -330.5, 20)[1]] },
  pano("kd-south", 36.146146, -86.805636, 25),
  kdView("kd-entry", [-311.2, 47.6], [-325.8, 47.6]),
  kdView("kd-carden", [-309.4, 44.8], [-325.9, 47.8], 4.4),
  kdView("kd-fanlight", [-318.0, 47.6], [-325.75, 47.6], 4.6),
  { name: "fit-greek-vandy-kd-overhead", pos: [gridPoint(58.9, -335.2, 47.8)[0], 70, gridPoint(58.9, -335.2, 47.8)[1] + 0.6], target: [gridPoint(58.9, -335.2, 47.8)[0], 0, gridPoint(58.9, -335.2, 47.8)[1]] },
  { name: "fit-greek-vandy-bird-top", pos: [mid.x, 120, mid.z - 0.5], target: [mid.x, 0, mid.z] },
  { name: "fit-greek-vandy-bird-oblique", pos: [mid.x + 70, 55, mid.z + 40], target: [mid.x, 4, mid.z] },
];

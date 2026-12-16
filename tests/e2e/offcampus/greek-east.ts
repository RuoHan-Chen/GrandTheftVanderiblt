import { toLocal } from "../../../shared/coords";
import { gridPoint } from "../../../shared/grid";
import type { View } from "../views";

// Greek row east block (Beta, Lambda Chi, AEPi, Kappa Sigma). Eye-level views stand at the Street View pano positions saved in
// data/reference/greek-east and look along the same heading.
const pano = (angle: string, lat: number, lon: number, heading: number, aim = 4, reach = 30): View => {
  const { x, z } = toLocal({ lat, lon });
  const h = heading * Math.PI / 180;
  return { name: `fit-greek-east-${angle}`, pos: [x, 2.5, z], target: [x + reach * Math.sin(h), aim, z + reach * Math.cos(h)] };
};
const betaPoint = (u: number, w: number, y: number): [number, number, number] => {
  const [x, z] = gridPoint(58.6, u, w);
  return [x, y, z];
};
const betaView = (angle: string, eye: [number, number, number], aim: [number, number, number]): View =>
  ({ name: `fit-greek-east-beta-${angle}`, pos: betaPoint(...eye), target: betaPoint(...aim) });
const kappaPoint = (u: number, w: number, y: number): [number, number, number] => {
  const [x, z] = gridPoint(60.2, u, w);
  return [x, y, z];
};
const kappaView = (angle: string, eye: [number, number, number], aim: [number, number, number]): View =>
  ({ name: `fit-greek-east-kappa-${angle}`, pos: kappaPoint(...eye), target: kappaPoint(...aim) });

const lambdaPoint = (u: number, w: number, y: number): [number, number, number] => {
  const [x, z] = gridPoint(59.1, u, w);
  return [x, y, z];
};
const lambdaView = (angle: string, eye: [number, number, number], aim: [number, number, number]): View =>
  ({ name: `fit-greek-east-lambda-${angle}`, pos: lambdaPoint(...eye), target: lambdaPoint(...aim) });

const mid = toLocal({ lat: 36.14610, lon: -86.80510 }); // middle of the block

export const GREEK_EAST_VIEWS: View[] = [
  pano("beta-south", 36.1458921, -86.8046913, 340),
  pano("beta-east-far", 36.1460217, -86.8042017, 290, 3, 60),
  pano("beta-east-near", 36.1462, -86.80445, 250),
  betaView("west", [-294, 102, 2.2], [-272, 102, 2.8]),
  betaView("oblique-sw", [-291, 124, 24], [-262, 102, 3.5]),
  betaView("top", [-262, 101.5, 58], [-262, 102, 0]),
  betaView("vanderbilt", [-262, 126, 2.2], [-262, 106, 2.8]),
  pano("kappasig-southeast", 36.1457614, -86.8050381, 256),
  kappaView("front", [-315, 141, 2.0], [-314, 119, 4.2]),
  kappaView("oblique-se", [-300, 139, 26], [-314, 111, 5.0]),
  kappaView("top", [-313.5, 110, 58], [-313.5, 110.5, 0]),
  kappaView("rear-nw", [-331, 87, 18], [-314, 105, 5.5]),
  pano("lambdachi-south", 36.1457614, -86.8050381, 0, 5, 60),
  // Evidence vantage of IMG_5830-5832: upper terrace northwest of the courtyard looking over the courts toward the colonnade.
  lambdaView("court", [-271.8, 58.8, 4.6], [-261.8, 74.0, 1.4]),
  lambdaView("front", [-299.5, 73.625, 1.7], [-284.2, 73.625, 3.8]),
  lambdaView("entry", [-297.2, 63.2, 1.7], [-283.9, 73.2, 3.0]),
  lambdaView("oblique-sw", [-294, 62.5, 28], [-277.8, 73.6, 5]),
  lambdaView("top", [-277.8, 73.4, 55], [-277.8, 73.6, 0]),
  lambdaView("side-se", [-278, 95, 2.0], [-278, 82.8, 4.3]),
  pano("kappasig-southwest", 36.145603, -86.8053376, 30),
  pano("aepi-southwest", 36.1454598, -86.8056268, 8, 4, 50),
  { name: "fit-aepi-key-front", pos: [-231.6, 1.7, -246.3], target: [-241.72, 1.8, -242.0] },
  { name: "fit-aepi-key-corner", pos: [-230.83, 1.55, -235.88], target: [-232.65, 2.35, -232.3] },
  { name: "fit-aepi-key-service", pos: [-251.39, 1.55, -255.42], target: [-256.62, 2.2, -247.02] },
  { name: "fit-aepi-rear", pos: [-253.91, 1.8, -222.24], target: [-249.15, 1.2, -229.88] },
  { name: "fit-aepi-front-lowcorner", pos: [-249.28, 1.8, -258.29], target: [-247.75, 1.1, -245.38] },
  { name: "fit-aepi-key-aerial", pos: [-241.89, 30, -231.53], target: [-241.89, 0, -231.13] },
  { name: "fit-aepi-roof", pos: [-245.7, 55, -235.0], target: [-245.7, 0, -235.4] },
  { name: "fit-greek-east-bird-south", pos: [mid.x + 30, 45, mid.z - 75], target: [mid.x, 3, mid.z] },
  { name: "fit-greek-east-bird-top", pos: [mid.x, 110, mid.z + 0.5], target: [mid.x, 0, mid.z] },
];

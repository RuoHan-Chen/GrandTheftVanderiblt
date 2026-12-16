import { gridPoint } from "../../../shared/grid";
import type { View } from "../views";

function camera(photo: number | string, u: number, w: number, targetU: number, targetW: number, aim: number): View {
  const [x, z] = gridPoint(58.6, u, w);
  const [tx, tz] = gridPoint(58.6, targetU, targetW);
  return { name: "fit-beta-theta-pi-" + photo, pos: [x, 1.65, z], target: [tx, aim, tz] };
}

export const BETA_THETA_PI_VIEWS = [
  camera(5814, -271, 125, -270.5, 112, 2.3),
  camera(5813, -262, 123, -264, 111, 2),
  camera(5812, -253, 120, -253, 108, 2.1),
  camera(5811, -236, 117, -245, 107, 2.05),
  camera(5816, -287, 121, -276, 112, 2.35),
  camera(5818, -294, 102, -280, 102, 2.1),
  camera(5820, -294, 86, -280, 89, 2.2),
  camera(5822, -288, 87.8, -279, 88.5, 2.1),
  camera(5829, -264, 76, -262, 95, 2.2),
  camera(5839, -238, 90, -247, 96, 1.9),
  camera(5845, -253, 89, -257, 95, 1.9),
  camera("terrace", -261, 117.6, -264.8, 110, 2.05),
  camera("gate", -282.6, 90.82, -275, 90.72, 1.32),
  camera("porch", -266.5, 116.1, -266.45, 108.5, 1.91),
  camera("shelter", -270.54, 88.85, -277.7, 86.8, 1.54),
  camera(5846, -241, 92, -250, 95.5, 1.65),
];

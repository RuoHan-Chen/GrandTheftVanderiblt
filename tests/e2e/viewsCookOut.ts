import { gridPoint } from "../../shared/grid";
import { fitViews } from "./fitViews";
import type { View } from "./views";

/** Eye level match of a web photo, with the camera and its aim on the building grid. */
const from = (n: 1 | 2, [u, w]: [number, number], [v, z]: [number, number], aim: number, hfov: number): View => {
  const [x, zz] = gridPoint(59.1, u, w), [tx, tz] = gridPoint(59.1, v, z);
  return { name: `fit-cook-out-photo${n}`, pos: [x, 1.7, zz], target: [tx, aim, tz], hour: 13, hfov, level: "camera" };
};

// Cook Out (road/way/575898140), on the road to Lower Broadway. The photos are web-front-2026-04 and the first panel of web-exterior-collage.
export const COOK_OUT_VIEWS: View[] = [...fitViews("cook-out", { grid: 59.1, u: 727.5, w: -113.5, reach: 30, height: 6.2 }),
  from(1, [721.5, -133], [726.2, -121], 3.9, 78), from(2, [739.5, -114.5], [730, -119.3], 3.6, 62)];

// Where someone wakes up at Cook Out on Broadway: the one place that says so. Grid meters of the building, as in its fit and its interior plan.
// While the building has no interior registered they arrive outside its front door. Once it has one (shared/interiors), they wake up in a booth.
import { gridPoint } from "./grid";

const GRID = 59.1;
const spot = (u: number, w: number): { x: number; z: number; yaw: number } => {
  const [x, z] = gridPoint(GRID, u, w);
  return { x, z, yaw: ((GRID + 90) * Math.PI) / 180 };
};
/** A plan point of shared/interiors/cookOut.ts, in centimeters. */
const plan = (px: number, py: number): ReturnType<typeof spot> => spot(734 - py / 100, -122 + px / 100);
const AISLE = 276; // between the two rows of booths

export const COOK_OUT = {
  building: "road/way/575898140", // as the interior plan and the loaded road buildings call it
  /** On the lot in front of the steps, facing the front door (+w). Leaving the dining room by a door comes out at that door. */
  outside: spot(720.9, -118.6),
  /** The booth seats on the aisle, the middle of the room first: the first free one is ours. stand: the aisle beside it, for getting up. */
  seats: ([[173, 674], [379, 552], [173, 502], [379, 896], [379, 662], [173, 736], [173, 564], [379, 724], [173, 846], [379, 834], [173, 908], [379, 1006], [173, 392], [173, 1018]] as const)
    .map(([x, y]) => ({ seat: plan(x, y), stand: plan(AISLE, y) })),
};

import { gridPoint } from "../../shared/grid";

type Pt = [number, number];
const rand = (u: number, w: number): Pt => gridPoint(58.8, u, w).map((v) => +v.toFixed(2)) as Pt;

// OSM puts a three-way junction on Rand's corner steps. The floor plan and photo 0622 put it on the lower
// paving, with the walk continuing up the steps between the building and the planter wall.
const JUNCTION = rand(-97.4, 136.3);
const BELOW_STEPS = rand(-97.9, 133.6);
const WALKWAY = [rand(-98, 190), rand(-97.95, 184), rand(-97.95, 138)];
const RAND_WALKS = new Set(["way/259811255", "way/259811256", "way/259811261"]);

// Buttrick Hall west walk: OSM runs it straight down the face over the sunken areaway. The user's photos (user-west-walk-night,
// user-areaway-fence-night) show it against the wall to the south, then curving west round the areaway fence with a planting
// bed between, and back to the junction at the north west corner.
const buttrick = (u: number, w: number): Pt => gridPoint(5.7, u, w).map((v) => +v.toFixed(2)) as Pt;
const BUTTRICK_WEST = "way/1052259456";
const BUTTRICK_ENDS = [buttrick(-238.9, 25.8), buttrick(-285.8, 30.8)] as const;
const BUTTRICK_ROUTE = [[-239.6, 26.7], [-241.5, 27.1], [-257.0, 27.1], [-259.2, 27.9], [-260.8, 30.0], [-262.6, 31.2], [-266.5, 31.4]]
  .map(([u, w]) => buttrick(u!, w!));

function correctButtrick(points: Pt[]): Pt[] {
  const near = (p: Pt, q: Pt): boolean => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5;
  const a = points.findIndex((p) => near(p, BUTTRICK_ENDS[0])), b = points.findIndex((p) => near(p, BUTTRICK_ENDS[1]));
  if (a < 0 || b <= a) return points; // OSM changed: leave it alone rather than guess
  return [...points.slice(0, a + 1), ...BUTTRICK_ROUTE, ...points.slice(b)];
}

// Chaffin Place: OSM's lines cut across beds, walls and buildings. These follow the paving in the city aerials (grid 6.8), over the flights
// of shared/chaffinSite.ts. A number keeps that point of the mapped line, so neighbors still meet.
const CHAFFIN_WALKS: Readonly<Record<string, readonly (number | readonly [u: number, w: number])[]>> = {
  "way/544413665": [0, 1, 2, 3, 4, [-865.2, -177.65], [-862.4, -177.65], [-856.2, -177.65], [-856.2, -158.6], [-857.2, -153.6], [-861.5, -152.6], [-861.55, -136], 10, 11],
  "way/544413675": [0, [-865.2, -208.6], [-848.35, -208.9], [-839.9, -209], [-833.6, -209], [-815, -208.9], 5, 6, 7, 8],
  "way/544413676": [[-815, -208.9], [-815, -200.6], [-815, -197.8], [-815.5, -186], [-819, -177.2], [-823.4, -172.6], [-823.2, -164], [-823.05, -159.2], [-823.05, -154], [-823.2, -147.85], [-823.6, -139.2], [-823.8, -136.3], 7, 8, 9, 10],
  "way/544413677": [[-823.2, -164], [-829, -159.8], [-833, -157.7], [-843, -156.9], [-846.7, -156.4], [-850.5, -157], [-856.2, -158.6]],
  "way/544413678": [[-823.2, -147.85], [-825, -147.85], [-828.6, -147.85], [-836, -148.6], [-839.2, -150.95], [-843.2, -150.95], [-846.7, -152.4], [-846.7, -156.4]],
  "way/544413679": [[-843.2, -150.95], [-843, -156.9]],
  "way/544413680": [[-856.2, -177.65], [-849.7, -178.9], [-838.2, -180.4], [-834.8, -180.45], [-831, -180.45], [-829.6, -180.05], [-827.9, -178.35], [-826.2, -176.7], [-823.4, -172.6]],
  "way/544413681": [[-833.6, -209], [-834, -203.6], [-837, -199.5], [-838.4, -193], [-838.2, -185.5], [-838.2, -180.4]],
  "way/544413682": [[-838.2, -185.5], [-843.4, -189.3], [-848.3, -193.5], [-848.35, -201], [-848.35, -205.7], [-848.35, -208.9]],
  "way/544413683": [[-848.3, -193.5], [-850.6, -186], [-851, -181.5], [-849.7, -178.9]],
  "way/544413684": [[-865.2, -208.6], [-865.2, -177.65]],
  "way/544413687": [0, [-823.8, -136.3]],
  "way/544413691": [[-819, -177.2], [-813.8, -174.45], [-810.8, -174.45], [-804.3, -172.7], 3, 4],
  "way/544413692": [[-804.3, -172.7], [-793.8, -172.3], [-790.2, -172.3], 1],
};

export function correctPath(id: string, points: Pt[]): Pt[] {
  const chaffin = CHAFFIN_WALKS[id];
  if (chaffin) return chaffin.map((p) => typeof p === "number" ? points[p]! : gridPoint(6.8, ...p as [number, number]).map((v) => +v.toFixed(2)) as Pt);
  if (id === BUTTRICK_WEST) return correctButtrick(points);
  if (!RAND_WALKS.has(id)) return points;
  return points.flatMap((p): Pt[] => {
    if (Math.hypot(p[0] - JUNCTION[0], p[1] - JUNCTION[1]) > 0.5) return [p];
    return id === "way/259811255" ? [...WALKWAY, BELOW_STEPS] : [BELOW_STEPS];
  });
}

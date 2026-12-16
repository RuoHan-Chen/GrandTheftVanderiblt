import { BETA, BETA_PAVILION } from "./beta-theta-pi";
import type { FittedDoor, Override, Slab } from "../buildingSpecs";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// Greek row east block between 24th Ave S (now a footpath) and Vanderbilt Pl (data/reference/greek-east).
// Each house keeps its own lidar grid: +u runs ENE (bearing about 59), +w runs SSE toward Vanderbilt Pl.
// Heights from the raw lidar grid (0.5 m cells, bldg05 minus dtm). Letters, crests and flags are left off.
// The 24th Ave S Street View is 2021 construction imagery, so the Lambda Chi and AEPi east sides are estimates.

const house = (grid: number, massing: Omit<NonNullable<Override["massing"]>, "grid">, extra: Partial<Override> = {}): Override => ({
  family: "F7", recipe: "greek-east", levels: 2, floorHeight: 3.2, wall: "brick_peabody", trim: "white_column", roof: "gable", parapet: false,
  parts: [], confidence: "medium", needsPhoto: false, massing: { grid, baseH: 0, ...massing }, ...extra,
});

const post = (u: number, w: number, h: number, tone: Slab["tone"] = "white"): Slab => ({ u: [u - 0.13, u + 0.13], w: [w - 0.13, w + 0.13], h, tone });

// Lambda Chi Alpha: two storey brick, main gable running NNW-SSE (lidar ridge 10 m at u -279.5) with its gable end toward
// Vanderbilt Pl. Front to 24th Ave S with a centre entry under a one storey porch roof (lidar 4 m; the OSM recess is not in the lidar), a cross gable
// (ridge 9 m) and two one storey porches (lidar 4 m) on the ENE side.
const LAMBDA_CHI: Override = house(59.1, {
  volumes: [
    { u: [-286, -273], w: [63.7, 83.6], eave: 7.2, roof: "gable", ridge: 2.7, ridgeAlong: "w", roofColor: "slate" },
    { u: [-273, -270.3], w: [68.5, 78.5], eave: 6.8, roof: "gable", ridge: 2.2, ridgeAlong: "u", roofColor: "slate" },
    { u: [-273, -270.3], w: [63.7, 68.5], eave: 3.6, roof: "flat", roofColor: "slate", floors: 1 },
    { u: [-273, -270.3], w: [78.5, 83.6], eave: 3.6, roof: "flat", roofColor: "slate", floors: 1 },
  ],
  slabs: [
    { u: [-287.6, -286], w: [69.4, 76.6], y0: 3.4, h: 0.3, tone: "white" }, // one storey entry porch roof (lidar 4 m)
    post(-287.4, 69.7, 3.4), post(-287.4, 76.3, 3.4),
  ],
  doors: [{ u: -286, w: 73, y: 0, width: 1.2, height: 2.4, flip: true, fanlight: true }],
});

// Alpha Epsilon Pi: two storey brick with grey low hip roofs (satellite), main body 7 to 8 m, a lower east end and a one storey
// wing toward Vanderbilt Pl (lidar 5 to 6 m), and a white octagonal glazed conservatory with a lantern roof at the south-west
// corner (placed from the Street View bearing, the lidar predates or misses it, so its size is a photo estimate).
const AEPI: Override = house(58.1, {
  volumes: [
    { u: [-346.5, -326], w: [64.3, 73.8], eave: 6.6, roof: "hip", ridge: 1.4, ridgeAlong: "u", roofColor: "slate" },
    { u: [-326, -319.3], w: [62.5, 73.8], eave: 4.6, roof: "hip", ridge: 1.3, ridgeAlong: "w", roofColor: "slate" },
    { u: [-332.7, -326], w: [62.5, 64.3], eave: 3.4, roof: "flat", roofColor: "slate", floors: 1 },
    { u: [-340.4, -325.9], w: [73.8, 77.7], eave: 4.4, roof: "hip", ridge: 0.8, ridgeAlong: "u", roofColor: "slate", floors: 1 },
    { u: [-345.9, -340.7], w: [74.9, 80.1], eave: 3.0, roof: "hip", ridge: 1.3, ridgeAlong: "u", solidWall: "white", glazedHip: true, chamfer: 1.5, floors: 1 },
  ],
  slabs: [{ u: [-341.4, -327.5], w: [77.7, 79.4], y0: 3.4, h: 0.25, tone: "white" }], // terrace roof along the wing (lidar 4 m)
  doors: [{ u: -333, w: 77.7, y: 0, width: 1.1, height: 2.3, axis: "w", glazed: true }],
});

// Kappa Sigma: two storey brick. A cross gable body (ridge 10 m along u at w 111) with a front wing toward Vanderbilt Pl.
// The front has a brick stair tower with a glazed clerestory and a white cornice (lidar 9 m flat) on its west half, and a white
// sided upper storey with a gable and oculus over an arched brick loggia on its east half, with a brick-walled patio in front
// (Street View Jan 2025). A lower 1.5 storey wing runs north (lidar 5 to 7 m).
const KAPPA_SIGMA: Override = house(60.2, {
  volumes: [
    { u: [-323.7, -306.6], w: [104.5, 117.5], eave: 7.4, roof: "gable", ridge: 2.6, ridgeAlong: "u", roofColor: "slate" },
    { u: [-315.2, -305.6], w: [95.7, 104.5], eave: 5.2, roof: "gable", ridge: 1.9, ridgeAlong: "w", roofColor: "slate" },
    { u: [-320, -314.2], w: [117.5, 123.4], eave: 7.8, roof: "gable", ridge: 2.2, ridgeAlong: "w", roofColor: "slate" },
    { u: [-320, -314.6], w: [123.4, 127.4], eave: 9.0, roof: "flat", roofColor: "slate", solidWall: "brick" },
    { u: [-314.2, -307.6], w: [117.5, 124.6], eave: 3.6, roof: "flat", roofColor: "slate", floors: 1 },
    { u: [-314.2, -307.6], w: [117.5, 124.6], y0: 3.6, eave: 7.0, roof: "gable", ridge: 1.4, ridgeAlong: "w", roofColor: "slate", solidWall: "white", gableTone: "white", floors: 1 },
  ],
  slabs: [
    { u: [-320.1, -314.5], w: [123.3, 127.5], y0: 8.0, h: 0.9, tone: "glass" }, // tower clerestory
    { u: [-320.25, -314.35], w: [123.15, 127.65], y0: 8.9, h: 0.35, tone: "white" }, // tower cornice
    { u: [-314.2, -307.6], w: [124.6, 124.75], y0: 3.3, h: 0.35, tone: "white" }, // loggia cornice
    // brick-walled patio in front of the loggia (approximate, from Street View)
    { u: [-312.5, -303.5], w: [132.7, 133], h: 0.9, tone: "brick", cap: true },
    { u: [-303.8, -303.5], w: [124.8, 133], h: 0.9, tone: "brick", cap: true },
  ],
  featureWindows: [
    { u: -310.9, w: 124.62, y: 7.3, width: 0.7, height: 0.7, axis: "w", round: true },
    ...[-312.6, -309.2].map((u) => ({ u, w: 124.62, y: 4.4, width: 1.0, height: 1.6, axis: "w" as const })),
  ],
  doors: [
    { u: -317.1, w: 127.4, y: 0, width: 1.0, height: 2.3, axis: "w", glazed: true },
    ...[-312.6, -309.2].map((u): FittedDoor => ({ u, w: 124.6, y: 0, width: 2.4, height: 2.9, axis: "w", arch: 1.2, glazed: true })), // loggia arches
  ],
});

export const GREEK_EAST: Record<string, Override> = {
  "way/544597201": BETA,
  "way/1052259459": BETA_PAVILION,
  "way/1052259460": LAMBDA_CHI,
  "way/544597235": AEPI,
  "way/1052134889": KAPPA_SIGMA,
};

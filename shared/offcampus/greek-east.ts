import type { Boulder, FeatureWindow, Override, Slab } from "../buildingSpecs";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// Greek row east block between 24th Ave S (now a footpath) and Vanderbilt Pl (data/reference/greek-east).
// Each house keeps its own lidar grid: +u runs ENE (bearing about 59), +w runs SSE toward Vanderbilt Pl.
// Heights from the raw lidar grid (0.5 m cells, bldg05 minus dtm). Letters, crests and flags are left off.
// The 24th Ave S Street View is 2021 construction imagery, so the Lambda Chi and AEPi east sides are estimates.

const house = (grid: number, massing: Omit<NonNullable<Override["massing"]>, "grid">, extra: Partial<Override> = {}): Override => ({
  family: "F7", recipe: "greek-east", levels: 2, floorHeight: 3.2, wall: "brick_peabody", trim: "white_column", roof: "gable", parapet: false,
  parts: [], confidence: "medium", needsPhoto: false, massing: { grid, baseH: 0, ...massing }, ...extra,
});


// Beta Theta Pi: low mid-century brick ranch house. Verified against the user's Jan 2025 Vanderbilt Place view,
// the current street-level chapter photograph, and Jun 2019 rear/side Street View. The permanent architecture is a
// one-storey red brick hip-roofed house with a deep white fascia, grouped white sash windows, stone corner accents,
// a recessed dark wood entry, long timber benches, foundation shrubs and the separate dark timber pergola. Temporary
// construction fences, equipment and excavation visible in 2019 imagery are deliberately excluded. LiDAR and the
// street photographs agree that this is low-slung rather than a regular two-storey colonial block; the roof peak is
// kept roughly twice player height while the wall remains domestic in scale.
const betaWindow = (u: number, w: number, axis: "u" | "w", flip: boolean, width = 1.35, height = 1.28, y = 0.7): FeatureWindow =>
  ({ u, w, y, width: width * 1.2, height: height * 1.08, axis, flip, columns: 3, rows: 2, depth: 0.14, trim: 0.075, recessed: 0.04, trimTone: "white", glassTone: "towerGlass", muntinTone: "white", muntinWidth: 0.032 });

const betaPost = (u: number, w: number, h: number, size: number, tone: Slab["tone"], y0 = 0): Slab =>
  ({ u: [u - size / 2, u + size / 2], w: [w - size / 2, w + size / 2], y0, h, tone });

const betaFence = (u0: number, u1: number, w: number): Slab[] => {
  const count = Math.max(2, Math.floor((u1 - u0) / 0.38));
  return [
    ...Array.from({ length: count + 1 }, (_, i): Slab => betaPost(u0 + (u1 - u0) * i / count, w, 0.9, 0.035, "iron", 0.04)),
    { u: [u0, u1], w: [w - 0.025, w + 0.025], y0: 0.38, h: 0.045, tone: "iron" },
    { u: [u0, u1], w: [w - 0.025, w + 0.025], y0: 0.84, h: 0.05, tone: "iron" },
  ];
};

const betaTerraceWall = (cu: number, cw: number, radius: number, a0: number, a1: number): Slab[] => {
  const count = 12;
  const points = Array.from({ length: count + 1 }, (_, i): [number, number] => {
    const a = (a0 + (a1 - a0) * i / count) * Math.PI / 180;
    return [cu + radius * Math.cos(a), cw + radius * Math.sin(a)];
  });
  return points.slice(1).map(([bu, bw], i): Slab => {
    const [au, aw] = points[i]!;
    const u = (au + bu) / 2, w = (aw + bw) / 2, half = Math.hypot(bu - au, bw - aw) / 2 + 0.09;
    return { u: [u - half, u + half], w: [w - 0.09, w + 0.09], h: 0.46, turn: Math.atan2(bw - aw, bu - au) * 180 / Math.PI, tone: "cobble2", cap: true, capTone: "cobble2", ashlar: true, onGround: true };
  });
};

const betaChair = (u: number, w: number): Slab[] => [
  { u: [u - 0.31, u + 0.31], w: [w - 0.28, w + 0.28], y0: 0.34, h: 0.08, tone: "paving" },
  { u: [u - 0.33, u + 0.33], w: [w - 0.34, w - 0.27], y0: 0.4, h: 0.74, tone: "paving" },
  { u: [u - 0.37, u - 0.29], w: [w - 0.28, w + 0.28], y0: 0.5, h: 0.07, tone: "paving" },
  { u: [u + 0.29, u + 0.37], w: [w - 0.28, w + 0.28], y0: 0.5, h: 0.07, tone: "paving" },
  { u: [u - 0.25, u - 0.18], w: [w - 0.2, w + 0.2], y0: 0.04, h: 0.32, tone: "door" },
  { u: [u + 0.18, u + 0.25], w: [w - 0.2, w + 0.2], y0: 0.04, h: 0.32, tone: "door" },
];

const betaHedgeRow = (u0: number, u1: number, w: number, seed0: number): Boulder[] => {
  const count = Math.max(1, Math.floor((u1 - u0) / 1.02));
  return Array.from({ length: count }, (_, i): Boulder => ({
    u: u0 + (u1 - u0) * (i + 0.5) / count,
    w: w + ((i % 3) - 1) * 0.08,
    size: [1.5 + (i % 2) * 0.18, 0.45 + (i % 3) * 0.035, 0.78 + ((i + 1) % 2) * 0.08],
    turn: ((i * 23 + seed0) % 29) - 14,
    kind: "hedge",
    seed: seed0 + i,
  }));
};

const BETA_PERGOLA_U: [number, number] = [-286.9, -280.15];
const BETA_PERGOLA_W: [number, number] = [102.45, 108.55];
const BETA_PERGOLA_RIDGE_W = (BETA_PERGOLA_W[0] + BETA_PERGOLA_W[1]) / 2;
const BETA_PORCH_FLOOR = 0.38;

const betaMegaWindow = (u: number, w: number, axis: "u" | "w", flip: boolean, width: number, height: number, y: number, columns: number, rows = 4): FeatureWindow => ({
  u, w, y, width, height, axis, flip, columns, rows, depth: 0.12, trim: 0.06, recessed: 0.035,
  trimTone: "white", glassTone: "glass", muntinTone: "white", muntinWidth: 0.027,
});

const betaMegaQuoins = (u: number, w: number, axis: "u" | "w", flip: boolean): Slab[] => {
  const heights = [0.42, 0.31, 0.48, 0.36, 0.52, 0.33, 0.44, 0.30];
  const out: Slab[] = [];
  let y = 0.04;
  for (const [i, h] of heights.entries()) {
    const tone = i % 5 === 2 ? "cobble2" : "lambdaStone";
    const width = [0.21, 0.30, 0.25, 0.32, 0.20, 0.29, 0.23, 0.31, 0.22][i]!;
    const depth = [0.035, 0.060, 0.045, 0.058, 0.035, 0.064, 0.044, 0.054, 0.036][i]!;
    const shift = [0.045, -0.055, 0.07, -0.035, 0.06, -0.065, 0.04, -0.05, 0.055][i]!;
    if (axis === "w") out.push({ u: [u + shift - width / 2, u + shift + width / 2], w: flip ? [w - depth, w + 0.012] : [w - 0.012, w + depth], y0: y, h, tone });
    else out.push({ u: flip ? [u - depth, u + 0.012] : [u - 0.012, u + depth], w: [w + shift - width / 2, w + shift + width / 2], y0: y, h, tone });
    y += h + [0.035, 0.055, 0.025, 0.07, 0.04, 0.06, 0.03, 0.05, 0.04][i]!;
  }
  return out;
};

const betaMegaPier = (u: number, w: number): Slab[] => [
  { u: [u - 0.27, u + 0.27], w: [w - 0.27, w + 0.27], y0: 0.08, h: 3.08, tone: "brick" },
  { u: [u - 0.31, u + 0.31], w: [w - 0.31, w + 0.31], y0: 0.02, h: 0.18, tone: "stone" },
];

const betaMegaBench = (u: number, w: number, width: number): Slab[] => [
  { u: [u - width / 2, u + width / 2], w: [w + 0.08, w + 0.43], y0: 0.52, h: 0.09, tone: "door" },
  { u: [u - width / 2, u + width / 2], w: [w + 0.10, w + 0.15], y0: 0.62, h: 0.34, tone: "door" },
  { u: [u - width / 2 + 0.18, u - width / 2 + 0.28], w: [w + 0.16, w + 0.38], y0: 0.08, h: 0.44, tone: "door" },
  { u: [u + width / 2 - 0.28, u + width / 2 - 0.18], w: [w + 0.16, w + 0.38], y0: 0.08, h: 0.44, tone: "door" },
];

const betaMegaTerraceWall = (cu: number, cw: number, radius: number, a0: number, a1: number): Slab[] => {
  const count = 16;
  const points = Array.from({ length: count + 1 }, (_, i): [number, number] => {
    const a = (a0 + (a1 - a0) * i / count) * Math.PI / 180;
    return [cu + radius * Math.cos(a), cw + radius * Math.sin(a)];
  });
  return points.slice(1).map(([bu, bw], i): Slab => {
    const [au, aw] = points[i]!;
    const u = (au + bu) / 2, w = (aw + bw) / 2, half = Math.hypot(bu - au, bw - aw) / 2 + 0.08;
    return { u: [u - half, u + half], w: [w - 0.11, w + 0.11], h: 0.40, turn: Math.atan2(bw - aw, bu - au) * 180 / Math.PI, tone: "cobble2", cap: true, capTone: "limestone", ashlar: true, onGround: true };
  });
};

const betaMegaFenceU = (u0: number, u1: number, w: number, base = 0.16): Slab[] => {
  const pickets: Slab[] = [];
  for (let u = u0; u <= u1 + 0.01; u += 0.38) pickets.push({ u: [u - 0.026, u + 0.026], w: [w - 0.018, w + 0.018], y0: base, h: 1.46, tone: "iron" });
  return [
    ...pickets,
    { u: [u0, u1], w: [w - 0.025, w + 0.025], y0: base + 0.22, h: 0.06, tone: "iron" },
    { u: [u0, u1], w: [w - 0.025, w + 0.025], y0: base + 1.32, h: 0.07, tone: "iron" },
  ];
};

const betaMegaFenceW = (u: number, w0: number, w1: number, base = 0.16): Slab[] => {
  const pickets: Slab[] = [];
  for (let w = w0; w <= w1 + 0.01; w += 0.38) pickets.push({ u: [u - 0.026, u + 0.026], w: [w - 0.018, w + 0.018], y0: base, h: 1.46, tone: "iron" });
  return [
    ...pickets,
    { u: [u - 0.025, u + 0.025], w: [w0, w1], y0: base + 0.22, h: 0.06, tone: "iron" },
    { u: [u - 0.025, u + 0.025], w: [w0, w1], y0: base + 1.32, h: 0.07, tone: "iron" },
  ];
};

const betaMegaServiceDoor = (u: number, w: number, axis: "u" | "w", flip: boolean, y = 0.52): Slab[] => {
  const width = 0.92;
  const panel: Slab = axis === "w"
    ? { u: [u - width / 2, u + width / 2], w: flip ? [w - 0.06, w + 0.015] : [w - 0.015, w + 0.06], y0: y, h: 2.02, tone: "white" }
    : { u: flip ? [u - 0.06, u + 0.015] : [u - 0.015, u + 0.06], w: [w - width / 2, w + width / 2], y0: y, h: 2.02, tone: "white" };
  const slit: Slab = axis === "w"
    ? { u: [u - 0.055, u + 0.055], w: flip ? [w - 0.075, w - 0.055] : [w + 0.055, w + 0.075], y0: y + 0.42, h: 1.22, tone: "lambdaShadow" }
    : { u: flip ? [u - 0.075, u - 0.055] : [u + 0.055, u + 0.075], w: [w - 0.055, w + 0.055], y0: y + 0.42, h: 1.22, tone: "lambdaShadow" };
  return [panel, slit];
};

const betaMegaChair = (u: number, w: number, lift = 0): Slab[] => [
  { u: [u - 0.34, u + 0.34], w: [w - 0.28, w + 0.28], y0: lift + 0.34, h: 0.08, tone: "woodOrange" },
  { u: [u - 0.35, u + 0.35], w: [w - 0.33, w - 0.25], y0: lift + 0.42, h: 0.74, tone: "woodOrange" },
  { u: [u - 0.43, u - 0.31], w: [w - 0.28, w + 0.28], y0: lift + 0.52, h: 0.07, tone: "woodOrange" },
  { u: [u + 0.31, u + 0.43], w: [w - 0.28, w + 0.28], y0: lift + 0.52, h: 0.07, tone: "woodOrange" },
  { u: [u - 0.24, u - 0.16], w: [w - 0.18, w + 0.18], y0: lift + 0.03, h: 0.32, tone: "door" },
  { u: [u + 0.16, u + 0.24], w: [w - 0.18, w + 0.18], y0: lift + 0.03, h: 0.32, tone: "door" },
];

const betaMegaPergolaRafters = (): Slab[] => {
  const out: Slab[] = [];
  const ridgeY = 2.86;
  for (let ui = 0; ui < 13; ui++) {
    const u = BETA_PERGOLA_U[0] + 0.34 + ui * (BETA_PERGOLA_U[1] - BETA_PERGOLA_U[0] - 0.68) / 12;
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const step = 0.56;
        const wc = BETA_PERGOLA_RIDGE_W + side * (j + 0.5) * step;
        const y = ridgeY - Math.abs(wc - BETA_PERGOLA_RIDGE_W) * 0.26;
        out.push({ u: [u - 0.045, u + 0.045], w: [wc - step * 0.42, wc + step * 0.42], y0: y, h: 0.055, tone: "woodOrange" });
      }
    }
  }
  return out;
};

const betaMegaHoop = (u: number, w: number, inward: 1 | -1): Slab[] => [
  { u: [u - 0.075, u + 0.075], w: [w - 0.075, w + 0.075], onGround: true, h: 3.12, tone: "iron" },
  { u: inward > 0 ? [u, u + 0.58] : [u - 0.58, u], w: [w - 0.045, w + 0.045], y0: 3.22, h: 0.09, tone: "iron" },
  { u: [u + inward * 0.58 - 0.04, u + inward * 0.58 + 0.04], w: [w - 0.82, w + 0.82], y0: 2.62, h: 1.02, tone: "towerGlassPale" },
  { u: [u + inward * 0.58 - 0.055, u + inward * 0.58 + 0.055], w: [w - 0.88, w + 0.88], y0: 3.58, h: 0.07, tone: "white" },
  { u: [u + inward * 0.58 - 0.055, u + inward * 0.58 + 0.055], w: [w - 0.88, w + 0.88], y0: 2.55, h: 0.07, tone: "white" },
  { u: [u + inward * 0.58 - 0.055, u + inward * 0.58 + 0.055], w: [w - 0.88, w - 0.81], y0: 2.55, h: 1.10, tone: "white" },
  { u: [u + inward * 0.58 - 0.055, u + inward * 0.58 + 0.055], w: [w + 0.81, w + 0.88], y0: 2.55, h: 1.10, tone: "white" },
  { u: [u + inward * 0.58 - 0.24, u + inward * 0.58 + 0.24], w: [w - 0.18, w + 0.18], y0: 2.96, h: 0.045, tone: "iron" },
];

const BETA: Override = house(58.6, {
  closedEaves: true,
  volumes: [
    // Low rear service strip, deep west cross-wing, long east wing and recessed entry back wall.
    { u: [-279.35, -270.1], w: [92.82, 95.0], eave: 3.44, roof: "hip", ridge: 0.82, ridgeAlong: "u", roofColor: "lambdaSlate", floors: 1, omitBands: true, roofSoffit: true, sideOver: 0.48, endOver: 0.48 },
    { u: [-279.35, -270.1], w: [95.0, 112.3], eave: 3.55, roof: "gable", ridge: 1.56, ridgeAlong: "w", roofColor: "lambdaSlate", floors: 1, omitBands: true, roofSoffit: true, sideOver: 0.64, endOver: 0.64 },
    { u: [-270.1, -245.42], w: [96.42, 108.05], eave: 3.46, roof: "flat", omitRoof: true, roofColor: "lambdaSlate", floors: 1, omitBands: true },
    { u: [-270.1, -260.5], w: [108.05, 110.55], eave: 3.34, roof: "flat", omitRoof: true, roofColor: "lambdaSlate", floors: 1, omitBands: true },
  ],
  interlockingRoof: {
    eave: 3.46,
    tone: "lambdaSlate",
    step: 0.18,
    overhang: 0.34,
    hip: { u: [-270.1, -245.42], w: [96.42, 108.05], ridge: 1.48, ridgeAlong: "u", hipInset: 2.2 },
    gables: [],
  },
  featureWindows: [
    // Recessed porch back wall: a large grouped window beside the door, not a uniform stock bay.
    betaMegaWindow(-262.15, 110.59, "w", false, 2.05, 1.38, 1.12, 4),
    betaMegaWindow(-268.42, 110.59, "w", false, 0.62, 1.58, 0.98, 1, 3),
    // Long Vanderbilt Place sunroom elevation: tall grouped white multi-pane windows stepping with the facade rhythm.
    betaMegaWindow(-257.45, 108.09, "w", false, 2.18, 1.48, 1.32, 4),
    betaMegaWindow(-253.15, 108.09, "w", false, 2.18, 1.48, 1.34, 4),
    betaMegaWindow(-249.05, 108.09, "w", false, 2.02, 1.44, 1.38, 4),
    betaMegaWindow(-246.55, 108.09, "w", false, 1.38, 1.34, 1.44, 3),
    // West side toward 24th Ave: three separated groups with brick between them.
    betaMegaWindow(-279.39, 98.0, "u", true, 1.42, 1.40, 0.96, 3),
    betaMegaWindow(-279.39, 103.15, "u", true, 1.48, 1.42, 0.96, 3),
    betaMegaWindow(-279.39, 108.55, "u", true, 1.48, 1.42, 0.96, 3),
    // Mostly blank east end: only the two small high groups visible in the user photograph.
    betaMegaWindow(-245.39, 102.7, "u", false, 1.05, 1.10, 1.68, 2, 3),
    betaMegaWindow(-245.39, 105.5, "u", false, 1.05, 1.10, 1.68, 2, 3),
    // Rear east wing: large grouped windows separated by service doors and brick bays.
    betaMegaWindow(-266.2, 96.39, "w", true, 2.05, 1.44, 1.20, 4),
    betaMegaWindow(-260.7, 96.39, "w", true, 2.05, 1.44, 1.24, 4),
    betaMegaWindow(-253.4, 96.39, "w", true, 2.05, 1.44, 1.32, 4),
    // Short rear service strip at the west end.
    betaMegaWindow(-276.2, 92.79, "w", true, 1.55, 1.32, 0.92, 3),
    betaWindow(-272.2, 92.79, "w", true, 0.9, 1.05, 0.95),
  ],
  doors: [
    // Interactive doorway is invisible because the solid timber leaves are modelled explicitly below.
    { u: -265.8, w: 110.58, y: BETA_PORCH_FLOOR, width: 1.82, height: 2.05, axis: "w", visual: false },
  ],
  walks: [
    { points: [[-265.8, 110.8], [-265.8, 119.4]], width: 2.25, tone: "sidewalk" },
    { points: [[-279.6, 103.8], [-286.2, 103.8]], width: 1.8, tone: "sidewalk" },
    { points: [[-278.8, 95.55], [-246.0, 95.55]], width: 1.65, tone: "sidewalk" },
    { points: [[-244.2, 109.0], [-243.8, 104.0], [-244.0, 98.8], [-246.2, 95.3], [-252.6, 94.2]], width: 1.55, tone: "sidewalk" },
    { points: [[-269.0, 94.8], [-275.8, 94.55], [-279.8, 98.0], [-282.8, 102.6], [-283.5, 106.4]], width: 1.7, tone: "sidewalk" },
    { points: [[-256.9, 81.7], [-256.9, 84.2], [-259.4, 87.8]], width: 1.45, tone: "sidewalk" },
  ],
  groundPaint: [
    { tone: "mulch", points: [[-279.3, 112.35], [-269.65, 112.35], [-269.65, 113.55], [-279.3, 113.55]], layer: 1 },
    { tone: "mulch", points: [[-259.8, 108.45], [-245.45, 108.45], [-245.45, 109.8], [-259.8, 109.8]], layer: 1 },
    { tone: "patio", points: [[BETA_PERGOLA_U[0] - 0.25, BETA_PERGOLA_W[0] - 0.2], [BETA_PERGOLA_U[1] + 0.25, BETA_PERGOLA_W[0] - 0.2], [BETA_PERGOLA_U[1] + 0.25, BETA_PERGOLA_W[1] + 0.2], [BETA_PERGOLA_U[0] - 0.25, BETA_PERGOLA_W[1] + 0.2]], layer: 1 },
    { tone: "patio", points: [[-267.8, 110.68], [-260.4, 110.68], [-259.6, 113.35], [-266.6, 113.95]], layer: 1 },
    { tone: "patio", points: [[-280.2, 94.0], [-276.2, 94.0], [-276.2, 108.4], [-280.2, 108.4]], layer: 1 },
    { tone: "patio", points: [[-270.0, 94.2], [-267.0, 94.2], [-264.0, 88.0], [-266.6, 87.6]], layer: 1 },
    // Rear half-court surface and simple permanent line work verified in the user courtyard photographs and satellite view.
    { tone: "paving", points: [[-276.0, 82.6], [-253.2, 82.6], [-253.2, 93.7], [-276.0, 93.7]], layer: 1 },
    { tone: "recLine", points: [[-264.72, 82.85], [-264.48, 82.85], [-264.48, 93.45], [-264.72, 93.45]], layer: 2 },
    { tone: "recLine", points: [[-275.65, 87.93], [-253.55, 87.93], [-253.55, 88.17], [-275.65, 88.17]], layer: 2 },
    { tone: "recLine", points: [[-271.88, 82.85], [-271.56, 82.85], [-271.56, 93.45], [-271.88, 93.45]], layer: 2 },
    { tone: "recLine", points: [[-257.72, 82.85], [-257.40, 82.85], [-257.40, 93.45], [-257.72, 93.45]], layer: 2 },
    { tone: "recLine", points: [[-275.85, 82.72], [-253.35, 82.72], [-253.35, 82.90], [-275.85, 82.90]], layer: 2 },
    { tone: "recLine", points: [[-275.85, 93.40], [-253.35, 93.40], [-253.35, 93.58], [-275.85, 93.58]], layer: 2 },
    { tone: "recLine", points: [[-275.90, 82.72], [-275.72, 82.72], [-275.72, 93.58], [-275.90, 93.58]], layer: 2 },
    { tone: "recLine", points: [[-253.48, 82.72], [-253.30, 82.72], [-253.30, 93.58], [-253.48, 93.58]], layer: 2 },
  ],
  slabs: [
    // Thin cream fascia lines. These are deliberately narrow; the deep shadow comes from the roof overhang, not a beam.
    { u: [-279.35, -270.1], w: [112.25, 112.43], y0: 3.42, h: 0.11, tone: "white" },
    { u: [-270.16, -260.44], w: [112.52, 112.74], y0: 3.14, h: 0.12, tone: "white" },
    { u: [-270.16, -245.42], w: [107.99, 108.17], y0: 3.34, h: 0.11, tone: "white" },
    { u: [-279.43, -279.29], w: [95.0, 112.3], y0: 3.42, h: 0.11, tone: "white" },
    { u: [-245.56, -245.42], w: [96.42, 108.05], y0: 3.34, h: 0.11, tone: "white" },
    // Irregular limestone corner blocks on the principal masonry corners.
    ...betaMegaQuoins(-279.23, 112.34, "w", false),
    ...betaMegaQuoins(-270.22, 112.34, "w", false),
    ...betaMegaQuoins(-279.28, 98.2, "u", true),
    ...betaMegaQuoins(-279.28, 108.7, "u", true),
    ...betaMegaQuoins(-245.48, 107.9, "u", false),
    ...betaMegaQuoins(-245.48, 96.7, "u", false),
    // White downspouts at the photographed bay divisions.
    betaPost(-276.1, 112.46, 3.26, 0.065, "white", 0.12),
    betaPost(-271.2, 112.46, 3.26, 0.065, "white", 0.12),
    betaPost(-260.2, 108.18, 3.18, 0.065, "white", 0.20),
    betaPost(-255.2, 108.18, 3.18, 0.065, "white", 0.20),
    betaPost(-247.0, 108.18, 3.18, 0.065, "white", 0.20),
    // Recessed covered front porch: exposed aggregate floor, brick supports, shallow roof deck, ceiling and thin fascia.
    { u: [-270.05, -260.45], w: [110.50, 112.56], y0: 0.26, h: 0.12, tone: "patio", facadeGrade: true, foundation: true },
    { u: [-267.65, -263.95], w: [112.56, 113.02], y0: 0.15, h: 0.09, tone: "patio", foundation: true },
    ...betaMegaPier(-269.88, 112.08),
    ...betaMegaPier(-260.72, 112.08),
    { u: [-270.14, -260.36], w: [110.42, 112.72], y0: 3.02, h: 0.09, tone: "white" },
    { u: [-270.22, -260.28], w: [110.36, 112.78], y0: 3.11, h: 0.11, tone: "lambdaSlate" },
    { u: [-270.18, -270.04], w: [110.42, 112.72], y0: 3.15, h: 0.095, tone: "white" },
    { u: [-260.50, -260.36], w: [110.42, 112.72], y0: 3.15, h: 0.095, tone: "white" },
    { u: [-270.04, -269.94], w: [110.55, 112.50], y0: 0.38, h: 2.62, tone: "lambdaBrick" },
    { u: [-260.62, -260.52], w: [110.55, 112.50], y0: 0.38, h: 2.62, tone: "lambdaBrick" },
    { u: [-269.95, -267.42], w: [110.52, 110.59], y0: 0.38, h: 2.55, tone: "lambdaBrick" },
    { u: [-267.42, -264.20], w: [110.51, 110.57], y0: 2.50, h: 0.42, tone: "lambdaBrick" },
    // Dark solid timber double door, centre stile, panel lines and narrow side glazing.
    { u: [-266.73, -265.84], w: [110.54, 110.63], y0: BETA_PORCH_FLOOR, h: 2.05, tone: "woodOrange" },
    { u: [-265.76, -264.87], w: [110.54, 110.63], y0: BETA_PORCH_FLOOR, h: 2.05, tone: "woodOrange" },
    { u: [-265.86, -265.74], w: [110.52, 110.66], y0: BETA_PORCH_FLOOR - 0.02, h: 2.10, tone: "iron" },
    { u: [-266.52, -265.98], w: [110.62, 110.66], y0: 1.12, h: 0.035, tone: "lambdaShadow" },
    { u: [-266.52, -265.98], w: [110.62, 110.66], y0: 1.70, h: 0.035, tone: "lambdaShadow" },
    { u: [-265.62, -265.08], w: [110.62, 110.66], y0: 1.12, h: 0.035, tone: "lambdaShadow" },
    { u: [-265.62, -265.08], w: [110.62, 110.66], y0: 1.70, h: 0.035, tone: "lambdaShadow" },
    { u: [-267.28, -266.86], w: [110.53, 110.64], y0: BETA_PORCH_FLOOR + 0.12, h: 1.78, tone: "towerGlass" },
    { u: [-264.74, -264.32], w: [110.53, 110.64], y0: BETA_PORCH_FLOOR + 0.12, h: 1.78, tone: "towerGlass" },
    // Thin black handrails flanking the shallow porch step.
    ...[-267.55, -264.05].flatMap((u): Slab[] => [
      { u: [u - 0.025, u + 0.025], w: [111.10, 112.48], y0: 0.98, h: 0.055, tone: "iron" },
      betaPost(u, 111.18, 0.88, 0.048, "iron", 0.28),
      betaPost(u, 112.28, 0.88, 0.048, "iron", 0.28),
    ]),
    // Dark timber benches below the large front window groups.
    ...betaMegaBench(-262.15, 110.64, 2.35),
    ...betaMegaBench(-257.45, 108.13, 2.45),
    ...betaMegaBench(-253.15, 108.13, 2.45),
    // Curved pale stone planter and retaining edge in front of the porch window zone.
    ...betaMegaTerraceWall(-262.5, 110.70, 2.8, 25, 155),
    ...betaTerraceWall(-259.8, 110.9, 1.5, 30, 140),
    // Small black wall pack over the blank street gable letters.
    { u: [-275.55, -275.15], w: [112.37, 112.52], y0: 2.98, h: 0.16, tone: "iron" },
    // Simplified colorful shield crest below the applied letters.
    { u: [-275.02, -274.30], w: [112.39, 112.50], y0: 1.18, h: 0.78, tone: "white" },
    { u: [-275.02, -274.78], w: [112.40, 112.51], y0: 1.18, h: 0.78, tone: "brickDeep" },
    { u: [-274.54, -274.30], w: [112.40, 112.51], y0: 1.18, h: 0.78, tone: "brickDeep" },
    { u: [-274.89, -274.43], w: [112.41, 112.52], y0: 1.48, h: 0.20, tone: "signBlue" },
    { u: [-274.86, -274.46], w: [112.41, 112.52], y0: 1.98, h: 0.20, tone: "bronze" },
    // Small masonry chimney and modest roof vents visible over the rear and east roof planes.
    { u: [-252.3, -251.75], w: [101.75, 102.30], y0: 4.56, h: 0.82, facade: "stone_law_base" },
    { u: [-252.38, -251.67], w: [101.67, 102.38], y0: 5.38, h: 0.12, tone: "stone" },
    { u: [-263.4, -263.2], w: [98.2, 98.4], y0: 4.28, h: 0.42, tone: "iron" },
    { u: [-256.2, -256.0], w: [99.4, 99.6], y0: 4.34, h: 0.38, tone: "iron" },
    { u: [-267.2, -248.0], w: [102.16, 102.31], y0: 4.88, h: 0.075, tone: "lambdaShadow" },
    { u: [-274.80, -274.65], w: [96.2, 111.2], y0: 5.02, h: 0.075, tone: "lambdaShadow" },
    { u: [-272.10, -265.90], w: [99.22, 99.36], y0: 4.32, h: 0.055, tone: "lambdaShadow", turn: -69 },
    { u: [-272.10, -265.90], w: [105.02, 105.16], y0: 4.32, h: 0.055, tone: "lambdaShadow", turn: 69 },
    { u: [-249.60, -243.40], w: [99.22, 99.36], y0: 4.32, h: 0.055, tone: "lambdaShadow", turn: 69 },
    { u: [-249.60, -243.40], w: [105.02, 105.16], y0: 4.32, h: 0.055, tone: "lambdaShadow", turn: -69 },
    { u: [-258.35, -258.05], w: [103.65, 103.95], y0: 4.78, h: 0.48, tone: "lambdaShadow" },
    { u: [-263.35, -263.05], w: [99.85, 100.15], y0: 4.82, h: 0.38, tone: "iron" },
    // Rear white service doors with narrow vertical slit glazing.
    ...betaMegaServiceDoor(-269.0, 96.38, "w", true, 0.50),
    ...betaMegaServiceDoor(-256.1, 96.38, "w", true, 0.56),
    ...betaMegaServiceDoor(-274.2, 92.78, "w", true, 0.28),
    // Covered rear colonnade: a dark low roof on separate white posts, open beneath rather than a solid connector.
    { u: [-270.1, -245.6], w: [94.78, 96.56], y0: 3.02, h: 0.14, tone: "lambdaSlate" },
    { u: [-270.1, -245.6], w: [94.72, 94.86], y0: 3.03, h: 0.12, tone: "white" },
    ...[-269.3, -266.0, -262.6, -259.2, -255.8, -252.4, -248.7, -245.9].map((u): Slab => ({ u: [u - 0.075, u + 0.075], w: [94.91, 95.07], y0: 0.10, h: 2.98, tone: "white" })),
    ...[-269.3, -266.0, -262.6, -259.2, -255.8, -252.4, -248.7, -245.9].map((u): Slab => ({ u: [u - 0.14, u + 0.14], w: [94.84, 95.14], y0: 2.82, h: 0.18, tone: "white" })),
    // Rear black metal fence on the concrete curb, with gaps left as gates.
    ...betaMegaFenceU(-278.6, -270.0, 94.85, 0.20),
    ...betaMegaFenceU(-267.4, -247.0, 94.85, 0.28),
    ...betaMegaFenceW(-276.0, 82.6, 90.7, 0.14),
    ...betaMegaFenceW(-276.0, 92.6, 93.7, 0.14),
    ...betaMegaFenceW(-253.2, 82.6, 93.7, 0.22),
    ...betaMegaFenceU(-276.0, -258.2, 82.45, 0.14),
    ...betaMegaFenceU(-255.6, -253.2, 82.45, 0.14),
    // Low brick retaining edge at the outer courtyard grade change, with a gate break at the east end.
    { u: [-276.2, -258.2], w: [82.02, 82.48], onGround: true, h: 0.92, tone: "lambdaBrick", cap: true, capTone: "limestone" },
    { u: [-255.6, -253.0], w: [82.02, 82.48], onGround: true, h: 0.92, tone: "lambdaBrick", cap: true, capTone: "limestone" },
    { u: [-276.15, -275.95], w: [90.60, 90.84], onGround: true, h: 1.58, tone: "iron" },
    { u: [-276.15, -275.95], w: [92.48, 92.72], onGround: true, h: 1.58, tone: "iron" },
    { u: [-258.30, -258.10], w: [82.34, 82.58], onGround: true, h: 1.58, tone: "iron" },
    { u: [-255.70, -255.50], w: [82.34, 82.58], onGround: true, h: 1.58, tone: "iron" },
    // Permanent backyard basketball hoops.
    ...betaMegaHoop(-276.35, 88.05, 1),
    ...betaMegaHoop(-252.85, 88.05, -1),
    // Utility cabinets at the east end and compact rear mechanical equipment, all permanent fixtures.
    { u: [-244.95, -243.95], w: [101.7, 103.0], onGround: true, h: 1.34, tone: "stadiumCharcoal" },
    { u: [-244.95, -243.95], w: [104.0, 105.3], onGround: true, h: 1.28, tone: "stadiumCharcoal" },
    { u: [-261.8, -260.6], w: [95.45, 96.05], onGround: true, h: 0.82, tone: "towerConcrete" },
    { u: [-259.8, -258.6], w: [95.45, 96.05], onGround: true, h: 0.82, tone: "towerConcrete" },
    // Cedar pergola posts, beams, knee-brace blocks and open gabled rafter field.
    ...[-286.55, -283.5, -280.5].flatMap((u): Slab[] => [
      { u: [u - 0.12, u + 0.12], w: [102.68, 102.92], onGround: true, h: 2.25, tone: "woodOrange" },
      { u: [u - 0.12, u + 0.12], w: [108.08, 108.32], onGround: true, h: 2.25, tone: "woodOrange" },
    ]),
    { u: [BETA_PERGOLA_U[0], BETA_PERGOLA_U[1]], w: [102.58, 102.90], y0: 1.83, h: 0.24, tone: "woodOrange" },
    { u: [BETA_PERGOLA_U[0], BETA_PERGOLA_U[1]], w: [108.10, 108.42], y0: 1.83, h: 0.24, tone: "woodOrange" },
    { u: [-286.78, -286.42], w: [BETA_PERGOLA_W[0], BETA_PERGOLA_W[1]], y0: 1.83, h: 0.22, tone: "woodOrange" },
    { u: [-280.62, -280.26], w: [BETA_PERGOLA_W[0], BETA_PERGOLA_W[1]], y0: 1.83, h: 0.22, tone: "woodOrange" },
    { u: [BETA_PERGOLA_U[0] - 0.12, BETA_PERGOLA_U[1] + 0.12], w: [BETA_PERGOLA_RIDGE_W - 0.09, BETA_PERGOLA_RIDGE_W + 0.09], y0: 2.76, h: 0.18, tone: "woodOrange" },
    ...[-1, 1].flatMap((side): Slab[] => Array.from({ length: 5 }, (_, j): Slab => {
      const wc = BETA_PERGOLA_RIDGE_W + side * (j + 0.5) * 0.56;
      return { u: [BETA_PERGOLA_U[0] - 0.10, BETA_PERGOLA_U[1] + 0.10], w: [wc - 0.19, wc + 0.19], y0: 2.79 - Math.abs(wc - BETA_PERGOLA_RIDGE_W) * 0.26, h: 0.065, tone: "door" };
    })),
    ...betaMegaPergolaRafters(),
    ...betaMegaChair(-284.9, 104.6, -0.36),
    ...betaMegaChair(-282.7, 106.2, -0.36),
    { u: [-281.45, -280.85], w: [99.55, 100.15], onGround: true, h: 0.78, tone: "iron" },
    { u: [-281.52, -280.78], w: [99.48, 100.22], y0: 0.72, h: 0.20, tone: "iron" },
    { u: [-281.30, -281.00], w: [99.40, 100.30], y0: 0.92, h: 0.055, tone: "iron" },
    ...betaMegaChair(-265.4, 95.2, 0.10),
    ...betaChair(-281.7, 104.1).map((slab): Slab => ({ ...slab, y0: (slab.y0 ?? 0) - 0.36 })),
    ...betaFence(-269.9, -267.5, 94.85),
    ...betaFence(-286.65, -283.0, 108.46),
  ],
  patioTables: [
    { u: -284.7, w: 105.2, y: -0.34, tone: "door" },
    { u: -282.3, w: 106.3, y: -0.34, tone: "door" },
  ],
  signs: [
    // Large applied silver-gray letters on the blank street gable.
    { u: -274.65, w: 112.47, y0: 2.10, width: 4.90, height: 1.45, axis: "w", text: "ΒΘΠ", bg: "transparent", fg: "#ffffff", fontScale: 1.30, transparent: true },
    { u: -265.8, w: 112.76, y0: 3.12, width: 1.08, height: 0.22, axis: "w", text: "2308A", bg: "transparent", fg: "#2a2118", fontScale: 0.62, transparent: true },
    { u: -279.43, w: 102.4, y0: 2.02, width: 1.10, height: 0.36, axis: "u", flip: true, text: "ΒΘΠ", bg: "#1d3448", fg: "#e6e1d4", fontScale: 0.74 },
  ],
  boulders: [
    ...betaHedgeRow(-278.8, -270.2, 113.05, 31),
    ...betaHedgeRow(-259.1, -246.1, 108.95, 61),
    ...betaHedgeRow(-278.7, -270.4, 96.0, 91),
    { u: -279.9, w: 98.0, size: [1.25, 1.05, 1.5], kind: "hedge", seed: 39 },
    { u: -279.9, w: 105.8, size: [1.25, 1.1, 1.55], kind: "hedge", seed: 40 },
    { u: -279.9, w: 110.6, size: [1.25, 1.08, 1.5], kind: "hedge", seed: 41 },
    { u: -277.4, w: 94.4, size: [1.2, 0.9, 1.0], kind: "hedge", seed: 42 },
    { u: -250.0, w: 95.0, size: [1.35, 0.9, 1.0], kind: "hedge", seed: 43 },
  ],
}, { wall: "brick_axo_plain", trim: "white", levels: 1, floorHeight: 3.55 });

// Lambda Chi Alpha (2020): two storey red brick, a near rectangular OSM plan with a shallow central entrance recess
// on the 24th Ave S front. The Sep 2024 front photo shows two front-facing gabled window pavilions, a recessed centre bay,
// a one storey brick loggia with a white coping, four narrow upper windows, and large three-light window groups. OSM places
// the recess slightly west of centre, but the photo reads symmetrical; the notch below is centred while the outer ring stays OSM.
// Rear and courtyard-side openings remain mostly stock and low confidence: current evidence shows the roof and a few openings
// but no clean rear elevation. No chimneys are modelled because none are visible in the verified evidence.
const LAMBDA_FRONT = -285.39;
const LAMBDA_RECESS = -283.18;
const LAMBDA_REAR = -270.3;
const LAMBDA_W0 = 63.7;
const LAMBDA_W1 = 83.55;
const LAMBDA_WC = (LAMBDA_W0 + LAMBDA_W1) / 2;
const LAMBDA_NOTCH: [number, number] = [LAMBDA_WC - 3.85, LAMBDA_WC + 3.85];

const LAMBDA_WINDOW_UNITS: readonly [offset: number, width: number, columns: number][] = [
  [-1.55, 0.95, 2],
  [0, 1.25, 3],
  [1.55, 0.95, 2],
];

// Sep 2024 measurements: the assembly is about 4.0 m wide on a 6.075 m wing, not six equal lights.
// It is a narrow-wide-narrow composition with strong brick margins, a tall brick spandrel row, and slender internal mullions.
const lambdaTallGroup = (w: number): FeatureWindow[] => [
  ...LAMBDA_WINDOW_UNITS.map(([d, width, columns]): FeatureWindow => ({ u: LAMBDA_FRONT, w: w + d, y: 0.45, width, height: 1.68, flip: true, columns, rows: 4, trim: 0.06, mullion: 0.035, trimTone: "lambdaStone", glassTone: "lambdaGlassLower", depth: 0.3 })),
  ...LAMBDA_WINDOW_UNITS.map(([d, width, columns]): FeatureWindow => ({ u: LAMBDA_FRONT, w: w + d, y: 3.86, width, height: 1.72, flip: true, columns, rows: 4, trim: 0.06, mullion: 0.035, trimTone: "lambdaStone", glassTone: "lambdaGlassUpper", depth: 0.3 })),
  { u: LAMBDA_FRONT, w, y: 6.14, width: 0.22, height: 0.78, flip: true, columns: 1, rows: 2, trimTone: "white" }, // narrow gable slit
];

// The wing assembly is one continuous light frame with brick spandrel panels between the two glazed rows.
const lambdaSpandrels = (w: number): Slab[] => [
  ...LAMBDA_WINDOW_UNITS.map(([d, width]): Slab => ({ u: [LAMBDA_FRONT - 0.035, LAMBDA_FRONT + 0.025], w: [w + d - width / 2, w + d + width / 2], y0: 2.18, h: 1.52, tone: "lambdaBrick" })),
  ...([[-2.02, 0.08], [-0.85, 0.06], [0.85, 0.06], [2.02, 0.08]] as [number, number][]).map(([d, half]): Slab => ({ u: [LAMBDA_FRONT - 0.1, LAMBDA_FRONT + 0.02], w: [w + d - half, w + d + half], y0: 2.08, h: 1.72, tone: "lambdaStone" })),
];

const lambdaSpandrelVents = (w: number): FeatureWindow[] =>
  [-1.55, 0, 1.55].flatMap((d): FeatureWindow[] => {
    const columns = d === 0 ? [-0.32, 0.32] : [0];
    return columns.flatMap((column): FeatureWindow[] =>
      [2.48, 2.95, 3.42].map((y): FeatureWindow => ({ u: LAMBDA_FRONT - 0.055, w: w + d + column, y, width: 0.055, height: 0.2, flip: true, columns: 1, rows: 1, trim: 0.012, trimTone: "lambdaBrick", glassTone: "lambdaShadow", depth: 0.04 })));
  });

const lambdaPier = (w: number): Slab[] => [
  // Sep 2024 photo proportions: shaft about 0.64 m wide on the loggia front, with a broader roughly 0.5 m high stone base.
  { u: [LAMBDA_FRONT - 0.42, LAMBDA_FRONT + 0.58], w: [w - 0.38, w + 0.38], h: 0.5, tone: "stone" },
  { u: [LAMBDA_FRONT - 0.35, LAMBDA_FRONT + 0.55], w: [w - 0.32, w + 0.32], y0: 0.5, h: 2.05, tone: "lambdaBrick" },
];

const LAMBDA_CHI: Override = house(59.1, {
  baseH: 0.45,
  volumes: [
    // Wall masses stop at the common eave. The pitched surface is the opt-in interlockingRoof below so the
    // front cross-gables and rear hip can meet as real planes instead of coplanar overlapping volumes.
    { u: [LAMBDA_RECESS, LAMBDA_REAR], w: [LAMBDA_W0, LAMBDA_W1], eave: 6.55, roof: "flat", omitRoof: true, roofColor: "slateBlue", bayWidth: 3.2, omitBands: true },
    { u: [LAMBDA_FRONT, LAMBDA_RECESS], w: [LAMBDA_W0, LAMBDA_NOTCH[0]], eave: 6.55, roof: "flat", omitRoof: true, roofColor: "slateBlue", bayWidth: 3.0, omitBands: true },
    { u: [LAMBDA_FRONT, LAMBDA_RECESS], w: [LAMBDA_NOTCH[1], LAMBDA_W1], eave: 6.55, roof: "flat", omitRoof: true, roofColor: "slateBlue", bayWidth: 3.0, omitBands: true },
  ],
  interlockingRoof: {
    eave: 6.55,
    tone: "lambdaSlate",
    step: 0.12,
    overhang: 0.22,
    hip: { u: [-283.0, LAMBDA_REAR], w: [LAMBDA_W0, LAMBDA_W1], ridge: 2.0, ridgeAlong: "w", hipInset: 1.8 },
    gables: [
      { u: [LAMBDA_FRONT, -274.9], w: [LAMBDA_W0, LAMBDA_NOTCH[0]], ridge: 1.38, ridgeAlong: "u", end: "min" },
      { u: [LAMBDA_FRONT, -274.9], w: [LAMBDA_NOTCH[1], LAMBDA_W1], ridge: 1.38, ridgeAlong: "u", end: "min" },
      { u: [LAMBDA_RECESS, -279.0], w: [LAMBDA_NOTCH[0], LAMBDA_NOTCH[1]], ridge: 0.65, ridgeAlong: "w" },
      { u: [-273.2, LAMBDA_REAR], w: [69.2, 79.4], ridge: 1.95, ridgeAlong: "u" },
    ],
  },
  slabs: [
    // porch floor, brick fascia, white coping, and four masonry piers; the open bays are the verified loggia, not a white classical portico
    { u: [LAMBDA_FRONT - 0.18, LAMBDA_RECESS + 0.12], w: [LAMBDA_NOTCH[0] - 0.15, LAMBDA_NOTCH[1] + 0.15], h: 0.12, tone: "paving" },
    { u: [LAMBDA_FRONT - 0.3, LAMBDA_RECESS + 0.18], w: [LAMBDA_NOTCH[0] - 0.25, LAMBDA_NOTCH[1] + 0.25], y0: 2.55, h: 1.0, tone: "lambdaBrick" },
    { u: [LAMBDA_FRONT - 0.34, LAMBDA_RECESS + 0.2], w: [LAMBDA_NOTCH[0] - 0.32, LAMBDA_NOTCH[1] + 0.32], y0: 3.55, h: 0.14, tone: "white" },
    ...([[-2.3, 1.65], [0, 1.55], [2.3, 1.65]] as [number, number][]).map(([d, width]): Slab => ({ u: [LAMBDA_FRONT - 0.34, LAMBDA_RECESS + 0.12], w: [LAMBDA_WC + d - width / 2, LAMBDA_WC + d + width / 2], y0: 2.43, h: 0.15, tone: "stone" })),
    // White eave fasciae visible in the Earth oblique. They are thin horizontal edge strips, not extra storeys or cornices.
    { u: [LAMBDA_FRONT - 0.29, LAMBDA_FRONT - 0.21], w: [LAMBDA_W0 - 0.18, LAMBDA_NOTCH[0] + 0.08], y0: 6.53, h: 0.045, tone: "stone" },
    { u: [LAMBDA_FRONT - 0.29, LAMBDA_FRONT - 0.21], w: [LAMBDA_NOTCH[1] - 0.08, LAMBDA_W1 + 0.18], y0: 6.53, h: 0.045, tone: "stone" },
    { u: [LAMBDA_RECESS - 0.32, LAMBDA_RECESS - 0.14], w: [LAMBDA_NOTCH[0] - 0.08, LAMBDA_NOTCH[1] + 0.08], y0: 6.43, h: 0.045, tone: "stone" },
    { u: [LAMBDA_REAR + 0.21, LAMBDA_REAR + 0.29], w: [LAMBDA_W0 - 0.18, LAMBDA_W1 + 0.18], y0: 6.53, h: 0.045, tone: "stone" },
    { u: [LAMBDA_FRONT - 0.28, LAMBDA_REAR + 0.28], w: [LAMBDA_W0 - 0.29, LAMBDA_W0 - 0.21], y0: 6.53, h: 0.045, tone: "stone" },
    { u: [LAMBDA_FRONT - 0.28, LAMBDA_REAR + 0.28], w: [LAMBDA_W1 + 0.21, LAMBDA_W1 + 0.29], y0: 6.53, h: 0.045, tone: "stone" },
    ...[LAMBDA_NOTCH[0] + 0.35, LAMBDA_WC - 1.1, LAMBDA_WC + 1.1, LAMBDA_NOTCH[1] - 0.35].flatMap(lambdaPier),
    ...lambdaSpandrels((LAMBDA_W0 + LAMBDA_NOTCH[0]) / 2),
    ...lambdaSpandrels((LAMBDA_NOTCH[1] + LAMBDA_W1) / 2),
    // Shallow pale loggia floor, visible through the recessed bays in the Sep 2024 frontal photograph.
    { u: [LAMBDA_FRONT - 0.12, LAMBDA_RECESS + 0.06], w: [LAMBDA_NOTCH[0] + 0.16, LAMBDA_NOTCH[1] - 0.16], y0: 0.02, h: 0.08, tone: "stone" },
    // Shadowed loggia backing planes behind the open bays; the actual windows and door sit in front of them.
    ...[-2.3, 2.3].map((d): Slab => ({ u: [LAMBDA_RECESS - 0.055, LAMBDA_RECESS - 0.035], w: [LAMBDA_WC + d - 0.78, LAMBDA_WC + d + 0.78], y0: 0.24, h: 2.2, tone: "lambdaShadow" })),
    { u: [LAMBDA_RECESS - 0.055, LAMBDA_RECESS - 0.035], w: [LAMBDA_WC - 1.12, LAMBDA_WC + 1.12], y0: 0.22, h: 2.22, tone: "lambdaShadow" },
    ...([[-2.3, 1.5], [0, 1.5], [2.3, 1.5]] as [number, number][]).map(([d, width]): Slab => ({
      u: [LAMBDA_FRONT - 0.22, LAMBDA_RECESS + 0.12], w: [LAMBDA_WC + d - width / 2, LAMBDA_WC + d + width / 2], y0: 2.38, h: 0.07, tone: "lambdaShadow"
    })),
    ...([[-2.3, 1.5], [0, 1.5], [2.3, 1.5]] as [number, number][]).flatMap(([d, width]): Slab[] =>
      [-1, 1].map((side): Slab => ({
        u: [LAMBDA_FRONT - 0.18, LAMBDA_RECESS + 0.08],
        w: [LAMBDA_WC + d + side * width / 2 - 0.055, LAMBDA_WC + d + side * width / 2 + 0.055],
        y0: 0.24, h: 2.12, tone: "brickDeep"
      }))),
    // Two dark benches sit in the right-hand entrance bay in the verified September 2024 photo.
    ...[74.85, 75.9].flatMap((w): Slab[] => [
      ...[-283.69, -283.6, -283.51, -283.42].map((u): Slab => ({ u: [u, u + 0.035], w: [w, w + 0.95], y0: 0.43, h: 0.045, tone: "iron" })),
      ...[0.62, 0.79, 0.96].map((y): Slab => ({ u: [-283.39, -283.34], w: [w, w + 0.95], y0: y, h: 0.055, tone: "iron" })),
      { u: [-283.69, -283.63], w: [w + 0.04, w + 0.09], h: 0.43, tone: "iron" },
      { u: [-283.69, -283.63], w: [w + 0.86, w + 0.91], h: 0.43, tone: "iron" },
      { u: [-283.43, -283.37], w: [w + 0.04, w + 0.09], h: 0.62, tone: "iron" },
      { u: [-283.43, -283.37], w: [w + 0.86, w + 0.91], h: 0.62, tone: "iron" },
    ]),
    // small dark exterior sconces verified on the entrance piers
    ...[LAMBDA_NOTCH[0] + 0.35, LAMBDA_WC - 1.1, LAMBDA_WC + 1.1, LAMBDA_NOTCH[1] - 0.35].map((w): Slab => ({ u: [LAMBDA_FRONT - 0.38, LAMBDA_FRONT - 0.28], w: [w - 0.08, w + 0.08], y0: 1.85, h: 0.34, tone: "iron" })),
  ],
  featureWindows: [
    ...lambdaTallGroup((LAMBDA_W0 + LAMBDA_NOTCH[0]) / 2),
    ...lambdaTallGroup((LAMBDA_NOTCH[1] + LAMBDA_W1) / 2),
    ...lambdaSpandrelVents((LAMBDA_W0 + LAMBDA_NOTCH[0]) / 2),
    ...lambdaSpandrelVents((LAMBDA_NOTCH[1] + LAMBDA_W1) / 2),
    // Four narrow upper windows in the recessed centre bay. The central white disc is an abstract medallion, not a crest replica.
    ...[-2.45, -0.85, 0.85, 2.45].map((d): FeatureWindow => ({ u: LAMBDA_RECESS, w: LAMBDA_WC + d, y: 4.08, width: 0.68, height: 1.68, flip: true, columns: 2, trimTone: "white" })),
    { u: LAMBDA_RECESS, w: LAMBDA_WC, y: 5.84, width: 0.5, height: 0.5, flip: true, round: true, trimTone: "white", glassTone: "white" },
    // Tall glazed leaves in the side loggia bays, set behind the brick piers like the September 2024 front photo.
    ...[-2.3].map((d): FeatureWindow => ({ u: LAMBDA_RECESS - 0.07, w: LAMBDA_WC + d, y: 0.55, width: 0.62, height: 1.55, flip: true, columns: 1, trimTone: "limestone", glassTone: "olinGlass" })),
    // Low-confidence small openings on the southwest-facing outer side, generalized from the Earth oblique so the wall is not blank.
    ...[-281.6, -278.6, -275.7].map((u): FeatureWindow => ({ u, w: LAMBDA_W0, y: 4.25, width: 0.5, height: 0.95, axis: "w", flip: true, columns: 1, rows: 2, trimTone: "lambdaStone", glassTone: "lambdaGlassUpper" })),
    // Narrow rear-side windows visible in the Earth oblique; exact spacing is low confidence, so only two conservative upper lights are authored.
    ...[-278.4, -275.9].map((u): FeatureWindow => ({ u, w: LAMBDA_W1, y: 4.2, width: 0.72, height: 1.55, axis: "w", columns: 1, trimTone: "white" })),
  ],
  signs: [-1.15, 0, 1.15].map((d, i) => ({ u: LAMBDA_FRONT - 0.38, w: LAMBDA_WC + d, y0: 2.7, width: 0.95, height: 0.74, flip: true, text: ["Λ", "Χ", "Α"][i]!, bg: "transparent", fg: "#e9e3d8", fontScale: 1.95 })),
  walks: [{ points: [[LAMBDA_RECESS, LAMBDA_WC], [-292.8, LAMBDA_WC]], width: 1.8 }],
  groundPaint: [
    { points: [[LAMBDA_FRONT - 0.85, LAMBDA_W0 + 0.35], [LAMBDA_FRONT - 0.85, LAMBDA_NOTCH[0] - 0.3], [LAMBDA_FRONT - 0.05, LAMBDA_NOTCH[0] - 0.3], [LAMBDA_FRONT - 0.05, LAMBDA_W0 + 0.35]], tone: "mulch", layer: 1 },
    { points: [[LAMBDA_FRONT - 0.85, LAMBDA_NOTCH[1] + 0.3], [LAMBDA_FRONT - 0.85, LAMBDA_W1 - 0.35], [LAMBDA_FRONT - 0.05, LAMBDA_W1 - 0.35], [LAMBDA_FRONT - 0.05, LAMBDA_NOTCH[1] + 0.3]], tone: "mulch", layer: 1 },
  ],
  doors: [
    { u: LAMBDA_RECESS, w: LAMBDA_WC, y: 0.1, width: 1.05, height: 2.16, flip: true, storefront: "halfGlazed", sidelight: 0.08 },
  ],
}, { wall: "brick_lambda", confidence: "medium" });

// Alpha Epsilon Pi: flat-roofed red brick, not the old hip-roof guess. The OSM outline and lidar grid give an irregular,
// stepped main bar and a lower Vanderbilt Pl front wing. Verified photos show the roundel, deep recessed glazed entry,
// tall narrow multi-light front openings, a plainer service rear, and a glazed stair tower at the southwest end. The
// ceremonial front is toward Vanderbilt Pl (+w); exact current planting and small fixtures remain uncertain because no
// unobstructed current frontal photo was found.
const AEPI_EAST_OUTLINE: [number, number][] = [
  [-322.77, 62.46], [-319.31, 62.88], [-319.29, 65.98], [-319.65, 66.41], [-319.0, 66.4],
  [-318.97, 70.17], [-319.41, 70.22], [-319.35, 73.54], [-322.77, 73.68],
];

// Narrow ceremonial centre with a real concave entrance recess. The raised medallion wall is only a front strip, not a
// deep rooftop pavilion: the aerial shows a broad low front roof with a stepped parapet rather than a large central cap.
const AEPI_EAST_UPPER_OUTLINE: [number, number][] = [
  [-322.77, 62.46], [-319.31, 62.88], [-319.29, 65.98], [-319.65, 66.41], [-319.0, 66.4],
  [-318.97, 70.17], [-319.41, 70.22], [-319.43, 70.4], [-322.77, 70.4],
];

const AEPI_CENTER_RECESS_OUTLINE: [number, number][] = [
  [-334.95, 70.4], [-331.15, 70.4], [-331.15, 78.0], [-331.65, 78.0],
  [-331.65, 76.7], [-334.45, 76.7], [-334.45, 78.0], [-334.95, 78.0],
];

export const AEPI_GRID = 58.1;

// Dense clipped evergreen masses verified along the front terrace and at the Pennington side windows.
// They are placed through the foliage shrub system so the hedge reads as vegetation rather than masonry blocks.
const frontShrubRun = (start: number, count: number, seed: number) => Array.from({ length: count }, (_, i) => ({
  u: start + i * 0.72,
  w: 80.92 + ((i + seed) % 3 - 1) * 0.045,
  size: [1.62 + (i % 2) * 0.18, 0.58 + ((i + seed) % 4) * 0.018, 0.82 + ((i + 2 * seed) % 3) * 0.05] as const,
}));
export const AEPI_FRONT_SHRUBS = [
  ...frontShrubRun(-340.65, 9, 0), ...frontShrubRun(-331.55, 9, 1),
  ...frontShrubRun(-340.29, 8, 2).map((shrub) => ({ ...shrub, w: shrub.w + 0.03, size: [shrub.size[0] * 0.92, shrub.size[1] * 0.82, shrub.size[2] * 0.9] as const })),
  ...frontShrubRun(-331.19, 8, 3).map((shrub) => ({ ...shrub, w: shrub.w + 0.03, size: [shrub.size[0] * 0.92, shrub.size[1] * 0.82, shrub.size[2] * 0.9] as const })),
];
export const AEPI_SIDE_SHRUBS = [-321.05, -320.35, -319.65, -318.98].map((u, i) => ({
  u, w: 74.02, size: [0.95, 0.5 + (i % 2) * 0.07, 0.62] as const,
}));

const AEPI_WINDOWS: FeatureWindow[] = [
  // Vanderbilt Pl front: four tall narrow multi-light openings flank the deep entry. The centre bay itself is narrow.
  { u: -336.45, w: 77.72, y: 1.42, width: 1.15, height: 2.75, axis: "w", columns: 2, recessed: 0.11, paneRows: 3, trim: 0.065, glassTone: "warmGlass", trimTone: "olinConcrete", muntinTone: "olinConcrete", muntinWidth: 0.035 },
  { u: -329.65, w: 77.72, y: 1.42, width: 1.15, height: 2.75, axis: "w", columns: 2, recessed: 0.11, paneRows: 3, trim: 0.065, glassTone: "warmGlass", trimTone: "olinConcrete", muntinTone: "olinConcrete", muntinWidth: 0.035 },
  { u: -339.1, w: 77.72, y: 1.45, width: 1.0, height: 2.6, axis: "w", columns: 2, recessed: 0.11, paneRows: 3, trim: 0.06, glassTone: "warmGlass", trimTone: "olinConcrete", muntinTone: "olinConcrete", muntinWidth: 0.035 },
  { u: -327.0, w: 77.72, y: 1.45, width: 1.0, height: 2.6, axis: "w", columns: 2, recessed: 0.11, paneRows: 3, trim: 0.06, glassTone: "warmGlass", trimTone: "olinConcrete", muntinTone: "olinConcrete", muntinWidth: 0.035 },
  { u: -333.05, w: 78.02, y: 3.91, width: 1.16, height: 1.16, axis: "w", round: true, plainRound: true, depth: 0.34, trim: 0.025, trimTone: "olinConcrete", glassTone: "olinConcrete" },
  { u: -333.05, w: 78.02, y: 4.02, width: 0.94, height: 0.94, axis: "w", round: true, plainRound: true, depth: 0.38, trim: 0.02, trimTone: "olinShade", glassTone: "olinShade" },
  { u: -333.05, w: 78.02, y: 4.13, width: 0.72, height: 0.72, axis: "w", round: true, plainRound: true, depth: 0.43, trim: 0.02, trimTone: "olinConcrete", glassTone: "olinConcrete" },
  // Round wall lamps verified flanking the recessed entrance.
  ...[-334.62, -331.48].map((u) => ({ u, w: 78.04, y: 2.52, width: 0.3, height: 0.3, axis: "w" as const, round: true, plainRound: true as const, trimTone: "bensonTrim" as const, glassTone: "white" as const, depth: 0.05 })),
  // Broad glazed side bay seen in the renovation-era corner photograph, with more regular sash windows behind it.
  { u: -325.9, w: 75.55, y: 1.25, width: 2.25, height: 2.85, axis: "u", columns: 3, recessed: 0.1, paneRows: 4, trim: 0.11, trimTone: "olinConcrete", glassTone: "olinGlass", muntinTone: "bensonDark", muntinWidth: 0.045 },
  { u: -318.95, w: 68.0, y: 1.55, width: 1.05, height: 1.65, axis: "u", columns: 2, recessed: 0.09, paneRows: 2, trim: 0.1, trimTone: "olinConcrete", glassTone: "olinGlass", muntinTone: "bensonDark", muntinWidth: 0.045 },
  { u: -318.95, w: 68.0, y: 4.55, width: 1.05, height: 1.45, axis: "u", columns: 2, recessed: 0.09, paneRows: 2, trim: 0.1, trimTone: "olinConcrete", glassTone: "olinGlass", muntinTone: "bensonDark", muntinWidth: 0.045 },
  { u: -318.95, w: 71.0, y: 4.55, width: 1.05, height: 1.45, axis: "u", columns: 2, recessed: 0.09, paneRows: 2, trim: 0.1, trimTone: "olinConcrete", glassTone: "olinGlass", muntinTone: "bensonDark", muntinWidth: 0.045 },
  // Pennington-verified paired tall narrow side windows, recessed rather than applied surface strips.
  { u: -320.55, w: 73.56, y: 1.28, width: 0.5, height: 1.85, axis: "w", columns: 1, recessed: 0.09, paneRows: 3, trim: 0.08, trimTone: "olinConcrete", glassTone: "towerGlassPale", muntinTone: "olinConcrete", muntinWidth: 0.035 },
  { u: -319.75, w: 73.56, y: 1.28, width: 0.5, height: 1.85, axis: "w", columns: 1, recessed: 0.09, paneRows: 3, trim: 0.08, trimTone: "olinConcrete", glassTone: "towerGlassPale", muntinTone: "olinConcrete", muntinWidth: 0.035 },
  // Southwest service end: a smaller upper horizontal window, vent, and the glazed stair-tower band. Their spacing is
  // deliberate so the fitted-opening overlap filter does not discard the smaller window.
  { u: -348.75, w: 74.2, y: 4.78, width: 2.45, height: 1.75, axis: "w", columns: 4, paneRows: 3, trimTone: "towerConcrete", glassTone: "towerGlassPale", muntinTone: "slate", muntinWidth: 0.04 },
  { u: -349.35, w: 74.2, y: 2.95, width: 0.78, height: 0.86, axis: "w", columns: 2, paneRows: 2, trim: 0.055, trimTone: "towerConcrete", glassTone: "towerGlassPale", muntinTone: "slate", muntinWidth: 0.03 },
  { u: -350.42, w: 72.42, y: 1.95, width: 0.76, height: 4.45, axis: "u", flip: true, columns: 2, paneRows: 7, trim: 0.06, trimTone: "towerConcrete", glassTone: "glass", muntinTone: "slate", muntinWidth: 0.035 },
  // Sparse courtyard/service-elevation openings verified in the Feb. 2017 Google Earth pedestrian pano.
  { u: -344.0, w: 73.94, y: 0.95, width: 2.0, height: 1.8, axis: "w", columns: 1, profile: "sash", paneColumns: 4, paneRows: 2, trimTone: "bensonTrim" },
  { u: -342.0, w: 73.94, y: 3.05, width: 0.58, height: 0.58, axis: "w", columns: 1, profile: "sash", paneColumns: 1, paneRows: 1, trimTone: "towerConcrete" },
  // Rear service windows are deliberately sparse and rectangular; their exact positions are lower confidence.
  ...[-344.2, -339.4, -334.7].flatMap((u) => [1.55, 4.65].map((y) => ({ u, w: 64.28, y, width: 0.85, height: 1.12, axis: "w" as const, flip: true, columns: 2, trimTone: "bensonTrim" as const }))),
  ...[-330.8, -326.7, -322.8].flatMap((u) => [1.55, 4.65].map((y) => ({ u, w: 62.55, y, width: 0.85, height: 1.12, axis: "w" as const, flip: true, columns: 2, trimTone: "bensonTrim" as const }))),
];

const AEPI: Override = house(AEPI_GRID, {
  volumes: [
    // LiDAR shows the main bar stepping down toward the high-u/east end rather than one rectangular cap.
    { u: [-346.68, -340.4], w: [64.18, 73.92], eave: 7.0, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 3, bayWidth: 2.9, bands: [] },
    { u: [-340.4, -332.73], w: [64.18, 70.4], eave: 7.0, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 3, bayWidth: 2.9, bands: [] },
    { u: [-332.73, -322.77], w: [62.55, 70.4], eave: 6.7, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 3, bayWidth: 2.9, bands: [] },
    { u: [-322.77, -318.97], w: [62.46, 73.54], outline: AEPI_EAST_OUTLINE, eave: 4.15, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 1, bayWidth: 2.9, bands: [] },
    { u: [-322.77, -318.97], w: [62.46, 70.4], outline: AEPI_EAST_UPPER_OUTLINE, y0: 4.15, eave: 5.65, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 1, bayWidth: 2.9, bands: [] },
    // Broad one-story ceremonial front, split around a narrow entrance bay.
    { u: [-340.4, -337.8], w: [70.4, 77.72], eave: 4.15, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 1, bayWidth: 2.9, bands: [] },
    { u: [-337.8, -334.95], w: [70.4, 77.72], eave: 4.45, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 1, bayWidth: 2.9, bands: [] },
    { u: [-331.15, -328.3], w: [70.4, 77.72], eave: 4.45, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 1, bayWidth: 2.9, bands: [] },
    { u: [-328.3, -325.9], w: [70.4, 77.72], eave: 4.15, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 1, bayWidth: 2.9, bands: [] },
    { u: [-334.95, -331.15], w: [73.72, 78.0], outline: AEPI_CENTER_RECESS_OUTLINE, eave: 3.65, roof: "flat", roofColor: "weatheredMembrane", floors: 1, bayWidth: 2.9, bands: [] },
    { u: [-334.95, -331.15], w: [77.25, 78.0], y0: 3.65, eave: 5.55, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 1, bayWidth: 2.9, bands: [] },
    // Full-height southwest service stair tower, slightly taller than the adjacent roof.
    { u: [-350.45, -346.45], w: [70.65, 74.15], eave: 6.85, roof: "flat", roofColor: "weatheredMembrane", coping: "slim", floors: 3, bayWidth: 2.9, bands: [] },
  ],
  slabs: [
    // Limestone entry surround and the lining of the actual concave recess.
    { u: [-334.75, -334.45], w: [77.9, 78.1], y0: 1.35, h: 2.55, tone: "limestone" },
    { u: [-331.65, -331.35], w: [77.9, 78.1], y0: 1.35, h: 2.55, tone: "limestone" },
    { u: [-334.75, -331.35], w: [77.9, 78.12], y0: 3.72, h: 0.28, tone: "limestone" },
    { u: [-334.45, -334.32], w: [76.7, 77.98], y0: 1.35, h: 2.35, tone: "stone" },
    { u: [-331.78, -331.65], w: [76.7, 77.98], y0: 1.35, h: 2.35, tone: "stone" },
    { u: [-334.45, -331.65], w: [76.7, 78.0], y0: 3.5, h: 0.22, tone: "stone" },
    // Grey metal cap of the service stair tower.
    { u: [-350.53, -346.38], w: [70.58, 74.22], y0: 6.82, h: 0.12, tone: "olinShade" },
    { u: [-350.6, -346.32], w: [70.52, 74.28], y0: 6.94, h: 0.05, tone: "slate" },
    // Small roof curbs/penetrations visible in the Oct. 2025 aerial; exact use is unresolved, so they stay low and generic.
    { u: [-338.1, -337.5], w: [65.55, 66.2], y0: 7.0, h: 0.08, tone: "slate" },
    { u: [-330.0, -329.4], w: [65.8, 66.45], y0: 6.7, h: 0.08, tone: "slate" },
    { u: [-333.65, -333.35], w: [67.9, 68.2], y0: 6.7, h: 0.1, tone: "towerConcrete" },
    // Sparse membrane seams visible in the Oct. 2025 aerial, kept very thin and non-equipment-like.
    { u: [-346.45, -340.48], w: [68.05, 68.09], y0: 7.005, h: 0.025, tone: "stadiumCharcoal" },
    { u: [-340.32, -332.82], w: [68.05, 68.09], y0: 7.005, h: 0.025, tone: "stadiumCharcoal" },
    { u: [-332.68, -322.82], w: [68.05, 68.09], y0: 6.705, h: 0.025, tone: "stadiumCharcoal" },
    // Low raised seam at the verified main-roof height transition, rather than a featureless membrane joint.
    { u: [-332.79, -332.67], w: [64.35, 70.32], y0: 6.7, h: 0.12, tone: "towerConcrete" },
    // Shadowed parapet edges where the recessed upper roofs meet the lower ceremonial/service roof planes.
    { u: [-340.35, -332.78], w: [70.37, 70.47], y0: 6.82, h: 0.18, tone: "stadiumCharcoal" },
    { u: [-332.68, -322.82], w: [70.37, 70.47], y0: 6.52, h: 0.18, tone: "stadiumCharcoal" },
    // Oct. 2025 aerial: pale metal-and-glass skylight grid on the southwest service roof.
    { u: [-349.15, -345.65], w: [70.75, 74.0], y0: 6.98, h: 0.08, tone: "towerGlassPale" },
    { u: [-349.15, -345.65], w: [72.31, 72.45], y0: 7.04, h: 0.07, tone: "towerConcrete" },
    { u: [-347.46, -347.32], w: [70.75, 74.0], y0: 7.04, h: 0.07, tone: "towerConcrete" },
    { u: [-349.15, -345.65], w: [70.75, 70.89], y0: 7.04, h: 0.07, tone: "towerConcrete" },
    { u: [-349.15, -345.65], w: [73.86, 74.0], y0: 7.04, h: 0.07, tone: "towerConcrete" },
    { u: [-349.45, -345.35], w: [72.29, 72.49], y0: 7.08, h: 0.06, tone: "towerConcrete", turn: 38 },
    { u: [-349.45, -345.35], w: [72.29, 72.49], y0: 7.08, h: 0.06, tone: "towerConcrete", turn: -38 },
    // Verified metal service door and raised concrete pad on the parking-facing wall.
    { u: [-349.72, -348.84], w: [74.14, 74.25], y0: 0.62, h: 2.08, tone: "towerConcrete" },
    { u: [-349.66, -348.9], w: [74.24, 74.28], y0: 0.7, h: 1.92, tone: "olinShade" },
    { u: [-349.95, -348.6], w: [74.25, 75.0], y0: 0.0, h: 0.48, tone: "patio", cap: true },
    // Concrete service-door platform, meter box and small utility cabinet verified in Google Earth pedestrian mode.
    { u: [-348.3, -346.7], w: [66.85, 69.05], y0: 0.0, h: 0.55, tone: "patio", cap: true },
    { u: [-347.18, -346.76], w: [69.18, 69.56], y0: 0.35, h: 1.0, tone: "towerConcrete" },
    { u: [-347.12, -346.78], w: [69.6, 69.82], y0: 0.55, h: 0.45, tone: "iron" },
    { u: [-346.86, -346.7], w: [67.43, 68.27], y0: 0.55, h: 2.05, tone: "towerConcrete" },
    { u: [-346.9, -346.85], w: [68.08, 68.16], y0: 1.35, h: 0.08, tone: "iron" },
    { u: [-346.82, -346.68], w: [66.9, 68.65], y0: 4.65, h: 1.35, tone: "towerConcrete" },
    { u: [-346.88, -346.81], w: [67.03, 68.52], y0: 4.76, h: 1.13, tone: "towerGlassPale" },
    { u: [-346.91, -346.86], w: [67.72, 67.78], y0: 4.76, h: 1.13, tone: "towerConcrete" },
    { u: [-346.91, -346.86], w: [67.03, 68.52], y0: 5.28, h: 0.06, tone: "towerConcrete" },
    { u: [-346.86, -346.7], w: [67.95, 68.65], y0: 2.9, h: 0.42, tone: "towerConcrete" },
    // Shallow textured brick corner piers and pavilion-edge piers. They rise only slightly above the low front coping.
    { u: [-340.52, -340.18], w: [77.56, 77.86], y0: 0.75, h: 3.8, facade: "brick_aepi" },
    { u: [-326.08, -325.74], w: [77.56, 77.86], y0: 0.75, h: 3.8, facade: "brick_aepi" },
    { u: [-335.08, -334.88], w: [77.62, 78.06], y0: 0.9, h: 2.75, facade: "brick_aepi" },
    { u: [-331.27, -331.07], w: [77.62, 78.06], y0: 0.9, h: 2.75, facade: "brick_aepi" },
    // Conservative sparse upper openings breaking the courtyard-facing wall; exact rhythm remains low-confidence.
    ...[-337.5, -330.5, -323.5].flatMap((u): Slab[] => [
      { u: [u - 0.43, u + 0.43], w: [70.38, 70.43], y0: 4.55, h: 1.24, tone: "glass" },
      { u: [u - 0.53, u - 0.43], w: [70.4, 70.48], y0: 4.5, h: 1.34, tone: "brick" },
      { u: [u + 0.43, u + 0.53], w: [70.4, 70.48], y0: 4.5, h: 1.34, tone: "brick" },
      { u: [u - 0.57, u - 0.43], w: [70.46, 70.59], y0: 4.45, h: 1.44, tone: "bensonTrim" },
      { u: [u + 0.43, u + 0.57], w: [70.46, 70.59], y0: 4.45, h: 1.44, tone: "bensonTrim" },
      { u: [u - 0.57, u + 0.57], w: [70.46, 70.59], y0: 5.77, h: 0.12, tone: "bensonTrim" },
      { u: [u - 0.61, u + 0.61], w: [70.48, 70.66], y0: 4.36, h: 0.1, tone: "limestone" },
      { u: [u - 0.57, u + 0.57], w: [70.48, 70.59], y0: 4.31, h: 0.05, tone: "iron" },
      { u: [u - 0.025, u + 0.025], w: [70.52, 70.6], y0: 4.55, h: 1.24, tone: "bensonTrim" },
      { u: [u - 0.43, u + 0.43], w: [70.52, 70.6], y0: 5.12, h: 0.055, tone: "bensonTrim" },
      { u: [u - 0.62, u + 0.62], w: [70.42, 70.53], y0: 5.89, h: 0.16, facade: "brick_aepi" },
    ]),
    // Shallow vertical brick edge piers visible in the Pennington corner massing.
    { u: [-322.82, -322.54], w: [73.53, 73.62], y0: 0.75, h: 3.1, facade: "brick_aepi" },
    // Pennington end-wall evidence: shallow brick header course above the two tall end windows and a narrow downspout at the rear corner.
    { u: [-321.05, -319.35], w: [73.54, 73.64], y0: 3.5, h: 0.16, facade: "brick_aepi" },
    { u: [-319.16, -319.04], w: [73.55, 73.63], y0: 0.65, h: 3.0, tone: "olinConcrete" },
    // Projecting limestone sills under the measured front openings and Pennington paired side windows.
    ...[-336.45, -329.65].map((u): Slab => ({ u: [u - 0.68, u + 0.68], w: [77.72, 77.9], y0: 1.33, h: 0.1, tone: "limestone" })),
    ...[-339.1, -327.0].map((u): Slab => ({ u: [u - 0.6, u + 0.6], w: [77.72, 77.9], y0: 1.36, h: 0.1, tone: "limestone" })),
    ...[-320.55, -319.75].map((u): Slab => ({ u: [u - 0.35, u + 0.35], w: [73.56, 73.74], y0: 1.2, h: 0.09, tone: "limestone" })),
    // Molded parapet layering: shallow brick projection courses with thin warm stone caps.
    { u: [-340.42, -337.78], w: [77.68, 77.9], y0: 3.96, h: 0.18, facade: "brick_aepi" },
    { u: [-340.42, -337.78], w: [77.66, 77.92], y0: 4.12, h: 0.08, tone: "limestone" },
    { u: [-337.82, -334.93], w: [77.68, 77.9], y0: 4.26, h: 0.18, facade: "brick_aepi" },
    { u: [-337.82, -334.93], w: [77.66, 77.92], y0: 4.42, h: 0.08, tone: "limestone" },
    { u: [-331.17, -328.28], w: [77.68, 77.9], y0: 4.26, h: 0.18, facade: "brick_aepi" },
    { u: [-331.17, -328.28], w: [77.66, 77.92], y0: 4.42, h: 0.08, tone: "limestone" },
    { u: [-328.32, -325.88], w: [77.68, 77.9], y0: 3.96, h: 0.18, facade: "brick_aepi" },
    { u: [-328.32, -325.88], w: [77.66, 77.92], y0: 4.12, h: 0.08, tone: "limestone" },
    { u: [-334.97, -331.13], w: [77.96, 78.12], y0: 5.28, h: 0.2, facade: "brick_aepi" },
    { u: [-334.97, -331.13], w: [77.94, 78.14], y0: 5.46, h: 0.09, tone: "limestone" },
    // Narrow shadow courses strengthen the molded parapet depth without thick pale outlines.
    { u: [-340.42, -337.78], w: [77.69, 77.88], y0: 4.05, h: 0.07, tone: "brick" },
    { u: [-337.82, -334.93], w: [77.69, 77.88], y0: 4.35, h: 0.07, tone: "brick" },
    { u: [-331.17, -328.28], w: [77.69, 77.88], y0: 4.35, h: 0.07, tone: "brick" },
    { u: [-328.32, -325.88], w: [77.69, 77.88], y0: 4.05, h: 0.07, tone: "brick" },
    { u: [-334.97, -331.13], w: [77.97, 78.1], y0: 5.39, h: 0.07, tone: "brick" },
    // Brick terrace retaining cheeks, mostly hidden by planting but exposed at the central steps.
    { u: [-340.9, -334.7], w: [80.5, 80.68], y0: 0.88, h: 0.57, facade: "brick_aepi" },
    { u: [-331.4, -325.25], w: [80.5, 80.68], y0: 0.88, h: 0.57, facade: "brick_aepi" },
    // Continuous clipped evergreen cores underneath the irregular boulder foliage, preventing separated beads.
    { onGround: true, u: [-340.9, -334.7], w: [80.63, 81.18], h: 0.43, tone: "hedgeGreen" },
    { onGround: true, u: [-331.4, -325.25], w: [80.63, 81.18], h: 0.43, tone: "hedgeGreen" },
    // Thin mulch bed visible below the front planting in the 2015/2021 front references.
    { onGround: true, rise: 0.02, u: [-340.9, -334.7], w: [80.66, 81.02], h: 0.035, tone: "mulch" },
    { onGround: true, rise: 0.02, u: [-331.4, -325.25], w: [80.66, 81.02], h: 0.035, tone: "mulch" },
    ...Array.from({ length: 23 }, (_, i): Slab => {
      const u0 = -349.15 + i * 0.34;
      return { onGround: true, u: [u0, u0 + 0.29], w: [75.15, 75.3], h: 2.05, tone: "fenceWeathered" };
    }),
    { onGround: true, rise: 0.45, u: [-346.9, -338.45], w: [75.3, 75.42], h: 0.12, tone: "fenceWeathered" },
    { onGround: true, rise: 1.58, u: [-346.9, -338.45], w: [75.3, 75.42], h: 0.12, tone: "fenceWeathered" },
    ...[-346.75, -344.95, -342.95, -340.95, -338.7].map((u): Slab => ({ onGround: true, u: [u - 0.09, u + 0.09], w: [75.24, 75.44], h: 2.08, tone: "fenceWeathered" })),
    // Parking-bay stripes visible in the Feb. 2017 service photos, perpendicular to the fence and stopping short of the drive aisle.
    ...[-348.9, -346.45, -344.0, -341.55].map((u): Slab => ({ onGround: true, rise: 0.25, u: [u - 0.055, u + 0.055], w: [75.6, 80.3], h: 0.035, tone: "white" })),
    { onGround: true, rise: 0.17, u: [-349.8, -340.9], w: [75.48, 75.62], h: 0.12, tone: "patio" },
    // Galvanized pipe rail around the raised service-door platform.
    { u: [-348.34, -348.26], w: [66.9, 69.0], y0: 1.34, h: 0.055, tone: "iron" },
    { u: [-348.3, -346.72], w: [66.86, 66.94], y0: 1.34, h: 0.055, tone: "iron" },
    { u: [-348.3, -346.72], w: [68.97, 69.05], y0: 1.34, h: 0.055, tone: "iron" },
    ...[-348.25, -347.5, -346.78].flatMap((u): Slab[] => [
      { u: [u - 0.025, u + 0.025], w: [66.88, 66.96], y0: 0.55, h: 0.82, tone: "iron" },
      { u: [u - 0.025, u + 0.025], w: [68.97, 69.05], y0: 0.55, h: 0.82, tone: "iron" },
    ]),
  ],
  boulders: [...AEPI_FRONT_SHRUBS, ...AEPI_SIDE_SHRUBS].map((shrub, i) => ({
    u: shrub.u, w: shrub.w, size: [...shrub.size] as [number, number, number], kind: "hedge" as const, seed: 710 + i * 19, turn: (i % 5) * 2 - 4,
  })),
  pavements: [
    // Raised front terrace. Its foundation walls are needed because the front grade is about a meter above the low rear base.
    { y: 1.45, tone: "paving", points: [[-341.0, 77.72], [-325.25, 77.72], [-325.25, 80.6], [-341.0, 80.6]] },
    // Irregular service parking/drive patch resurveyed from the z19 aerial and Feb. 2017 pedestrian photos. It is limited
    // to the service end because the ceremonial-front terrace boundary remains visually distinct in the aerial.
    { tone: "asphalt", points: [[-350.0, 75.55], [-341.0, 75.55], [-338.8, 82.6], [-346.8, 84.4], [-350.4, 83.2]] },
    { tone: "mulch", points: [[-349.7, 74.95], [-340.8, 74.95], [-340.8, 75.55], [-349.7, 75.55]] },
  ],
  stairs: [{ u: -333.05, w: 78.0, width: 2.4, axis: "w", y0: 0.95, rise: 0.5, risers: 4, rails: true, light: true, bare: true, tread: 0.27 }],
  signs: [{ u: -333.05, w: 78.5, y0: 4.38, width: 0.72, height: 0.34, axis: "w", tiltDeg: 0, text: "ΑΕΠ", bg: "#a9a196", fg: "#4d4842", fontScale: 0.78 }],
  featureWindows: AEPI_WINDOWS,
  doors: [
    { u: -333.05, w: 76.73, y: 1.45, width: 1.35, height: 2.45, axis: "w", storefront: "ivory", dividedLights: true, sidelightWidth: 0.06 },
    { u: -346.8, w: 67.85, y: 0.55, width: 0.85, height: 2.05, axis: "u", flip: true, visual: false },
  ],
}, { wall: "brick_aepi", trim: "white", roof: "flat", parapet: false, levels: 3, floorHeight: 2.9, confidence: "medium" });

// Kappa Sigma: two storey red brick. The Jan 2025 Street View verifies applied metal K-Sigma letters, a white cornice,
// a circular upper opening, a recessed brick-arched loggia with a bench, and pale-framed dark windows. The 2026 Airbus
// overhead and 0.5 m lidar grid verify a tall cross-gabled main roof (ridge near 11 m over base along w 110 to 112),
// a lower rear hip, and a higher flat-topped front stair mass. ArcGIS is the tighter wall footprint; the front mass is kept
// inside w 125.4 instead of following the broader OSM roofline.
const KAPPA_SIGMA: Override = house(60.2, {
  volumes: [
    { u: [-323.7, -306.4], w: [104.5, 117.5], eave: 8.8, roof: "gable", ridge: 2.3, ridgeAlong: "u", roofColor: "slateBlue", floors: 2, bayWidth: 3.4, smoothRoof: true, omitBands: true },
    { u: [-315.1, -306.2], w: [95.7, 104.5], eave: 5.0, roof: "hip", ridge: 1.8, ridgeAlong: "u", roofColor: "slateBlue", floors: 2, bayWidth: 3.0, smoothRoof: true, omitBands: true },
    { u: [-320, -314.2], w: [117.5, 123.4], eave: 8.0, roof: "gable", ridge: 2.0, ridgeAlong: "w", roofColor: "slateBlue", floors: 2, bayWidth: 3.0, smoothRoof: true, omitBands: true },
    { u: [-319.4, -314.6], w: [123.4, 125.3], eave: 10.8, roof: "flat", roofColor: "slateBlue", solidWall: "brick", omitBands: true },
    { u: [-314.2, -307.6], w: [117.5, 124.8], eave: 3.6, roof: "flat", roofColor: "slateBlue", floors: 1, omitBands: true },
    { u: [-313.8, -308.1], w: [117.5, 124.8], y0: 3.6, eave: 7.0, roof: "gable", ridge: 1.4, ridgeAlong: "w", roofColor: "slateBlue", solidWall: "white", gableTone: "white", floors: 1, smoothRoof: true, omitBands: true },
  ],
  slabs: [
    { u: [-319.3, -314.7], w: [125.29, 125.39], y0: 8.95, h: 0.76, tone: "glass" }, // proud front clerestory glass band
    { u: [-319.42, -319.32], w: [123.55, 125.25], y0: 8.95, h: 0.76, tone: "glass" },
    { u: [-314.72, -314.62], w: [123.55, 125.25], y0: 8.95, h: 0.76, tone: "glass" },
    ...[-318.35, -317.25, -316.15, -315.05].map((u): Slab => ({ u: [u - 0.045, u + 0.045], w: [125.36, 125.44], y0: 8.9, h: 0.86, tone: "white" })),
    { u: [-319.36, -314.64], w: [125.35, 125.45], y0: 8.86, h: 0.09, tone: "white" },
    { u: [-319.45, -314.55], w: [123.35, 125.35], y0: 9.8, h: 0.32, tone: "white" }, // tower cornice
    { u: [-319.35, -314.65], w: [125.25, 125.36], y0: 0.58, h: 0.16, tone: "white" }, // low horizontal front trim visible in Street View
    { u: [-314.67, -314.56], w: [125.31, 125.43], y0: 0.7, h: 8.15, tone: "white" }, // vertical white corner/downspout strip
    { u: [-314.2, -307.6], w: [124.72, 124.9], y0: 3.3, h: 0.32, tone: "white" }, // loggia cornice
    { u: [-313.75, -308.15], w: [124.78, 124.91], y0: 6.92, h: 0.18, tone: "white" }, // upper white-wing eave trim
    // dark recessed backing plane inside the broad brick arch
    { u: [-313.1, -308.65], w: [124.43, 124.56], y0: 0.18, h: 2.6, tone: "lambdaShadow" },
    // restrained dark bench visible inside the recessed loggia in the Jan 2025 Street View
    { u: [-311.4, -309.65], w: [124.76, 125.03], y0: 0.43, h: 0.09, tone: "iron" },
    { u: [-311.4, -309.65], w: [124.66, 124.76], y0: 0.52, h: 0.48, tone: "iron" },
    { u: [-311.32, -311.2], w: [124.77, 125.01], h: 0.43, tone: "iron" },
    { u: [-309.85, -309.73], w: [124.77, 125.01], h: 0.43, tone: "iron" },
    // brick-walled patio edging in front of the loggia, kept low and plain
    { u: [-308.6, -304.8], w: [128.4, 128.7], h: 0.55, tone: "brick", cap: true },
    { u: [-305.1, -304.8], w: [128.4, 130.2], h: 0.55, tone: "brick", cap: true },
  ],
  featureWindows: [
    { u: -310.9, w: 124.82, y: 7.05, width: 1.05, height: 1.05, axis: "w", round: true, trimTone: "white", glassTone: "lambdaShadow" },
  ],
  signs: [
    { u: -318.15, w: 125.42, y0: 4.9, width: 0.95, height: 0.82, axis: "w", text: "Κ", bg: "transparent", fg: "#c9a84c", fontScale: 1.8 },
    { u: -316.45, w: 125.42, y0: 4.9, width: 0.95, height: 0.82, axis: "w", text: "Σ", bg: "transparent", fg: "#c9a84c", fontScale: 1.8 },
  ],
  doors: [
    { u: -310.9, w: 124.78, y: 0, width: 4.4, height: 3.15, axis: "w", arch: 1.05, glazed: false }, // broad brick loggia arch
    { u: -309.75, w: 124.42, y: 0.12, width: 1.15, height: 2.05, axis: "w", glazed: true }, // recessed glazed panel visible behind the arch
  ],
}, { wall: "brick_kappa", confidence: "medium" });

// Small roofed footprint behind Beta, OSM way/1052259459. Current courtyard evidence shows that this is
// not a solid utility box: it is the open covered porch/colonnade edge overlapping Beta's rear service wing.
// Keep the OSM footprint and roof plane, but leave the bays open on posts so the courtyard remains visible through it.
const BETA_NEIGHBOR: Override = house(60.2, {
  baseH: 0,
  volumes: [],
  groundPaint: [
    { tone: "patio", points: [[-277.25, 90.85], [-269.85, 90.85], [-269.85, 98.15], [-277.25, 98.15]], layer: 1 },
  ],
  slabs: [
    ...Array.from({ length: 6 }, (_, j): Slab => {
      const wc = 91.25 + j * 1.18;
      return { u: [-277.35, -269.75], w: [wc - 0.58, wc + 0.58], y0: 2.78 + j * 0.075, h: 0.11, tone: "lambdaSlate" };
    }),
    { u: [-277.42, -269.68], w: [90.76, 90.94], y0: 2.76, h: 0.13, tone: "white" },
    { u: [-277.42, -269.68], w: [97.92, 98.10], y0: 3.16, h: 0.13, tone: "white" },
    { u: [-277.42, -277.24], w: [90.82, 98.04], y0: 2.95, h: 0.12, tone: "white" },
    { u: [-269.86, -269.68], w: [90.82, 98.04], y0: 2.95, h: 0.12, tone: "white" },
    ...[-276.85, -274.55, -272.25, -270.05].map((u): Slab => ({ u: [u - 0.075, u + 0.075], w: [91.02, 91.18], y0: 0.12, h: 2.72, tone: "white" })),
    ...[-276.85, -270.05].flatMap((u): Slab[] => [
      { u: [u - 0.075, u + 0.075], w: [94.35, 94.51], y0: 0.12, h: 2.86, tone: "white" },
      { u: [u - 0.075, u + 0.075], w: [97.55, 97.71], y0: 0.12, h: 2.96, tone: "white" },
    ]),
    { u: [-277.15, -269.95], w: [91.00, 91.20], y0: 2.62, h: 0.16, tone: "white" },
    { u: [-277.15, -269.95], w: [97.50, 97.72], y0: 2.92, h: 0.16, tone: "white" },
  ],
  doors: [
    { u: -273.5, w: 98.05, y: 0.2, width: 1.1, height: 2.0, axis: "w", visual: false },
  ],
}, { wall: "brick_chiomega_plain", trim: "white", levels: 1, floorHeight: 3.4, roof: "flat", confidence: "low" });

export const GREEK_EAST: Record<string, Override> = {
  "way/544597201": BETA,
  "way/1052259459": BETA_NEIGHBOR,
  "way/1052259460": LAMBDA_CHI,
  "way/544597235": AEPI,
  "way/1052134889": KAPPA_SIGMA,
};

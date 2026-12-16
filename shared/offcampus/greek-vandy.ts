import type { FeatureWindow, Override, Slab, Volume } from "../buildingSpecs";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// Greek row on 24th Ave S by the St Augustine's lot (data/reference/greek-vandy). Each house keeps the lidar grid of its
// own footprint: +u runs about ENE, +w about SSE. Tri Delt and Theta face 24th Ave S on their west (-u) side,
// KA and KD face it on their east (+u) side. Heights are from the raw lidar grid (0.5 m cells, above the building base), not the
// fitted seeds. The ground climbs toward 24th Ave, so front doors and porches sit on the sampled grade (G_ values, game terrain).
// Lettering, crests and lawn letters are left off (plain entablatures and panels).

const house = (wall: string, massing: Override["massing"], extra: Partial<Override> = {}): Override => ({
  family: "F9", recipe: "greek-vandy", levels: 2, floorHeight: 3.4, wall, trim: "white_column", roof: "gable", parapet: false,
  parts: [], confidence: "medium", needsPhoto: false, massing, ...extra,
});

const two = (v: Volume): Volume => ({ floors: 2, ...v });
const painted = (v: Volume): Volume => two({ gableTone: "white", ...v }); // painted gable ends on the light houses

// Phi Kappa Psi: the 1964 modernist glass-and-stone pavilion renovated in 2021. ArcGIS and OSM agree on a simple
// rectangular wall footprint. Evidence supports a raised stone lower level, dark glazed upper pavilion, black frame,
// pale membrane roof, central entry stairs and rails, stone retaining walls, and vertical address numerals. Rear and
// short-end openings are deliberately conservative because current evidence is thin.
const PKP_U0 = -342;
const PKP_U1 = -319;
const PKP_FRONT = -17.6;
const PKP_REAR = -33.3;
const PKP_CENTER = (PKP_U0 + PKP_U1) / 2;
const PKP_GLASS0 = 2.05;
const PKP_GLASS_FRONT = PKP_FRONT - 0.9;
const PKP_EAVE = 6.0;
const pkpRailSpan = (u0: number, u1: number): Slab[] => [
  { u: [u0, u1], w: [-15.08, -14.96], y0: 2.86, h: 0.06, tone: "iron" },
  { u: [u0, u1], w: [-15.08, -14.96], y0: 2.48, h: 0.045, tone: "iron" },
  ...Array.from({ length: Math.floor((u1 - u0) / 0.24) + 1 }, (_, i): Slab => {
    const u = u0 + i * 0.24;
    return { u: [u - 0.018, u + 0.018], w: [-15.07, -14.97], y0: 2.06, h: 0.88, tone: "iron" };
  }),
];
const PHI_KAPPA_PSI: Override = house("limestone", {
  grid: 58.9, baseH: 0,
  volumes: [
    // raised stone lower level and full-height stone end walls
    { u: [PKP_U0, PKP_U1], w: [PKP_REAR, PKP_FRONT], eave: PKP_GLASS0, roof: "flat", omitRoof: true, facade: "stone_law_base", floors: 1, omitBands: true },
    { u: [PKP_U0 - 0.12, PKP_U0 + 0.72], w: [PKP_REAR, PKP_FRONT - 0.65], eave: PKP_EAVE, roof: "flat", omitRoof: true, facade: "stone_law_base", floors: 1, omitBands: true },
    { u: [PKP_U1 - 0.72, PKP_U1 + 0.12], w: [PKP_REAR, PKP_FRONT - 0.65], eave: PKP_EAVE, roof: "flat", omitRoof: true, facade: "stone_law_base", floors: 1, omitBands: true },
    // dark glass pavilion above the stone base
    { u: [PKP_U0, PKP_U1], w: [PKP_REAR, PKP_GLASS_FRONT], y0: PKP_GLASS0, eave: PKP_EAVE, roof: "flat", roofColor: "membrane", solidWall: "recGlass", omitBands: true },
  ],
  slabs: [
    // thin pale membrane roof overhang and black fascia edge
    { u: [PKP_U0 - 0.45, PKP_U1 + 0.45], w: [PKP_REAR - 0.45, PKP_FRONT + 1.15], y0: PKP_EAVE, h: 0.14, tone: "patio" },
    { u: [PKP_U0 - 0.48, PKP_U1 + 0.48], w: [PKP_FRONT + 0.97, PKP_FRONT + 1.15], y0: 5.72, h: 0.36, tone: "iron" },
    { u: [PKP_U0 - 0.48, PKP_U1 + 0.48], w: [PKP_REAR - 0.50, PKP_REAR - 0.32], y0: 5.72, h: 0.36, tone: "iron" },
    { u: [PKP_U0 - 0.50, PKP_U0 - 0.32], w: [PKP_REAR - 0.45, PKP_FRONT + 1.15], y0: 5.72, h: 0.36, tone: "iron" },
    { u: [PKP_U1 + 0.32, PKP_U1 + 0.50], w: [PKP_REAR - 0.45, PKP_FRONT + 1.15], y0: 5.72, h: 0.36, tone: "iron" },
    // subtle dark roof seam visible in the 2025 overhead imagery
    { u: [PKP_U0 + 0.8, PKP_U1 - 0.8], w: [-25.42, -25.30], y0: 6.15, h: 0.025, tone: "iron" },
    // small verified roof penetrations, positions approximate
    { u: [-334.95, -334.75], w: [-25.35, -25.15], y0: 6.14, h: 0.42, tone: "iron" },
    { u: [-326.15, -325.85], w: [-23.95, -23.65], y0: 6.14, h: 0.22, tone: "iron" },
    // black roof-edge posts carry the deep pale soffit in front of the recessed glazing
    ...Array.from({ length: 10 }, (_, i): Slab => {
      const u = PKP_U0 + i * ((PKP_U1 - PKP_U0) / 9);
      return { u: [u - 0.085, u + 0.085], w: [PKP_FRONT + 0.25, PKP_FRONT + 0.43], y0: PKP_GLASS0, h: PKP_EAVE - PKP_GLASS0, tone: "iron" };
    }),
    { u: [PKP_U0, PKP_U1], w: [PKP_FRONT + 0.24, PKP_FRONT + 0.44], y0: 5.30, h: 0.12, tone: "iron" },
    // front structural mullions and transoms on the verified nine-bay glass wall
    ...Array.from({ length: 8 }, (_, i): Slab => {
      const u = PKP_U0 + (i + 1) * ((PKP_U1 - PKP_U0) / 9);
      return { u: [u - 0.055, u + 0.055], w: [PKP_GLASS_FRONT - 0.02, PKP_GLASS_FRONT + 0.10], y0: PKP_GLASS0, h: PKP_EAVE - PKP_GLASS0, tone: "iron" };
    }),
    { u: [PKP_U0 + 0.7, PKP_U1 - 0.7], w: [PKP_GLASS_FRONT - 0.01, PKP_GLASS_FRONT + 0.09], y0: 3.72, h: 0.08, tone: "iron" },
    { u: [PKP_U0 + 0.7, PKP_U1 - 0.7], w: [PKP_GLASS_FRONT - 0.01, PKP_GLASS_FRONT + 0.09], y0: 4.94, h: 0.07, tone: "iron" },
    // sparse rear frame lines, conservative because the rear elevation is under-evidenced
    ...Array.from({ length: 5 }, (_, i): Slab => {
      const u = PKP_U0 + (i + 1) * ((PKP_U1 - PKP_U0) / 6);
      return { u: [u - 0.045, u + 0.045], w: [PKP_REAR - 0.10, PKP_REAR + 0.02], y0: PKP_GLASS0, h: PKP_EAVE - PKP_GLASS0, tone: "iron" };
    }),
    { u: [PKP_U0 + 0.7, PKP_U1 - 0.7], w: [PKP_REAR - 0.09, PKP_REAR + 0.01], y0: 3.72, h: 0.07, tone: "iron" },
    // raised entry terrace, retaining wall, and pale caps
    { u: [-340.6, -333.8], w: [PKP_FRONT, -15.0], y0: 1.85, h: 0.20, tone: "paving", foundation: true },
    { u: [-327.2, -320.4], w: [PKP_FRONT, -15.0], y0: 1.85, h: 0.20, tone: "paving", foundation: true },
    { u: [-341.0, -333.8], w: [-15.15, -14.72], y0: 0.95, h: 1.10, facade: "stone_law_base", foundation: true, cap: true, capTone: "stone" },
    { u: [-327.2, -320.0], w: [-15.15, -14.72], y0: 0.95, h: 1.10, facade: "stone_law_base", foundation: true, cap: true, capTone: "stone" },
    ...pkpRailSpan(-340.7, -333.9),
    ...pkpRailSpan(-327.1, -320.3),
  ],
  pavements: [{ points: [[-340.2, -15.0], [-320.8, -15.0], [-320.8, -11.2], [-340.2, -11.2]], y: 1.24, tone: "paving", foundation: true }],
  stairs: [{ u: PKP_CENTER, w: PKP_FRONT + 0.02, width: 6, axis: "w", y0: 1.3, rise: 0.75, risers: 5, tone: "paving", rails: true, bare: true }],
  signs: [
    { u: -328.92, w: PKP_GLASS_FRONT + 0.10, y0: 2.35, width: 0.28, height: 1.9, axis: "w", text: "2400E", layout: "stacked", bg: "transparent", fg: "#e7e2d6", fontScale: 0.9 },
    { u: -333.45, w: PKP_FRONT + 0.10, y0: 1.20, width: 2.6, height: 0.32, axis: "w", text: "PHI KAPPA PSI", bg: "transparent", fg: "#292722", fontScale: 0.72 },
  ],
  doors: [{ u: PKP_CENTER, w: PKP_GLASS_FRONT, y: 2.05, width: 1.8, height: 2.35, axis: "w", glazed: true, storefront: true, sidelight: 0.55, iron: true }],
}, { levels: 2, floorHeight: 2.9, confidence: "high" });

// Tri Delt: three-level red brick, read on the street as two dominant levels plus a compressed attic level. The detailed wall
// footprint is the Vanderbilt ArcGIS ring; the main gabled roof matches the lidar eaves of 8.3 m and ridge of 10.7 m along w.
// Openings are fitted because the portico and shuttered sash rhythm do not follow the stock punched bays. The north-end openings are
// the conservative subset visible in the 2026 Street View pano; rear openings remain deliberately blank where evidence is weak.
const TD_FRONT = -279.15;
const TD_REAR = -264.85;
const TD_DOOR = -16.5;
const TD_STEP = -21;
const TD_G = 1.6; // grade at the front wall above base // bank steps sit north of the door axis (2026 front pano)
const TD_WALL = -291.2; // retaining wall line, estimate from the 2026 front pano
const TD_MAIN_OUTLINE: [number, number][] = [
  [-264.84, -21.70], [-264.85, -20.10], [-264.87, -13.80], [-264.89, -5.21], [-271.26, -5.22], [-275.42, -5.23],
  [-276.84, -5.23], [TD_FRONT, -5.24], [TD_FRONT, -13.27], [TD_FRONT, -13.47], [TD_FRONT, -17.45], [TD_FRONT, -17.52],
  [TD_FRONT, -26.62], [-264.83, -26.59],
];
const TD_WING_OUTLINE: [number, number][] = [
  [-264.85, -20.10], [-260.57, -20.09], [-260.02, -20.09], [-259.19, -20.08], [-259.20, -13.80], [-264.87, -13.80],
];
const tdWindow = (w: number, y: number, width = 2.05, height = 1.95): FeatureWindow => ({
  u: TD_FRONT, w, y, width, height, flip: true, columns: 4, rows: 4, trim: 0.1, mullion: 0.055, trimTone: "white", shutters: true,
});
const tdSideWindow = (u: number, y: number, width: number, height: number): FeatureWindow => ({
  u, w: -26.62, y, width, height, axis: "w", flip: true, columns: width < 0.8 ? 1 : 2, rows: 3, trim: 0.09, mullion: 0.05, trimTone: "white",
});
const tdRailSpan = (w0: number, w1: number): Slab[] => [
  { u: [-281.72, -281.66], w: [w0, w1], y0: TD_G + 0.9, h: 0.055, tone: "iron" },
  { u: [-281.72, -281.66], w: [w0, w1], y0: TD_G + 0.18, h: 0.04, tone: "iron" },
  ...Array.from({ length: Math.floor((w1 - w0) / 0.28) + 1 }, (_, i): Slab => {
    const w = w0 + i * 0.28;
    return { u: [-281.70, -281.64], w: [w - 0.022, w + 0.022], y0: TD_G + 0.18, h: 0.74, tone: "iron" };
  }),
];
const TRI_DELT: Override = house("brick_tridelt", {
  grid: 59, baseH: 0.5,
  volumes: [
    { u: [TD_FRONT, TD_REAR], w: [-26.7, -5.2], outline: TD_MAIN_OUTLINE, eave: 8.3, roof: "gable", ridge: 2.4, ridgeAlong: "w", roofColor: "bronze", facade: "brick_tridelt", floors: 3, omitBands: true, smoothRoof: true },
    { u: [TD_REAR, -259.15], w: [-20.15, -13.75], outline: TD_WING_OUTLINE, eave: 5.5, roof: "flat", floors: 1, roofColor: "bronze", facade: "brick_tridelt", omitBands: true },
  ],
  porticos: [{ u: TD_FRONT, w: TD_DOOR, flip: true, width: 13, depth: 2.6, base: TD_G, eave: 7.9, ridge: 0, columns: 4, cornice: true, entablatureTone: "white", columnScale: 0.62 }],
  featureWindows: [
    ...[-24.35, -20.45, -16.55, -12.65].flatMap((w): FeatureWindow[] => [tdWindow(w, 5.0)]),
    ...[-24.35, -20.45, -12.65].flatMap((w): FeatureWindow[] => [tdWindow(w, 2.2)]),
    tdWindow(-7.25, 2.25, 1.3, 1.75),
    ...[-276.5, -272.5, -268.5].flatMap((u): FeatureWindow[] => [tdSideWindow(u, 5.25, 0.72, 1.35)]),
    ...[-275.8, -270.7].flatMap((u): FeatureWindow[] => [tdSideWindow(u, 2.25, 0.95, 1.55)]),
    { u: TD_FRONT, w: -7.75, y: 6.05, width: 1.2, height: 1.2, flip: true, round: true, crossRound: true, trim: 0.13, mullion: 0.04, trimTone: "white", glassTone: "towerGlassPale" },
  ],
  doors: [{ u: TD_FRONT, w: TD_DOOR, y: TD_G, width: 1.35, height: 2.45, flip: true }],
  signs: [
    { u: TD_FRONT - 0.12, w: -7.75, y0: 5.15, width: 0.72, height: 0.72, flip: true, text: "Δ", bg: "transparent", fg: "#e8e4da", fontScale: 1.55 },
    { u: TD_FRONT - 0.12, w: -8.25, y0: 4.45, width: 0.72, height: 0.72, flip: true, text: "Δ", bg: "transparent", fg: "#e8e4da", fontScale: 1.55 },
    { u: TD_FRONT - 0.12, w: -7.25, y0: 4.45, width: 0.72, height: 0.72, flip: true, text: "Δ", bg: "transparent", fg: "#e8e4da", fontScale: 1.55 },
  ],
  slabs: [
    // continuous pale front cornice and the raised porch floor
    { u: [TD_FRONT - 0.12, TD_FRONT + 0.03], w: [-26.55, -5.3], y0: 7.72, h: 0.52, tone: "white" },
    { u: [TD_FRONT - 2.6, TD_FRONT], w: [-23.0, -10.0], y0: TD_G - 0.12, h: 0.24, tone: "stone", foundation: true },
    ...tdRailSpan(-23.0, -17.8),
    ...tdRailSpan(-15.2, -10.0),
    { u: [TD_FRONT - 0.1, TD_FRONT - 0.03], w: [-10.22, -10.08], y0: TD_G, h: 6.1, tone: "white" },
    { u: [TD_FRONT - 0.1, TD_FRONT - 0.03], w: [-5.55, -5.41], y0: TD_G, h: 6.1, tone: "white" },
    ...([[-34, TD_STEP - 1.1], [TD_STEP + 1.1, -1]] as [number, number][]).map((w): Slab => ({ u: [TD_WALL, TD_WALL + 0.5], w, h: 1.05, tone: "cobble2", cap: true, capTone: "stone", ashlar: true })),
  ],
  stairs: [{ u: TD_WALL + 0.5, w: TD_STEP, width: 2.0, flip: true, rise: 1.05, light: true }],
}, { levels: 3, floorHeight: 2.8 });

// Kappa Alpha Theta: two storey buff brick (leaf-off Feb. 2017 Street View), a low brown hip roof with a pale cornice,
// a central white entry portico carrying a balustered balcony, a Greek-key brick relief band, divided white windows,
// a recessed warm wood double entry with a fan transom, black porch rails, and a centered walk/steps. Rear massing stays conservative.
const TH_FRONT = -279.7;
const TH_DOOR = 39.8;
const TH_STEP = 39.8;
const TH_PORCH_DEPTH = 2.45;
const TH_PORCH_EDGE = TH_FRONT - TH_PORCH_DEPTH;
const TH_DECK = 0.65;
const TH_BALCONY = 3.78;
const thetaVolume = (v: Volume): Volume => two({ ...v, facade: "brick_theta", bands: [] });
const thetaWindow = (w: number, y: number, width: number, height: number, paneRows: number) => ({
  u: TH_FRONT, w, y, width, height, columns: 3, paneRows, trim: 0.075, recessed: 0.12, flip: true,
  trimTone: "white" as const, glassTone: "glass" as const, muntinTone: "white" as const, muntinWidth: 0.035,
});
const thetaFrontRail = (w0: number, w1: number): Slab[] => {
  const edge = TH_PORCH_EDGE;
  const rails: Slab[] = [
    { u: [edge - 0.022, edge + 0.022], w: [w0, w1], y0: TH_DECK + 0.75, h: 0.05, tone: "iron" },
    { u: [edge - 0.022, edge + 0.022], w: [w0, w1], y0: TH_DECK + 0.12, h: 0.04, tone: "iron" },
  ];
  const count = Math.max(1, Math.floor((w1 - w0) / 0.18));
  for (let i = 0; i <= count; i++) {
    const w = w0 + (w1 - w0) * i / count;
    rails.push({ u: [edge - 0.015, edge + 0.015], w: [w - 0.012, w + 0.012], y0: TH_DECK + 0.15, h: 0.58, tone: "iron" });
  }
  return rails;
};
const thetaBalconyRail = (w0: number, w1: number): Slab[] => {
  const edge = TH_PORCH_EDGE - 0.04;
  const rails: Slab[] = [
    { u: [edge - 0.035, edge + 0.035], w: [w0, w1], y0: TH_BALCONY + 0.86, h: 0.09, tone: "white" },
    { u: [edge - 0.03, edge + 0.03], w: [w0, w1], y0: TH_BALCONY + 0.12, h: 0.07, tone: "white" },
  ];
  const count = Math.max(1, Math.floor((w1 - w0) / 0.32));
  for (let i = 0; i <= count; i++) {
    const w = w0 + (w1 - w0) * i / count;
    rails.push(
      { u: [edge - 0.02, edge + 0.02], w: [w - 0.02, w + 0.02], y0: TH_BALCONY + 0.18, h: 0.67, tone: "white" },
      { u: [edge - 0.035, edge + 0.035], w: [w - 0.04, w + 0.04], y0: TH_BALCONY + 0.36, h: 0.28, tone: "white" },
    );
  }
  return rails;
};
const thetaBalconySide = (w: number): Slab[] => {
  const u0 = TH_PORCH_EDGE - 0.02, u1 = TH_FRONT + 0.05;
  const rails: Slab[] = [
    { u: [u0, u1], w: [w - 0.035, w + 0.035], y0: TH_BALCONY + 0.86, h: 0.09, tone: "white" },
    { u: [u0, u1], w: [w - 0.03, w + 0.03], y0: TH_BALCONY + 0.12, h: 0.07, tone: "white" },
  ];
  for (let i = 0; i <= 8; i++) {
    const u = u0 + (u1 - u0) * i / 8;
    rails.push({ u: [u - 0.025, u + 0.025], w: [w - 0.025, w + 0.025], y0: TH_BALCONY + 0.18, h: 0.67, tone: "white" });
  }
  return rails;
};
const thetaFretRun = (w0: number, w1: number): Slab[] => {
  const pieces: Slab[] = [];
  const face: [number, number] = [TH_FRONT - 0.105, TH_FRONT - 0.045];
  for (let w = w0; w < w1 - 0.25; w += 0.44) {
    pieces.push(
      { u: face, w: [w, Math.min(w + 0.34, w1)], y0: 3.35, h: 0.055, tone: "thetaBrickDark" },
      { u: face, w: [w + 0.28, w + 0.34], y0: 3.2, h: 0.18, tone: "thetaBrickDark" },
      { u: face, w: [w + 0.12, Math.min(w + 0.34, w1)], y0: 3.17, h: 0.05, tone: "thetaBrickDark" },
      { u: face, w: [w + 0.12, w + 0.18], y0: 3.1, h: 0.12, tone: "thetaBrickDark" },
      { u: face, w: [w + 0.12, Math.min(w + 0.42, w1)], y0: 3.08, h: 0.05, tone: "thetaBrickDark" },
    );
  }
  return pieces;
};
const thetaSidelight = (w: number): Slab[] => {
  const face: [number, number] = [TH_FRONT - 0.095, TH_FRONT - 0.045];
  return [
    { u: face, w: [w - 0.26, w + 0.26], y0: TH_DECK + 0.18, h: 1.72, tone: "glass" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.3, w + 0.3], y0: TH_DECK + 0.12, h: 0.06, tone: "white" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.3, w + 0.3], y0: TH_DECK + 1.88, h: 0.06, tone: "white" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.3, w - 0.24], y0: TH_DECK + 0.16, h: 1.76, tone: "white" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w + 0.24, w + 0.3], y0: TH_DECK + 0.16, h: 1.76, tone: "white" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.018, w + 0.018], y0: TH_DECK + 0.2, h: 1.66, tone: "white" },
    ...[0.65, 1.1, 1.55].map((y): Slab => ({ u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.25, w + 0.25], y0: TH_DECK + y, h: 0.035, tone: "white" })),
  ];
};
const thetaShrubRun = (start: number, count: number, seed: number) => Array.from({ length: count }, (_, i) => ({
  u: TH_FRONT - 0.55 + ((i + seed) % 3 - 1) * 0.04,
  w: start + i * 0.38,
  size: [1.05, 1.02 + ((i + seed) % 4) * 0.035, 1.58 + (i % 2) * 0.14] as [number, number, number],
  seed: 640 + seed * 53 + i * 19,
  turn: (i % 5) * 3 - 6,
}));
const THETA: Override = house("brick_theta", {
  grid: 58.8, baseH: 0.25,
  volumes: [
    thetaVolume({ u: [TH_FRONT, -258.1], w: [29.6, 49.9], eave: 7.25, roof: "hip", ridge: 1.9, ridgeAlong: "u", roofColor: "bronze", roofSoffit: true }),
    thetaVolume({ u: [-258.1, -254.3], w: [30, 37], eave: 6.8, roof: "flat", roofColor: "weatheredMembrane" }),
  ],
  porticos: [{ u: TH_FRONT, w: TH_DOOR, flip: true, width: 7.4, depth: TH_PORCH_DEPTH, base: TH_DECK, eave: TH_BALCONY - 0.02, ridge: 0, columns: 2, entablature: 0.42, shaftRadius: 0.18, cornice: true }],
  featureWindows: [
    thetaWindow(32.75, 0.9, 1.55, 2.12, 5),
    thetaWindow(46.85, 0.9, 1.55, 2.12, 5),
    thetaWindow(32.75, 4.55, 1.55, 1.55, 4),
    thetaWindow(46.85, 4.55, 1.55, 1.55, 4),
    thetaWindow(TH_DOOR, 4.18, 1.35, 1.9, 4),
  ],
  doors: [{ u: TH_FRONT, w: TH_DOOR, y: TH_DECK, width: 1.35, height: 2.15, flip: true, fanTransom: true }],
  walks: [{ points: [[-292.45, TH_STEP + 0.8], [-291.5, TH_STEP + 0.75], [-290.5, TH_STEP + 0.7], [-289.5, TH_STEP + 0.65], [-288.5, TH_STEP + 0.6], [-287.5, TH_STEP + 0.55], [-286.5, TH_STEP + 0.45], [-285.5, TH_STEP + 0.35], [-284.5, TH_STEP + 0.25], [-283.5, TH_STEP + 0.12], [-282.8, TH_STEP], [TH_PORCH_EDGE + 0.1, TH_STEP]], width: 1.7, tone: "sidewalk" }],
  groundPaint: [
    { tone: "lawn", layer: 0, points: [[-287.2, 29.2], [TH_FRONT - 0.3, 29.2], [TH_FRONT - 0.3, 38.35], [-287.2, 38.35]] },
    { tone: "lawn", layer: 0, points: [[-287.2, 42.0], [TH_FRONT - 0.3, 42.0], [TH_FRONT - 0.3, 50.2], [-287.2, 50.2]] },
  ],
  stairs: [
    { u: TH_PORCH_EDGE, w: TH_STEP, width: 2.1, flip: true, y0: 0, rise: TH_DECK, light: true, rails: true, railTone: "iron", risers: 4, bare: true },
    { u: -292.6, w: TH_STEP + 0.8, width: 3.0, flip: true, rise: 0.9, tone: "paving", risers: 6, follow: [-294.0, TH_STEP + 0.8], bare: true },
  ],
  signs: [{ u: TH_PORCH_EDGE - 0.11, w: TH_DOOR, y0: TH_BALCONY - 0.43, width: 6.35, height: 0.4, flip: true, text: "KAPPA ALPHA THETA", bg: "#f0eee6", fg: "#26332d", fontScale: 1.0 }],
  slabs: [
    { u: [-272, -264], w: [36.5, 45], y0: 9.0, h: 1.1, tone: "thetaRoofDark" },
    { u: [TH_PORCH_EDGE, TH_FRONT + 0.02], w: [36.2, 43.4], y0: TH_DECK - 0.16, h: 0.16, tone: "paving" },
    { u: [TH_PORCH_EDGE - 0.1, TH_FRONT + 0.03], w: [36.1, 43.5], y0: TH_BALCONY - 0.04, h: 0.18, tone: "white" },
    { u: [TH_PORCH_EDGE - 0.08, TH_PORCH_EDGE + 0.02], w: [36.05, 43.55], y0: TH_BALCONY - 0.48, h: 0.38, tone: "white" },
    { u: [TH_FRONT - 1.95, TH_FRONT - 1.72], w: [38.16, 38.38], y0: TH_DECK + 0.12, h: TH_BALCONY - TH_DECK - 0.62, tone: "white" },
    { u: [TH_FRONT - 1.95, TH_FRONT - 1.72], w: [41.22, 41.44], y0: TH_DECK + 0.12, h: TH_BALCONY - TH_DECK - 0.62, tone: "white" },
    ...[38.27, 41.33].flatMap((w): Slab[] => [
      { u: [TH_FRONT - 1.98, TH_FRONT - 1.69], w: [w - 0.17, w + 0.17], y0: TH_DECK, h: 0.12, tone: "white" },
      { u: [TH_FRONT - 1.98, TH_FRONT - 1.69], w: [w - 0.17, w + 0.17], y0: TH_BALCONY - 0.5, h: 0.12, tone: "white" },
    ]),
    ...thetaBalconyRail(36.2, 43.4),
    ...thetaBalconySide(36.15),
    ...thetaBalconySide(43.45),
    ...thetaFrontRail(36.25, TH_STEP - 1.05),
    ...thetaFrontRail(TH_STEP + 1.05, 43.35),
    ...thetaFretRun(30.15, 35.95),
    ...thetaFretRun(43.65, 49.45),
    { u: [TH_FRONT - 0.1, TH_FRONT - 0.035], w: [29.55, 50.05], y0: 6.84, h: 0.27, tone: "white" },
    ...thetaSidelight(38.78),
    ...thetaSidelight(40.82),
    { u: [TH_FRONT - 0.025, TH_FRONT + 0.025], w: [TH_DOOR - 0.018, TH_DOOR + 0.018], y0: TH_DECK + 0.05, h: 2.02, tone: "iron" },
  ],
  boulders: [...thetaShrubRun(30.6, 13, 0), ...thetaShrubRun(43.7, 13, 1)].map((shrub) => ({ ...shrub, kind: "hedge" as const })),
});

// Kappa Alpha: 1962 light-gray painted classical house, verified by December 2026 user photos. The street face is a
// deep raised one-storey porch under a dark side-gabled roof, while the rear wings are genuinely two-storey painted brick.
const KA_FRONT = -315.8;
const KA_STEP = 19;
const KA_G = 2.7; // grade along the porch front above base (2.8 to 3.1)
const KA_DECK = KA_G + 0.9; // porch floor about 0.9 m over the walk
const KA_PORCH_EDGE = KA_FRONT + 2.75;
const KA_ROOF = "stadiumCharcoal" as const;
const kaVolume = (v: Volume): Volume => two({ gableTone: "slate", ...v, facade: "greek_ka_paint", bands: [] });
const kaFrontVolume = (v: Volume): Volume => two({ gableTone: "slate", ...v, facade: "greek_vandy_paint", bands: [] });
const kaWindow = (u: number, w: number, y: number, width: number, height: number, columns = 2, paneRows = 4): FeatureWindow => ({
  u, w, y, width, height, columns, paneRows, trim: 0.07, recessed: 0.12,
  trimTone: "white", glassTone: "glass", muntinTone: "white", muntinWidth: 0.035,
});
const kaSideWindow = (u: number, w: number, y: number, flip: boolean, width = 0.85, height = 1.65): FeatureWindow => ({
  ...kaWindow(u, w + (flip ? -0.055 : 0.055), y, width, height, 2, 3), axis: "w", flip,
});
const kaRailRun = (w0: number, w1: number): Slab[] => {
  const edge = KA_PORCH_EDGE;
  const rails: Slab[] = [
    { u: [edge - 0.025, edge + 0.025], w: [w0, w1], y0: KA_DECK + 0.88, h: 0.055, tone: "iron" },
    { u: [edge - 0.025, edge + 0.025], w: [w0, w1], y0: KA_DECK + 0.11, h: 0.045, tone: "iron" },
  ];
  const count = Math.floor((w1 - w0) / 0.18);
  for (let i = 0; i <= count; i++) {
    const w = w0 + (w1 - w0) * i / count;
    rails.push({ u: [edge - 0.018, edge + 0.018], w: [w - 0.014, w + 0.014], y0: KA_DECK + 0.14, h: 0.74, tone: "iron" });
  }
  return rails;
};
const kaRailSide = (w: number): Slab[] => {
  const u0 = KA_FRONT + 0.15, u1 = KA_PORCH_EDGE - 0.05;
  const rails: Slab[] = [
    { u: [u0, u1], w: [w - 0.025, w + 0.025], y0: KA_DECK + 0.88, h: 0.055, tone: "iron" },
    { u: [u0, u1], w: [w - 0.025, w + 0.025], y0: KA_DECK + 0.11, h: 0.045, tone: "iron" },
  ];
  const count = Math.floor((u1 - u0) / 0.18);
  for (let i = 0; i <= count; i++) {
    const u = u0 + (u1 - u0) * i / count;
    rails.push({ u: [u - 0.014, u + 0.014], w: [w - 0.018, w + 0.018], y0: KA_DECK + 0.14, h: 0.74, tone: "iron" });
  }
  return rails;
};
const kaFenceW = (u: number, w0: number, w1: number): Slab[] => {
  const out: Slab[] = [];
  const segment = 2.4;
  for (let a = w0; a < w1 - 0.01; a += segment) {
    const b = Math.min(w1, a + segment);
    out.push(
      { u: [u - 0.025, u + 0.025], w: [a, b], onGround: true, rise: 1.47, h: 0.055, tone: "iron" },
      { u: [u - 0.025, u + 0.025], w: [a, b], onGround: true, rise: 0.30, h: 0.045, tone: "iron" },
    );
    const count = Math.max(1, Math.floor((b - a) / 0.18));
    for (let i = 0; i <= count; i++) {
      const w = a + (b - a) * i / count;
      out.push({ u: [u - 0.016, u + 0.016], w: [w - 0.014, w + 0.014], onGround: true, h: 1.52, tone: "iron" });
    }
  }
  return out;
};
const kaFenceU = (u0: number, u1: number, w: number): Slab[] => {
  const out: Slab[] = [];
  const segment = 2.4;
  for (let a = u0; a < u1 - 0.01; a += segment) {
    const b = Math.min(u1, a + segment);
    out.push(
      { u: [a, b], w: [w - 0.025, w + 0.025], onGround: true, rise: 1.47, h: 0.055, tone: "iron" },
      { u: [a, b], w: [w - 0.025, w + 0.025], onGround: true, rise: 0.30, h: 0.045, tone: "iron" },
    );
    const count = Math.max(1, Math.floor((b - a) / 0.18));
    for (let i = 0; i <= count; i++) {
      const u = a + (b - a) * i / count;
      out.push({ u: [u - 0.014, u + 0.014], w: [w - 0.016, w + 0.016], onGround: true, h: 1.52, tone: "iron" });
    }
  }
  return out;
};
const kaRearWindowSlabs = (w: number, y: number, width: number, height: number, columns: number, uFace = -347): Slab[] => {
  const out: Slab[] = [
    { u: [uFace - 0.055, uFace - 0.005], w: [w - width / 2 - 0.09, w + width / 2 + 0.09], y0: y - 0.09, h: height + 0.18, tone: "white" },
    { u: [uFace - 0.09, uFace - 0.055], w: [w - width / 2, w + width / 2], y0: y, h: height, tone: "glass" },
    { u: [uFace - 0.105, uFace - 0.075], w: [w - width / 2, w + width / 2], y0: y + height * 0.48, h: 0.04, tone: "white" },
  ];
  for (let i = 1; i < columns; i++) {
    const x = w - width / 2 + width * i / columns;
    out.push({ u: [uFace - 0.105, uFace - 0.075], w: [x - 0.018, x + 0.018], y0: y, h: height, tone: "white" });
  }
  return out;
};
const kaNorthWindowSlabs = (u: number, y: number, width: number, height: number, columns: number): Slab[] => {
  const out: Slab[] = [
    { u: [u - width / 2 - 0.09, u + width / 2 + 0.09], w: [14.245, 14.295], y0: y - 0.09, h: height + 0.18, tone: "white" },
    { u: [u - width / 2, u + width / 2], w: [14.21, 14.245], y0: y, h: height, tone: "glass" },
    { u: [u - width / 2, u + width / 2], w: [14.195, 14.225], y0: y + height * 0.48, h: 0.04, tone: "white" },
  ];
  for (let i = 1; i < columns; i++) {
    const x = u - width / 2 + width * i / columns;
    out.push({ u: [x - 0.018, x + 0.018], w: [14.195, 14.225], y0: y, h: height, tone: "white" });
  }
  return out;
};
const kaRockingChair = (w: number): Slab[] => {
  const u0 = KA_FRONT + 0.72, u1 = KA_FRONT + 1.34;
  const backU = KA_FRONT + 0.70;
  const out: Slab[] = [
    { u: [u0 + 0.10, u1], w: [w - 0.29, w + 0.29], y0: KA_DECK + 0.42, h: 0.075, tone: "iron" },
    { u: [backU - 0.025, backU + 0.025], w: [w - 0.27, w - 0.23], y0: KA_DECK + 0.48, h: 0.78, tone: "iron" },
    { u: [backU - 0.025, backU + 0.025], w: [w + 0.23, w + 0.27], y0: KA_DECK + 0.48, h: 0.78, tone: "iron" },
    { u: [u0 + 0.10, u1], w: [w - 0.31, w - 0.27], y0: KA_DECK + 0.03, h: 0.055, tone: "iron" },
    { u: [u0 + 0.10, u1], w: [w + 0.27, w + 0.31], y0: KA_DECK + 0.03, h: 0.055, tone: "iron" },
    { u: [u0 + 0.08, u0 + 0.12], w: [w - 0.29, w - 0.25], y0: KA_DECK + 0.06, h: 0.38, tone: "iron" },
    { u: [u0 + 0.08, u0 + 0.12], w: [w + 0.25, w + 0.29], y0: KA_DECK + 0.06, h: 0.38, tone: "iron" },
    { u: [u1 - 0.04, u1], w: [w - 0.29, w - 0.25], y0: KA_DECK + 0.06, h: 0.38, tone: "iron" },
    { u: [u1 - 0.04, u1], w: [w + 0.25, w + 0.29], y0: KA_DECK + 0.06, h: 0.38, tone: "iron" },
    { u: [u0 + 0.18, u1 - 0.02], w: [w - 0.31, w - 0.27], y0: KA_DECK + 0.66, h: 0.045, tone: "iron" },
    { u: [u0 + 0.18, u1 - 0.02], w: [w + 0.27, w + 0.31], y0: KA_DECK + 0.66, h: 0.045, tone: "iron" },
  ];
  for (const y of [0.74, 0.94, 1.14]) out.push({ u: [backU - 0.02, backU + 0.02], w: [w - 0.25, w + 0.25], y0: KA_DECK + y, h: 0.045, tone: "iron" });
  return out;
};
const kaRearDownspout = (w: number, uFace = -347): Slab => ({ u: [uFace - 0.105, uFace - 0.075], w: [w - 0.025, w + 0.025], y0: 0.35, h: 6.1, tone: "white" });
const kaRearLamp = (w: number): Slab => ({ u: [-347.115, -347.075], w: [w - 0.09, w + 0.09], y0: 2.42, h: 0.2, tone: "white" });
const kaVentDisc = (w: number, y: number, size: number, uFace = -346.5): Slab[] => {
  const rows = [0.42, 0.74, 1.0, 0.74, 0.42];
  const out: Slab[] = [];
  for (let i = 0; i < rows.length; i++) {
    const width = size * rows[i]!;
    out.push({ u: [uFace - 0.105, uFace - 0.065], w: [w - width / 2, w + width / 2], y0: y - size / 2 + i * size / 5, h: size / 5, tone: "towerConcrete" });
  }
  out.push({ u: [uFace - 0.12, uFace - 0.095], w: [w - size * 0.09, w + size * 0.09], y0: y - size * 0.09, h: size * 0.18, tone: "iron" });
  return out;
};
const KA_WALL_TONES = ["stone", "cobble2", "limestone", "patio"] as const;
const kaFrontStoneVeneer = (w0: number, w1: number): Slab[] => {
  const widths = [0.74, 0.96, 0.62, 0.86, 1.04, 0.68];
  const out: Slab[] = [];
  for (let row = 0; row < 3; row++) {
    let w = w0 + (row % 2) * 0.32, col = 0;
    while (w < w1 - 0.08) {
      const len = Math.min(widths[(row * 2 + col) % widths.length]!, w1 - w);
      if (len > 0.18) out.push({
        u: [-309.355, -309.305], w: [w + 0.025, w + len - 0.025], onGround: true, rise: 0.045 + row * 0.215, h: 0.17,
        tone: KA_WALL_TONES[(row + col) % KA_WALL_TONES.length],
      });
      w += len;
      col++;
    }
  }
  return out;
};
const kaCurvedWall = (points: readonly (readonly [number, number])[]): Slab[] => {
  const out: Slab[] = [];
  const thickness = 0.38;
  for (let i = 0; i + 1 < points.length; i++) {
    const [u0, w0] = points[i]!, [u1, w1] = points[i + 1]!;
    const du = u1 - u0, dw = w1 - w0, len = Math.hypot(du, dw);
    if (len < 0.1) continue;
    const pieces = Math.max(1, Math.round(len / 0.78));
    for (let j = 0; j < pieces; j++) {
      const t = (j + 0.5) / pieces, piece = len / pieces;
      const uc = u0 + du * t, wc = w0 + dw * t;
      out.push({
        u: [uc - thickness / 2, uc + thickness / 2], w: [wc - piece / 2 + 0.025, wc + piece / 2 - 0.025],
        turn: Math.atan2(du, dw) * 180 / Math.PI,
        onGround: true, h: 0.66, tone: KA_WALL_TONES[(i + j) % KA_WALL_TONES.length], cap: true, capTone: "stone",
      });
    }
  }
  return out;
};
const KA: Override = house("greek_ka_paint", {
  grid: 59.4, baseH: 0.5, closedEaves: true,
  volumes: [
    kaVolume({ u: [-347, -321], w: [14.3, 29.5], eave: 7.05, roof: "gable", ridge: 2.35, ridgeAlong: "u", roofColor: KA_ROOF, roofSoffit: true, smoothRoof: true }),
    kaFrontVolume({ u: [-325, KA_FRONT], w: [14.3, 29.5], eave: 6.95, roof: "gable", ridge: 2.05, ridgeAlong: "w", roofColor: KA_ROOF, roofSoffit: true, smoothRoof: true }),
    kaFrontVolume({ u: [-328, -320.5], w: [13.1, 31], eave: 6.95, roof: "hip", ridge: 1.8, roofColor: KA_ROOF, roofSoffit: true, smoothRoof: true }),
    kaVolume({ u: [-346.5, -339.7], w: [10.9, 14.3], eave: 6.55, roof: "gable", ridge: 1.45, ridgeAlong: "u", roofColor: KA_ROOF, roofSoffit: true, smoothRoof: true }),
    kaVolume({ u: [-343.5, -332.0], w: [28.65, 30.15], eave: 6.6, roof: "gable", ridge: 1.35, ridgeAlong: "u", roofColor: KA_ROOF, roofSoffit: true, smoothRoof: true }),
    { u: [KA_FRONT - 0.15, KA_PORCH_EDGE + 0.1], w: [15.1, 28.9], y0: KA_DECK + 2.95, eave: KA_DECK + 3.3, roof: "hip", ridge: 0.55, ridgeAlong: "u", solidWall: "white", roofColor: KA_ROOF, roofSoffit: true, smoothRoof: true },
  ],
  porticos: [
    { u: KA_FRONT, w: 22, width: 14.4, depth: 2.75, base: KA_DECK, eave: KA_DECK + 3.2, ridge: 0, columns: 8, entablature: 0.28, shaftRadius: 0.16, cornice: true, entablatureTone: "white" },
    { u: KA_FRONT, w: KA_STEP, width: 5.4, depth: 3.25, base: KA_DECK, eave: KA_DECK + 3.2, ridge: 0.9, columns: 2, entablature: 0.28, shaftRadius: 0.18, cornice: true, roofColor: KA_ROOF, gableTone: "white", entablatureTone: "white" },
    { u: -329.5, w: 13.1, axis: "w", flip: true, width: 3.2, depth: 1.25, base: 0.45, eave: 3.0, ridge: 0, columns: 2, entablature: 0.24, shaftRadius: 0.12, cornice: true, entablatureTone: "white" },
  ],
  featureWindows: [
    kaWindow(KA_FRONT, 16.15, KA_DECK + 0.32, 0.85, 2.05, 2, 4),
    kaWindow(KA_FRONT, 21.25, KA_DECK + 0.32, 1.25, 2.05, 2, 4),
    kaWindow(KA_FRONT, 24.05, KA_DECK + 0.32, 1.4, 2.05, 2, 4),
    kaWindow(KA_FRONT, 27.05, KA_DECK + 0.32, 1.25, 2.0, 2, 4),
    kaWindow(KA_FRONT, KA_STEP, KA_DECK + 2.37, 1.45, 0.45, 2, 1),
    ...[-343.5, -339.3, -335.1, -330.9].flatMap((u) => [
      kaSideWindow(u, 29.5, 1.55, false),
      kaSideWindow(u, 29.5, 4.65, false),
      kaSideWindow(u, 14.3, 1.55, true),
      kaSideWindow(u, 14.3, 4.65, true),
    ]),
    ...[-327.2, -321.5].flatMap((u) => [
      kaSideWindow(u, 31, 1.75, false),
      kaSideWindow(u, 31, 4.85, false),
      kaSideWindow(u, 13.1, 1.75, true),
      kaSideWindow(u, 13.1, 4.85, true),
    ]),
    ...[-343.0, -339.0, -335.0, -331.0].flatMap((u) => [
      kaSideWindow(u, 31, 1.35, false, 1.05, 1.9),
      kaSideWindow(u, 31, 4.55, false, 0.9, 1.7),
      kaSideWindow(u, 13.1, 1.35, true, 1.05, 1.9),
      kaSideWindow(u, 13.1, 4.55, true, 0.9, 1.7),
    ]),
    { ...kaWindow(-331.0, 31, 1.05, 1.8, 2.1, 3, 3), axis: "w" },
    { ...kaWindow(-329.5, 13.1, 0.65, 1.8, 2.0, 3, 3), axis: "w", flip: true },
    { ...kaWindow(-347.07, 17.2, 1.55, 0.85, 1.65, 2, 4), flip: true },
    { ...kaWindow(-347.07, 17.2, 4.65, 0.85, 1.65, 2, 4), flip: true },
    { ...kaWindow(-347.07, 22.0, 1.05, 2.3, 2.05, 4, 3), flip: true },
    { ...kaWindow(-347.07, 22.0, 4.65, 1.1, 1.65, 2, 4), flip: true },
    { ...kaWindow(-347.07, 27.2, 1.55, 0.85, 1.65, 2, 4), flip: true },
    { ...kaWindow(-347.07, 27.2, 4.65, 0.85, 1.65, 2, 4), flip: true },
    { ...kaWindow(-347.07, 21.9, 5.95, 0.72, 0.48, 2, 2), flip: true, trimTone: "iron", muntinTone: "iron" },
  ],
  pavements: [
    { points: [[KA_FRONT, 15.1], [KA_PORCH_EDGE, 15.1], [KA_PORCH_EDGE, 28.9], [KA_FRONT, 28.9]], y: KA_DECK + 0.02, tone: "patio" },
  ],
  walks: [{ points: [[-353.4, 20.65], [-350.8, 20.7], [-347.05, 21.85]], width: 1.55, tone: "sidewalk" }],
  groundPaint: [
    { points: [[-350.8, 18.8], [-346.9, 18.8], [-346.9, 29.3], [-350.8, 29.3]], tone: "patio", layer: 0 },
    { points: [[-310.7, 6.0], [-314.0, 5.0], [-317.5, 5.6], [-320.1, 8.0], [-320.8, 10.2], [-316.7, 11.2], [-312.0, 10.0]], tone: "mulch", layer: 0 },
  ],
  slabs: [
    // Pale corner boards, water table, belt lines, porch foundation, and dense black rails separate the gray walls from white trim.
    { u: [KA_FRONT - 0.025, KA_FRONT + 0.025], w: [15.05, 15.18], y0: 0.55, h: 6.35, tone: "white" },
    { u: [KA_FRONT - 0.025, KA_FRONT + 0.025], w: [28.82, 28.95], y0: 0.55, h: 6.35, tone: "white" },
    { u: [KA_FRONT - 0.03, KA_FRONT + 0.03], w: [15.05, 28.95], y0: 0.55, h: 0.14, tone: "stone" },
    { u: [-347.04, -346.96], w: [14.4, 29.4], y0: 3.52, h: 0.11, tone: "white" },
    { u: [-346.8, -321.0], w: [29.46, 29.56], y0: 3.52, h: 0.11, tone: "white" },
    { u: [-346.8, -321.0], w: [14.24, 14.34], y0: 3.52, h: 0.11, tone: "white" },
    { u: [-328.0, -320.6], w: [30.96, 31.06], y0: 3.52, h: 0.11, tone: "white" },
    { u: [-328.0, -320.6], w: [13.04, 13.14], y0: 3.52, h: 0.11, tone: "white" },
    { u: [KA_FRONT, KA_PORCH_EDGE], w: [15.25, KA_STEP - 1.7], y0: KA_G, h: KA_DECK - KA_G, tone: "white", foundation: true },
    { u: [KA_FRONT, KA_PORCH_EDGE], w: [KA_STEP + 1.7, 28.75], y0: KA_G, h: KA_DECK - KA_G, tone: "white", foundation: true },
    { u: [KA_FRONT, KA_PORCH_EDGE], w: [15.08, 15.25], y0: KA_G, h: KA_DECK - KA_G, tone: "white", foundation: true },
    { u: [KA_FRONT, KA_PORCH_EDGE], w: [28.75, 28.92], y0: KA_G, h: KA_DECK - KA_G, tone: "white", foundation: true },
    ...[15.35, 20.85].flatMap((w0, i): Slab[] => {
      const w1 = i === 0 ? KA_STEP - 1.75 : 28.65;
      return [
        { u: [KA_PORCH_EDGE - 0.045, KA_PORCH_EDGE + 0.035], w: [w0, w1], y0: KA_DECK - 0.12, h: 0.1, tone: "limestone" },
        { u: [KA_PORCH_EDGE - 0.04, KA_PORCH_EDGE + 0.02], w: [w0, w1], y0: KA_G + 0.28, h: 0.025, tone: "limestone" },
        { u: [KA_PORCH_EDGE - 0.04, KA_PORCH_EDGE + 0.02], w: [w0, w1], y0: KA_G + 0.56, h: 0.025, tone: "limestone" },
      ];
    }),
    ...[15.95, 17.15, 20.9, 23.75, 25.15, 27.35].flatMap((w) => kaRockingChair(w)),
    { u: [KA_PORCH_EDGE - 0.055, KA_PORCH_EDGE + 0.01], w: [16.05, 16.62], y0: KA_G + 0.33, h: 0.25, tone: "iron" },
    { u: [KA_PORCH_EDGE - 0.055, KA_PORCH_EDGE + 0.01], w: [27.55, 28.12], y0: KA_G + 0.33, h: 0.25, tone: "iron" },
    ...kaRailRun(15.35, KA_STEP - 1.75),
    ...kaRailRun(KA_STEP + 1.75, 28.65),
    ...kaRailSide(15.22),
    ...kaRailSide(28.78),
    { u: [-321.05, -320.95], w: [30.96, 31.06], y0: 0.8, h: 5.9, tone: "white" },
    { u: [-328.05, -327.95], w: [30.96, 31.06], y0: 0.8, h: 5.9, tone: "white" },
    { u: [-346.95, -346.85], w: [29.42, 29.54], y0: 0.8, h: 5.9, tone: "white" },
    ...[0, 1, 2, 3].map((i): Slab => ({ u: [-347.07, -346.98], w: [21.68, 22.12], y0: 6.95 + i * 0.13, h: 0.045, tone: "iron" })),
    ...kaRearWindowSlabs(12.6, 1.25, 2.25, 1.2, 4, -346.5),
    ...kaRearWindowSlabs(12.6, 4.65, 0.8, 1.6, 2, -346.5),
    ...[0, 1, 2].map((i): Slab => ({ u: [-346.61, -346.54], w: [12.34, 12.86], y0: 6.72 + i * 0.13, h: 0.045, tone: "iron" })),
    ...kaNorthWindowSlabs(-343.4, 1.25, 1.55, 1.25, 3),
    ...kaNorthWindowSlabs(-339.2, 1.25, 2.05, 1.25, 4),
    ...kaNorthWindowSlabs(-335.0, 1.25, 1.55, 1.25, 3),
    ...kaNorthWindowSlabs(-330.8, 1.25, 2.0, 1.25, 4),
    ...kaNorthWindowSlabs(-343.4, 4.65, 0.85, 1.65, 2),
    ...kaNorthWindowSlabs(-339.2, 4.65, 0.9, 1.65, 2),
    ...kaNorthWindowSlabs(-335.0, 4.65, 0.85, 1.65, 2),
    ...kaNorthWindowSlabs(-330.8, 4.65, 0.9, 1.65, 2),
    ...kaRearWindowSlabs(17.2, 1.25, 2.1, 1.2, 4),
    ...kaRearWindowSlabs(22.0, 0.65, 2.25, 2.2, 4),
    ...kaRearWindowSlabs(27.1, 0.78, 1.65, 2.0, 3),
    ...kaRearWindowSlabs(17.2, 4.65, 0.85, 1.65, 2),
    ...kaRearWindowSlabs(22.0, 4.65, 0.95, 1.65, 2),
    ...kaRearWindowSlabs(27.2, 4.65, 0.85, 1.65, 2),
    ...kaVentDisc(12.55, 2.85, 1.25, -346.5),
    ...kaVentDisc(11.15, 3.35, 0.48, -346.5),
    { u: [-347.055, -347.005], w: [24.72, 25.58], y0: 0.58, h: 2.1, tone: "white" },
    { u: [-347.1, -347.055], w: [24.82, 25.48], y0: 0.68, h: 1.9, tone: "iron" },
    ...[15.0, 20.2, 28.9].map((w) => kaRearDownspout(w)),
    kaRearDownspout(11.05, -346.5),
    kaRearDownspout(14.15, -346.5),
    { u: [-347.16, -347.04], w: [20.78, 20.94], y0: 0.55, h: 2.35, tone: "white" },
    { u: [-347.16, -347.04], w: [23.06, 23.22], y0: 0.55, h: 2.35, tone: "white" },
    { u: [-347.18, -347.0], w: [20.65, 23.35], y0: 2.86, h: 0.18, tone: "white" },
    kaRearLamp(20.55),
    kaRearLamp(23.45),
    { u: [-348.25, -347.55], w: [20.15, 20.85], onGround: true, h: 1.2, tone: "umbrellaGreen" },
    { u: [-347.95, -347.45], w: [23.65, 24.15], onGround: true, h: 0.72, tone: "towerConcrete" },
    { u: [-347.9, -347.5], w: [24.35, 24.75], onGround: true, h: 0.48, tone: "towerConcrete" },
    ...kaCurvedWall([[-310.8, 5.6], [-312.3, 5.2], [-313.8, 4.9], [-315.5, 5.0], [-317.2, 5.6], [-318.6, 6.5], [-319.7, 7.5], [-320.3, 8.7], [-320.6, 10.0]]),
    // Rough ashlar retaining wall along the raised front lawn, with a logical opening at the entry walk.
    { u: [-309.72, -309.36], w: [13.3, 18.0], onGround: true, h: 0.72, tone: "cobble2", cap: true, capTone: "stone" },
    { u: [-309.72, -309.36], w: [20.1, 36.2], onGround: true, h: 0.72, tone: "cobble2", cap: true, capTone: "stone" },
    ...kaFrontStoneVeneer(13.35, 17.95),
    ...kaFrontStoneVeneer(20.15, 36.15),
    // Pale masonry chimney on the north end of the dark front roof.
    { u: [-322.35, -321.25], w: [28.68, 29.52], y0: 6.35, h: 4.15, tone: "towerConcrete" },
    { u: [-322.48, -321.12], w: [28.55, 29.65], y0: 10.42, h: 0.2, tone: "stone" },
    // Tall front-yard flagpole and restrained low-poly American flag near the entry axis.
    { u: [-311.56, -311.51], w: [18.98, 19.03], y0: KA_G, h: 8.7, tone: "white" },
    ...[0, 2, 4].map((i): Slab => ({ u: [-311.51, -311.46], w: [19.03, 20.28], y0: KA_G + 6.92 + i * 0.22, h: 0.12, tone: "brick" })),
    ...[1, 3, 5].map((i): Slab => ({ u: [-311.51, -311.46], w: [19.03, 20.28], y0: KA_G + 6.92 + i * 0.22, h: 0.12, tone: "white" })),
    { u: [-311.515, -311.455], w: [19.03, 19.58], y0: KA_G + 7.58, h: 0.56, tone: "signBlue" },
    // Rear black metal courtyard fence, with the central gate bay left open.
    ...kaFenceW(-350.7, 14.4, 19.55),
    ...kaFenceW(-350.7, 22.0, 29.2),
    ...kaFenceU(-348.0, -336.0, 31.8),
    ...kaFenceU(-329.0, -324.0, 31.8),
    { u: [-336.15, -335.9], w: [31.68, 31.92], onGround: true, h: 1.7, tone: "iron" },
    { u: [-329.15, -328.9], w: [31.68, 31.92], onGround: true, h: 1.7, tone: "iron" },
    { u: [-350.82, -350.58], w: [19.42, 19.66], onGround: true, h: 1.7, tone: "iron" },
    { u: [-350.82, -350.58], w: [21.90, 22.14], onGround: true, h: 1.7, tone: "iron" },
    ...[-334, -329.2, -324.4, -319.6].flatMap((u) => {
      const t = (u + 335.5) / 18.7;
      const underside = 2.05 + (KA_DECK - 2.05) * t - 0.18;
      return [29.98, 31.17].map((w) => ({ u: [u - 0.06, u + 0.06] as [number, number], w: [w - 0.06, w + 0.06] as [number, number], y0: 0, h: underside, tone: "fenceWeathered" as const }));
    }),
  ],
  stairs: [{ u: KA_PORCH_EDGE, w: KA_STEP, width: 3.55, y0: KA_G, rise: KA_DECK - KA_G, light: true, rails: true, railTone: "iron", railBalusters: true, risers: 6, bare: true }],
  ramps: [{ u: [-335.5, -316.8], w: [29.9, 31.25], y: [2.05, KA_DECK], rails: true, railTone: "fenceWeathered", railBalusters: true, tone: "fenceWeathered", canopyThickness: 0.18 }],
  doors: [{ u: KA_FRONT, w: KA_STEP, y: KA_DECK, width: 1.45, height: 2.25, glazed: true, storefront: "ivory", dividedLights: true, sidelightWidth: 0.32, paleGlass: true, paint: "navy" }],
  signs: [
    { u: KA_FRONT + 3.285, w: KA_STEP + 0.25, y0: KA_DECK + 2.86, width: 5.6, height: 0.34, text: "KAPPA ALPHA ORDER", bg: "transparent", fg: "#20201d", fontScale: 1.16, transparent: true },
    { u: KA_FRONT + 0.04, w: KA_STEP - 1.05, y0: KA_DECK + 1.15, width: 0.68, height: 0.18, text: "2400D", bg: "transparent", fg: "#34342f", fontScale: 0.72, transparent: true },
  ],
});

// Kappa Delta: gray-taupe painted walls, two low gables along u (lidar ridges 6.9 near w 42.5 and 54.5, valley 5.8 near w 48).
// Eaves 5.8 and ridges 1.4 (tops 0.3 m over lidar). Carden's post-renovation front photo and the active chapter site verify
// large arched divided-light assemblies on both front gables, with a lower pedimented French-door vestibule in the valley.
// South face: two storey porch (blurry old shot). Construction-era street imagery is used only for permanent geometry.
const KD_FRONT = -326.2;
const KD_SOUTH = KD_FRONT; // east face of the south block, coplanar in the OSM front edge
const KD_ENTRY = 47.6;
const KD_VESTIBULE_FRONT = -325.65;
const KD_GV = 3.05; // grade at the valley door
const KD_GS = 1.1; // grade at the south porch
const kdVolume = (v: Volume): Volume => painted({ ...v, facade: "greek_kd_paint", bands: [], gableTrim: 0.12 });
const kdArch = (u: number, w: number) => ({
  u, w, y: 3.15, width: 2.45, height: 2.85, arch: 0.85, columns: 4, paneRows: 5, trim: 0.075,
  roundTop: true as const, fanlight: true as const,
  trimTone: "white" as const, glassTone: "glass" as const, muntinTone: "white" as const, muntinWidth: 0.04,
});
const kdShrubRun = (start: number, count: number, seed: number) => Array.from({ length: count }, (_, i) => ({
  u: KD_FRONT + 0.5 + ((i + seed) % 3 - 1) * 0.035,
  w: start + i * 0.72,
  size: [0.72, 0.66 + ((i + seed) % 4) * 0.025, 1.42 + (i % 2) * 0.14] as [number, number, number],
  seed: 430 + seed * 61 + i * 17,
  turn: (i % 5) * 3 - 6,
}));
const kdFrontTrim = (w: number): Slab => ({ u: [KD_FRONT - 0.03, KD_FRONT + 0.09], w: [w - 0.15, w + 0.15], y0: 2.35, h: 3.45, tone: "white" as const });
const KD: Override = house("greek_vandy_paint", {
  grid: 58.9, baseH: 0.5,
  volumes: [
    kdVolume({ u: [-344.9, KD_FRONT], w: [37.8, 47.6], eave: 5.8, roof: "gable", ridge: 1.4, ridgeAlong: "u", roofColor: "calhounSlate" }),
    kdVolume({ u: [-340.6, KD_SOUTH], w: [47.6, 57.9], eave: 5.8, roof: "gable", ridge: 1.4, ridgeAlong: "u", roofColor: "calhounSlate" }),
    kdVolume({ u: [-328.15, KD_VESTIBULE_FRONT], w: [45.55, 49.65], eave: 5.25, roof: "gable", ridge: 1.25, ridgeAlong: "u", roofColor: "calhounSlate" }),
    kdVolume({ u: [-345, -340.6], w: [53.4, 56.4], eave: 5.8, roof: "flat", roofColor: "membrane" }),
    kdVolume({ u: [-336.8, -331.4], w: [35.4, 37.8], eave: 5.8, roof: "flat", roofColor: "membrane" }),
  ],
  porticos: [{ u: -334.5, w: 57.9, axis: "w", width: 7, depth: 2.2, base: KD_GS, eave: 5.8, ridge: 0, columns: 4, cornice: true }],
  featureWindows: [kdArch(KD_FRONT, 42.7), kdArch(KD_SOUTH, 52.75)],
  doors: [
    { u: KD_VESTIBULE_FRONT, w: KD_ENTRY, y: KD_GV, width: 2.05, height: 3.05, arch: 0.9, fanlight: true, fanRows: 5, fanColumns: 4 },
  ],
  groundPaint: [
    { tone: "lawn", layer: 0, points: [[-325.3, 38.2], [-300.5, 38.2], [-300.5, 44.65], [-325.3, 44.65]] },
    { tone: "lawn", layer: 0, points: [[-327.9, 49.0], [-300.5, 49.0], [-300.5, 57.6], [-327.9, 57.6]] },
  ],
  pavements: [
    { tone: "terraceBrick", points: [[-323.75, 46.6], [-298.7, 46.6], [-298.7, 48.6], [-323.75, 48.6]] },
    { tone: "mulch", points: [[-326.05, 38.55], [-325.35, 38.55], [-325.35, 45.45], [-326.05, 45.45]] },
    { tone: "mulch", points: [[-326.05, 50.0], [-325.3, 50.0], [-325.3, 57.0], [-326.05, 57.0]] },
  ],
  stairs: [{ u: KD_VESTIBULE_FRONT + 0.15, w: KD_ENTRY, width: 2.4, y0: 2.5, rise: 0.55, light: true, rails: true, railTone: "white", railBalusters: true, risers: 4, bare: true }],
  ramps: [{ u: [-325.15, -308.7], w: [44.85, 46.2], y: [3.05, 2.2], rails: true, railTone: "white", railBalusters: true, tone: "paving" }],
  slabs: [
    { u: [KD_VESTIBULE_FRONT - 0.08, KD_VESTIBULE_FRONT + 0.08], w: [45.58, 45.9], y0: 2.45, h: 2.82, tone: "white" },
    { u: [KD_VESTIBULE_FRONT - 0.08, KD_VESTIBULE_FRONT + 0.08], w: [49.3, 49.62], y0: 2.45, h: 2.82, tone: "white" },
    { u: [KD_VESTIBULE_FRONT - 0.08, KD_VESTIBULE_FRONT + 0.08], w: [45.58, 49.62], y0: 5.08, h: 0.24, tone: "white" },
    ...[38.0, 47.35, 47.85, 57.65].map(kdFrontTrim),
  ],
  boulders: [...kdShrubRun(38.6, 10, 0), ...kdShrubRun(50.0, 10, 1)].map((shrub) => ({ ...shrub, kind: "hedge" as const })),
});

export const GREEK_VANDY: Record<string, Override> = {
  "way/544597229": PHI_KAPPA_PSI,
  "way/544597197": TRI_DELT,
  "way/544597199": THETA,
  "way/544597231": KA,
  "way/856050859": KD,
};

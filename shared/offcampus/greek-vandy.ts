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
  const count = Math.max(1, Math.floor((w1 - w0) / 0.36));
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
    { u: face, w: [w - 0.26, w + 0.26], y0: 0.95, h: 1.9, tone: "glass" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.3, w + 0.3], y0: 0.9, h: 0.06, tone: "white" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.3, w + 0.3], y0: 2.82, h: 0.06, tone: "white" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.3, w - 0.24], y0: 0.94, h: 1.92, tone: "white" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w + 0.24, w + 0.3], y0: 0.94, h: 1.92, tone: "white" },
    { u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.018, w + 0.018], y0: 0.98, h: 1.82, tone: "white" },
    ...[1.45, 1.9, 2.35].map((y): Slab => ({ u: [TH_FRONT - 0.11, TH_FRONT - 0.04], w: [w - 0.25, w + 0.25], y0: y, h: 0.035, tone: "white" })),
  ];
};
const thetaMegaDeck = TH_DECK;
const thetaMegaBalcony = TH_BALCONY;
const thetaMegaPorchDepth = TH_PORCH_DEPTH;
const thetaMegaPorchEdge = TH_PORCH_EDGE;
const thetaMegaTerraceEdge = TH_PORCH_EDGE;
const thetaMegaRear = -258.1;
const thetaMegaRearEdge = -254.3;
const thetaMegaEntry = TH_DOOR - 3.3;
const thetaMegaPorticoCenter = TH_STEP - 3.3;
const thetaMegaPorticoWidth = 6.8;
const thetaMegaPorticoLeft = thetaMegaPorticoCenter - thetaMegaPorticoWidth / 2;
const thetaMegaPorticoRight = thetaMegaPorticoCenter + thetaMegaPorticoWidth / 2;
const thetaMegaFrontWindow = (w: number, y: number, width: number, height: number, columns: number, paneRows: number, transomFraction?: number): FeatureWindow => ({
  ...thetaWindow(w, y, width, height, paneRows), columns, transomFraction, trim: 0.11, recessed: 0.16, glassTone: "towerGlassPale", muntinWidth: 0.055,
});
const thetaMegaRearWindow = (w: number, y: number, width: number, height: number, columns = 2, paneRows = 3): FeatureWindow => ({
  u: thetaMegaRear, w, y, width, height, columns, paneRows, trim: 0.075, recessed: 0.12,
  trimTone: "white", glassTone: "towerGlassPale", muntinTone: "white", muntinWidth: 0.042,
});
const thetaMegaSideWindow = (u: number, w: number, y: number, width: number, height: number, flip: boolean, columns = 2, paneRows = 3): FeatureWindow => ({
  u, w, y, width, height, columns, paneRows, axis: "w", flip, trim: 0.075, recessed: 0.12,
  trimTone: "white", glassTone: "towerGlassPale", muntinTone: "white", muntinWidth: 0.042,
});
const thetaMegaRailFront = (w0: number, w1: number): Slab[] => {
  const edge = thetaMegaTerraceEdge;
  const rails: Slab[] = [
    { u: [edge - 0.024, edge + 0.024], w: [w0, w1], y0: thetaMegaDeck + 0.86, h: 0.055, tone: "iron" },
    { u: [edge - 0.022, edge + 0.022], w: [w0, w1], y0: thetaMegaDeck + 0.14, h: 0.04, tone: "iron" },
  ];
  const count = Math.max(1, Math.floor((w1 - w0) / 0.18));
  for (let i = 0; i <= count; i++) {
    const w = w0 + (w1 - w0) * i / count;
    rails.push({ u: [edge - 0.015, edge + 0.015], w: [w - 0.012, w + 0.012], y0: thetaMegaDeck + 0.16, h: 0.68, tone: "iron" });
  }
  return rails;
};
const thetaMegaRailSide = (w: number, u0: number, u1: number): Slab[] => {
  const rails: Slab[] = [
    { u: [u0, u1], w: [w - 0.024, w + 0.024], y0: thetaMegaDeck + 0.86, h: 0.055, tone: "iron" },
    { u: [u0, u1], w: [w - 0.022, w + 0.022], y0: thetaMegaDeck + 0.14, h: 0.04, tone: "iron" },
  ];
  const count = Math.max(1, Math.floor(Math.abs(u1 - u0) / 0.18));
  for (let i = 0; i <= count; i++) {
    const u = u0 + (u1 - u0) * i / count;
    rails.push({ u: [u - 0.012, u + 0.012], w: [w - 0.015, w + 0.015], y0: thetaMegaDeck + 0.16, h: 0.68, tone: "iron" });
  }
  return rails;
};
const thetaMegaPanel = (w: number, y0: number, h: number, width = 0.38): Slab => ({
  u: [TH_FRONT - 0.085, TH_FRONT - 0.025], w: [w - width / 2, w + width / 2], y0, h, tone: "white",
});
const thetaMegaCornice = (): Slab[] => {
  const runs: Slab[] = [];
  const frontFaces: [number, number][] = [[7.06, 0.18], [7.34, 0.17], [7.62, 0.28]];
  for (const [y, h] of frontFaces) {
    runs.push(
      { u: [TH_FRONT - 0.13, TH_FRONT + 0.02], w: [29.52, 50.0], y0: y, h, tone: "white" },
      { u: [-258.12, -257.96], w: [29.75, 49.9], y0: y, h, tone: "white" },
      { u: [TH_FRONT, -258.05], w: [29.5, 29.68], y0: y, h, tone: "white" },
      { u: [TH_FRONT, -258.05], w: [49.82, 50.0], y0: y, h, tone: "white" },
    );
  }
  return runs;
};
const thetaMegaShrubRun = (start: number, count: number, seed: number) => Array.from({ length: count }, (_, i) => ({
  u: thetaMegaTerraceEdge - 0.55 + ((i + seed) % 3 - 1) * 0.05,
  w: start + i * 0.38,
  size: [0.72, 0.42 + ((i + seed) % 4) * 0.035, 1.0 + (i % 2) * 0.12] as [number, number, number],
  seed: 640 + seed * 53 + i * 19,
  turn: (i % 5) * 3 - 6,
}));
const thetaMegaBaluster = (u: number, w: number): Slab[] => [
  { u: [u - 0.012, u + 0.012], w: [w - 0.012, w + 0.012], y0: TH_BALCONY + 0.17, h: 0.18, tone: "white" },
  { u: [u - 0.027, u + 0.027], w: [w - 0.026, w + 0.026], y0: TH_BALCONY + 0.31, h: 0.28, tone: "white" },
  { u: [u - 0.011, u + 0.011], w: [w - 0.011, w + 0.011], y0: TH_BALCONY + 0.55, h: 0.28, tone: "white" },
];
const thetaMegaSlimBalconyRail = (w0: number, w1: number): Slab[] => {
  const source = thetaBalconyRail(w0, w1);
  const edge = TH_PORCH_EDGE - 0.04;
  const pieces: Slab[] = [
    { ...source[0]!, u: [edge - 0.027, edge + 0.027], h: 0.07 },
    { ...source[1]!, u: [edge - 0.025, edge + 0.025], h: 0.06 },
  ];
  const count = Math.max(1, Math.round((w1 - w0) / 0.34));
  for (let i = 1; i < count; i++) pieces.push(...thetaMegaBaluster(edge, w0 + (w1 - w0) * i / count));
  return pieces;
};
const thetaMegaSlimBalconySide = (w: number): Slab[] => {
  const source = thetaBalconySide(w);
  const pieces: Slab[] = source.slice(0, 2).map((slab): Slab => ({ ...slab, h: Math.min(slab.h, 0.07) }));
  const u0 = TH_PORCH_EDGE - 0.02, u1 = TH_FRONT + 0.05;
  for (let i = 1; i <= 5; i++) pieces.push(...thetaMegaBaluster(u0 + (u1 - u0) * i / 5, w));
  return pieces;
};
const thetaMegaReliefFretRun = (w0: number, w1: number): Slab[] => thetaFretRun(w0, w1).map((slab): Slab => ({ ...slab, y0: (slab.y0 ?? 0) + 0.28, tone: "thetaBrickDark" }));
const thetaMegaDoorPanel = (w: number, y: number, width: number, height: number): Slab[] => {
  const face: [number, number] = [TH_FRONT - 0.135, TH_FRONT - 0.09];
  return [
    { u: face, w: [w - width / 2, w + width / 2], y0: y, h: 0.045, tone: "woodOrange" },
    { u: face, w: [w - width / 2, w + width / 2], y0: y + height - 0.045, h: 0.045, tone: "woodOrange" },
    { u: face, w: [w - width / 2, w - width / 2 + 0.045], y0: y, h: height, tone: "woodOrange" },
    { u: face, w: [w + width / 2 - 0.045, w + width / 2], y0: y, h: height, tone: "woodOrange" },
  ];
};
const thetaMegaUmbrellaU = -280.95;
const thetaMegaUmbrellaW = 41.8;
const thetaMegaSquareUmbrella = (): Slab[] => {
  const pole = 0.025;
  const pieces: Slab[] = [
    { u: [thetaMegaUmbrellaU - pole, thetaMegaUmbrellaU + pole], w: [thetaMegaUmbrellaW - pole, thetaMegaUmbrellaW + pole], y0: thetaMegaDeck, h: 2.15, tone: "iron" },
  ];
  const layers: [number, number, number, number?][] = [
    [1.22, 2.02, 0.07, 0],
    [1.04, 2.08, 0.06, 0],
    [0.68, 2.13, 0.06, 0],
    [0.32, 2.18, 0.05, 0],
  ];
  for (const [half, dy, h, turn] of layers) {
    pieces.push({ u: [thetaMegaUmbrellaU - half, thetaMegaUmbrellaU + half], w: [thetaMegaUmbrellaW - half, thetaMegaUmbrellaW + half], y0: thetaMegaDeck + dy, h, turn, tone: "stadiumCharcoal" });
  }
  pieces.push({ u: [thetaMegaUmbrellaU - 0.055, thetaMegaUmbrellaU + 0.055], w: [thetaMegaUmbrellaW - 0.055, thetaMegaUmbrellaW + 0.055], y0: thetaMegaDeck + 2.22, h: 0.09, tone: "iron" });
  return pieces;
};
const thetaMegaDoorPanels = (): Slab[] => [thetaMegaEntry - 0.37, thetaMegaEntry + 0.37].flatMap((w) => [
  ...thetaMegaDoorPanel(w, thetaMegaDeck + 0.28, 0.43, 0.68),
  ...thetaMegaDoorPanel(w, thetaMegaDeck + 1.12, 0.43, 0.68),
]);
const thetaMegaEntrySidelight = (w: number): Slab[] => {
  const face: [number, number] = [TH_FRONT - 0.13, TH_FRONT - 0.075];
  return [
    { u: face, w: [w - 0.14, w + 0.14], y0: thetaMegaDeck + 0.2, h: 1.76, tone: "warmGlass" },
    { u: [TH_FRONT - 0.145, TH_FRONT - 0.065], w: [w - 0.17, w + 0.17], y0: thetaMegaDeck + 0.14, h: 0.055, tone: "white" },
    { u: [TH_FRONT - 0.145, TH_FRONT - 0.065], w: [w - 0.17, w + 0.17], y0: thetaMegaDeck + 1.95, h: 0.055, tone: "white" },
    { u: [TH_FRONT - 0.145, TH_FRONT - 0.065], w: [w - 0.17, w - 0.13], y0: thetaMegaDeck + 0.17, h: 1.81, tone: "white" },
    { u: [TH_FRONT - 0.145, TH_FRONT - 0.065], w: [w + 0.13, w + 0.17], y0: thetaMegaDeck + 0.17, h: 1.81, tone: "white" },
    { u: [TH_FRONT - 0.145, TH_FRONT - 0.065], w: [w - 0.014, w + 0.014], y0: thetaMegaDeck + 0.22, h: 1.68, tone: "white" },
    ...[0.78, 1.28].map((dy): Slab => ({ u: [TH_FRONT - 0.145, TH_FRONT - 0.065], w: [w - 0.14, w + 0.14], y0: thetaMegaDeck + dy, h: 0.034, tone: "white" })),
  ];
};
const thetaMegaTerraceBrickJoints = (): Slab[] => {
  const face: [number, number] = [thetaMegaTerraceEdge - 0.145, thetaMegaTerraceEdge - 0.105];
  const pieces: Slab[] = [0.16, 0.34, 0.52].map((y): Slab => ({ u: face, w: [29.96, 49.64], y0: y, h: 0.016, tone: "thetaBrickDark" }));
  for (let course = 0; course < 3; course++) {
    const y0 = 0.02 + course * 0.18;
    for (let i = 0; i < 23; i++) {
      const w = 30.05 + i * 0.88 + (course % 2) * 0.44;
      if (w < 49.55) pieces.push({ u: face, w: [w - 0.009, w + 0.009], y0, h: 0.13, tone: "thetaBrickDark" });
    }
  }
  return pieces;
};
const thetaMegaRearRail = (u0: number, u1: number, w0: number, w1: number, y: number): Slab[] => [
  { u: [u0, u1], w: [w0, w1], y0: y + 0.82, h: 0.055, tone: "iron" },
  { u: [u0, u1], w: [w0, w1], y0: y + 0.15, h: 0.04, tone: "iron" },
];
const THETA: Override = house("brick_theta", {
  grid: 58.8, baseH: 0.25,
  volumes: [
    { ...thetaVolume({ u: [TH_FRONT, thetaMegaRear], w: [29.6, 49.9], eave: 7.9, roof: "hip", ridge: 2.2, ridgeAlong: "u", roofColor: "bronze", roofSoffit: true }), facade: "brick_theta" },
  ],
  roofPatches: [
    { points: [[-274.0, 35.0], [-264.7, 35.0], [-264.7, 44.1], [-274.0, 44.1]], y: 10.08, tone: "deck" },
    ...([
      [[-279.44, 30.04], [-279.36, 29.96], [-273.96, 34.96], [-274.04, 35.04]],
      [[-279.36, 49.54], [-279.44, 49.46], [-274.04, 44.06], [-273.96, 44.14]],
      [[-258.53, 29.96], [-258.47, 30.04], [-264.67, 35.04], [-264.73, 34.96]],
      [[-258.46, 49.46], [-258.54, 49.54], [-264.74, 44.14], [-264.66, 44.06]],
    ] as [number, number][][]).map((points) => ({ points: points as [number, number][], y: 10.09, tone: "thetaRoofDark" as const })),
  ],
  porticos: [{ u: TH_FRONT, w: thetaMegaPorticoCenter, flip: true, width: thetaMegaPorticoWidth, depth: thetaMegaPorchDepth, base: thetaMegaDeck, eave: thetaMegaBalcony - 0.02, ridge: 0, columns: 0, entablature: 0.45, cornice: true }],
  classicalColumns: [thetaMegaPorticoLeft + 1.0, thetaMegaPorticoRight - 1.0].map((w) => ({ u: TH_FRONT - thetaMegaPorchDepth + 0.65, w, base: thetaMegaDeck, height: 2.66, radius: 0.26, tone: "white" as const, capitalTone: "white" as const })),
  featureWindows: [
    thetaMegaFrontWindow(42.8, 0.82, 2.5, 2.48, 4, 5, 0.78),
    thetaMegaFrontWindow(47.6, 0.82, 2.1, 2.48, 4, 5, 0.78),
    thetaMegaFrontWindow(42.8, 4.4, 2.35, 2.38, 4, 4),
    thetaMegaFrontWindow(47.6, 4.4, 2.05, 2.38, 4, 4),
    thetaMegaFrontWindow(thetaMegaEntry, 4.42, 1.8, 2.26, 3, 4, 0.76),
    ...[-276.2, -268.4, -261.4].flatMap((u, i): FeatureWindow[] => [
      thetaMegaSideWindow(u, 49.9, 0.86, i === 1 ? 2.0 : 1.5, i === 0 ? 2.45 : 2.0, false, i === 1 ? 3 : 2, i === 0 ? 5 : 4),
      thetaMegaSideWindow(u, 49.9, 4.7, i === 1 ? 1.65 : 1.25, 1.8, false, 2, 3),
      thetaMegaSideWindow(u, 29.6, 0.86, i === 1 ? 2.0 : 1.5, i === 0 ? 2.45 : 2.0, true, i === 1 ? 3 : 2, i === 0 ? 5 : 4),
      thetaMegaSideWindow(u, 29.6, 4.7, i === 1 ? 1.65 : 1.25, 1.8, true, 2, 3),
    ]),
    thetaMegaRearWindow(47.4, 0.92, 1.1, 1.55),
    thetaMegaRearWindow(47.4, 4.72, 1.05, 1.45),
    thetaMegaRearWindow(41.2, 0.92, 1.1, 1.55),
  ],
  doors: [
    { u: TH_FRONT, w: thetaMegaEntry, y: thetaMegaDeck, width: 1.52, height: 2.08, flip: true, wood: true },
    { u: thetaMegaRear, w: 33.5, y: 0.18, width: 1.28, height: 2.15, wood: true },
  ],
  walks: [{ points: [[-292.45, 36.2], [-291.1, 36.0], [-289.7, 35.8], [-288.2, 35.2], [-286.7, 34.4], [-285.2, 33.8], [-283.9, 33.0], [-282.95, 32.6], [thetaMegaTerraceEdge - 0.15, 32.4]], width: 1.7, tone: "sidewalk" }],
  groundPaint: [
    { tone: "mulch", layer: 0, points: [[thetaMegaTerraceEdge - 0.15, 29.4], [thetaMegaTerraceEdge - 1.35, 29.4], [thetaMegaTerraceEdge - 1.35, 49.8], [thetaMegaTerraceEdge - 0.15, 49.8]] },
    { tone: "lawn", layer: 0, points: [[-287.2, 29.2], [thetaMegaTerraceEdge - 1.3, 29.2], [thetaMegaTerraceEdge - 1.3, 38.0], [-287.2, 38.0]] },
    { tone: "lawn", layer: 0, points: [[-287.2, 41.7], [thetaMegaTerraceEdge - 1.3, 41.7], [thetaMegaTerraceEdge - 1.3, 50.2], [-287.2, 50.2]] },
  ],
  stairs: [
    { u: thetaMegaTerraceEdge, w: 32.4, width: 2.0, flip: true, y0: 0, rise: thetaMegaDeck, tone: "paving", rails: true, railTone: "iron", railBalusters: true, risers: 5, bare: true },
    { u: -292.6, w: 36.2, width: 3.0, flip: true, rise: 0.9, tone: "paving", risers: 6, follow: [-294.0, 36.2], bare: true },
    { u: -256.65, w: 31.05, width: 1.15, axis: "w", y0: 0.18, rise: 3.15, tone: "iron", rails: true, railTone: "iron", railBalusters: true, risers: 16, tread: 0.24, bare: true },
  ],
  patioTables: [
    { u: -280.95, w: 41.8, y: thetaMegaDeck, tone: "iron" },
    { u: -280.75, w: 45.7, y: thetaMegaDeck, tone: "iron" },
  ],
  signs: [
    { u: thetaMegaPorchEdge - 0.12, w: thetaMegaEntry, y0: thetaMegaBalcony - 0.48, width: 4.7, height: 0.34, flip: true, text: "KAPPA ALPHA THETA", bg: "transparent", fg: "#26332d", fontScale: 0.92 },
    { u: thetaMegaPorchEdge - 0.13, w: thetaMegaEntry, y0: thetaMegaBalcony - 0.78, width: 0.82, height: 0.18, flip: true, text: "2308C", bg: "transparent", fg: "#26332d", fontScale: 0.78 },
  ],
  slabs: [
    { u: [thetaMegaTerraceEdge, TH_FRONT + 0.02], w: [29.85, 49.75], y0: thetaMegaDeck - 0.14, h: 0.14, tone: "paving", facadeGrade: true },
    { u: [thetaMegaTerraceEdge - 0.12, thetaMegaTerraceEdge + 0.03], w: [29.9, 49.7], y0: 0, h: thetaMegaDeck - 0.02, facade: "brick_theta" },
    { u: [thetaMegaTerraceEdge - 0.18, thetaMegaTerraceEdge + 0.07], w: [29.85, 49.75], y0: thetaMegaDeck - 0.06, h: 0.14, tone: "stone" },
    ...thetaMegaTerraceBrickJoints(),
    ...thetaMegaSquareUmbrella(),
    { u: [thetaMegaTerraceEdge - 0.1, TH_FRONT], w: [29.72, 29.9], y0: 0, h: thetaMegaDeck - 0.02, facade: "brick_theta" },
    { u: [thetaMegaTerraceEdge - 0.1, TH_FRONT], w: [49.7, 49.88], y0: 0, h: thetaMegaDeck - 0.02, facade: "brick_theta" },
    ...[32.2, 39.8, 47.4].flatMap((w): Slab[] => [
      { u: [thetaMegaTerraceEdge - 0.155, thetaMegaTerraceEdge - 0.105], w: [w - 0.18, w + 0.18], y0: 0.23, h: 0.16, tone: "iron" },
    ]),
    { u: [thetaMegaPorchEdge - 0.1, TH_FRONT + 0.03], w: [thetaMegaPorticoLeft, thetaMegaPorticoRight], y0: thetaMegaBalcony - 0.04, h: 0.18, tone: "white" },
    ...[thetaMegaPorticoLeft - 0.05, thetaMegaPorticoRight + 0.05].flatMap((w): Slab[] => [
      { u: [thetaMegaPorchEdge - 0.09, thetaMegaPorchEdge + 0.01], w: [w - 0.075, w + 0.075], y0: thetaMegaBalcony + 0.1, h: 0.82, tone: "white" },
      { u: [thetaMegaPorchEdge - 0.11, thetaMegaPorchEdge + 0.03], w: [w - 0.1, w + 0.1], y0: thetaMegaBalcony + 0.86, h: 0.08, tone: "white" },
    ]),
    ...thetaMegaSlimBalconyRail(thetaMegaPorticoLeft, thetaMegaPorticoRight),
    ...thetaMegaSlimBalconySide(thetaMegaPorticoLeft - 0.05),
    ...thetaMegaSlimBalconySide(thetaMegaPorticoRight + 0.05),
    ...thetaMegaRailFront(30.0, 31.35),
    ...thetaFrontRail(33.45, 49.6),
    ...thetaMegaRailSide(29.98, thetaMegaTerraceEdge, TH_FRONT - 0.05),
    ...thetaMegaRailSide(49.62, thetaMegaTerraceEdge, TH_FRONT - 0.05),
    { u: [TH_FRONT - 0.072, TH_FRONT - 0.025], w: [30.1, thetaMegaPorticoLeft - 0.08], y0: 3.38, h: 0.45, tone: "brickBuff" },
    { u: [TH_FRONT - 0.076, TH_FRONT - 0.028], w: [30.1, thetaMegaPorticoLeft - 0.08], y0: 3.37, h: 0.045, tone: "thetaBrickDark" },
    { u: [TH_FRONT - 0.076, TH_FRONT - 0.028], w: [30.1, thetaMegaPorticoLeft - 0.08], y0: 3.8, h: 0.045, tone: "thetaBrickDark" },
    ...thetaMegaReliefFretRun(30.15, thetaMegaPorticoLeft - 0.12),
    { u: [TH_FRONT - 0.072, TH_FRONT - 0.025], w: [thetaMegaPorticoRight + 0.08, 49.5], y0: 3.38, h: 0.45, tone: "brickBuff" },
    { u: [TH_FRONT - 0.076, TH_FRONT - 0.028], w: [thetaMegaPorticoRight + 0.08, 49.5], y0: 3.37, h: 0.045, tone: "thetaBrickDark" },
    { u: [TH_FRONT - 0.076, TH_FRONT - 0.028], w: [thetaMegaPorticoRight + 0.08, 49.5], y0: 3.8, h: 0.045, tone: "thetaBrickDark" },
    ...thetaMegaReliefFretRun(thetaMegaPorticoRight + 0.12, 49.45),
    ...thetaMegaCornice(),
    thetaMegaPanel(41.75, 0.86, 2.5),
    thetaMegaPanel(43.85, 0.86, 2.5),
    thetaMegaPanel(46.55, 0.86, 2.5),
    thetaMegaPanel(48.65, 0.86, 2.5),
    ...thetaSidelight(thetaMegaEntry - 1.62),
    ...thetaMegaEntrySidelight(thetaMegaEntry - 0.94),
    ...thetaMegaEntrySidelight(thetaMegaEntry + 0.94),
    ...thetaMegaDoorPanels(),
    { u: [TH_FRONT - 0.14, TH_FRONT - 0.09], w: [thetaMegaEntry - 0.018, thetaMegaEntry + 0.018], y0: thetaMegaDeck + 0.08, h: 1.95, tone: "iron" },
    { u: [TH_FRONT - 0.105, TH_FRONT - 0.04], w: [thetaMegaEntry - 0.78, thetaMegaEntry + 0.78], y0: thetaMegaDeck + 2.12, h: 0.42, tone: "warmGlass" },
    { u: [TH_FRONT - 0.115, TH_FRONT - 0.035], w: [thetaMegaEntry - 0.84, thetaMegaEntry + 0.84], y0: thetaMegaDeck + 2.06, h: 0.06, tone: "white" },
    { u: [TH_FRONT - 0.115, TH_FRONT - 0.035], w: [thetaMegaEntry - 0.84, thetaMegaEntry + 0.84], y0: thetaMegaDeck + 2.52, h: 0.06, tone: "white" },
    { u: [TH_FRONT - 0.115, TH_FRONT - 0.035], w: [thetaMegaEntry - 0.02, thetaMegaEntry + 0.02], y0: thetaMegaDeck + 2.12, h: 0.4, tone: "white" },
    { u: [TH_FRONT - 0.115, TH_FRONT - 0.035], w: [thetaMegaEntry - 0.78, thetaMegaEntry - 0.74], y0: thetaMegaDeck + 2.12, h: 0.42, tone: "white" },
    { u: [TH_FRONT - 0.115, TH_FRONT - 0.035], w: [thetaMegaEntry + 0.74, thetaMegaEntry + 0.78], y0: thetaMegaDeck + 2.12, h: 0.42, tone: "white" },
    { u: [thetaMegaRear - 0.09, thetaMegaRear - 0.02], w: [30.5, 36.5], y0: 0.15, h: 6.45, tone: "iron" },
    { u: [thetaMegaRear, thetaMegaRearEdge], w: [30.0, 37.0], y0: 0.02, h: 0.14, tone: "patio", facadeGrade: true },
    { u: [thetaMegaRearEdge - 0.2, thetaMegaRearEdge + 0.12], w: [30.25, 30.82], y0: 0, h: 6.9, tone: "white" },
    { u: [thetaMegaRearEdge - 0.2, thetaMegaRearEdge + 0.12], w: [36.18, 36.75], y0: 0, h: 6.9, tone: "white" },
    { u: [thetaMegaRear - 0.18, thetaMegaRearEdge + 0.2], w: [29.9, 37.1], y0: 6.82, h: 0.52, tone: "white" },
    { u: [thetaMegaRear - 0.1, thetaMegaRearEdge + 0.16], w: [30.05, 36.95], y0: 7.34, h: 0.12, tone: "thetaRoofDark" },
    { u: [-257.9, -256.9], w: [34.8, 36.45], y0: 3.35, h: 0.13, tone: "iron" },
    ...thetaMegaRearRail(-257.85, -256.95, 34.8, 34.88, 3.45),
    ...thetaMegaRearRail(-257.85, -256.95, 36.37, 36.45, 3.45),
    { u: [thetaMegaRear - 0.12, thetaMegaRear - 0.06], w: [31.0, 32.4], y0: 3.95, h: 1.4, tone: "glass" },
    { u: [thetaMegaRear - 0.12, thetaMegaRear - 0.06], w: [34.7, 36.1], y0: 3.95, h: 1.4, tone: "glass" },
    ...([[-270.7, 36.75], [-268.75, 36.9], [-268.3, 39.55], [-266.55, 42.35], [-270.9, 42.0]] as [number, number][]).map(([u, w]): Slab => ({
      u: [u - 0.16, u + 0.16], w: [w - 0.16, w + 0.16], y0: 10.08, h: 0.16, tone: "white",
    })),
  ],
  boulders: [...thetaMegaShrubRun(30.55, 12, 0), ...thetaMegaShrubRun(44.15, 13, 1)].map((shrub) => ({ ...shrub, kind: "hedge" as const })),
});

// Kappa Alpha: two storey light painted lap-sided walls (leaf-off Feb. 2017 Street View), a complex dark shingled roof,
// a deep raised one-storey front porch with dark metal railings, a small pedimented entry projection, and a wooden side access ramp.
// Dimensions are scaled from the porch rail/deck/column proportions and standard door height; rear and tree-occluded details stay conservative.
const KA_FRONT = -315.8;
const KA_STEP = 19;
const KA_G = 2.7; // grade along the porch front above base (2.8 to 3.1)
const KA_DECK = KA_G + 0.9; // porch floor about 0.9 m over the walk
const KA_PORCH_EDGE = KA_FRONT + 2.75;
const kaVolume = (v: Volume): Volume => painted({ ...v, facade: "greek_ka_paint", bands: [] });
const kaWindow = (u: number, w: number, y: number, width: number, height: number, columns = 2, paneRows = 4) => ({
  u, w, y, width, height, columns, paneRows, trim: 0.07, recessed: 0.12,
  trimTone: "white" as const, glassTone: "glass" as const, muntinTone: "white" as const, muntinWidth: 0.035,
});
const kaSideWindow = (u: number, w: number, y: number, flip: boolean, width = 0.85, height = 1.65) => ({
  ...kaWindow(u, w, y, width, height, 2, 3), axis: "w" as const, flip,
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
const KA: Override = house("greek_ka_paint", {
  grid: 59.4, baseH: 0.5,
  volumes: [
    kaVolume({ u: [-347, -321], w: [14.3, 29.5], eave: 7.3, roof: "gable", ridge: 3.1, ridgeAlong: "u", roofColor: "slate" }),
    kaVolume({ u: [-325, KA_FRONT], w: [14.3, 29.5], eave: 7.3, roof: "hip", ridge: 3.1, ridgeAlong: "u", roofColor: "slate" }),
    kaVolume({ u: [-328, -320.5], w: [13.1, 31], eave: 7.3, roof: "gable", ridge: 3.9, ridgeAlong: "w", roofColor: "slate" }),
    kaVolume({ u: [-346.5, -339.7], w: [10.9, 14.3], eave: 6.8, roof: "gable", ridge: 1.0, ridgeAlong: "w", roofColor: "slate" }),
    { u: [KA_FRONT - 0.15, KA_PORCH_EDGE + 0.1], w: [15.1, 28.9], y0: KA_DECK + 2.95, eave: KA_DECK + 3.3, roof: "hip", ridge: 0.8, ridgeAlong: "u", solidWall: "white", roofColor: "slate" },
  ],
  porticos: [
    { u: KA_FRONT, w: 22, width: 13.5, depth: 2.75, base: KA_DECK, eave: KA_DECK + 3.2, ridge: 0, columns: 6, entablature: 0.38, shaftRadius: 0.21, cornice: true },
    { u: KA_FRONT, w: KA_STEP, width: 5.0, depth: 3.25, base: KA_DECK, eave: KA_DECK + 3.2, ridge: 0.9, columns: 2, entablature: 0.38, shaftRadius: 0.23, cornice: true, roofColor: "slate", gableTone: "white" },
  ],
  featureWindows: [
    kaWindow(KA_FRONT, 23.7, KA_DECK + 0.42, 2.25, 1.8, 4, 4),
    kaWindow(KA_FRONT, 16.15, KA_DECK + 0.45, 0.9, 1.75, 2, 4),
    ...[-343.5, -339.3, -335.1, -330.9].flatMap((u) => [
      kaSideWindow(u, 29.5, 1.55, false),
      kaSideWindow(u, 29.5, 4.8, false),
      kaSideWindow(u, 14.3, 1.55, true),
      kaSideWindow(u, 14.3, 4.8, true),
    ]),
    ...[-327.2, -321.5].flatMap((u) => [
      kaSideWindow(u, 31, 1.75, false),
      kaSideWindow(u, 31, 4.85, false),
      kaSideWindow(u, 13.1, 1.75, true),
      kaSideWindow(u, 13.1, 4.85, true),
    ]),
    ...[17.2, 22.2, 27.2].flatMap((w) => [
      { ...kaWindow(-347, w, 1.55, 0.85, 1.65, 2, 4), flip: true },
      { ...kaWindow(-347, w, 4.8, 0.85, 1.65, 2, 4), flip: true },
    ]),
  ],
  slabs: [
    // Pale corner boards and a thin water table separate the gray siding from the white porch and trim.
    { u: [KA_FRONT - 0.025, KA_FRONT + 0.025], w: [15.05, 15.18], y0: 0.55, h: 6.72, tone: "white" },
    { u: [KA_FRONT - 0.025, KA_FRONT + 0.025], w: [28.82, 28.95], y0: 0.55, h: 6.72, tone: "white" },
    { u: [KA_FRONT - 0.03, KA_FRONT + 0.03], w: [15.05, 28.95], y0: 0.55, h: 0.14, tone: "stone" },
    { u: [KA_FRONT, KA_PORCH_EDGE], w: [15.25, KA_STEP - 1.15], y0: KA_G, h: KA_DECK - KA_G, tone: "white", foundation: true },
    { u: [KA_FRONT, KA_PORCH_EDGE], w: [KA_STEP + 1.15, 28.75], y0: KA_G, h: KA_DECK - KA_G, tone: "white", foundation: true },
    ...kaRailRun(15.35, KA_STEP - 1.18),
    ...kaRailRun(KA_STEP + 1.18, 28.65),
    { u: [-324.65, -323.35], w: [30.15, 31.25], y0: 0, h: 12.15, tone: "white" }, // pale painted chimney visible beside the side windows
    // Small front-yard flagpole and rigid low-poly American flag visible in the leaf-off Street View.
    { u: [-311.55, -311.5], w: [27.68, 27.73], y0: KA_G, h: 6.0, tone: "white" },
    ...[0, 2, 4].map((i): Slab => ({ u: [-311.5, -311.46], w: [27.73, 28.98], y0: KA_G + 4.62 + i * 0.27, h: 0.13, tone: "door" })),
    ...[1, 3, 5].map((i): Slab => ({ u: [-311.5, -311.46], w: [27.73, 28.98], y0: KA_G + 4.62 + i * 0.27, h: 0.13, tone: "white" })),
    { u: [-311.505, -311.455], w: [27.73, 28.25], y0: KA_G + 5.2, h: 0.62, tone: "signBlue" },
    ...[-334, -329.2, -324.4, -319.6].flatMap((u) => {
      const t = (u + 335.5) / 18.7;
      const underside = 2.05 + (KA_DECK - 2.05) * t - 0.18;
      return [29.98, 31.17].map((w) => ({ u: [u - 0.06, u + 0.06] as [number, number], w: [w - 0.06, w + 0.06] as [number, number], y0: 0, h: underside, tone: "fenceWeathered" as const }));
    }),
  ],
  stairs: [{ u: KA_PORCH_EDGE, w: KA_STEP, width: 2.3, y0: KA_G, rise: KA_DECK - KA_G, light: true, rails: true, railTone: "iron", railBalusters: true, risers: 6, bare: true }],
  ramps: [{ u: [-335.5, -316.8], w: [29.9, 31.25], y: [2.05, KA_DECK], rails: true, railTone: "fenceWeathered", railBalusters: true, tone: "fenceWeathered", canopyThickness: 0.18 }],
  doors: [{ u: KA_FRONT, w: KA_STEP, y: KA_DECK, width: 1.35, height: 2.25, glazed: true, storefront: "ivory", dividedLights: true, sidelightWidth: 0.35, paleGlass: true }],
  signs: [{ u: KA_PORCH_EDGE + 0.18, w: 16.72, y0: KA_DECK + 0.55, width: 0.72, height: 1.55, axis: "u", text: "KA", layout: "stacked", bg: "#f4efe4", fg: "#a92b32", border: "#a92b32", twoSided: true, fontScale: 0.88 }],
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

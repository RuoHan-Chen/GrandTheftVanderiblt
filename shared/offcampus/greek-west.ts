import type { FeatureWindow, FittedDoor, Massing, Override, Slab } from "../buildingSpecs";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// Greek row west block, 25th Ave S at Kensington Pl (data/reference/greek-west). Each house keeps its own lidar grid.
// Heights from the raw class 6 lidar grid (data/lidar/out/building-chm.json, 0.5 m cells read on a 1 m u/w raster).
// Street View: SAE and ATO Jan 2025, PiKA front Jan 2025, KKG, ZBT and the PiKA north side only Feb 2017 (older).
// Letters, crests and banners are left off. OSM way/544597220 is the house Google now labels Phi Delta Theta.

const house = (massing: Massing, extra: Partial<Override> = {}): Override => ({
  family: "F7", recipe: "greek-west", levels: 2, floorHeight: 3.4, wall: "brick_warm", trim: "white_column", roof: "gable", parapet: false,
  parts: [], confidence: "medium", needsPhoto: false, massing, ...extra,
});

/** Regular polygon outline, counterclockwise in grid space like a volume ring (from +u toward +w). */
const round = (u: number, w: number, r: number, n = 12): [number, number][] =>
  Array.from({ length: n }, (_, i) => [u + r * Math.cos((2 * Math.PI * i) / n), w + r * Math.sin((2 * Math.PI * i) / n)]);

const post = (u: number, w: number, h: number, size: number, tone: Slab["tone"], y0?: number): Slab =>
  ({ u: [u - size / 2, u + size / 2], w: [w - size / 2, w + size / 2], h, tone, ...(y0 === undefined ? {} : { y0 }) });

// Sigma Alpha Epsilon (grid 60.1, +u faces 25th Ave S to the east-north-east, +w faces Kensington Pl).
// Pale grey rough-faced stone, two principal storeys over a raised basement with attic/lower-level space.
// Lidar: hip peak about 14.1 m, eaves about 9 m, round corner tower about 11.5 m at the south-east (+w),
// porch roof about 5 m at the north (-w), low rear wings about 4 m and 5.2 m. The 2014 campaign photographs
// show two rounded front bays, crenellated parapets, heavy stone porches and irregular dark replacement windows.
const SAE_TOWER: [number, number] = [-518.6, -9.6];
const SAE_BAY: [number, number] = [-517.6, -17.25];
const ellipse = (u: number, w: number, ru: number, rw: number, n = 16): [number, number][] =>
  Array.from({ length: n }, (_, i) => [u + ru * Math.cos((2 * Math.PI * i) / n), w + rw * Math.sin((2 * Math.PI * i) / n)]);
const saeCrenels = (u: number, w: number, r: number, count: number, y: number): Slab[] =>
  Array.from({ length: count }, (_, i) => post(u + r * Math.cos((2 * Math.PI * i) / count), w + r * Math.sin((2 * Math.PI * i) / count), 0.62, 0.52, "stone", y));
const SAE_WIN = { paneColumns: 1, paneRows: 2, trim: 0.055, trimTone: "stone", muntinTone: "iron", muntinWidth: 0.032, recessed: 0.055, glassTone: "warmGlass" } as const;
const saeWindow = (u: number, w: number, y: number, width = 0.86, height = 1.68): FeatureWindow => ({ u, w, y, width, height, ...SAE_WIN });
const saeSideWindow = (u: number, w: number, y: number, width = 0.86, height = 1.68): FeatureWindow => ({ u, w, y, width, height, axis: "w", ...SAE_WIN });
const saeCurvedGlass = (u: number, w: number, y: number, width: number, height: number, turn = 0): Slab => ({ u: [u, u + 0.075], w: [w - width / 2, w + width / 2], y0: y, h: height, tone: "warmGlass", ...(turn ? { turn } : {}) });
const SAE: Override = house({
  grid: 60.1, baseH: 1.2, baseTone: "stone",
  volumes: [
    { u: [-525.4, -517.6], w: [-27.6, -7.6], eave: 9.0, roof: "hip", ridge: 5.0, roofColor: "slateBlue", floors: 2, roofSoffit: true, sideOver: 0.8 },
    { u: [-533.6, -525.4], w: [-27.6, -7.6], eave: 9.0, roof: "hip", ridge: 5.0, roofColor: "slateBlue", floors: 2, roofSoffit: true, sideOver: 0.8 },
    { u: [-537.0, -533.6], w: [-27.7, -17.6], eave: 9.0, roof: "hip", ridge: 2.4, roofColor: "slateBlue", floors: 2 },
    { u: [-548.6, -533.6], w: [-17.6, -10.5], eave: 5.2, roof: "flat", roofColor: "sage", floors: 1 },
    { u: [-548.9, -544.1], w: [-30.1, -17.6], eave: 4.0, roof: "flat", roofColor: "weatheredMembrane", floors: 1 },
    { u: [SAE_TOWER[0] - 2.2, SAE_TOWER[0] + 2.2], w: [SAE_TOWER[1] - 2.2, SAE_TOWER[1] + 2.2], outline: round(SAE_TOWER[0], SAE_TOWER[1], 2.2, 16),
      eave: 9.35, roof: "flat", parapet: true, floors: 2 },
    { u: [-519.8, -515.4], w: [-20.3, -14.2], outline: ellipse(SAE_BAY[0], SAE_BAY[1], 2.1, 3.05, 18), eave: 10.7, roof: "flat", parapet: true, floors: 3 }, // rounded front bay in the OSM edge and campaign photographs
  ],
  featureWindows: [
    // Rounded central bay, with the side lights stepped back along the ellipse.
saeWindow(-515.47, -17.25, 1.6, 1.5, 1.75),saeWindow(-515.47, -17.25, 4.95, 1.5, 1.82),    // Flat front pieces between the rounded bays and the porch.
    saeWindow(-517.58, -12.75, 1.75), saeWindow(-517.58, -12.75, 5.1),
    saeWindow(-517.58, -26.2, 5.05, 0.78, 1.62), saeWindow(-517.58, -22.15, 5.05, 0.78, 1.62),
    // Kensington side windows, conservative because foliage hides much of the current wall.
    saeSideWindow(-531.5, -7.58, 1.8), saeSideWindow(-528.6, -7.58, 1.8), saeSideWindow(-522.4, -7.58, 1.8),
    saeSideWindow(-531.5, -7.58, 5.05), saeSideWindow(-528.6, -7.58, 5.05), saeSideWindow(-525.5, -7.58, 5.05), saeSideWindow(-522.4, -7.58, 5.05),
    // Two broad dark rear-addition openings are visible in the Jan. 2025 Kensington oblique. Their exact door type remains uncertain.
    { u: -545.3, w: -10.48, y: 1.25, width: 2.1, height: 1.9, axis: "w", paneColumns: 2, paneRows: 1, trim: 0.06, trimTone: "iron", muntinTone: "iron", muntinWidth: 0.04, recessed: 0.04, glassTone: "warmGlass" },
    { u: -540.3, w: -10.48, y: 1.25, width: 2.1, height: 1.9, axis: "w", paneColumns: 2, paneRows: 1, trim: 0.06, trimTone: "iron", muntinTone: "iron", muntinWidth: 0.04, recessed: 0.04, glassTone: "warmGlass" },
    // Raised-basis slit windows and a sparse rear rhythm. Rear details are intentionally incomplete.
    saeWindow(-517.58, -26.0, 0.42, 0.72, 0.72), saeWindow(-517.58, -12.8, 0.42, 0.72, 0.72),
    { u: -533.62, w: -24.8, y: 1.8, width: 0.86, height: 1.55, flip: true, ...SAE_WIN },
    { u: -533.62, w: -21.6, y: 1.8, width: 0.86, height: 1.55, flip: true, ...SAE_WIN },
    { u: -533.62, w: -24.8, y: 5.05, width: 0.86, height: 1.55, flip: true, ...SAE_WIN },
    { u: -533.62, w: -21.6, y: 5.05, width: 0.86, height: 1.55, flip: true, ...SAE_WIN },
  ],
  slabs: [
    // Curved-bay side lights are thin glass reliefs because the polygonal wall siting rejects free rotated windows.
    saeCurvedGlass(-515.82, -19.05, 1.65, 0.72, 1.55, -25), saeCurvedGlass(-515.82, -15.45, 1.65, 0.72, 1.55, 25),
    saeCurvedGlass(-515.82, -19.05, 5.05, 0.72, 1.62, -25), saeCurvedGlass(-515.82, -15.45, 5.05, 0.72, 1.62, 25),
    saeCurvedGlass(-516.49, -10.35, 1.75, 0.76, 1.55, -18), saeCurvedGlass(-516.49, -8.85, 1.75, 0.76, 1.55, 18),
    saeCurvedGlass(-516.49, -10.35, 5.0, 0.76, 1.62, -18), saeCurvedGlass(-516.49, -8.85, 5.0, 0.76, 1.62, 18),
    // Dense small merlons on the rounded tower and central bay.
    ...saeCrenels(SAE_TOWER[0], SAE_TOWER[1], 2.0, 12, 9.7),
    ...saeCrenels(SAE_BAY[0], SAE_BAY[1], 2.65, 12, 11.05),
    post(-520.0, -20.6, 5.6, 0.82, "stone", 9.0), // front chimney, top about 14.6 m
    // Deep stone entry porch, deck, roof and heavy square piers.
    { u: [-517.6, -514.4], w: [-27.6, -20.8], y0: 1.05, h: 0.32, tone: "stone" },
    { u: [-517.6, -514.2], w: [-27.8, -20.6], y0: 4.55, h: 0.45, tone: "stone" },
    ...[-27.0, -25.2, -23.4, -21.6].map((w) => post(-514.65, w, 3.2, 0.72, "stone", 1.35)),
  ],
  signs: [{ u: -515.25, w: -17.25, y0: 8.25, width: 4.1, height: 1.05, text: "ΣΑΕ", bg: "rgba(0,0,0,0)", fg: "#706c64", fontScale: 1.15 }],
  doors: [{ u: -517.6, w: -24.2, y: 1.2, width: 1.55, height: 2.3, glazed: true }],
  stairs: [{ u: -514.4, w: -24.2, width: 2.0, minW: 2.0, rise: 1.2, tone: "stone", cheekTone: "stone", slopedCheeks: true }],
  walks: [{ points: [[-514.4, -24.2], [-510.3, -24.2]], width: 2.2, tone: "sidewalk" }],
}, { wall: "greek_west_stone", roof: "hip" });

// Alpha Tau Omega (grid 58.5, -u faces 25th Ave S). User-verified Jan 2025 corner imagery controls this fit.
// One-storey variegated buff brick, low broad hip roof, deep pale soffits, black-framed openings, a blank south-east
// brick wing with applied ATO letters, a glazed warm-wood entrance, stone retaining walls, stairs, ramp, rails and lawn furniture.
// Rear openings are deliberately conservative because the available evidence shows the street and entrance faces only.
const ATO_U0 = -481.9;
const ATO_U1 = -462.3;
const ATO_W0 = -49.7;
const ATO_FRONT = -25.3;
const ATO_DOOR_U = -469.85;
const atoWindow = (u: number, w: number, axis: "u" | "w", flip = false, width = 0.82, height = 2.25): FeatureWindow => ({
  u, w, y: 0.72, width, height, axis, flip, columns: 1, rows: 2,
  trim: 0.055, mullion: 0.035, trimTone: "iron", glassTone: "olinGlass",
});
const atoLowVent = (u: number, w: number): FeatureWindow => ({
  u, w, y: 0.12, width: 0.82, height: 0.42, axis: "u", columns: 1, rows: 1,
  trim: 0.035, mullion: 0.025, trimTone: "iron", glassTone: "olinGlass",
});
const atoShrub = (u: number, w: number, seed: number, dry = false, y = 0.05) => ({ u, w, y, h: 0.78, rx: 0.78, rz: 0.58, seed, dry });
const ATO: Override = house({
  grid: 58.5, baseH: 0.22,
  volumes: [{
    u: [ATO_U0, ATO_U1], w: [ATO_W0, ATO_FRONT], eave: 4.28, roof: "hip", ridge: 1.12, ridgeAlong: "w", roofColor: "recBrown",
    roofOverhang: 0.9, roofSoffit: true, facade: "greek_west_buff", floors: 1, omitBands: true,
  }],
  roofStrips: [{ u: -472.1, width: 0.12, w: [-39.9, -35.1], y: [5.40, 5.40], tone: "door" }],
  slabs: [
    // Buff brick chimney and small dark roof penetrations visible over the broad roof planes.
    { u: [-476.9, -476.05], w: [-37.0, -36.15], y0: 4.72, h: 1.72, facade: "greek_west_buff", cap: true, capTone: "stone" },
    { u: [-474.8, -474.62], w: [-32.9, -32.72], y0: 5.12, h: 0.34, tone: "iron" },
    { u: [-469.2, -469.02], w: [-41.6, -41.42], y0: 5.05, h: 0.28, tone: "iron" },
    // Deep cream fascia boards around the oversized eaves; the dark roof edge remains just above them.
    { u: [ATO_U0 - 0.88, ATO_U1 + 0.88], w: [ATO_FRONT + 0.68, ATO_FRONT + 0.91], y0: 3.76, h: 0.50, tone: "door" },
    { u: [ATO_U0 - 0.88, ATO_U1 + 0.88], w: [ATO_W0 - 0.91, ATO_W0 - 0.68], y0: 3.76, h: 0.50, tone: "door" },
    { u: [ATO_U0 - 0.91, ATO_U0 - 0.68], w: [ATO_W0 - 0.88, ATO_FRONT + 0.88], y0: 3.76, h: 0.50, tone: "door" },
    { u: [ATO_U1 + 0.68, ATO_U1 + 0.91], w: [ATO_W0 - 0.88, ATO_FRONT + 0.88], y0: 3.76, h: 0.50, tone: "door" },
    // Black entry recess backing, decorative art-glass pier and small sconces.
    { u: [-471.45, -468.20], w: [ATO_FRONT - 0.01, ATO_FRONT + 0.13], y0: 1.34, h: 2.42, tone: "iron" },
    { u: [-474.05, -473.18], w: [ATO_FRONT - 0.01, ATO_FRONT + 0.16], y0: 1.34, h: 2.42, tone: "olinGlass" },
    { u: [-472.55, -472.45], w: [ATO_FRONT + 0.14, ATO_FRONT + 0.20], y0: 2.42, h: 0.34, tone: "iron" },
    { u: [-466.65, -466.55], w: [ATO_FRONT + 0.14, ATO_FRONT + 0.20], y0: 2.42, h: 0.34, tone: "iron" },
    // Rough stone front retaining wall with openings at the steps and accessible ramp.
    { u: [ATO_U0, -472.1], w: [-22.18, -21.82], onGround: true, h: 0.72, tone: "cobble2", cap: true, capTone: "stone", ashlar: true },
    { u: [-467.65, -466.55], w: [-22.18, -21.82], onGround: true, h: 0.72, tone: "cobble2", cap: true, capTone: "stone", ashlar: true },
    { u: [ATO_U0 - 0.1, ATO_U0 + 0.25], w: [ATO_FRONT, -21.85], onGround: true, h: 0.68, tone: "cobble2", cap: true, capTone: "stone", ashlar: true },
    { u: [ATO_U1 - 0.25, ATO_U1 + 0.1], w: [ATO_FRONT, -21.85], onGround: true, h: 0.68, tone: "cobble2", cap: true, capTone: "stone", ashlar: true },
    // Low stone-edged side patio visible beside the long elevation.
    { u: [-486.8, -486.45], w: [-36.2, -26.4], y0: 0.28, h: 1.02, facade: "stone_law_base" },
    { u: [-486.9, -486.35], w: [-36.3, -26.3], y0: 1.30, h: 0.12, tone: "stone" },
    { u: [-486.8, ATO_U0], w: [-36.2, -35.85], y0: 0.28, h: 0.96, facade: "stone_law_base" },
    { u: [-486.9, ATO_U0], w: [-36.3, -35.75], y0: 1.24, h: 0.12, tone: "stone" },
    { u: [-486.8, ATO_U0], w: [-26.75, -26.4], y0: 0.28, h: 0.96, facade: "stone_law_base" },
    { u: [-486.9, ATO_U0], w: [-26.85, -26.3], y0: 1.24, h: 0.12, tone: "stone" },
    // Small stone planter beside the secondary entrance; the street edge remains posts/chain rather than a solid black wall.
    { u: [-483.75, -482.05], w: [-38.65, -37.15], onGround: true, h: 0.72, tone: "cobble2", cap: true, capTone: "stone", ashlar: true },
    // Low black posts and thin chain lines across the front lawn.
    ...[-480.8, -477.1, -473.4, -469.7].map((u): Slab => ({ u: [u - 0.07, u + 0.07], w: [-18.95, -18.81], y0: 0.82, h: 0.72, tone: "iron" })),
    { u: [-480.8, -477.1], w: [-18.91, -18.85], y0: 1.32, h: 0.025, tone: "iron" },
    { u: [-477.1, -473.4], w: [-18.91, -18.85], y0: 1.32, h: 0.025, tone: "iron" },
    { u: [-473.4, -469.7], w: [-18.91, -18.85], y0: 1.32, h: 0.025, tone: "iron" },
    // Simple dark picnic table and benches on the front lawn.
    { u: [-477.2, -475.2], w: [-20.15, -19.35], y0: 0.55, h: 0.07, tone: "iron" },
    { u: [-477.4, -475.0], w: [-20.75, -20.55], y0: 0.36, h: 0.06, tone: "iron" },
    { u: [-477.4, -475.0], w: [-18.95, -18.75], y0: 0.36, h: 0.06, tone: "iron" },
    { u: [-476.9, -476.75], w: [-20.0, -19.5], y0: 0, h: 0.55, tone: "iron" },
    { u: [-475.65, -475.5], w: [-20.0, -19.5], y0: 0, h: 0.55, tone: "iron" },
  ],
  pavements: [
    { points: [[ATO_U0 + 0.15, ATO_FRONT], [ATO_U1 - 0.15, ATO_FRONT], [ATO_U1 - 0.15, -21.85], [ATO_U0 + 0.15, -21.85]], y: 1.42, tone: "patio", foundation: true, finish: "jointed" },
    { points: [[-486.55, -36.0], [ATO_U0, -36.0], [ATO_U0, -26.6], [-486.55, -26.6]], y: 0.92, tone: "patio", foundation: true, finish: "jointed" },
  ],
  stairs: [
    { u: ATO_DOOR_U, w: ATO_FRONT, axis: "w", width: 3.5, minW: 3.5, y0: 0.88, rise: 0.54, risers: 3, tone: "patio", bare: true },
    { u: ATO_U0, w: -35.8, axis: "u", flip: true, width: 1.8, minW: 1.8, rise: 0.42, tone: "patio", rails: true, bare: true },
  ],
  ramps: [{ u: [-466.35, ATO_U1 - 0.15], w: [-24.9, -20.85], y: [1.42, 0.88], axis: "w", rails: true, tone: "patio", foundation: true }],
  featureWindows: [
    // Street-facing long elevation, broken only by the secondary wood door.
    ...[-46.8, -43.8, -40.8, -38.0, -32.7, -29.5, -26.8].map((w) => atoWindow(ATO_U0, w, "u", true)),
    // Opposite long elevation: repetitive narrow black windows and small low vents visible in the oblique evidence.
    ...[-46.5, -43.2, -39.9, -36.6, -33.3, -30.0, -27.2].map((w) => atoWindow(ATO_U1, w, "u")),
    ...[-43.2, -37.0, -30.8].map((w) => atoLowVent(ATO_U1, w)),
    // Full-height pale sidelights, black transom glazing, and the two horizontal slit windows on the front brick wing.
    { u: -470.92, w: ATO_FRONT + 0.17, y: 1.42, width: 0.52, height: 2.05, axis: "w", trim: 0.045, mullion: 0.025, trimTone: "iron", glassTone: "towerGlassPale" },
    { u: -468.78, w: ATO_FRONT + 0.17, y: 1.42, width: 0.52, height: 2.05, axis: "w", trim: 0.045, mullion: 0.025, trimTone: "iron", glassTone: "towerGlassPale" },
    { u: ATO_DOOR_U, w: ATO_FRONT + 0.17, y: 3.47, width: 3.05, height: 0.29, axis: "w", columns: 3, rows: 1, trim: 0.045, mullion: 0.035, trimTone: "iron", glassTone: "olinGlass" },
    { u: -465.15, w: ATO_FRONT + 0.04, y: 1.90, width: 0.95, height: 0.42, axis: "w", trim: 0.04, mullion: 0.025, trimTone: "iron", glassTone: "olinGlass" },
    { u: -465.15, w: ATO_FRONT + 0.04, y: 2.82, width: 0.95, height: 0.42, axis: "w", trim: 0.04, mullion: 0.025, trimTone: "iron", glassTone: "olinGlass" },
  ],
  doors: [
    { u: ATO_DOOR_U, w: ATO_FRONT + 0.20, y: 1.42, width: 1.45, height: 2.05, axis: "w", wood: true },
    { u: ATO_U0, w: -35.8, y: 0.58, width: 1.32, height: 2.12, axis: "u", flip: true, wood: true },
  ],
  signs: [
    { u: -478.75, w: ATO_FRONT + 0.18, y0: 2.30, width: 3.05, height: 0.75, axis: "w", text: "ATO", bg: "transparent", fg: "#111111", fontScale: 0.9 },
    { u: -473.62, w: ATO_FRONT + 0.22, y0: 1.72, width: 0.58, height: 1.55, axis: "w", text: "ΑΤΩ", layout: "stacked", bg: "transparent", fg: "#a9b0a1", fontScale: 0.72 },
  ],
  patioTables: [
    { u: -484.6, w: -34.2, y: 0.98, tone: "white" },
    { u: -484.0, w: -29.6, y: 0.98, tone: "white" },
  ],
  shrubs: [
    atoShrub(-480.7, -23.8, 101), atoShrub(-479.2, -23.75, 102, true), atoShrub(-477.7, -23.8, 103, true),
    atoShrub(-476.2, -23.75, 104), atoShrub(-474.7, -23.8, 105, true), atoShrub(-473.2, -23.75, 106), atoShrub(-471.7, -23.8, 107, true),
    atoShrub(-465.0, -23.8, 108, true),
    atoShrub(-482.25, -32.2, 109, false, 0), atoShrub(-482.25, -31.0, 110, false, 0), atoShrub(-482.25, -29.8, 111, false, 0),
    atoShrub(-482.25, -28.6, 112, false, 0), atoShrub(-482.25, -27.4, 113, false, 0),
  ],
}, { wall: "greek_west_buff", trim: "stone", levels: 1, floorHeight: 3.6, confidence: "high" });

// Kappa Kappa Gamma (grid 60.4). Red brick, grey shingle gable with the ridge along u (lidar peak 8.4 m, eaves 5 to 5.6 m),
// two-storey gable ends east and west, a cross gable at the west end running south (lidar 8.4 m along w), chimney 9.2 m.
// Front gable and open porch on the long south side (+w), lidar 6.6 to 7.2 m there (2017 photo from the south-east). Replaces the old rough draft removed in 419d3d1.
// Evidence (20-minute pack, Dec 2026): blank brick west gable end with white rake trim; recessed centre bay with tall
// narrow vertical glazing strips; white-columned open entry porch under a big gabled porch roof; KKΓ as dark serif
// letters on a white plaque right of the entry; red sand-face brick; grey shingle roof with chimney and skylight.
// Post-2017 state and rear elevations unverified, so no rear window rhythm is invented; walls are fitted-openings only.
const KKG_DOOR: FittedDoor = { u: -450.0, w: -11.1, y: 0.2, width: 1.1, height: 2.2, axis: "w" };
const KKG_GLAZING = [-446.9, -446.0, -445.1, -444.2];
const KKG: Override = house({
  grid: 60.4, baseH: 0.5,
  volumes: [
    { u: [-457.3, -436.1], w: [-29.5, -13.0], eave: 5.2, roof: "gable", ridge: 3.2, ridgeAlong: "u", roofColor: "slate", floors: 2, gableRake: "white", gableTrim: 0.14 },
    { u: [-457.3, -452.3], w: [-21.0, -11.1], eave: 5.2, roof: "gable", ridge: 3.2, ridgeAlong: "w", roofColor: "slate", floors: 2, gableRake: "white", gableTrim: 0.14 },
    { u: [-452.3, -447.8], w: [-14.0, -11.1], eave: 4.6, roof: "gable", ridge: 2.6, ridgeAlong: "w", roofColor: "slate", floors: 1, gableRake: "white", gableTrim: 0.14 }, // front gable (lidar 7.2 m)
    { u: [-452.3, -447.8], w: [-11.1, -9.0], y0: 2.6, eave: 3.0, roof: "gable", ridge: 1.2, ridgeAlong: "w", roofColor: "slate", solidWall: "white", gableRake: "white", gableTrim: 0.14 }, // open porch
    { u: [-441.5, -436.1], w: [-14.7, -12.9], eave: 3.0, roof: "flat", floors: 1 },
  ],
  slabs: [
    post(-447.6, -20.2, 3.2, 1.0, "brick", 6.0), // chimney
    { u: [-452.3, -447.8], w: [-11.1, -9.0], h: 0.2, tone: "stone" }, // porch floor
    post(-452.15, -9.15, 2.6, 0.2, "white", 0.2),
    post(-447.95, -9.15, 2.6, 0.2, "white", 0.2),
  ],
  featureWindows: [
    // recessed centre bay: tall narrow vertical glazing strips (1979 cathedral lounge window), ground level only
    ...KKG_GLAZING.map((u): FeatureWindow => ({ u, w: -13.0, y: 0.7, width: 0.55, height: 2.6, axis: "w", glassTone: "towerGlass" })),
    // porch side light beside the door
    { u: -451.3, w: -11.1, y: 0.9, width: 0.6, height: 1.5, axis: "w", trimTone: "white" },
  ],
  signs: [
    // KKΓ dark serif letters on the white plaque, right of the entry on the porch brick face
    { u: -448.6, w: -11.04, y0: 1.30, width: 1.25, height: 0.62, axis: "w", text: "KKΓ", bg: "#f2efe6", fg: "#33322e", fontScale: 1.1 },
  ],
  doors: [KKG_DOOR],
}, { wall: "brick_pdt_plain" });

// Phi Delta Theta at 200A 25th Ave S (OSM name tag is stale Pi Kappa Alpha; grid 58.5, -u faces 25th Ave S). Red brick, two storeys, gable with its ridge along u
// (lidar peak 9.7 m, eaves 7 m), a full-width white pediment on four giant columns over a brick porch (2025 photo),
// a tall glazed stair window left of the door, one-storey wings north (curved end, octagon window) and south (lidar 5.1 m).
const PIKA_FRONT = -482.5;
const PIKA_STAIR_WINDOW: FeatureWindow = { u: PIKA_FRONT, w: 23.4, y: 3.5, width: 1.6, height: 3.0, flip: true, profile: "sash", recessedFrame: true, glassTone: "towerGlassPale" };
// Phi Delta Theta (Tennessee Alpha, reoccupant since Fall 2022; OSM name tag is the stale Pi Kappa Alpha label).
// Evidence: Hustler Feb 2020 inside-block photo (PIKE-era but permanent architecture), Bing/Maxar zoom-20 roofscape,
// Street View Jan 2025 row context. White-framed multi-pane sash windows without shutters; full-height white portico
// columns with white porch rails; white pediment; brick lattice retaining wall with piers along the 25th Ave S frontage.
// Upper front openings flank the tall stair window; side/rear rhythm is regular sash, conservative where unevidenced.
const pdtSash = (u: number, w: number, y: number, axis?: "u" | "w", flip = true): FeatureWindow =>
  ({ u, w, y, width: 1.6, height: 1.9, flip, profile: "sash", recessedFrame: true, glassTone: "towerGlassPale", ...(axis ? { axis } : {}) });
const pdtRail = (w0: number, w1: number): Slab[] => {
  const posts: Slab[] = [];
  for (let w = w0 + 0.9; w < w1 - 0.4; w += 0.9) posts.push(post(w, PIKA_FRONT - 2.55, 0.9, 0.09, "white", 0.9));
  return [
    { u: [PIKA_FRONT - 2.62, PIKA_FRONT - 2.48], w: [w0, w1], y0: 1.72, h: 0.09, tone: "white" }, // top rail
    { u: [PIKA_FRONT - 2.60, PIKA_FRONT - 2.50], w: [w0, w1], y0: 1.22, h: 0.06, tone: "white" }, // mid rail
    ...posts,
  ];
};
const PDT_LATTICE_U: [number, number] = [-494.6, -494.1];
const pdtLatticePiers = [-494.6 + 0].length ? [20.0, 23.2, 26.4, 29.6, 32.8] : [];
const PIKA: Override = house({
  grid: 58.5, baseH: 0.9,
  volumes: [
    { u: [PIKA_FRONT, -461.7], w: [20.4, 32.9], eave: 7.0, roof: "gable", ridge: 2.7, ridgeAlong: "u", roofColor: "slate", floors: 2, gableTone: "white" }, // white pediment face
    { u: [-478.8, -471.5], w: [13.9, 20.4], outline: [[-478.8, 14.7], [-477.0, 14.1], [-475.1, 13.9], [-473.3, 14.1], [-471.5, 14.8], [-471.5, 20.4], [-478.8, 20.4]],
      eave: 5.0, roof: "flat", floors: 1 },
    { u: [-479.0, -471.5], w: [32.9, 37.3], eave: 4.8, roof: "flat", floors: 1 },
  ],
  porticos: [{ u: PIKA_FRONT, w: 26.65, flip: true, width: 12.5, depth: 2.6, base: 0.9, eave: 7.0, ridge: 2.7, columns: 4, roofColor: "slate", cornice: true, gableTone: "white" }],
  slabs: [
    { u: [PIKA_FRONT - 2.6, PIKA_FRONT], w: [20.6, 32.7], h: 0.9, tone: "brick" }, // brick porch under the portico
    ...pdtRail(20.55, 25.15),
    ...pdtRail(28.15, 32.75),
    // Brick lattice retaining wall with piers along the frontage, per Street View Jan 2025 (lattice texture approximated as solid low wall with capped piers).
    { u: PDT_LATTICE_U, w: [20.0, 33.4], h: 0.5, tone: "brick" },
    { u: PDT_LATTICE_U, w: [20.0, 33.4], y0: 0.5, h: 0.1, tone: "limestone" },
    ...pdtLatticePiers.map((w): Slab => ({ u: [PDT_LATTICE_U[0] - 0.05, PDT_LATTICE_U[1] + 0.05], w: [w - 0.22, w + 0.22], h: 1.05, tone: "brick" })),
    ...pdtLatticePiers.map((w): Slab => ({ u: [PDT_LATTICE_U[0] - 0.09, PDT_LATTICE_U[1] + 0.09], w: [w - 0.3, w + 0.3], y0: 1.05, h: 0.09, tone: "limestone" })),
  ],
  featureWindows: [
    PIKA_STAIR_WINDOW,
    { u: -475.1, w: 13.9, y: 2.0, width: 1.0, height: 1.0, axis: "w", flip: true, round: true },
    // front face, ground and upper, flanking the stair window/door bay
    ...[26.2, 30.0].map((w) => pdtSash(PIKA_FRONT, w, 1.8)),
    ...[26.2, 30.0].map((w) => pdtSash(PIKA_FRONT, w, 4.6)),
    // rear face, regular rhythm
    ...[23.5, 26.65, 29.8].map((w) => pdtSash(-461.7, w, 1.8, undefined, false)),
    ...[23.5, 26.65, 29.8].map((w) => pdtSash(-461.7, w, 4.6, undefined, false)),
    // north side face (w 20.4), segments clear of the west wing
    ...[-481.0, -466.5, -463.5].map((u) => pdtSash(u, 20.4, 1.8, "w")),
    ...[-481.0, -466.5, -463.5].map((u) => pdtSash(u, 20.4, 4.6, "w")),
    // south side face (w 32.9), segments clear of the east wing
    ...[-481.5, -466.5, -463.5].map((u) => pdtSash(u, 32.9, 1.8, "w", false)),
    ...[-481.5, -466.5, -463.5].map((u) => pdtSash(u, 32.9, 4.6, "w", false)),
  ],
  signs: [
    { u: PIKA_FRONT - 0.08, w: 25.82, y0: 7.18, width: 0.68, height: 0.62, flip: true, text: "Φ", bg: "transparent", fg: "#242424", fontScale: 1.5 },
    { u: PIKA_FRONT - 0.08, w: 26.65, y0: 7.18, width: 0.68, height: 0.62, flip: true, text: "Δ", bg: "transparent", fg: "#242424", fontScale: 1.5 },
    { u: PIKA_FRONT - 0.08, w: 27.48, y0: 7.18, width: 0.68, height: 0.62, flip: true, text: "Θ", bg: "transparent", fg: "#242424", fontScale: 1.5 },
  ],
  doors: [{ u: PIKA_FRONT, w: 23.4, y: 0.9, width: 1.2, height: 2.4, flip: true, glazed: true }],
  stairs: [{ u: PIKA_FRONT - 2.6, w: 26.65, flip: true, width: 3.0, minW: 3.0, rise: 0.9, tone: "brick", rails: true }],
}, { wall: "brick_pdt_plain" });

// Multicultural Community Space (grid 58.5, low -w frontage faces 25th Ave S; +w is the rear parking side).
// OSM way/544597224 is a zigzag one-level footprint. Lidar massing gives eaves around 4.5 to 5.3 m above the low datum;
// the front terrace and plinth raise the visible door floor, so the wall eave is lower relative to the entry. The 2021 and
// 2022 photographs show red-brown brick, grey-blue shingles, a cream folded canopy, narrow shuttered windows, the black
// 200C entry, rough stone terrace wall, broad aggregate steps and black rails. Rear service imagery shows a plain brick
// wing with a flat dark roof and sparse openings. The cream canopy is only the front element, not a white lattice building.
const MCS_OUTLINE: [number, number][] = [
  [-427.38, 47.2], [-427.29, 36.49], [-425.7, 36.5], [-425.66, 31.06], [-428.18, 31.03], [-428.09, 20.95],
  [-425.69, 20.98], [-425.63, 13.74], [-415.46, 13.87], [-415.49, 17.24], [-412.17, 17.28], [-412.19, 21.28],
  [-401.84, 21.39], [-401.92, 31.23], [-415.74, 31.07], [-415.78, 36.83], [-414.05, 36.85], [-414.14, 47.36],
];
const MCS_DOOR_U = -423.45;
const MCS_FRONT_W = 13.78;
const MCS_WINDOW = { paneColumns: 2, paneRows: 2, trim: 0.055, trimTone: "stone", muntinTone: "iron", muntinWidth: 0.03, recessed: 0.05, glassTone: "warmGlass" } as const;
const mcsFrontWindow = (u: number, width = 0.68, height = 1.38, y = 0.92): FeatureWindow => ({ u, w: MCS_FRONT_W, y, width, height, axis: "w", flip: true, ...MCS_WINDOW });
const mcsShutterPair = (u: number, w: number, y0 = 0.88, h = 1.48): Slab[] => [
  { u: [u - 0.55, u - 0.39], w: [w - 0.1, w - 0.035], y0, h, tone: "iron" },
  { u: [u + 0.39, u + 0.55], w: [w - 0.1, w - 0.035], y0, h, tone: "iron" },
];
const MCS: Override = house({
  grid: 58.5, baseH: 0.18, closedEaves: true,
  volumes: [
    // Exact OSM wall shell. The low flat roof is mostly hidden by the separately overlaid hip and service-roof pieces.
    { u: [-428.18, -401.84], w: [13.74, 47.36], outline: MCS_OUTLINE, eave: 3.18, roof: "flat", roofColor: "slate", floors: 1, plainRoof: true },
    // Cross-hipped shingle roof over the front projection, central wing and east wing. Rectangular roof planes intersect
    // conservatively at the re-entrant plan corners, approximating the visible complex hip roof without inventing valleys.
    { u: [-425.55, -412.25], w: [13.86, 21.18], y0: 3.15, eave: 3.2, roof: "hip", ridge: 1.25, roofColor: "slate", roofSoffit: true, sideOver: 0.72, floors: 1 },
    { u: [-425.6, -415.8], w: [21.0, 36.7], y0: 3.15, eave: 3.21, roof: "hip", ridge: 1.32, roofColor: "slate", roofSoffit: true, sideOver: 0.72, floors: 1 },
    { u: [-415.65, -401.95], w: [21.35, 31.15], y0: 3.15, eave: 3.2, roof: "hip", ridge: 1.1, roofColor: "slate", roofSoffit: true, sideOver: 0.65, floors: 1 },
    // Plain rear service roof, visibly dark and nearly flat in the parking-side evidence.
    { u: [-427.25, -414.2], w: [36.55, 47.25], y0: 3.15, eave: 3.34, roof: "flat", roofColor: "weatheredMembrane", floors: 1 },
  ],
  featureWindows: [
    mcsFrontWindow(-425.05), mcsFrontWindow(-418.7), mcsFrontWindow(-416.7), mcsFrontWindow(-415.25),
    // Cream-framed narrow lights beside the black entry.
    { u: MCS_DOOR_U - 1.22, w: MCS_FRONT_W, y: 0.48, width: 0.52, height: 1.95, axis: "w", flip: true, paneColumns: 1, paneRows: 4, trim: 0.075, trimTone: "stone", muntinTone: "stone", muntinWidth: 0.025, recessed: 0.04, glassTone: "warmGlass" },
    { u: MCS_DOOR_U + 1.22, w: MCS_FRONT_W, y: 0.48, width: 0.52, height: 1.95, axis: "w", flip: true, paneColumns: 1, paneRows: 4, trim: 0.075, trimTone: "stone", muntinTone: "stone", muntinWidth: 0.025, recessed: 0.04, glassTone: "warmGlass" },
    // Conservative end-wall and rear rhythm. Side openings are heavily occluded in the evidence.
    { u: -412.18, w: 18.2, y: 0.9, width: 0.66, height: 1.32, ...MCS_WINDOW },
    { u: -425.65, w: 17.3, y: 0.9, width: 0.66, height: 1.32, flip: true, ...MCS_WINDOW },
    { u: -401.9, w: 26.2, y: 0.9, width: 0.68, height: 1.25, ...MCS_WINDOW },
  ],
  doors: [
    { u: MCS_DOOR_U, w: MCS_FRONT_W, y: 0.45, width: 1.65, height: 2.12, axis: "w", flip: true },
    { u: -420.2, w: 47.32, y: 0.2, width: 1.05, height: 2.05, axis: "w" },
  ],
  walks: [{ points: [[MCS_DOOR_U, 11.2], [MCS_DOOR_U, 5.0]], width: 2.2, tone: "sidewalk" }],
  stairs: [{ u: MCS_DOOR_U, w: 12.55, axis: "w", flip: true, width: 3.3, minW: 3.3, rise: 0.66, risers: 5, tone: "paving", rails: true, railTone: "iron", railBalusters: true, bare: true }],
  boulders: [
    { u: -425.4, w: 12.2, size: [1.35, 0.85, 0.9], kind: "hedge", seed: 11 },
    { u: -423.6, w: 12.0, size: [1.15, 0.75, 0.85], kind: "hedge", seed: 12 },
    { u: -417.2, w: 12.0, size: [1.25, 0.8, 0.85], kind: "hedge", seed: 13 },
    { u: -414.7, w: 13.0, size: [1.05, 0.7, 0.8], kind: "hedge", seed: 14 },
    { u: -424.0, w: 10.2, size: [1.25, 0.75, 0.8], kind: "hedge", seed: 15 },
    { u: -416.4, w: 10.3, size: [1.15, 0.7, 0.8], kind: "hedge", seed: 16 },
  ],
  foldedCanopies: [{ u: [-422.3, -416.1], w: 12.08, y: 2.98, drop: 0.58, bays: 6, flip: true, tone: "stone" }],
  signs: [
    { u: MCS_DOOR_U, w: MCS_FRONT_W - 0.1, y0: 2.58, width: 1.15, height: 0.34, axis: "w", flip: true, twoSided: true, text: "200C", bg: "rgba(0,0,0,0)", fg: "#151515", fontScale: 0.72 },
    { u: -420.5, w: 10.62, y0: 0.18, width: 2.55, height: 0.72, axis: "w", flip: true, text: "Multicultural", subtitle: "Community Space", layout: "stacked", twoSided: true, bg: "#151515", fg: "#a98532", border: "#a98532", fontScale: 0.7 },
    { u: -420.2, w: 47.46, y0: 2.22, width: 0.72, height: 0.22, axis: "w", twoSided: true, text: "2415", bg: "rgba(0,0,0,0)", fg: "#4a4a45", fontScale: 0.58 },
  ],
  slabs: [
    // Cream canopy shelf and fascia. Its triangular folded plates are generated separately.
    { u: [-422.4, -416.0], w: [11.98, 14.05], y0: 2.98, h: 0.2, tone: "stone" },
    { u: [-422.47, -415.93], w: [11.94, 12.08], y0: 2.77, h: 0.25, tone: "stone" },
    // Thin light fins/supports below the canopy, visible between the planting masses.
    ...[-422.0, -419.1, -416.35].map((u) => post(u, 12.22, 2.5, 0.11, "stone", 0.42)),
    // Cream entry surround and black double-leaf faces over the fitted door.
    { u: [MCS_DOOR_U - 1.52, MCS_DOOR_U - 1.42], w: [MCS_FRONT_W - 0.12, MCS_FRONT_W - 0.02], y0: 0.38, h: 2.35, tone: "stone" },
    { u: [MCS_DOOR_U + 1.42, MCS_DOOR_U + 1.52], w: [MCS_FRONT_W - 0.12, MCS_FRONT_W - 0.02], y0: 0.38, h: 2.35, tone: "stone" },
    { u: [MCS_DOOR_U - 1.52, MCS_DOOR_U + 1.52], w: [MCS_FRONT_W - 0.12, MCS_FRONT_W - 0.02], y0: 2.55, h: 0.18, tone: "stone" },
    { u: [MCS_DOOR_U - 0.78, MCS_DOOR_U - 0.025], w: [MCS_FRONT_W - 0.16, MCS_FRONT_W - 0.1], y0: 0.48, h: 1.98, tone: "iron" },
    { u: [MCS_DOOR_U + 0.025, MCS_DOOR_U + 0.78], w: [MCS_FRONT_W - 0.16, MCS_FRONT_W - 0.1], y0: 0.48, h: 1.98, tone: "iron" },
    // Black shutter pairs on the evidenced narrow front windows.
    ...[-425.05, -418.7, -416.7, -415.25].flatMap((u) => mcsShutterPair(u, MCS_FRONT_W)),
    // Rough stone retaining wall along the front terrace, broken at the broad entry steps.
    { u: [-428.0, -425.0], w: [10.68, 11.04], h: 0.72, tone: "cobble", cap: true, capTone: "cobble2", ashlar: true, onGround: true },
    { u: [-421.9, -411.7], w: [10.68, 11.04], h: 0.72, tone: "cobble", cap: true, capTone: "cobble2", ashlar: true, onGround: true },
    // Low stone cheek walls beside the steps.
    { u: [-425.1, -424.75], w: [10.9, 13.0], h: 0.58, tone: "cobble", cap: true, capTone: "cobble2", ashlar: true, onGround: true },
    { u: [-422.15, -421.8], w: [10.9, 13.0], h: 0.58, tone: "cobble", cap: true, capTone: "cobble2", ashlar: true, onGround: true },
    // Cream downspouts at the front corners and rear wall lights flanking the service door.
    post(-425.48, 13.9, 2.85, 0.09, "stone", 0.22),
    post(-412.35, 13.95, 2.85, 0.09, "stone", 0.22),
    { u: [-421.01, -420.79], w: [47.3, 47.38], y0: 1.75, h: 0.22, tone: "white" },
    { u: [-419.61, -419.39], w: [47.3, 47.38], y0: 1.75, h: 0.22, tone: "white" },
    { u: [-420.65, -419.75], w: [47.34, 47.4], y0: 0.28, h: 1.9, tone: "iron" },
    { u: [-420.86, -419.54], w: [47.35, 47.43], y0: 2.18, h: 0.32, tone: "stone" },
    { u: [-420.82, -419.58], w: [47.36, 47.44], y0: 0.18, h: 0.08, tone: "paving" },
    { u: [-427.25, -414.2], w: [47.28, 47.44], y0: 3.12, h: 0.2, tone: "stone" },
    { u: [-424.9, -424.65], w: [41.0, 41.25], y0: 3.34, h: 0.28, tone: "iron" },
    { u: [-421.9, -421.65], w: [41.0, 41.25], y0: 3.34, h: 0.28, tone: "iron" },
    { u: [-418.9, -418.65], w: [41.0, 41.25], y0: 3.34, h: 0.28, tone: "iron" },
  ],
}, { wall: "brick_mcs", trim: "stone", levels: 1, floorHeight: 3.1 });

// Zeta Beta Tau (grid 59, -w faces the north drive). VERIFIED red-brick classical revival (Google Maps place
// photos at the 200B pin, Vanderbilt facility data: building 97, architect John Charles Wheeler, 1962, 3 levels):
// red brick, full-height white columns across the front, dark shutters, white multi-pane windows, brick entry
// cheek walls/steps, curved front walk. The low white modernist piered building near 201 25th Ave S is a separate
// neighbor and was rejected as the wrong building. Rear elevation, roofscape and window rhythm beyond the front
// are unverified, so side/rear openings are conservative regular sash and the lidar-based massing is kept.
const ZBT_FRONT = 17.2;
const ZBT_COLS = [-451.6, -448.3, -444.9, -441.6, -438.3];
const zbtSash = (u: number, w: number, y: number, axis?: "u" | "w", flip = true): FeatureWindow =>
  ({ u, w, y, width: 1.3, height: 1.8, flip, profile: "sash", recessedFrame: true, trimTone: "white", glassTone: "towerGlassPale", ...(axis ? { axis } : {}) });
const zbtShutters = (u: number, y: number): Slab[] => [
  { u: [u - 1.05, u - 0.62], w: [ZBT_FRONT - 0.10, ZBT_FRONT - 0.01], y0: y - 0.05, h: 1.9, tone: "slate" }, // dark shutter slabs flanking each front window
  { u: [u + 0.62, u + 1.05], w: [ZBT_FRONT - 0.10, ZBT_FRONT - 0.01], y0: y - 0.05, h: 1.9, tone: "slate" },
];
const ZBT: Override = house({
  grid: 59, baseH: 0.5,
  volumes: [
    { u: [-453.2, -435.5], w: [ZBT_FRONT, 28.6], eave: 6.9, roof: "flat", roofColor: "gravel", floors: 2 },
    { u: [-453.2, -443.2], w: [28.6, 49.4], eave: 4.7, roof: "flat", roofColor: "gravel", floors: 1 },
    { u: [-443.2, -435.9], w: [42.5, 49.4], eave: 4.7, roof: "flat", roofColor: "gravel", floors: 1 },
  ],
  slabs: [
    // full-height white columns across the front (-w face), round-column classical revival rhythm per the place photos
    ...ZBT_COLS.flatMap((u): Slab[] => [
      { u: [u - 0.26, u + 0.26], w: [15.7, 16.3], y0: 0.5, h: 5.9, tone: "white" },
      { u: [u - 0.33, u + 0.33], w: [15.62, 16.38], y0: 6.1, h: 0.28, tone: "white" }, // capital
      { u: [u - 0.33, u + 0.33], w: [15.62, 16.38], y0: 0.5, h: 0.25, tone: "white" }, // plinth
    ]),
    // white entablature band over the columns and a shallow portico roof deck
    { u: [-452.6, -437.3], w: [15.5, 17.3], y0: 6.38, h: 0.55, tone: "white" },
    { u: [-452.6, -437.3], w: [15.4, ZBT_FRONT], y0: 6.93, h: 0.14, tone: "slate" },
    // brick entry cheek walls and steps up to the raised porch, center of the colonnade
    { u: [-446.6, -443.4], w: [15.6, ZBT_FRONT], h: 0.5, tone: "brick" }, // porch deck
    { u: [-446.2, -443.8], w: [15.0, 15.6], h: 0.25, tone: "brick" }, // step
    { u: [-446.85, -446.45], w: [15.0, ZBT_FRONT], h: 0.75, tone: "brick", cap: true }, // cheek walls
    { u: [-443.55, -443.15], w: [15.0, ZBT_FRONT], h: 0.75, tone: "brick", cap: true },
    ...[-450.0, -446.6, -443.3, -440.0].flatMap((u) => zbtShutters(u, 1.3)),
    ...[-450.0, -446.6, -443.3, -440.0].flatMap((u) => zbtShutters(u, 4.2)),
  ],
  featureWindows: [
    // front face: white multi-pane windows with dark shutters, ground and upper, in the bays between columns
    ...[-450.0, -446.6, -443.3, -440.0].map((u) => zbtSash(u, ZBT_FRONT + 0.02, 1.3)),
    ...[-450.0, -446.6, -443.3, -440.0].map((u) => zbtSash(u, ZBT_FRONT + 0.02, 4.2)),
    // side/rear: conservative regular sash rhythm, sparse
    ...[22.0, 26.0].map((w) => zbtSash(-453.2, w, 1.6, undefined, false)),
    ...[22.0, 26.0].map((w) => zbtSash(-453.2, w, 4.4, undefined, false)),
    ...[-449.5, -445.5, -441.5].map((u) => zbtSash(u, 28.6, 1.6, "w", false)),
    ...[-449.5, -445.5, -441.5].map((u) => zbtSash(u, 28.6, 4.4, "w", false)),
  ],
  doors: [{ u: -444.9, w: ZBT_FRONT, y: 0.5, width: 1.6, height: 2.4, axis: "w", flip: true, glazed: true }],
}, { wall: "brick_pdt_plain" });

export const GREEK_WEST: Record<string, Override> = {
  "way/544597251": SAE,
  "way/544597218": ATO,
  "way/544597217": KKG,
  "way/544597220": PIKA,
  "way/544597224": MCS,
  "way/544597222": ZBT,
};

import type { FeatureWindow, FittedDoor, Override, Slab } from "../buildingSpecs";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// Greek row middle block on Kensington Promenade (data/reference/greek-mid). Each house keeps its own lidar grid:
// +u runs ENE, +w runs SSE. Plans follow the OSM rings, heights the raw lidar grid (0.5 m cells, heights above base).
// Street View inside the block is Feb 2017 only, before ZTA and NPHC were built (2019), so those two come from
// Google Earth 3D (Oct 2025) and lidar. Letters, crests and signs are left off.

const house = (o: Partial<Override>): Override => ({
  family: "F7", recipe: "greek-mid", wall: "brick_rect", trim: "white_column", roof: "flat", parapet: false, parts: [],
  confidence: "medium", needsPhoto: false, ...o,
});

const glazedDoor = (u: number, w: number, width: number, height: number, extra: Partial<FittedDoor> = {}): FittedDoor =>
  ({ u, w, y: 0, width, height, axis: "w", glazed: true, ...extra });

// Pi Beta Phi: two-storey red-brown brick box with a flat membrane roof (lidar 9.9 m over the whole plan). Evidence
// (Feb 2017 Street View, decisive): the SSE front is a full-height WHITE classical frontispiece, not brick behind
// round columns: six square paneled white columns, white entablature with a thin dark cap, white wall plane behind,
// upper multi-pane windows, ground-level tall multi-pane French glazing, glazed double-door entry left of centre.
// Raised porch with brick cheek walls, "2408" brick plaque, retaining walls with pale caps, curved walk, deep lawn.
// West elevation plain brick with sparse openings (Apr 2014 pano). Pi Phi moved in fall 2011 after renovations;
// the buff-brick 2009 blogspot photo is a REJECTED wrong building (their pre-2011 house). Post-2017 state unverified.
// Rear elevation unevidenced, so no rear window rhythm is invented.
const PBP_FACE = -20.7;
const PBP_COLS_U = [-388.35, -386.85, -385.35, -383.85, -382.35, -380.85];
const pbpCol = (u: number): Slab[] => [
  { u: [u - 0.30, u + 0.30], w: [-18.35, -17.75], y0: 0.45, h: 8.0, tone: "white" }, // square paneled column shaft
  { u: [u - 0.36, u + 0.36], w: [-18.41, -17.69], y0: 8.0, h: 0.32, tone: "white" }, // capital
  { u: [u - 0.36, u + 0.36], w: [-18.41, -17.69], y0: 0.45, h: 0.30, tone: "white" }, // plinth
];
const PI_BETA_PHI = house({
  levels: 2, floorHeight: 4.6, wall: "brick_pdt_plain",
  massing: {
    grid: 59.3, baseH: 0.5, // low stone water table, brick above (default plinth is 3 m)
    volumes: [
      { u: [-393.9, -378.6], w: [-39.8, -20.7], eave: 9.9, roof: "flat", roofColor: "membrane" },
      { u: [-390.9, -384.3], w: [-44.6, -39.8], eave: 9.9, roof: "flat", roofColor: "membrane" },
    ],
    slabs: [
      { u: [-388.6, -380.2], w: [-20.7, -17.9], h: 0.45, tone: "stone", foundation: true }, // porch deck
      { u: [-387.4, -381.4], w: [-17.9, -17.2], h: 0.22, tone: "stone" }, // bottom step
      { u: [-392.6, -389.0], w: [-17.6, -17.2], h: 0.9, brick: true, cap: true }, // planter wall west of the walk
      { u: [-379.8, -376.0], w: [-17.6, -17.2], h: 0.9, brick: true, cap: true }, // low wall east of the walk
      // white frontispiece wall plane behind the columns
      { u: [-388.75, -380.05], w: [PBP_FACE - 0.02, PBP_FACE + 0.10], y0: 0.45, h: 8.05, tone: "limestone" }, // shaded recess tone so the white columns read
      // six square paneled columns
      ...PBP_COLS_U.flatMap(pbpCol),
      // entablature band and thin dark cap
      { u: [-389.0, -379.8], w: [-19.6, -17.6], y0: 8.5, h: 0.85, tone: "white" },
      { u: [-389.1, -379.7], w: [-19.7, -17.55], y0: 9.35, h: 0.16, tone: "slate" },
      // porch roof membrane above the entablature line of sight
      { u: [-389.0, -379.8], w: [-20.7, -17.6], y0: 9.51, h: 0.28, tone: "slate" },
      // brick cheek walls at the porch ends
      { u: [-388.6, -388.1], w: [-18.6, -17.9], h: 0.9, brick: true, cap: true },
      { u: [-380.7, -380.2], w: [-18.6, -17.9], h: 0.9, brick: true, cap: true },
      // small white roof vent near the centre of the membrane (aerial)
      { u: [-386.6, -385.8], w: [-30.6, -29.8], y0: 9.9, h: 0.55, tone: "white" },
      // NW patio pergola slats (aerial grid cue), light and open
      { u: [-393.5, -390.0], w: [-39.4, -39.3], y0: 2.6, h: 0.12, tone: "white" },
      { u: [-393.5, -390.0], w: [-38.4, -38.3], y0: 2.6, h: 0.12, tone: "white" },
      { u: [-393.5, -390.0], w: [-37.4, -37.3], y0: 2.6, h: 0.12, tone: "white" },
    ],
    featureWindows: [
      // upper level behind the columns: multi-pane windows, white frames
      ...[-388.0, -386.4, -384.8, -383.2, -381.6].map((u): FeatureWindow => ({ u, w: PBP_FACE + 0.12, y: 5.6, width: 1.2, height: 2.0, axis: "w", profile: "sash", trimTone: "white", glassTone: "towerGlass" })),
      // ground level: tall multi-pane French glazing in the bays
      ...[-388.0, -386.4, -383.2, -381.6].map((u): FeatureWindow => ({ u, w: PBP_FACE + 0.12, y: 0.75, width: 1.35, height: 2.75, axis: "w", profile: "sash", trimTone: "white", glassTone: "towerGlass" })),
    ],
    signs: [
      // brick wall plaque "2408" at the porch front wall, per Feb 2017 pano
      { u: -383.7, w: -17.55, y0: 0.55, width: 1.0, height: 0.34, axis: "w", text: "2408", bg: "#6e4a3c", fg: "#d8d3c8", fontScale: 0.85 },
    ],
    doors: [glazedDoor(-384.9, PBP_FACE + 0.12, 1.7, 2.6, { y: 0.45 })], // glazed double-door entry, left of centre
  },
});

// Sigma Nu: low modernist brick block on the tighter ArcGIS wall footprint, flat brown roof at the lidar height of 6.8 m.
// The front terrace is raised wood with a recessed dark entry, slender white columns, vertical letters, and a broad pale fascia.
const SN_OUTLINE: [number, number][] = [
  [-406.13, -32.59], [-406.11, -30.62], [-403.67, -30.65], [-403.56, -23.42], [-404.25, -23.42], [-404.24, -23.76],
  [-405.23, -23.76], [-413.75, -23.83], [-413.79, -25.32], [-416.52, -25.30], [-416.51, -25.05], [-423.59, -25.07],
  [-423.69, -32.52], [-423.39, -32.52], [-422.28, -32.54], [-422.47, -45.99], [-406.33, -46.22], [-406.13, -32.59],
];
const SN_GLASS = -23.70;
const SN_REAR = -46.18;
const SIGMA_NU = house({
  levels: 2, floorHeight: 3.3,
  massing: {
    grid: 58.8, baseH: 0.2,
    volumes: [
      { u: [-423.7, -403.5], w: [-46.3, -23.3], outline: SN_OUTLINE, eave: 6.8, roof: "flat", roofColor: "recBrown", facade: "brick_sigmanu", omitBands: true },
    ],
    slabs: [
      // small brick chimney or roof stack, supported by the lidar high cluster and the brick stack in the front oblique
      { u: [-410.1, -408.5], w: [-30.8, -29.5], y0: 6.8, h: 2.0, facade: "brick_sigmanu" },
      { u: [-410.25, -408.35], w: [-30.95, -29.35], y0: 8.8, h: 0.14, tone: "stone" },
      // raised wood terrace, split at the recessed wall step
      { u: [-423.4, -413.7], w: [-25.2, -16.9], y0: 2.74, h: 0.16, tone: "woodOrange" },
      { u: [-413.7, -403.9], w: [-23.8, -16.9], y0: 2.74, h: 0.16, tone: "woodOrange" },
      { u: [-423.4, -403.9], w: [-17.08, -16.90], y0: 2.62, h: 0.26, tone: "mulch" },
      // support posts below the outer deck edge
      ...[-422.8, -420.4, -418.0, -415.6, -413.2, -410.8, -408.4, -406.0, -404.2].map((u): Slab => ({ u: [u - 0.08, u + 0.08], w: [-17.16, -16.96], onGround: true, h: 1.12, tone: "mulch" })),
      // horizontal rails on the front edge
      ...[3.18, 3.55, 3.86].map((y): Slab => ({ u: [-423.4, -408.95], w: [-17.11, -16.95], y0: y, h: y > 3.8 ? 0.11 : 0.07, tone: "mulch" })),
      ...[3.18, 3.55, 3.86].map((y): Slab => ({ u: [-405.85, -403.9], w: [-17.11, -16.95], y0: y, h: y > 3.8 ? 0.11 : 0.07, tone: "mulch" })),
      // rail gaps are the stair opening near the east end of the entry
      ...[3.18, 3.55, 3.86].map((y): Slab => ({ u: [-423.48, -423.32], w: [-24.9, -17.0], y0: y, h: y > 3.8 ? 0.11 : 0.07, tone: "mulch" })),
      ...[3.18, 3.55, 3.86].map((y): Slab => ({ u: [-403.98, -403.82], w: [-23.6, -17.0], y0: y, h: y > 3.8 ? 0.11 : 0.07, tone: "mulch" })),
      ...[-423.3, -421.0, -418.7, -416.4, -414.1, -411.8, -409.5, -405.8, -404.0].map((u): Slab => ({ u: [u - 0.07, u + 0.07], w: [-17.12, -16.94], y0: 2.9, h: 1.07, tone: "mulch" })),
      // recessed entry cheeks, dark backing, and slender white columns
      { u: [-415.9, -415.5], w: [-25.2, -23.75], y0: 2.9, h: 3.0, facade: "brick_sigmanu" },
      { u: [-412.3, -411.9], w: [-25.2, -23.75], y0: 2.9, h: 3.0, facade: "brick_sigmanu" },
      { u: [-415.45, -412.35], w: [-25.08, -25.00], y0: 2.95, h: 2.65, tone: "iron" },
      { u: [-415.47, -415.33], w: [-23.86, -23.72], y0: 2.9, h: 3.05, tone: "white" },
      { u: [-412.47, -412.33], w: [-23.86, -23.72], y0: 2.9, h: 3.05, tone: "white" },
      // broad pale front fascia and shorter rear edge band
      { u: [-424.0, -403.35], w: [-23.92, -23.25], y0: 6.08, h: 0.58, tone: "white" },
      { u: [-422.6, -406.2], w: [-46.38, -46.03], y0: 6.25, h: 0.42, tone: "white" },
    ],
    stairs: [{ u: -407.4, w: -17.0, width: 1.7, axis: "w", y0: 1.85, rise: 1.05, risers: 5, tone: "paving", rails: true, bare: true }],
    featureWindows: [
      // high horizontal hall window in the recessed brick front
      { u: -420.3, w: -25.02, y: 4.55, width: 2.4, height: 0.85, axis: "w", columns: 4, rows: 1, trim: 0.07, mullion: 0.055, trimTone: "white" },
      // broad three-row window wall on the east half of the front
      { u: -407.95, w: SN_GLASS, y: 3.18, width: 7.25, height: 2.45, axis: "w", columns: 5, rows: 3, trim: 0.09, mullion: 0.075, trimTone: "white" },
      // rear exposed lower and upper window rows
      ...[-420.4, -417.1, -412.6, -409.2].flatMap((u): FeatureWindow[] => [
        { u, w: SN_REAR, y: 0.95, width: 1.9, height: 1.15, axis: "w", flip: true, columns: 2, rows: 2, trim: 0.07, mullion: 0.055, trimTone: "iron" },
        { u, w: SN_REAR, y: 3.9, width: 1.9, height: 1.2, axis: "w", flip: true, columns: 2, rows: 2, trim: 0.07, mullion: 0.055, trimTone: "iron" },
      ]),
    ],
    signs: [
      { u: -415.15, w: -23.57, y0: 4.56, width: 0.78, height: 0.9, axis: "w", text: "Σ", bg: "transparent", fg: "#eeeae0", fontScale: 1.8 },
      { u: -415.15, w: -23.57, y0: 3.56, width: 0.78, height: 0.9, axis: "w", text: "Ν", bg: "transparent", fg: "#eeeae0", fontScale: 1.8 },
    ],
    doors: [glazedDoor(-413.9, -24.98, 1.8, 2.2, { y: 2.95, storefront: true, sidelight: 0.35 })],
  },
});

// Zeta Tau Alpha (2019): active Lambda Iota chapter house on the tighter ArcGIS wall footprint. The low-w promenade front
// carries a white two-level porch and a canted bay; the high-w green face has conservative round-arched lower openings.
// Heights follow the raw class 6 lidar grid: main roof mostly 8.1 to 9.3 m, low membrane roofs about 4 m.
const ZTA_FRONT = 22.6;
const ZTA_SOUTH = 53.5;
const ZTA_REAR_MAIN = 48.0;
const ztaFrontWindow = (u: number): FeatureWindow => ({
  u, w: ZTA_FRONT, y: 4.35, width: 0.9, height: 1.65, axis: "w", flip: true,
  columns: 1, rows: 3, trim: 0.08, mullion: 0.045, trimTone: "white", glassTone: "towerGlassPale",
});
const ztaBayUpper = (u: number, w: number, width: number, columns: number, turn = 0): FeatureWindow => ({
  u, w, y: 4.25, width, height: 1.65, axis: "w", flip: true, turn,
  columns, rows: 2, trim: 0.09, mullion: 0.055, trimTone: "white", glassTone: "towerGlassPale",
});
const ztaRoundArch = (u: number, w: number, flip: boolean, width = 1.55, height = 2.25, turn = 0, columns = 2): FeatureWindow => ({
  u, w, y: 0.72, width, height, axis: "w", flip, turn, arch: 0.55, roundTop: true,
  columns, rows: 2, trim: 0.1, mullion: 0.055, trimTone: "white", glassTone: "towerGlass",
});
const ztaRailSpan = (u0: number, u1: number): Slab[] => [
  { u: [u0, u1], w: [20.43, 20.55], y0: 4.38, h: 0.055, tone: "iron" },
  { u: [u0, u1], w: [20.43, 20.55], y0: 4.78, h: 0.075, tone: "iron" },
  ...Array.from({ length: Math.floor((u1 - u0) / 0.28) + 1 }, (_, i): Slab => {
    const u = u0 + i * 0.28;
    return { u: [u - 0.018, u + 0.018], w: [20.44, 20.54], y0: 4.02, h: 0.82, tone: "iron" };
  }),
];
const ZETA_TAU_ALPHA = house({
  levels: 2, floorHeight: 3.6,
  massing: {
    grid: 59.5, baseH: 0.6,
    volumes: [
      { u: [-392.0, -381.6], w: [ZTA_FRONT, ZTA_REAR_MAIN], eave: 7.1, roof: "gable", ridge: 2.2, ridgeAlong: "w", roofColor: "lambdaSlate", facade: "brick_tridelt", floors: 2, omitBands: true, smoothRoof: true },
      { u: [-399.05, -392.9], w: [20.5, 28.15], chamfer: 2.0, eave: 7.1, roof: "flat", roofColor: "lambdaSlate", facade: "brick_tridelt", floors: 2, omitBands: true, bands: [6.78],
        turretRoof: [[0.42, 0.94, "lambdaSlate"], [1.18, 0.24, "lambdaSlate"], [1.21, 0, "lambdaSlate"]] },
      { u: [-396.35, -392.0], w: [25.5, 31.2], eave: 7.0, roof: "flat", roofColor: "membrane", facade: "brick_tridelt", floors: 2, omitBands: true },
      { u: [-396.75, -392.0], w: [39.1, 46.6], eave: 7.0, roof: "gable", ridge: 1.8, ridgeAlong: "u", roofColor: "lambdaSlate", facade: "brick_tridelt", floors: 2, omitBands: true, smoothRoof: true },
      { u: [-396.0, -381.6], w: [46.6, ZTA_SOUTH], eave: 4.2, roof: "flat", roofColor: "membrane", facade: "brick_tridelt", floors: 1, omitBands: true },
    ],
    porticos: [{ u: -388.0, w: ZTA_FRONT, axis: "w", flip: true, width: 7.6, depth: 2.0, base: 0.6, eave: 3.9, ridge: 0, columns: 4, cornice: true, entablatureTone: "white", columnScale: 0.56 }],
    slabs: [
      // raised stone terrace and broad low steps through the retaining-wall opening
      { u: [-391.8, -384.2], w: [20.6, ZTA_FRONT], y0: 0.42, h: 0.22, tone: "stone", foundation: true },
      { u: [-389.3, -386.8], w: [21.55, 22.25], y0: 0.34, h: 0.16, tone: "paving" },
      { u: [-389.3, -386.8], w: [20.85, 21.55], y0: 0.18, h: 0.15, tone: "paving" },
      { u: [-389.3, -386.8], w: [20.15, 20.85], y0: 0.04, h: 0.14, tone: "paving" },
      // rough stone retaining wall, split at the central steps
      { u: [-399.4, -389.45], w: [19.48, 19.92], onGround: true, h: 0.95, tone: "cobble2", cap: true, capTone: "stone", ashlar: true },
      { u: [-386.65, -381.35], w: [19.48, 19.92], onGround: true, h: 0.95, tone: "cobble2", cap: true, capTone: "stone", ashlar: true },
      // pale cornice strips at the front, bay, rear wing, and low membrane roof
      { u: [-392.0, -381.6], w: [22.47, 22.66], y0: 6.92, h: 0.28, tone: "white" },
      { u: [-398.55, -393.35], w: [20.42, 20.62], y0: 6.92, h: 0.28, tone: "white" },
      { u: [-396.1, -381.6], w: [ZTA_SOUTH - 0.08, ZTA_SOUTH + 0.08], y0: 3.9, h: 0.3, tone: "white" },
      { u: [-396.8, -392.0], w: [46.48, 46.68], y0: 6.9, h: 0.25, tone: "white" },
      // upper black balcony rails and square white posts
      ...ztaRailSpan(-391.7, -384.3),
      ...[-391.7, -389.2, -386.8, -384.3].map((u): Slab => ({ u: [u - 0.09, u + 0.09], w: [20.40, 20.60], y0: 3.9, h: 2.9, tone: "white" })),
      // slim white downspouts at the major front joints
      ...[-392.0, -384.15, -381.75].map((u): Slab => ({ u: [u - 0.045, u + 0.045], w: [22.48, 22.66], y0: 0.6, h: 6.35, tone: "white" })),
      ...[-393.35, -398.55].map((u): Slab => ({ u: [u - 0.045, u + 0.045], w: [20.42, 20.62], y0: 0.6, h: 6.35, tone: "white" })),
    ],
    pavements: [
      { points: [[-399.2, 20.0], [-381.5, 20.0], [-381.5, 22.5], [-399.2, 22.5]], y: 0.48, tone: "lawn", foundation: true },
    ],
    featureWindows: [
      // promenade gable windows behind the upper balcony
      ztaFrontWindow(-390.35), ztaFrontWindow(-388.15), ztaFrontWindow(-385.95),
      { u: -388.15, w: ZTA_FRONT, y: 6.95, width: 0.9, height: 0.9, axis: "w", flip: true, round: true, trim: 0.1, mullion: 0.045, trimTone: "white", glassTone: "towerGlassPale" },
      // three broad faces of the canted front bay, grouped rectangular upper windows over round lower arches
      ztaBayUpper(-398.05, 21.5, 1.18, 2, -45), ztaRoundArch(-398.05, 21.5, true, 1.18, 2.25, -45),
      ztaBayUpper(-395.975, 20.5, 1.62, 4), ztaRoundArch(-395.975, 20.5, true, 1.62, 2.35, 0, 3),
      ztaBayUpper(-393.9, 21.5, 1.18, 2, 45), ztaRoundArch(-393.9, 21.5, true, 1.18, 2.25, 45),
      // conservative green/rear elevation: four verified lower arches and a restrained upper row over the low wing
      ...[-393.6, -390.6, -387.6, -384.6].map((u): FeatureWindow => ztaRoundArch(u, ZTA_SOUTH, false, 1.7, 2.55)),
      ...[-390.7, -388.2, -385.7].map((u): FeatureWindow => ({
        u, w: ZTA_REAR_MAIN, y: 4.75, width: 0.82, height: 1.35, axis: "w",
        columns: 1, rows: 2, trim: 0.075, mullion: 0.045, trimTone: "white", glassTone: "towerGlassPale",
      })),
      // sparse narrow side lights on the rear cross-wing, supported by the 2019 side evidence
      ...[31.8, 35.2, 39.4, 43.0].flatMap((w): FeatureWindow[] => [
        { u: -396.75, w, y: 1.05, width: 0.65, height: 1.35, flip: true, columns: 1, rows: 2, trim: 0.065, mullion: 0.04, trimTone: "white", glassTone: "towerGlassPale" },
        { u: -396.75, w, y: 4.45, width: 0.65, height: 1.35, flip: true, columns: 1, rows: 2, trim: 0.065, mullion: 0.04, trimTone: "white", glassTone: "towerGlassPale" },
      ]),
    ],
    signs: [
      { u: -388.15, w: ZTA_FRONT - 0.08, y0: 6.15, width: 1.35, height: 0.48, axis: "w", flip: true, text: "ZTA", bg: "transparent", fg: "#211d1b", fontScale: 1.15 },
    ],
    doors: [{ u: -386.55, w: ZTA_FRONT, y: 0.62, width: 1.2, height: 2.25, axis: "w", flip: true, glazed: true }],
  },
});

// NPHC House (2019): collective three-level house on the detailed ArcGIS wall footprint. The high-w end is the verified
// entrance frontispiece; red-brown brick upper floors sit over a buff ground floor with a pale horizontal course. The pointed
// entry, NPHC tablet, 200E numerals, and eight rows of organization letters are evidence fitted. Openings on uncertain faces stay sparse.
const NPHC_MAIN_OUTLINE: [number, number][] = [
  [-360.28, 15.93], [-360.35, 26.72], [-359.50, 26.73], [-359.53, 30.49], [-358.17, 30.31], [-358.19, 34.58],
  [-359.59, 34.37], [-359.63, 38.11], [-360.54, 38.10], [-375.77, 37.96], [-375.57, 15.80], [-372.83, 15.82],
  [-372.83, 14.88], [-370.11, 14.91], [-370.29, 13.69], [-365.61, 13.73], [-365.82, 14.94], [-363.05, 14.95], [-363.09, 15.91],
];
const NPHC_FRONT = 47.58;
const nphcWindow = (u: number, w: number, y: number, width: number, height: number, axis: "u" | "w", flip = false, columns = 1): FeatureWindow => ({
  u, w, y, width: width * 0.86, height, axis, flip, columns, rows: 2,
  trim: 0.075, mullion: 0.04, trimTone: "stone", glassTone: "glass",
});
const nphcFrontWindows = (y: number): FeatureWindow[] => [
  nphcWindow(-366.95, NPHC_FRONT, y, 1.28, 2.0, "w", false, 2),
  nphcWindow(-364.15, NPHC_FRONT, y, 0.68, 2.0, "w"),
  nphcWindow(-361.45, NPHC_FRONT, y, 1.28, 2.0, "w", false, 2),
];
const nphcLetterRows = ["ΑΦΑ", "ΑΚΑ", "ΚΑΨ", "ΩΨΦ", "ΔΣΘ", "ΦΒΣ", "ΖΦΒ", "ΣΓΡ"];
const nphcArcWall = (): Slab[] => {
  const out: Slab[] = [];
  const cu = -365.2, cw = 55.1, r = 5.2;
  for (let i = 0; i < 7; i++) {
    const am = (25 + i * 18) * Math.PI / 180;
    const u = cu + r * Math.cos(am), w = cw + r * Math.sin(am);
    const len = 2.05;
    out.push({ u: [u - len / 2, u + len / 2], w: [w - 0.24, w + 0.24], onGround: true, h: 0.48, turn: 90 - (25 + i * 18), tone: "cobble2", ashlar: true });
  }
  return out;
};
const NPHC = house({
  levels: 3, floorHeight: 3.9,
  massing: {
    grid: 58.9, baseH: 0,
    volumes: [
      { u: [-375.8, -358.1], w: [13.65, 38.12], outline: NPHC_MAIN_OUTLINE, eave: 11.7, roof: "hip", ridge: 2.8, ridgeAlong: "w", roofColor: "lambdaSlate",
        facade: "brick_nphc_dark", groundFacade: "brick_nphc_buff", floors: 3, omitBands: true, bands: [3.82], smoothRoof: true },
      { u: [-368.4, -360.6], w: [38.02, NPHC_FRONT], eave: 11.25, roof: "gable", ridge: 1.1, ridgeAlong: "w", roofColor: "lambdaSlate",
        facade: "brick_nphc_dark", groundFacade: "brick_nphc_buff", floors: 3, omitBands: true, bands: [3.82], smoothRoof: true },
    ],
    slabs: [
      // buff entry frontispiece, its coping, tablet, and small projecting stone surround backing
      { u: [-367.35, -362.95], w: [47.52, 48.04], y0: 0, h: 5.15, facade: "brick_nphc_buff" },
      { u: [-367.48, -362.82], w: [47.48, 48.10], y0: 5.15, h: 0.24, tone: "stone" },
      { u: [-366.63, -363.67], w: [48.04, 48.13], y0: 3.78, h: 0.82, tone: "stone" },
      // shallow entry terrace and two broad steps
      { u: [-368.15, -362.15], w: [48.04, 50.0], y0: 0.30, h: 0.16, tone: "paving", foundation: true },
      { u: [-368.0, -362.3], w: [50.0, 50.48], y0: 0.15, h: 0.15, tone: "paving", foundation: true },
      { u: [-367.8, -362.5], w: [50.48, 50.96], y0: 0.0, h: 0.15, tone: "paving", foundation: true },
      // slim black handrails beside the steps
      { u: [-368.18, -368.08], w: [48.7, 50.8], y0: 0.55, h: 0.07, tone: "iron" },
      { u: [-362.3, -362.2], w: [48.7, 50.8], y0: 0.55, h: 0.07, tone: "iron" },
      ...nphcArcWall(),
      // pale eave fascia strips clearest on the entry end and long high-u face
      { u: [-368.45, -360.55], w: [47.48, 47.68], y0: 11.08, h: 0.15, tone: "white" },
      { u: [-360.48, -360.28], w: [15.8, 38.0], y0: 11.52, h: 0.15, tone: "white" },
      { u: [-375.72, -375.52], w: [15.8, 37.8], y0: 11.52, h: 0.15, tone: "white" },
    ],
    pavements: [
      { points: [[-368.5, 48.2], [-362.0, 48.2], [-361.2, 53.7], [-369.2, 53.7]], tone: "paving" },
      { points: [[-371.0, 48.2], [-368.6, 48.2], [-369.2, 53.7], [-371.5, 53.7]], tone: "mulch" },
      { points: [[-362.0, 48.2], [-359.7, 48.2], [-358.9, 53.7], [-361.2, 53.7]], tone: "mulch" },
    ],
    featureWindows: [
      // entry-end face, supported by the completed front oblique
      ...nphcFrontWindows(4.45), ...nphcFrontWindows(8.1),
      nphcWindow(-364.15, NPHC_FRONT, 10.38, 0.34, 0.82, "w"),
      nphcWindow(-367.82, NPHC_FRONT, 0.88, 0.68, 1.75, "w"),
      // main high-w end wall is the continuous organization-letter panel in the verified front evidence.
      // high-u long face, matched to the rear/green construction view and ArcGIS wall jogs
      ...[18.5, 23.5].flatMap((w): FeatureWindow[] => [
        nphcWindow(-360.30, w, 4.45, 1.15, 1.9, "u", false, 2), nphcWindow(-360.30, w, 8.1, 1.15, 1.9, "u", false, 2),
      ]),
      ...[28.5, 36.2].flatMap((w): FeatureWindow[] => [
        nphcWindow(-359.55, w, 4.45, 1.15, 1.9, "u", false, 2), nphcWindow(-359.55, w, 8.1, 1.15, 1.9, "u", false, 2),
      ]),
      nphcWindow(-358.18, 32.3, 4.45, 1.15, 1.9, "u", false, 2), nphcWindow(-358.18, 32.3, 8.1, 1.15, 1.9, "u", false, 2),
      nphcWindow(-360.30, 21.0, 0.9, 0.72, 1.7, "u"), nphcWindow(-359.55, 34.0, 0.9, 0.72, 1.7, "u"),
      // extension high-u side, sparse narrow openings visible on the completed front oblique
      ...[41.2, 44.7].flatMap((w): FeatureWindow[] => [
        nphcWindow(-360.58, w, 4.55, 0.7, 1.8, "u"), nphcWindow(-360.58, w, 8.1, 0.7, 1.8, "u"),
      ]),
      // low-u face is thinner in evidence, so only a restrained residential rhythm is fitted
      ...[19.0, 25.0, 31.0].flatMap((w): FeatureWindow[] => [
        nphcWindow(-375.62, w, 4.45, 0.72, 1.85, "u", true), nphcWindow(-375.62, w, 8.1, 0.72, 1.85, "u", true),
      ]),
    ],
    hoods: [
      { u: -365.15, w: 48.15, y: 0.16, width: 3.12, height: 3.58, axis: "w", pointed: true, frameTone: "stone", panel: "iron",
        opening: { width: 2.24, spring: 1.82, height: 3.12, orders: 2, step: 0.16, depthStep: 0.11, soffit: 0.42, soffitTone: "iron" } },
    ],
    signs: [
      { u: -365.15, w: 48.16, y0: 3.92, width: 2.2, height: 0.5, axis: "w", text: "NPHC", bg: "transparent", fg: "#302e2a", fontScale: 1.2 },
      { u: -366.95, w: 48.17, y0: 1.34, width: 0.64, height: 0.26, axis: "w", text: "200E", bg: "transparent", fg: "#181714", fontScale: 0.58 },
      ...nphcLetterRows.map((text, i) => ({
        u: -372.1, w: 38.2, y0: 9.7 - i * 0.78, width: 2.35, height: 0.7, axis: "w" as const,
        text: [...text].join(" "), bg: "transparent", fg: "#f1ede4", fontScale: 1.45, twoSided: true,
      })),
    ],
    doors: [{ u: -365.15, w: 48.13, y: 0.38, width: 1.62, height: 2.58, axis: "w", arch: 0.72, pointed: true, glazed: true, paint: "navy" }],
  },
});

export const GREEK_MID: Record<string, Override> = {
  "way/544597215": PI_BETA_PHI,
  "way/544597216": SIGMA_NU,
  "way/856050857": ZETA_TAU_ALPHA,
  "way/856050858": NPHC,
};

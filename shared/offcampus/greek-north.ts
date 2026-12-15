import type { FeatureWindow, FittedDoor, Massing, Override, Slab, SlabTone, Stair, Tuft } from "../buildingSpecs";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// Greek row, south-west end on Vanderbilt Pl, from 25th Ave S: Sigma Chi, Chi Omega, Alpha Chi Omega, Alpha Delta Pi.
// References: data/reference/greek-north (Street View Jan 2025, Maps satellite). Each massing uses its own lidar grid bearing
// (about 59 degrees), so +u runs east-north-east along the row and +w faces the street (south-south-east). The rears were not
// seen (no Street View on the campus path), so they follow the satellite and lidar only. Letters, banners and crests are left out.

const house = (massing: Massing, extra: Partial<Override> = {}): Override => ({
  family: "F7", recipe: "greek-north", levels: 2, floorHeight: 3.1, wall: "brick_warm", trim: "white_column", roof: "gable", parapet: false,
  parts: [], confidence: "medium", needsPhoto: false, massing, ...extra,
});

const post = (u: number, w: number, h: number, tone: SlabTone, size = 0.4, y0 = 0): Slab =>
  ({ u: [u - size / 2, u + size / 2], w: [w - size / 2, w + size / 2], y0, h, tone });
/** Door or window on a +w (street) face at w. */
const door = (u: number, w: number, width: number, height: number, extra: Partial<FittedDoor> = {}): FittedDoor =>
  ({ u, w, y: 0, width, height, axis: "w", ...extra });
const win = (u: number, w: number, y: number, width: number, height: number, extra: Partial<FeatureWindow> = {}): FeatureWindow =>
  ({ u, w, y, width, height, axis: "w", ...extra });
/** Entrance steps climbing toward -w onto a front at w. */
const steps = (u: number, w: number, width: number, rise: number): Stair => ({ u, w, width, axis: "w", rise, light: true });

// Sigma Chi (way/544597246), grid 59, at the corner of 25th Ave S. A one-storey flat-roofed block with windowless fluted
// cream panel walls (west wall on 25th Ave S) and a white square-column colonnade across the street front over a terrace.
// Lidar: 6 m flat over the whole roof. The 9 to 10 m strip on the west edge and the 14 to 15 m patch near the east end are
// treated as tree canopy, not roof: the west one sits under the crape myrtles that overhang that wall, and a 15 m mass
// 13 m behind the front would show above the colonnade in sigmachi-sv-front-far-h315, where only sky and trees are seen.
const SC_FRONT = 110.6; // wall behind the colonnade
const SC_PORCH = 115.3; // colonnade line (OSM footprint edge)
const SC_COLUMNS = [-480.2, -476.8, -473.4, -470.0, -466.6, -463.2, -459.8];
const SIGMA_CHI = house({
  grid: 59, baseH: 0,
  volumes: [
    { u: [-482, -458.4], w: [87.3, SC_FRONT], eave: 6.2, roof: "flat", solidWall: "towerConcrete", roofColor: "bronze" },
  ],
  slabs: [
    { u: [-481.2, -459.2], w: [SC_FRONT, SC_PORCH + 0.3], y0: 5.5, h: 0.7, tone: "white" }, // colonnade roof and fascia, flush with the main roof (nothing shows above it in the photos)
    ...SC_COLUMNS.map((u) => post(u, SC_PORCH - 0.1, 5.5, "white", 0.5)),
    { u: [-482, -481.2], w: [SC_FRONT, SC_PORCH + 0.3], h: 6.2, tone: "white" }, // closed west end of the porch
    { u: [-459.2, -458.4], w: [SC_FRONT, SC_PORCH + 0.3], h: 6.2, tone: "white" }, // closed east end
    { u: [-481.2, -459.2], w: [SC_FRONT, SC_FRONT + 0.06], y0: 0.3, h: 5.2, tone: "white" }, // white painted wall under the porch
    { u: [-481.2, -459.2], w: [SC_FRONT, SC_PORCH + 0.3], h: 0.3, tone: "patio" }, // porch floor
    { u: [-481.5, -460], w: [SC_PORCH + 0.3, 119.5], h: 0.15, tone: "patio" }, // front terrace, satellite
    { u: [-481.5, -472.2], w: [119.5, 120.0], h: 0.7, tone: "white" }, // low white terrace walls with a gap for the walk
    { u: [-468.8, -460], w: [119.5, 120.0], h: 0.7, tone: "white" },
    { u: [-481.5, -481.0], w: [SC_PORCH + 0.3, 119.5], h: 0.7, tone: "white" },
    { u: [-470, -465], w: [95, 99], y0: 6.2, h: 0.8, tone: "towerConcrete" }, // rooftop units, satellite
  ],
  doors: [door(-470.5, SC_FRONT + 0.06, 1.8, 2.6, { glazed: true }), door(-475.6, SC_FRONT + 0.06, 1.0, 2.4, { glazed: true }), door(-465.2, SC_FRONT + 0.06, 1.0, 2.4, { glazed: true })],
  featureWindows: [-478.4, -473.4, -467.8, -462.0].map((u) => win(u, SC_FRONT + 0.06, 0.9, 1.6, 2.0)),
}, { levels: 1, floorHeight: 6.2, wall: "concrete", roof: "flat" });

// Chi Omega (way/544597244), grid 59.3. Warm white painted masonry over the OSM outline. The roof is a flat membrane
// at the lidar height. The street front is one tall level because the baked base is the lower rear grade; the rear reads as
// two levels. Side elevations are poorly evidenced, so they stay plain rather than receiving invented bays.
const CO_FRONT = 112.7;
const CO_U: [number, number] = [-449.2, -430.3];
const CO_W: [number, number] = [94.5, CO_FRONT];
// Same perimeter with the one-storey rear garden-room projection removed; that projection is modeled as its own low volume.
const CO_MAIN_OUTLINE: [number, number][] = [
  [-449.1, 112.5], [-449.2, 107.7], [-448.4, 107.7], [-448.4, 96.3], [-442.9, 96.3], [-436.8, 96.2],
  [-430.7, 96.4], [-430.8, 107.0], [-430.3, 107.0], [-430.3, 112.6], [-447.5, 112.7], [-447.5, 112.3],
];
const CO_FRONT_WINDOWS = [-447.1, -445.0, -442.8, -436.4, -434.2, -432.1];
const coSconce = (u: number): Slab[] => [
  { u: [u - 0.055, u + 0.055], w: [113.60, 113.70], y0: 3.72, h: 0.38, tone: "iron" },
  { u: [u - 0.095, u + 0.095], w: [113.66, 113.78], y0: 3.48, h: 0.18, tone: "glass" },
];
const coFrontSills = (): Slab[] => CO_FRONT_WINDOWS.map((u): Slab =>
  ({ u: [u - 0.66, u + 0.66], w: [112.72, 113.03], y0: 2.42, h: 0.14, tone: "white" }));
const coFrontMuntins = (): Slab[] => CO_FRONT_WINDOWS.flatMap((u): Slab[] => [
  { u: [u - 0.45, u + 0.45], w: [112.91, 112.98], y0: 4.60, h: 0.40, tone: "chiomegaGlass" },
  { u: [u - 0.50, u + 0.50], w: [112.90, 112.97], y0: 4.52, h: 0.045, tone: "white" },
]);
const coDownspout = (u: number): Slab => ({ u: [u - 0.045, u + 0.045], w: [112.72, 112.86], y0: 1.0, h: 4.45, tone: "white" });
// Slab glazing is deliberate at the entry and rear garden room: the fitted-door clearance rules otherwise erase adjacent lights.
const coEntryGlazing = (): Slab[] => [
  // Warm amber sidelights with a continuous white casing.
  { u: [-440.92, -440.52], w: [112.70, 112.80], y0: 2.52, h: 1.92, tone: "chiomegaGlass" },
  { u: [-438.68, -438.28], w: [112.70, 112.80], y0: 2.52, h: 1.92, tone: "chiomegaGlass" },
  { u: [-440.99, -440.92], w: [112.78, 112.87], y0: 2.45, h: 2.06, tone: "white" },
  { u: [-440.52, -440.45], w: [112.78, 112.87], y0: 2.45, h: 2.06, tone: "white" },
  { u: [-438.75, -438.68], w: [112.78, 112.87], y0: 2.45, h: 2.06, tone: "white" },
  { u: [-438.28, -438.21], w: [112.78, 112.87], y0: 2.45, h: 2.06, tone: "white" },
  { u: [-440.99, -438.21], w: [112.78, 112.87], y0: 4.44, h: 0.09, tone: "white" },
  // Stepped shallow-arch fanlight, warm and luminous in the verified evening photograph.
  { u: [-440.30, -438.90], w: [112.82, 112.91], y0: 4.42, h: 0.35, tone: "chiomegaGlass" },
  { u: [-440.18, -439.02], w: [112.82, 112.91], y0: 4.77, h: 0.15, tone: "chiomegaGlass" },
  { u: [-440.00, -439.20], w: [112.82, 112.91], y0: 4.92, h: 0.06, tone: "chiomegaGlass" },
  { u: [-440.34, -438.86], w: [112.78, 112.87], y0: 4.36, h: 0.07, tone: "white" },
  { u: [-440.34, -438.86], w: [112.78, 112.87], y0: 4.96, h: 0.06, tone: "white" },
  ...[-439.98, -439.60, -439.22].map((u): Slab => ({ u: [u - 0.028, u + 0.028], w: [112.90, 112.96], y0: 4.42, h: 0.56, tone: "white" })),
  // Panel seams on the red double door.
  { u: [-439.625, -439.575], w: [112.82, 112.87], y0: 2.52, h: 1.96, tone: "calhounLine" },
  { u: [-440.22, -438.98], w: [112.82, 112.87], y0: 3.25, h: 0.035, tone: "calhounLine" },
  { u: [-440.22, -438.98], w: [112.82, 112.87], y0: 4.05, h: 0.035, tone: "calhounLine" },
]
const coRearGlazing = (): Slab[] => {
  const frames = [-441.90, -440.80, -439.70, -438.60, -437.50];
  const bays = frames.slice(0, -1).map((a, i): [number, number] => [a + 0.055, frames[i + 1]! - 0.055]);
  return [
    ...bays.map(([u0, u1]): Slab => ({ u: [u0, u1], w: [94.36, 94.50], y0: 0.38, h: 2.02, tone: "chiomegaRearGlass" })),
    { u: [-441.95, -437.45], w: [94.25, 94.37], y0: 2.30, h: 0.13, tone: "white" },
    { u: [-441.95, -437.45], w: [94.25, 94.37], y0: 0.28, h: 0.13, tone: "white" },
    { u: [-441.95, -437.45], w: [94.25, 94.37], y0: 1.91, h: 0.11, tone: "white" },
    { u: [-441.95, -437.45], w: [94.25, 94.37], y0: 0.92, h: 0.08, tone: "white" },
    ...frames.map((u): Slab => ({ u: [u - 0.045, u + 0.045], w: [94.24, 94.38], y0: 0.31, h: 2.10, tone: "white" })),
  ];
}
// Short terrain-grounded pieces approximate the two curved low stone retaining edges without the tall end walls one long box creates.
const coRetaining = (line: [number, number][]): Slab[] => line.slice(1).flatMap((b, i): Slab[] => {
  const a = line[i]!;
  return [0, 1].map((part): Slab => {
    const t0 = part / 2, t1 = (part + 1) / 2;
    const au = a[0] + (b[0] - a[0]) * t0, aw = a[1] + (b[1] - a[1]) * t0;
    const bu = a[0] + (b[0] - a[0]) * t1, bw = a[1] + (b[1] - a[1]) * t1;
    const u = (au + bu) / 2, w = (aw + bw) / 2, half = Math.hypot(bu - au, bw - aw) / 2 + 0.04;
    return { u: [u - half, u + half], w: [w - 0.18, w + 0.18], h: 0.40, turn: (Math.atan2(bw - aw, bu - au) * 180) / Math.PI, tone: "stone", onGround: true, cap: true };
  });
});
const CHI_OMEGA = house({
  grid: 59.3, baseH: 0,
  volumes: [
    { u: CO_U, w: CO_W, outline: CO_MAIN_OUTLINE, eave: 6.5, roof: "flat", roofColor: "membrane", facade: "brick_chiomega_plain", bands: [], coping: true, floors: 2 },
    // One-storey glazed garden room projecting north from the rear wall. OSM only proves the footprint; its low roofline is clear in the 2016 rear view.
    { u: [-441.5, -438.2], w: [94.5, 96.3], eave: 2.78, roof: "flat", roofColor: "membrane", facade: "brick_chiomega_plain", bands: [], coping: true, floors: 0 },
    // Narrow dark sloped perimeter strips visible above the street parapet and around the membrane in Google Earth.
  ],
  slabs: [
    // Deep ceremonial portico: two smooth rounded columns carry a full-depth entablature, with shallow pilasters at the recessed rear wall.
    { u: [-441.48, -441.02], w: [112.68, 112.82], y0: 2.05, h: 2.95, tone: "chiomegaShade" },
    { u: [-438.18, -437.72], w: [112.68, 112.82], y0: 2.05, h: 2.95, tone: "chiomegaShade" },
    { u: [-441.65, -437.55], w: [112.72, 113.80], y0: 2.30, h: 0.12, tone: "stone" },
    { u: [-441.90, -437.30], w: [113.80, 114.12], y0: 2.16, h: 0.12, tone: "stone" },
    { u: [-441.90, -437.30], w: [114.12, 114.44], y0: 2.04, h: 0.12, tone: "stone" },
    { u: [-441.90, -437.30], w: [114.44, 114.76], y0: 1.92, h: 0.12, tone: "stone" },
    { u: [-441.12, -438.08], w: [112.76, 113.82], y0: 4.96, h: 0.10, tone: "chiomegaSoffit" },
    { u: [-442.38, -436.82], w: [112.66, 113.90], y0: 5.06, h: 0.39, tone: "chiomegaTrim" },
    ...coSconce(-441.12), ...coSconce(-438.08), ...coFrontSills(), ...coFrontMuntins(), ...coEntryGlazing(), coDownspout(-448.05), coDownspout(-430.85),
    // White roof edge and canopy over the rear garden-room glazing.
    { u: [-442.0, -437.35], w: [93.76, 94.66], y0: 2.48, h: 0.30, tone: "white" },
    ...coRearGlazing(),
    // Warm rear roofline fascia visible as a clean horizontal edge in the 2016 elevation.
    { u: [-448.0, -430.9], w: [94.34, 94.62], y0: 6.08, h: 0.18, tone: "chiomegaTrim" },
    // Small light-colored roof penetrations visible over the rear parapet. Exact roof plant layout is only partly visible.
    { u: [-442.4, -441.9], w: [100.4, 100.9], y0: 6.5, h: 0.35, tone: "white" },
    { u: [-439.9, -439.35], w: [102.1, 102.65], y0: 6.5, h: 0.32, tone: "white" },
    { u: [-436.9, -436.45], w: [104.0, 104.5], y0: 6.5, h: 0.28, tone: "white" },
    // Pale glazed rear door under the green awning; the fitted leaf is hidden because stock glass reads too blue.
    { u: [-443.48, -442.62], w: [96.22, 96.34], y0: 0.35, h: 1.72, tone: "chiomegaRearGlass" },
    { u: [-443.58, -442.52], w: [96.20, 96.36], y0: 2.02, h: 0.10, tone: "white" },
    { u: [-443.58, -442.52], w: [96.20, 96.36], y0: 0.28, h: 0.10, tone: "white" },
    { u: [-443.58, -443.48], w: [96.20, 96.36], y0: 0.30, h: 1.82, tone: "white" },
    { u: [-442.62, -442.52], w: [96.20, 96.36], y0: 0.30, h: 1.82, tone: "white" },
    { u: [-443.05, -442.99], w: [96.19, 96.37], y0: 0.34, h: 1.72, tone: "white" },
    // Dense low evergreen hedges verified across the front, broken at the entrance walk and kept below the sills.
    { u: [-447.9, -442.65], w: [112.95, 113.42], h: 0.14, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-436.55, -431.25], w: [112.95, 113.42], h: 0.14, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-442.65, -441.55], w: [112.98, 113.38], h: 0.12, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-437.65, -436.55], w: [112.98, 113.38], h: 0.12, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    // Low stone retaining edges in the rear lawn, visible in 2016. Their exact curved plan is uncertain, so these are conservative straight lengths.
    ...coRetaining([[-432.9, 92.0], [-432.55, 90.1], [-432.45, 88.2], [-432.55, 86.3], [-432.7, 84.4], [-433.05, 82.4], [-433.45, 80.5]]),
    ...coRetaining([[-446.45, 91.0], [-446.75, 89.1], [-446.9, 87.2], [-446.78, 85.2], [-446.55, 83.3], [-446.1, 81.4], [-445.7, 79.6]]),
  ],
  pavements: [
    { points: [[-443.4, 91.9], [-436.8, 91.9], [-436.8, 96.2], [-443.4, 96.2]], y: 0.06, tone: "paving", foundation: true, finish: "jointed" },
  ],
  walks: [{ points: [[-439.6, 132.4], [-439.6, 114.82]], width: 1.35, tone: "sidewalk" }],
  tufts: [
    ...([[-432.8, 90.5], [-432.55, 86.6], [-433.0, 82.7], [-446.6, 89.4], [-446.75, 85.3], [-446.1, 81.4], [-442.25, 94.7], [-437.05, 94.7], [-443.85, 95.3], [-436.15, 95.2]] as [number, number][]).map(([u, w], i): Tuft =>
      ({ u, w, h: 0.38, r: 0.34, seed: 41 + i })),
  ],
  classicalColumns: [
    { u: -441.25, w: 113.58, base: 2.42, height: 2.62, radius: 0.26, tone: "white", capitalTone: "white" },
    { u: -437.95, w: 113.58, base: 2.42, height: 2.62, radius: 0.26, tone: "white", capitalTone: "white" },
  ],
  roofStrips: [
    { u: -439.25, width: 0.14, w: [101.4, 109.0], y: [6.54, 6.53], tone: "chiomegaRoofDark" },
    { u: -438.30, width: 0.12, w: [102.3, 108.3], y: [6.54, 6.53], tone: "chiomegaRoofDark" },
  ],
  roofPatches: [
    // Irregular dark perimeter slopes/edge zones from the overhead evidence, represented as zero-thickness roof planes so they cannot z-fight the parapet.
    { points: [[-448.7, 110.9], [-442.2, 110.9], [-442.0, 112.45], [-448.5, 112.45]], y: 6.52, tone: "chiomegaRoofDark" },
    { points: [[-437.0, 110.9], [-430.8, 110.85], [-430.7, 112.40], [-437.2, 112.45]], y: 6.52, tone: "chiomegaRoofDark" },
    { points: [[-448.2, 96.25], [-430.9, 96.25], [-430.9, 94.85], [-448.3, 94.85]], y: 6.52, tone: "chiomegaRoofDark" },
    { points: [[-449.0, 107.6], [-447.8, 107.6], [-448.2, 96.4], [-449.0, 96.5]], y: 6.52, tone: "chiomegaRoofDark" },
    { points: [[-431.4, 107.0], [-430.5, 107.0], [-430.8, 96.5], [-431.6, 96.6]], y: 6.52, tone: "chiomegaRoofDark" },
    // Broad membrane patching, broken into irregular evidence-shaped fields rather than rectangular overlays.
    { points: [[-444.0, 100.2], [-441.3, 100.0], [-440.7, 104.6], [-443.3, 105.4], [-444.4, 103.0]], y: 6.515, tone: "chiomegaRoofPatch" },
    { points: [[-436.4, 102.0], [-434.2, 102.4], [-434.5, 107.8], [-436.0, 108.2], [-436.7, 105.0]], y: 6.515, tone: "chiomegaRoofPatch" },
    { points: [[-440.8, 105.2], [-438.0, 105.0], [-437.7, 108.5], [-440.3, 108.9]], y: 6.515, tone: "chiomegaRoofPatch" },
  ],
  roundAwnings: [{ u: -443.05, w: 96.30, axis: "w", flip: true, y: 2.22, width: 2.10, projection: 0.92, rise: 0.72, tone: "umbrellaGreen" }],
  doors: [
    door(-439.6, CO_FRONT + 0.04, 1.45, 2.2, { painted: true, y: 2.42 }),
    door(-439.8, 94.46, 1.15, 2.15, { flip: true, glazed: true, y: 0.08, visual: false }),
    door(-443.05, 96.27, 0.95, 2.05, { flip: true, glazed: true, y: 0.08, visual: false }),
  ],
  featureWindows: [
    // Six paired front sash groups, each with a high transom bar. Their positions are symmetrical around the entry bay.
    ...CO_FRONT_WINDOWS.map((u) => win(u, CO_FRONT + 0.03, 2.50, 1.18, 2.62, { columns: 1, profile: "chiomegaSash", trimTone: "white", glassTone: "chiomegaWindowGlass", depth: 0.16, recessedFrame: true })),
    // Fan transom and narrow side lights in the recessed entry. The left side light is partly occluded in the sources.
    // Rear upper row, four narrow double-hung windows verified in the 2016 view.
    ...[-444.3, -440.5, -437.9, -434.5].map((u) => win(u, 96.27, 3.42, 0.90, 1.62, { flip: true, columns: 1, trimTone: "white", glassTone: "chiomegaRearGlass", recessedFrame: true, depth: 0.12 })),
    // Rear garden-room glazing and one small lower window visible east of it.
    win(-436.55, 96.27, 0.92, 0.82, 0.88, { flip: true, columns: 1, trimTone: "white", glassTone: "chiomegaRearGlass" }),
  ],
  hoods: [
    // Shallow arched panel inside the front parapet. It is painted the same white as the wall, so depth rather than color carries it.
    { u: -439.6, w: 113.77, axis: "w", y: 5.90, width: 2.70, height: 0.78, rise: 0.36, frame: 0.16, recessedRing: true, recess: 0.07, panel: "chiomegaRecess", frameTone: "chiomegaTrim" },
  ],
  parapetGables: [
    { u: -439.6, w: 113.62, axis: "w", width: 5.15, eave: 5.42, rise: 0.72, above: 0.58, apex: 0.25, kneeler: [0.72, 0.55], foot: 0.42, tone: "chiomegaTrim", copingTone: "chiomegaTrim", uncapped: true },
  ],
  signs: [
    { u: -439.6, w: 113.85, y0: 6.12, width: 0.95, height: 0.50, axis: "w", text: "X Ω", bg: "#eee8d7", fg: "#3c3c39", fontScale: 1.40 },
    { u: -441.17, w: 112.91, y0: 3.12, width: 0.28, height: 0.16, axis: "w", text: "2416", bg: "#f4f1e8", fg: "#454541", fontScale: 0.50 },
  ],
}, { levels: 2, floorHeight: 3.25, wall: "greek_vandy_paint", roof: "flat" });

// Alpha Chi Omega (way/544597243), grid 58.9. Red-brown brick over the stepped OSM footprint. The street composition is a
// central front-facing gable block with white rake boards, a vertical white louvered vent, individual pale A X O letters,
// tall narrow dark-green-framed windows, and a ground-floor clerestory ribbon above larger green-framed windows.
// A lower glazed wing sits left of the gable block; the recessed entry is right-of-center. Rear stays conservative.
// Dimensions in greek-reference-evidence/alpha-chi-omega/build_measurements.md. Letters are pre-closure evidence (chapter
// closed April 2026); banners, lawn letters, and picnic furniture are excluded as temporary.
const AXO_FRONT = 105.9;
const AXO_UPPER = [-419.6, -417.2, -414.8];
const axoWin = (u: number, w: number, y: number, width: number, height: number): FeatureWindow =>
  win(u, w, y, width, height, { columns: 1, trimTone: "axoGreen", glassTone: "towerGlassPale", depth: 0.14, recessedFrame: true });
const AXO = house({
  grid: 58.9, baseH: 0.4,
  volumes: [
    // Central front-facing gable block, about 7.5 m of row frontage.
    { u: [-420.5, -413.0], w: [94.0, AXO_FRONT], eave: 5.9, roof: "gable", ridge: 3.0, ridgeAlong: "w", roofColor: "slate", gableRake: "white", gableTrim: 0.3 },
    // Lower glazed left wing, one tall storey under a hip.
    { u: [-425.4, -420.5], w: [94.5, 106.4], eave: 3.5, roof: "hip", ridge: 1.8, ridgeAlong: "u", roofColor: "slate" },
    // Right two-storey bay with the recessed entry zone.
    { u: [-413.0, -409.0], w: [94.5, AXO_FRONT], eave: 5.9, roof: "hip", ridge: 2.2, ridgeAlong: "u", roofColor: "slate" },
    // Conservative rear mass joining the block; rear elevation is unevidenced.
    { u: [-425.4, -409.5], w: [89.6, 94.5], eave: 5.9, roof: "hip", ridge: 2.4, ridgeAlong: "u", roofColor: "slate" },
  ],
  slabs: [
    // Brick chimney behind the main ridge, left of center in the evidence.
    { u: [-419.4, -418.6], w: [97.3, 98.1], y0: 6.4, h: 2.6, tone: "brick" },
    { u: [-419.5, -418.5], w: [97.2, 98.2], y0: 8.9, h: 0.16, tone: "stone" },
    // Soldier-course brick banding between floors across the gable block front.
    { u: [-420.5, -413.0], w: [AXO_FRONT + 0.02, AXO_FRONT + 0.09], y0: 2.62, h: 0.22, tone: "brick" },
    { u: [-420.5, -413.0], w: [AXO_FRONT + 0.02, AXO_FRONT + 0.09], y0: 5.62, h: 0.22, tone: "brick" },
    // Vertical white louvered vent in the gable peak.
    { u: [-417.5, -416.9], w: [AXO_FRONT + 0.04, AXO_FRONT + 0.12], y0: 6.6, h: 2.1, tone: "white" },
    ...([7.0, 7.5, 8.0] as const).map((y): Slab => ({ u: [-417.42, -416.98], w: [AXO_FRONT + 0.12, AXO_FRONT + 0.16], y0: y, h: 0.07, tone: "iron" })),
    // Recessed shaded entry zone right-of-center.
    { u: [-413.1, -410.9], w: [AXO_FRONT - 0.7, AXO_FRONT + 0.05], y0: 0.05, h: 2.5, tone: "iron" },
    { u: [-413.1, -410.9], w: [AXO_FRONT + 0.02, AXO_FRONT + 0.14], y0: 2.42, h: 0.22, tone: "white" },
    // Dense low foundation shrubs along the front.
    { u: [-420.2, -419.2], w: [106.4, 107.2], h: 0.5, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-418.6, -417.5], w: [106.5, 107.3], h: 0.58, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-416.8, -415.8], w: [106.4, 107.2], h: 0.46, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-415.2, -414.2], w: [106.5, 107.3], h: 0.55, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
  ],
  stairs: [steps(-412.1, AXO_FRONT + 0.15, 1.8, 0.35)],
  walks: [{ points: [[-412.1, 116.0], [-411.8, 110.5], [-412.1, AXO_FRONT + 0.2]], width: 1.4, tone: "sidewalk" }],
  doors: [door(-412.1, AXO_FRONT + 0.06, 1.1, 2.2)],
  featureWindows: [
    // Three tall narrow green-framed windows across the upper gable block, white blinds in the upper sash.
    ...AXO_UPPER.map((u) => axoWin(u, AXO_FRONT + 0.04, 3.1, 0.95, 2.35)),
    // Ground-floor clerestory ribbon: wide horizontal green-framed slots.
    ...AXO_UPPER.map((u) => axoWin(u, AXO_FRONT + 0.04, 1.98, 1.45, 0.58)),
    // Larger ground-floor windows with pale closed blinds.
    ...AXO_UPPER.map((u) => axoWin(u, AXO_FRONT + 0.04, 0.68, 1.45, 1.15)),
    // Left wing: large white-trimmed glazing.
    win(-424.2, 106.44, 0.72, 1.7, 2.1, { columns: 2, trimTone: "white", glassTone: "glass", depth: 0.14, recessedFrame: true }),
    win(-422.2, 106.44, 0.72, 1.7, 2.1, { columns: 2, trimTone: "white", glassTone: "glass", depth: 0.14, recessedFrame: true }),
    // Right bay upper windows, green-framed like the center.
    axoWin(-411.0, AXO_FRONT + 0.04, 3.2, 0.95, 2.2),
    // Conservative side openings.
    { ...axoWin(-409.04, 100.0, 1.0, 0.95, 2.0), axis: "u" as const },
    { ...axoWin(-409.04, 100.0, 3.4, 0.95, 2.0), axis: "u" as const },
  ],
  signs: [
    // Individual pale serif letters, pre-closure evidence, no backing panel beyond a brick-toned plate.
    { u: -419.6, w: AXO_FRONT + 0.10, y0: 5.62, width: 0.70, height: 0.68, axis: "w", text: "Α", bg: "#5c3328", fg: "#e8e4da", fontScale: 1.5 },
    { u: -417.2, w: AXO_FRONT + 0.10, y0: 5.62, width: 0.70, height: 0.68, axis: "w", text: "Χ", bg: "#5c3328", fg: "#e8e4da", fontScale: 1.5 },
    { u: -414.8, w: AXO_FRONT + 0.10, y0: 5.62, width: 0.70, height: 0.68, axis: "w", text: "Ω", bg: "#5c3328", fg: "#e8e4da", fontScale: 1.5 },
  ],
}, { roof: "gable", wall: "brick_axo_plain" });

// Alpha Delta Pi (way/544597241), grid 58.4. Dark red-brown brick over the stepped OSM footprint. The front composition is a
// narrow projecting gable wing, a recessed entry bay, and a lower glazed sunroom wing; the broad rear block stays two storeys.
// Dimensions are recorded in greek-reference-evidence/alpha-delta-pi/build_measurements.md. The rear is poorly evidenced, so rear
// openings stay conservative rather than copying the clearer front bays.
const ADPI_FRONT = 102.4;
const ADPI_GABLE_FRONT = 107.0;
const ADPI_SUNROOM_FRONT = 105.35;
const ADPI_MAIN_WINDOWS = [-402.5, -400.6, -398.7];
const ADPI_GABLE_WINDOWS = [-394.8, -392.55];
const ADPI_SUNROOM_WINDOWS = [-389.05, -387.9, -386.75];
const adpiWin = (u: number, w: number, y: number, width = 1.34, height = 1.72): FeatureWindow =>
  win(u, w, y, width, height, { columns: 2, trimTone: "white", glassTone: "towerGlassPale", depth: 0.14, recessedFrame: true });
const ADPI = house({
  grid: 58.4, baseH: 0.4,
  volumes: [
    { u: [-403.6, -389.8], w: [89.0, ADPI_FRONT], eave: 6.3, roof: "hip", ridge: 3.7, ridgeAlong: "u", roofColor: "bronze" },
    { u: [-396.7, -391.5], w: [94.0, ADPI_GABLE_FRONT], eave: 6.3, roof: "gable", ridge: 3.6, ridgeAlong: "w", roofColor: "bronze" },
    { u: [-389.8, -386.0], w: [89.0, 95.9], eave: 5.7, roof: "hip", ridge: 2.4, ridgeAlong: "u", roofColor: "bronze" },
    { u: [-389.8, -386.0], w: [95.9, ADPI_SUNROOM_FRONT], eave: 3.25, roof: "hip", ridge: 1.75, ridgeAlong: "u", roofColor: "bronze" },
  ],
  slabs: [
    { u: [-396.95, -396.35], w: [97.2, 97.8], y0: 6.3, h: 3.0, tone: "brick" }, // brick chimney above the main hip, photo estimate
    { u: [-397.05, -396.25], w: [97.1, 97.9], y0: 9.15, h: 0.18, tone: "stone" },
    // White entry surround and rectangular transom frame.
    { u: [-391.48, -391.36], w: [ADPI_FRONT + 0.03, ADPI_FRONT + 0.16], y0: 0.08, h: 2.68, tone: "white" },
    { u: [-389.94, -389.82], w: [ADPI_FRONT + 0.03, ADPI_FRONT + 0.16], y0: 0.08, h: 2.68, tone: "white" },
    { u: [-391.48, -389.82], w: [ADPI_FRONT + 0.03, ADPI_FRONT + 0.16], y0: 2.56, h: 0.15, tone: "white" },
    // Dark soldier-course band and pale square insets around the entry sign, verified in the chapter closeup.
    { u: [-391.85, -389.45], w: [ADPI_FRONT + 0.02, ADPI_FRONT + 0.10], y0: 2.72, h: 0.82, tone: "brick" },
    { u: [-391.84, -391.62], w: [ADPI_FRONT + 0.10, ADPI_FRONT + 0.16], y0: 2.91, h: 0.22, tone: "stone" },
    { u: [-389.68, -389.46], w: [ADPI_FRONT + 0.10, ADPI_FRONT + 0.16], y0: 2.91, h: 0.22, tone: "stone" },
    // Low black metal fence along the street edge; temporary lawn letters and banners remain omitted.
    { u: [-403.1, -386.4], w: [110.1, 110.18], y0: 0.68, h: 0.07, tone: "iron" },
    { u: [-403.1, -386.4], w: [110.1, 110.18], y0: 0.28, h: 0.055, tone: "iron" },
    ...[-403.0, -400.8, -398.6, -396.4, -394.2, -392.0, -389.8, -387.6, -386.4].map((u): Slab => ({ u: [u - 0.045, u + 0.045], w: [110.06, 110.22], y0: 0.12, h: 0.78, tone: "iron" })),
    // Dark center seam in the navy double door and uneven dense foundation shrubs.
    { u: [-390.69, -390.61], w: [ADPI_FRONT + 0.15, ADPI_FRONT + 0.21], y0: 0.16, h: 1.92, tone: "iron" },
    { u: [-402.8, -401.5], w: [106.0, 107.0], h: 0.48, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-400.9, -399.8], w: [106.3, 107.2], h: 0.62, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-398.9, -397.8], w: [106.0, 106.9], h: 0.52, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-396.6, -395.5], w: [107.4, 108.3], h: 0.58, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-392.2, -391.4], w: [103.3, 104.2], h: 0.50, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-389.6, -388.6], w: [105.8, 106.7], h: 0.66, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    { u: [-387.9, -386.6], w: [105.7, 106.5], h: 0.55, tone: "umbrellaGreen", capTone: "stripGreen", onGround: true, cap: true },
    // Sunroom soldier-course lintels and square stone insets.
    ...ADPI_SUNROOM_WINDOWS.flatMap((u): Slab[] => [
      { u: [u - 0.62, u + 0.62], w: [ADPI_SUNROOM_FRONT + 0.02, ADPI_SUNROOM_FRONT + 0.10], y0: 2.28, h: 0.12, tone: "brick" },
      { u: [u - 0.72, u - 0.55], w: [ADPI_SUNROOM_FRONT + 0.04, ADPI_SUNROOM_FRONT + 0.11], y0: 2.05, h: 0.20, tone: "stone" },
      { u: [u + 0.55, u + 0.72], w: [ADPI_SUNROOM_FRONT + 0.04, ADPI_SUNROOM_FRONT + 0.11], y0: 2.05, h: 0.20, tone: "stone" },
    ]),
  ],
  stairs: [steps(-390.65, ADPI_FRONT + 0.1, 2.2, 0.35)],
  walks: [{ points: [[-390.65, 118.8], [-390.2, 112.0], [-390.65, ADPI_FRONT + 0.2]], width: 1.45, tone: "sidewalk" }],
  tufts: [
    ...([[-402.5, 106.9], [-400.7, 107.5], [-398.9, 106.7], [-396.9, 108.3], [-391.3, 105.9], [-389.4, 106.3], [-387.4, 106.1], [-386.2, 105.6]] as [number, number][]).map(([u, w], i): Tuft => ({ u, w, h: 0.65 + (i % 3) * 0.16, r: 0.75, seed: 41 + i })),
  ],
  doors: [door(-390.65, ADPI_FRONT + 0.06, 1.55, 2.16, { paint: "navy" })],
  featureWindows: [
    // Recessed main front west of the projecting gable.
    ...ADPI_MAIN_WINDOWS.flatMap((u): FeatureWindow[] => [adpiWin(u, ADPI_FRONT + 0.04, 0.86), adpiWin(u, ADPI_FRONT + 0.04, 3.92)]),
    // Narrow street-facing gable bays; no shutters.
    ...ADPI_GABLE_WINDOWS.flatMap((u): FeatureWindow[] => [adpiWin(u, ADPI_GABLE_FRONT + 0.04, 0.88, 0.98, 1.62), adpiWin(u, ADPI_GABLE_FRONT + 0.04, 3.86, 0.98, 1.62)]),
    // Rectangular entry transom with a pale frame.
    win(-390.65, ADPI_FRONT + 0.07, 2.18, 1.34, 0.40, { columns: 3, profile: "sash", trimTone: "white", glassTone: "glass", depth: 0.10, recessedFrame: true }),
    // Broad grouped sunroom lights.
    ...ADPI_SUNROOM_WINDOWS.map((u) => adpiWin(u, ADPI_SUNROOM_FRONT + 0.04, 0.78, 0.88, 1.46)),
    // Half-round attic vent/window in the gable, pale inside the brick arch.
    win(-394.1, ADPI_GABLE_FRONT + 0.04, 7.05, 1.62, 1.12, { arch: 0.78, columns: 1, trimTone: "white", glassTone: "glass", depth: 0.10 }),
    // Conservative east-face openings visible in oblique evidence.
    { ...adpiWin(-386.02, 92.8, 1.0, 1.10, 1.55), axis: "u" as const },
    { ...adpiWin(-386.02, 98.6, 1.0, 1.10, 1.55), axis: "u" as const },
    { ...adpiWin(-386.02, 103.1, 1.0, 1.10, 1.55), axis: "u" as const },
    { ...adpiWin(-386.02, 93.8, 4.0, 1.10, 1.55), axis: "u" as const },
    { ...adpiWin(-386.02, 99.5, 4.0, 1.10, 1.55), axis: "u" as const },
  ],
  signs: [
    { u: -390.65, w: ADPI_FRONT + 0.18, y0: 2.82, width: 2.10, height: 0.58, axis: "w", text: "ΑΔΠ", bg: "#3f1c16", fg: "#a8d9f5", fontScale: 1.28 },
    { u: -395.65, w: ADPI_GABLE_FRONT + 0.10, y0: 4.63, width: 0.75, height: 0.68, axis: "w", text: "Α", bg: "#4a211a", fg: "#a8d9f5", fontScale: 1.45 },
    { u: -395.00, w: ADPI_GABLE_FRONT + 0.10, y0: 5.08, width: 0.75, height: 0.68, axis: "w", text: "Δ", bg: "#4a211a", fg: "#a8d9f5", fontScale: 1.45 },
    { u: -394.35, w: ADPI_GABLE_FRONT + 0.10, y0: 5.53, width: 0.75, height: 0.68, axis: "w", text: "Π", bg: "#4a211a", fg: "#a8d9f5", fontScale: 1.45 },
  ],
}, { roof: "hip", wall: "brick_adpi_plain" });

export const GREEK_NORTH: Record<string, Override> = {
  "way/544597246": SIGMA_CHI,
  "way/544597244": CHI_OMEGA,
  "way/544597243": AXO,
  "way/544597241": ADPI,
};

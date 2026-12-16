import type { FeatureWindow, FittedBeam, Massing, Override, Slab, SlabTone } from "../buildingSpecs";

// +w faces Vanderbilt Place. The east service drive is higher than the front lawn.
const grid = 58.6;
const porch = 0.94;
const slabs: Slab[] = [];
const windows: FeatureWindow[] = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];
const beams: FittedBeam[] = [];
const pavilion: Slab[] = [];
const timber: FittedBeam[] = [];

function box(u: number, w: number, y: number, width: number, depth: number, h: number, tone: SlabTone, target = slabs) {
  target.push({ u: [u - width / 2, u + width / 2], w: [w - depth / 2, w + depth / 2], y0: y, h, tone });
}
function sash(u: number, w: number, y: number, width: number, height: number, axis: "u" | "w", flip: boolean) {
  windows.push({ u, w, axis, flip, y, width, height, columns: Math.round(width / 0.48), transomFraction: 0.61,
    trimTone: "white", glassTone: "garlandCurtainDark" });
}
function corner(u: number, w: number) {
  box(u, w, -0.24, 0.34, 0.34, 4.23, "blairStone");
  for (let i = 0; i < 14; i++) {
    const long = i % 2 === 0;
    box(u, w, 0.31 + i * 0.264, long ? 0.69 : 0.39, long ? 0.39 : 0.69, 0.25, long ? "blairStone" : "limestone");
  }
}

// Broad blank gable, alternating stone quoins and a recessed entrance.
for (const u of [-280.22, -269.78]) for (const w of [91.91, 112.89]) corner(u, w);
for (const w of [95.11, 108.39]) corner(-244.28, w);
// Shield under the letters, built from short courses tapering to a point.
for (let row = 0; row < 10; row++) {
  const half = Math.min(0.38, 0.065 + row * 0.053);
  for (const side of [-1, 1]) box(-275 + side * half / 2, 113.07, 1.58 + row * 0.091,
    half, 0.1, 0.093, (row < 5) === (side < 0) ? "signBlue" : "terracotta");
}
for (const side of [-1, 1]) beams.push({ from: [-275, 113.14, 2.2], to: [-275 + side * 0.36, 113.14, 1.97],
  width: 0.086, depth: 0.084, tone: "white" });
box(-275, 113.12, 4.5, 0.43, 0.31, 0.16, "iron");
for (const w of [92.41, 99.21, 104.33, 112.48]) box(-280.43, w, -0.14, 0.13, 0.1, 4.23, "stadiumWhite");
box(-280.47, 102.4, 3.94, 0.43, 21.72, 0.18, "white");
for (const w of [96.45, 101.75, 107.12]) sash(-280.36, w, 2.16, 2.21, 1.54, "u", true);
for (const w of [97.8, 101.6]) sash(-244.14, w, 2.31, 1.7, 1.22, "u", false);
for (const u of [-256.95, -252.25, -247.55]) sash(u, 108.56, 1.49, 3.36, 2.23, "w", false);
for (const u of [-260.18, -255.18, -250.24]) sash(u, 94.94, 1.44, 3.19, 2.33, "w", true);
for (const u of [-269.32, -263.51, -259.25, -244.65]) {
  slabs.push({ u: [u - 0.19, u + 0.19], w: [111.13, 111.56], y0: 0, h: 3.91, facade: "brick_divinity_plain" });
}
// Panelled leaves, recessed surrounds and lamps beneath the portico.
for (const side of [-1, 1]) {
  const u = -266.47 + side * 0.61;
  box(u, 108.61, porch, 1.2, 0.14, 2.42, "stripDeck");
  for (const y of [1.14, 2.26]) for (const dx of [-0.25, 0.25]) box(u + dx, 108.7, y, 0.4, 0.058, 0.94, "door");
  box(-266.47 + side * 0.14, 108.76, 1.94, 0.05, 0.11, 0.31, "iron");
  box(-266.47 + side * 2.39, 108.69, 2.45, 0.21, 0.29, 0.39, "recLamp");
}
for (const u of [-268.36, -264.57]) sash(u, 108.56, porch + 0.08, 0.82, 2.29, "w", false);
sash(-261.32, 108.56, 1.42, 2.81, 2.2, "w", false);
for (const u of [-254.91, -250.03]) box(u, 111.44, porch, 0.12, 0.12, 2.94, "stadiumWhite");
box(-256.66, 110, 3.87, 26.22, 3.8, 0.18, "stadiumWhite");
box(-256.66, 111.85, 4.05, 26.24, 0.16, 0.11, "blairStone");
for (const u of [-269.06, -258.91, -244.52]) box(u, 111.58, 0.5, 0.095, 0.11, 3.46, "white");
slabs.push({ u: [-269.7, -244.2], w: [108.5, 111.6], y0: -0.2, h: porch + 0.2, tone: "recApron", facadeGrade: true });

// Rounded limestone planter beside the steps, with a continuous cap.
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI / 22;
  const u = -263.39 + 3.12 * Math.sin(a), w = 109.02 + 3.12 * Math.cos(a);
  for (let row = 0; row < 5; row++) slabs.push({ u: [u - 0.25, u + 0.25], w: [w - 0.16, w + 0.16],
    turn: -a * 180 / Math.PI, y0: 0.24 + row * 0.23, h: 0.222, tone: row === 4 ? "white" : "blairStone" });
}
for (const u of [-262.69, -261.67]) shrubs.push({ u, w: 111.14, size: [1.34, 1.45, 1.24] });
for (let u = -279.5; u < -270; u += 1.26) shrubs.push({ u, w: 113.93, size: [1.51, 1, 1.38] });
for (let u = -258.5; u < -245; u += 1.24) shrubs.push({ u, w: 112.18, size: [1.56, 1.16, 1.26] });
for (let w = 93; w < 113; w += 1.45) shrubs.push({ u: -281.21, w, size: [1.23, 1.06, 1.64] });
for (let u = -266; u < -253; u += 1.22) shrubs.push({ u, w: 87.06, size: [1.45, 1.88, 1.45] });

// The east gate opens onto the drive. Keep the door and gate approaches clear.
box(-257.05, 94.24, 3.88, 25.86, 1.87, 0.17, "stadiumWhite");
for (const u of [-269.38, -263.2, -253.09, -244.49]) box(u, 93.53, 0.51, 0.12, 0.12, 3.4, "white");
for (const [u, y] of [[-246.52, 1.27], [-263.17, 0.62]] as const) {
  box(u, 94.87, y, 1.15, 0.14, 2.38, "white");
  box(u, 94.78, y + 1.16, 0.15, 0.05, 1.04, "stadiumGlass");
  box(u - 0.4, 94.75, y + 0.96, 0.12, 0.12, 0.09, "iron");
  box(u + 0.92, 94.82, y + 1.8, 0.18, 0.2, 0.32, "recLamp");
}
for (const u of [-249.29, -247.7]) {
  box(u, 93.56, 1.02, 1.12, 0.84, 0.93, "recPole");
  box(u, 93.56, 1.95, 1.19, 0.88, 0.06, "iron");
}
// Grill and serving shelf beside the gate, outside the through route.
for (const u of [-278.63, -277.24]) box(u, 91.36, 0.02, 0.09, 0.54, 0.99, "iron");
box(-277.94, 91.36, 0.97, 1.89, 0.68, 0.12, "recPole");
box(-277.94, 91.36, 1.08, 1.14, 0.65, 0.41, "recIron");
box(-277.94, 90.99, 1.28, 0.91, 0.095, 0.055, "recApron");
for (const w of [96.9, 99]) box(-242.42, w, 1.16, 1.31, 1.34, 1.56, "calhounOlive");
slabs.push({ u: [-268.15, -265], w: [90.62, 92.22], y0: 0, h: 0.42, tone: "recApron", facadeGrade: true });
for (const u of [-267.2, -265.82]) {
  box(u, 91.3, 0.87, 0.65, 0.72, 0.09, "stripDeck");
  for (const side of [-0.28, 0.28]) box(u + side, 91.3, 0.42, 0.07, 0.65, 0.47, "stripDeck");
  for (let i = -2; i <= 2; i++) beams.push({ from: [u + i * 0.13, 91.6, 0.88], to: [u + i * 0.13, 91.88, 1.59],
    width: 0.11, depth: 0.06, tone: "stripDeck" });
}

export const BETA = {
  family: "F7", recipe: "greek-east", levels: 1, floorHeight: 3.4, wall: "brick_divinity_plain", trim: "white_column",
  roof: "gable", parapet: false, parts: [], confidence: "medium", needsPhoto: false,
  massing: {
    grid, baseH: 0.12, slabs, beams, shrubs, featureWindows: windows,
    volumes: [
      { u: [-280.3, -269.7], w: [91.8, 113], eave: 4.04, roof: "gable", ridge: 1.39, ridgeAlong: "w",
        gableTone: "divinityBrick", gableRake: true, rakeTone: "white", roofColor: "slate", floors: 1 },
      { u: [-269.7, -244.2], w: [95, 108.5], eave: 4.03, roof: "hip", ridge: 1.08, ridgeAlong: "u", roofColor: "slate", floors: 1 },
    ],
    doors: [
      { u: -266.47, w: 108.5, axis: "w", width: 2.42, height: 2.42, y: porch },
      { u: -246.52, w: 95, axis: "w", flip: true, width: 1.13, height: 2.37, y: 1.27, paint: "cream" },
      { u: -263.17, w: 95, axis: "w", flip: true, width: 1.13, height: 2.37, y: 0.62, paint: "cream" },
    ],
    signs: [
      { u: -275, w: 113.08, axis: "w", width: 2.84, height: 1.11, y0: 2.97, text: "ΒΘΠ", fg: "#fff3d4", bg: "#854b3c" },
      { u: -266.47, w: 111.96, axis: "w", width: 1.42, height: 0.24, y0: 3.86, text: "2306 A", fg: "#30261e", bg: "#e1d9c7" },
    ],
    stairs: [
      { u: -266.47, w: 109.59, axis: "w", width: 5.29, minW: 5.29, rise: 0.77, risers: 5, tread: 0.34, y0: 0.17, rails: true, bare: true, tone: "recApron" },
      { u: -246.18, w: 110.2, width: 1.8, minW: 1.8, rise: 0.35, risers: 2, tread: 0.32, y0: 0.59, rails: true, bare: true, tone: "recApron" },
    ],
    walks: [
      { points: [[-266.47, 112.94], [-266.47, 122.4]], width: 4.34, tone: "sidewalk" },
      { points: [[-243.85, 110.2], [-242.9, 110.2], [-242.9, 121]], width: 1.96, tone: "sidewalk" },
      { points: [[-289, 90.71], [-280.44, 90.71]], width: 1.51, tone: "sidewalk" },
      { points: [[-284.2, 90.71], [-284.2, 99.2], [-284.2, 114.65], [-281, 115.6]], width: 1.64, tone: "sidewalk" },
      { points: [[-244.3, 90.92], [-241, 90.92], [-240.2, 96.9], [-240.2, 110.2], [-242.9, 110.2]], width: 1.68, tone: "sidewalk" },
    ],
    fences: [
      { points: [[-280.2, 91.82], [-280.2, 91.54]], height: 1.76, pitch: 0.13, y: 0.2 },
      { points: [[-280.2, 89.89], [-280.2, 83.55], [-271, 83.55], [-262, 86.28], [-252.4, 86.28]], height: 1.76, pitch: 0.13, y: [0.2, 0.2, 0.3, 0.44, 0.96] },
      { points: [[-250.6, 86.28], [-244.31, 86.28], [-244.31, 90.04]], height: 1.76, pitch: 0.13, y: [1, 1.43, 1.42] },
      { points: [[-244.31, 91.82], [-244.31, 95]], height: 1.76, pitch: 0.13, y: 1.29 },
    ],
    groundPaint: [
      { points: [[-282.13, 91.1], [-280.36, 91.1], [-280.36, 113.3], [-282.13, 113.3]], tone: "mulch", layer: 1, paved: true },
      { points: [[-280.3, 83.53], [-270.3, 83.53], [-263.2, 86.3], [-244.2, 86.3], [-244.2, 95], [-269.7, 95], [-269.7, 91.8], [-280.3, 91.8]], tone: "recApron", layer: 1, paved: true },
      { points: [[-280.3, 113], [-269.7, 113], [-269.7, 114.77], [-280.3, 114.77]], tone: "mulch", layer: 1 },
    ],
  },
} satisfies Override;

// The open timber shelter has its own footprint and a lower building datum.
const deck = 0.83;
for (const u of [-279.46, -275.57, -271.68]) {
  for (const w of [84.07, 89.57]) {
    box(u, w, deck, 0.23, 0.23, 3.19, "woodOrange", pavilion);
    for (const side of [-1, 1]) {
      if (u + side < -280 || u + side > -271) continue;
      timber.push({ from: [u, w, 3.01], to: [u + side, w, 3.96], width: 0.16, depth: 0.16, tone: "woodOrange" });
    }
    timber.push({ from: [u, w, 3.04], to: [u, w < 87 ? w + 0.95 : w - 0.95, 3.9], width: 0.16, depth: 0.16, tone: "woodOrange" });
  }
  box(u, 86.82, 3.87, 0.26, 6.18, 0.26, "woodOrange", pavilion);
}
for (const u of [-280.06, -271.1]) {
  for (const w of [83.55, 90.09]) timber.push({ from: [u, w, 4.13], to: [u, 86.82, 4.98],
    width: 0.19, depth: 0.21, tone: "woodOrange" });
}
for (const w of [84.07, 89.57]) box(-275.57, w, 3.88, 8.87, 0.22, 0.25, "stripDeck", pavilion);
for (const u of [-277.9, -273.92]) {
  box(u, 86.82, deck + 0.74, 2.66, 0.91, 0.1, "woodOrange", pavilion);
  for (const side of [-1, 1]) {
    box(u, 86.82 + side * 0.82, deck + 0.42, 2.66, 0.36, 0.09, "woodOrange", pavilion);
    for (const x of [-0.86, 0.86]) {
      box(u + x, 86.82 + side * 0.82, deck, 0.11, 0.11, 0.44, "stripDeck", pavilion);
      box(u + x, 86.82 + side * 0.29, deck, 0.11, 0.11, 0.76, "stripDeck", pavilion);
    }
  }
}
pavilion.push({ u: [-280.08, -271.06], w: [83.66, 89.97], y0: 0, h: deck, tone: "recApron", facadeGrade: true });
export const BETA_PAVILION = {
  family: "F10", recipe: "greek-east", levels: 1, floorHeight: 3.4, wall: "concrete", trim: "concrete",
  roof: "gable", parapet: false, parts: [], confidence: "medium", needsPhoto: false,
  massing: {
    grid, baseH: 0, slabs: pavilion, beams: timber, volumes: [],
    ramps: [
      { axis: "w", u: [-279.36, -271.88], w: [89.97, 91.36], y: [deck, 0.69], tone: "recApron", foundation: true },
      { axis: "w", u: [-280.21, -270.96], w: [83.48, 86.82], y: [4.14, 4.99], tone: "stripDeck", canopyThickness: 0.17 },
      { axis: "w", u: [-280.21, -270.96], w: [86.82, 90.16], y: [4.99, 4.14], tone: "stripDeck", canopyThickness: 0.17 },
    ],
    doors: [{ u: -280.2, w: 90.71, y: 0.67, flip: true, width: 1.57, height: 2.18, visual: false }],
  },
} satisfies Override;

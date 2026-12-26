import type { Override, Slab, SlabTone, Stair } from "../buildingSpecs";
import { PONG } from "../pongTables";

// 2400E Vanderbilt Place. The lawn falls toward -u, exposing the lower
// court. The long glass wall faces +w and steps back at the entrance.
const slabs: Slab[] = [];
function box(u: number, endU: number, w: number, endW: number, bottom: number, top: number, tone: SlabTone) {
  slabs.push({ u: [u, endU], w: [w, endW], y0: bottom, h: top - bottom, tone });
}

const deck = 2.85;
const steel = "stadiumCharcoal";
const glass = "stadiumGlass";

// Thin folded fascia, pale soffit, exposed steel posts and transverse seams.
box(-342.35, -318.7, -33.2, -14.65, 6.42, 6.56, steel);
box(-342.3, -318.75, -21.3, -14.7, 6.35, 6.42, "stadiumSoffit");
for (const u of [-342, -338, -334, -330, -326, -322, -319]) {
  box(u - 0.06, u + 0.06, -15.1, -14.98, u < -333 ? -0.35 : deck, 6.4, steel);
  box(u - 0.04, u + 0.04, -21.2, -14.7, 6.28, 6.36, steel);
}

// Ribbon glazing over the exposed concrete basement and the recessed lobby.
function curtain(start: number, end: number, face: number, bottom: number, top: number, bays: number) {
  box(start, end, face, face + 0.06, bottom, top, glass);
  for (let i = 0; i <= bays; i++) {
    const u = start + (end - start) * i / bays;
    box(u - 0.038, u + 0.038, face + 0.06, face + 0.16, bottom, top, steel);
  }
  for (const y of [bottom, top - 0.08, top - 0.83]) {
    box(start, end, face + 0.06, face + 0.15, y, y + 0.08, steel);
  }
}
curtain(-342, -332.8, -18, deck, 6.35, 6);
curtain(-341.9, -335.7, -18, 0.68, 2.43, 6);
curtain(-332.8, -330.1, -21, deck, 6.35, 2);
curtain(-327.9, -319, -21, deck, 6.35, 6);
box(-332.81, -332.71, -21, -18, deck, 6.35, "recGlass");
box(-342, -332.8, -18.12, -17.8, 2.46, deck, "libraryConcrete");

// The west bay projects through both storeys. Its canopy returns to a buff brick fin.
box(-343.2, -342, -27.35, -22.7, 0, 6.15, glass);
box(-343.64, -341.95, -27.75, -19, 6.08, 6.31, steel);
box(-343.52, -342, -27.8, -27.38, -0.45, 6.65, "blairBuff");
box(-343.55, -342, -27.4, -22.46, 2.78, 3.12, steel);
for (const w of [-27.32, -26.16, -25, -23.84, -22.71]) {
  box(-343.29, -343.19, w - 0.045, w + 0.045, 0, 6.09, steel);
}
for (const w of [-27.36, -22.76]) {
  box(-343.23, -342, w, w + 0.07, 0, 6.09, steel);
}
for (const [start, end] of [[-33, -31.1], [-29.1, -27.8], [-22.69, -18]] as const) {
  slabs.push({ u: [-342.12, -342], w: [start, end], y0: -0.5, h: 3.35, tone: "stone", facade: "stone_kirkland_plain" });
}

// Split retaining walls leave the central stair and its landing clear.
slabs.push({ u: [-332.8, -319], w: [-21, -14.55], y0: 0, h: deck, tone: "paving", facadeGrade: true });
for (const [start, end] of [[-332.8, -330.65], [-327.35, -319]] as const) {
  slabs.push({ u: [start, end], w: [-14.6, -14.28], y0: 0, h: deck, tone: "stone", facade: "stone_kirkland_plain" });
}


// Narrow ceiling panels under the main canopy.
for (const u of [-340, -337, -334, -325, -322]) {
  box(u - 0.52, u + 0.52, -17.5, -17.08, 6.31, 6.35, "stadiumWhite");
}
// Two flights share a level intermediate landing. The second flight starts
// exactly at the foot of the first, including the engine's 2 m landing.
const stairs: Stair[] = [];
function flight(w: number, bottom: number, top: number, risers: number) {
  const tread = 0.34;
  stairs.push({ axis: "w", u: -329, w, y0: bottom, rise: top - bottom, risers,
    width: 3.25, minW: 3.25, tread, bare: true, tone: "libraryConcrete", rails: true });
  for (let i = 0; i < risers; i++) {
    const edge = w + 2 + i * tread;
    const height = top - i * (top - bottom) / risers;
    box(-330.625, -327.375, edge - 0.045, edge + 0.012, height - 0.035, height + 0.005, "olinShade");
  }
  return w + 2 + (risers - 1) * tread;
}
const landing = flight(-14.55, 1.95, deck, 5);
flight(landing, 0.81, 1.95, 6);
// Step the uphill caps above the rising lawn and return the ends around the beds.
for (const [left, right, lift] of [[-336, -330.65, 0], [-327.35, -323, 0], [-323, -320, 0.3], [-320, -317, 0.6]] as const) {
  for (const [w, base] of [[-11.45, 2.02], [-9.3, 1.53], [-7.8, 1.17]] as const) {
    const height = base + lift;
    slabs.push({ u: [left, right], w: [w, w + 0.32], y0: 0, h: height, facade: "stone_kirkland_plain" });
    box(left, right, w - 0.04, w + 0.36, height, height + 0.08, "olinShade");
    if (w === -11.45) continue;
    const back = w === -7.8 ? -9.3 : -11.45;
    for (const u of [-336, -330.97, -327.35, -317.32]) {
      if (u < left || u >= right) continue;
      slabs.push({ u: [u, u + 0.32], w: [back + 0.32, w], y0: 0, h: height, facade: "stone_kirkland_plain" });
      box(u, u + 0.32, back + 0.36, w - 0.04, height, height + 0.08, "olinShade");
    }
  }
}

// Set the playing area away from the projecting bay. The strip beside the
// house connects the court door, spectator benches and both ends of the net.
const court = 0.28;
const centerU = -350.1;
const centerW = -25;
const sideline = 3.05;
const baseline = 6.7;
slabs.push({ u: [-355.5, -342], w: [-33.5, -16.5], y0: -1.15, h: court + 1.15,
  tone: "recTurf", facadeGrade: true });
function courtMark(u: number, w: number, width: number, length: number) {
  box(centerU + u - width / 2, centerU + u + width / 2, centerW + w - length / 2,
    centerW + w + length / 2, court + 0.015, court + 0.025, "recWhite");
}
box(centerU - sideline, centerU + sideline, centerW - baseline, centerW + baseline, court, court + 0.015, "recTeal");
for (const side of [-1, 1]) {
  courtMark(side * sideline, 0, 0.065, baseline * 2);
  courtMark(0, side * baseline, 2 * sideline, 0.065);
  courtMark(0, side * 2.13, 2 * sideline, 0.065);
  courtMark(0, side * 4.415, 0.065, 4.57);
  const post = centerU + side * 3.35;
  box(post - 0.06, post + 0.06, centerW - 0.06, centerW + 0.06, court, court + 0.97, steel);
}
for (let i = 1; i < 9; i++) {
  box(centerU - 3.35, centerU + 3.35, centerW - 0.01, centerW + 0.01, court + i / 10, court + i / 10 + 0.02, steel);
}
box(centerU - 3.35, centerU + 3.35, centerW - 0.04, centerW + 0.04, court + 0.86, court + 0.92, "recWhite");

// A paved apron and two slatted benches face the court. Keep the door landing open.
box(-346.25, -342, -32.98, -18, court, court + 0.012, "recApron");
for (const w of [-27.4, -21.35]) {
  for (const offset of [-0.85, 0.85]) {
    box(-344.52, -344, w + offset - 0.05, w + offset + 0.05, court, court + 0.43, steel);
    box(-344.06, -343.99, w + offset - 0.05, w + offset + 0.05, court, court + 0.98, steel);
  }
  for (let i = 0; i < 3; i++) {
    const u = -344.56 + i * 0.18;
    const y = court + 0.58 + i * 0.15;
    box(u, u + 0.16, w - 1.15, w + 1.15, court + 0.43, court + 0.49, "stripDeck");
    box(-344.12, -344.06, w - 1.15, w + 1.15, y, y + 0.12, "stripDeck");
  }
}
box(-342.9, -342, -31.24, -28.96, 2.69, 2.82, steel);
// The open gate folds inward beside the entry, leaving a clear path past the net.
for (const w of [-27.3, -25.3]) {
  box(-355.6, -355.4, w - 0.09, w + 0.09, court, court + 2.16, steel);
}
box(-353.76, -353.68, -27.36, -27.21, court + 0.9, court + 1.02, "recPole");

// The east patio meets the higher lawn. Leave an opening in the privacy screen.
const patio = 2.76;
slabs.push({ u: [-319, -307], w: [-32, -17], y0: 1.85, h: patio - 1.85, tone: "paving", facadeGrade: true });
for (const [a, b] of [[-32, -22], [-19.6, -17]] as const) {
  box(-307.12, -307.04, a, b, patio + 0.15, patio + 1.68, steel);
}
box(-318.95, -318.84, -28.4, -22, patio, 5.77, glass);
box(-319, -317.35, -28.6, -21.85, 5.77, 6.04, steel);
for (const w of [-28.4, -26.8, -25.2, -23.6, -22]) box(-318.85, -318.74, w, w + 0.09, patio, 5.77, steel);

// Furniture coordinates are relative to the patio surface.
function furnishing(u: number, w: number, y: number, width: number, depth: number, height: number, tone: SlabTone) {
  box(u - width / 2, u + width / 2, w - depth / 2, w + depth / 2, patio + y, patio + y + height, tone);
}

// Folding pong table with a white perimeter stripe. The cups on it belong to src/systems/beerPong.ts.
const { u: tableU, w: tableW } = PONG.phiPsi;
furnishing(tableU, tableW, 0.72, 2.48, 0.91, 0.06, "recWhite");
furnishing(tableU, tableW, 0.78, 2.42, 0.85, 0.012, "stripAwning");
furnishing(tableU, tableW, 0.792, 0.028, 0.85, 0.004, "recWhite");
for (const side of [-1, 1]) {
  const legU = tableU + side * 0.88;
  for (const offset of [-0.34, 0.34]) furnishing(legU, tableW + offset, 0, 0.05, 0.05, 0.72, steel);
  furnishing(legU, tableW, 0.16, 0.045, 0.7, 0.04, steel);
}

// Two groups of slatted chairs face each other across low timber tables.
function chair(u: number, w: number, back: number, color: SlabTone) {
  furnishing(u, w, 0.42, 0.58, 0.54, 0.075, color);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) furnishing(u + side * 0.25, w + end * 0.21, 0, 0.06, 0.06, 0.64, steel);
    furnishing(u + side * 0.26, w, 0.64, 0.085, 0.62, 0.055, color);
  }
  for (let i = -2; i <= 2; i++) furnishing(u + i * 0.108, w + back * 0.25, 0.49, 0.09, 0.06, 0.52 - Math.abs(i) * 0.032, color);
}
for (const [u, w] of [[-314, -28.65], [-310.3, -27.6]] as const) {
  for (const side of [-1, 1]) {
    chair(u - 0.5, w + side, side, "recTeal");
    chair(u + 0.5, w + side, side, "blairBuff");
    furnishing(u + side * 0.52, w, 0, 0.08, 0.55, 0.4, steel);
  }
  furnishing(u, w, 0.4, 1.45, 0.65, 0.07, "stripDeck");
}

// Cooler with a white lid and handles, and a pair of speakers facing the gate.
furnishing(-311.6, -23.65, 0, 0.84, 0.48, 0.43, "stripAwning");
furnishing(-311.6, -23.65, 0.43, 0.88, 0.51, 0.09, "white");
for (const side of [-1, 1]) {
  furnishing(-311.6 + side * 0.43, -23.65, 0.29, 0.06, 0.26, 0.055, "white");
  const w = -25.1 + side * 3.65;
  furnishing(-318.2, w, 0, 0.5, 0.58, 1.08, steel);
  for (const y of [0.14, 0.61]) furnishing(-317.94, w, y, 0.035, 0.39, 0.34, "olinShade");
}

// Rear openings follow the rising grade. A narrow fascia runs above the recessed frames.
box(-342, -319, -33.33, -33, 6.18, 6.45, steel);
for (const u of [-339.5, -335, -330.5, -326, -321.5]) {
  box(u - 1.32, u + 1.32, -33.12, -33, 3.66, 5.82, steel);
  for (const offset of [-0.62, 0.62]) {
    box(u + offset - 0.57, u + offset + 0.57, -33.15, -33.12, 3.76, 5.71, glass);
  }
  box(u - 1.38, u + 1.38, -33.28, -33, 3.55, 3.66, "libraryConcrete");
  if (u < -332) box(u - 1.18, u + 1.18, -33.1, -33, 1.1, 2.6, "recGlass");
}
for (const [start, end] of [[-332.8, -330.65], [-327.35, -319]] as const) {
  box(start, end, -14.64, -14.24, deck - 0.06, deck + 0.04, "libraryConcrete");
}


export const PHI_PSI = {
  family: "F9", recipe: "greek-vandy", levels: 2, floorHeight: 3.2, wall: "brick_college",
  roof: "flat", parapet: false, parts: [], confidence: "medium", needsPhoto: false,
  massing: {
    grid: 58.9, slabs,
    volumes: [
      { u: [-342, -319], w: [-33, -21], eave: 6.4, roof: "flat", solidWall: "stadiumTan", plainRoof: true },
      { u: [-342, -332.8], w: [-21, -18], eave: 6.4, roof: "flat", solidWall: "stadiumTan", plainRoof: true },
    ],
    doors: [
      { axis: "u", flip: true, u: -342, w: -30.1, y: court, width: 1.72, height: 2.29, glazed: true, storefront: true },
      { axis: "w", u: -329, w: -21, y: deck, width: 2.18, height: 2.68, glazed: true, storefront: true }],
    stairs,
    ramps: [
      // The lower walk follows the outside of the court and climbs under the canopy.
      { u: [-362, -342], w: [-16.42, -15.23], y: [-0.82, 0.46], tone: "paving", rails: true, foundation: true },
      { u: [-342, -332.8], w: [-16.42, -15.23], y: [0.46, deck], tone: "paving", rails: true, foundation: true },
      { u: [-362, -355.5], w: [-27.3, -25.3], y: [-0.88, court], tone: "paving", foundation: true },
    ],
    walks: [
      { points: [[-307, -20.8], [-298.2, -20.8]], width: 2.28, tone: "sidewalk" },
      // IMG_5893–95. The court walk turns into the ramp approach before the rails.
      { points: [[-367.3, -15.825], [-362, -15.825]], width: 1.7, tone: "sidewalk" },
      { points: [[-362, -26.3], [-363, -26.3], [-363, -15.825]], width: 2, tone: "sidewalk" },
    ],
    sails: [
      { foot: patio, tone: "pergolaYellow", points: [[-317, -31, 6.4], [-309, -30, 5.8], [-313, -23, 6.2]] },
      { foot: patio, tone: "blairBuff", points: [[-317, -26, 5.95], [-308, -24, 6.38], [-311, -30, 6.1]] },
    ],
    patioTables: [
      { u: -310, w: -18.45, y: patio, tone: "iron" },
      { u: -315, w: -19, y: patio, tone: "iron", shade: "umbrellaGreen" },
    ],
    shrubs: [
      // Continuous hedge along the patio return, low planting on the stepped bank.
      ...[-318, -316.6, -315.2, -313.8, -312.4, -311, -309.6, -308.2].map((u) =>
        ({ u, w: -16.25, size: [1.8, 1.87, 1.45] as [number, number, number] })),
      ...[-326.3, -325.2, -324.1, -323, -321.9, -320.8, -319.7, -318.6].map((u) =>
        ({ u, w: -12.15, size: [1.45, 0.73, 1.38] as [number, number, number] })),
      ...Array.from({ length: 8 }, (_, i) =>
        ({ u: -326.4 + i * 1.19, w: -10.24, size: [1.36, 0.71, 1.28] as [number, number, number] })),
      ...[-335, -333.8, -332.6, -331.4].map((u) =>
        ({ u, w: -10.6, size: [1.45, 0.85, 1.25] as [number, number, number] })),
      ...[-342.4, -341, -339.6, -338.2].map((u) =>
        ({ u, w: -33.95, size: [1.7, 1.28, 1.35] as [number, number, number] })),
      ...[-1, 0, 1].map((offset) =>
        ({ u: -303.9 + offset * 0.69, w: -18.35, size: [1.27, 0.44, 1.55] as [number, number, number] })),
      // Flank the exposed court ramp without encroaching on the gate.
      ...[-357.5, -358.65, -359.8].flatMap(u => [-28.08, -24.52].map(w =>
        ({ u, w, size: [1.35, 0.85, 1.24] as [number, number, number] }))),
      ...[-31, -29.3, -27.6, -25.9, -24.2, -22.7, -18.2].map((w) =>
        ({ u: -306.35, w, size: [1.5, 1.85, 1.85] as [number, number, number] })),
      ...[-326, -324.7, -323.4, -322, -320.6, -319.3].map((u) =>
        ({ u, w: -13.55, size: [1.65, 1.04, 1.45] as [number, number, number] })),
      ...[-31, -29.5, -28.3, -24.1, -22.7, -21.3, -19.9, -18.5].map((w) =>
        ({ u: -356.15, w, size: [1.65, 1.55, 1.7] as [number, number, number] })),
    ],
    fences: [
      { points: [[-319, -32], [-307, -32], [-307, -22]], y: patio, height: 1.94, pitch: 0.16 },
      { points: [[-307, -19.6], [-307, -17], [-319, -17]], y: patio, height: 1.94, pitch: 0.16 },
      { points: [[centerU - 3.35, centerW], [centerU + 3.35, centerW]], y: court, height: 0.87, pitch: 0.12 },
      { points: [[-332.72, -18], [-332.72, -16.44]], height: 1.05, pitch: 0.14, y: deck },
      { points: [[-332.72, -15.21], [-332.72, -14.45], [-330.66, -14.45]], height: 1.05, pitch: 0.14, y: deck },
      { points: [[-327.34, -14.45], [-319, -14.45]], height: 1.05, pitch: 0.14, y: deck },
      { points: [[-319, -17], [-319, -14.45]], y: deck, height: 1.05, pitch: 0.14 },
      { points: [[-342, -33], [-342, -33.5], [-355.5, -33.5], [-355.5, -27.3]], y: court, height: 2, pitch: 0.15 },
      { points: [[-355.5, -25.3], [-355.5, -16.5], [-342, -16.5], [-342, -18]], y: court, height: 2, pitch: 0.15 },
      { points: [[-355.5, -27.3], [-353.72, -27.3]], y: court, height: 1.96, pitch: 0.14 },
    ],
    signs: [{ u: -318.94, w: -29.97, y0: 4.36, width: 1.88, height: 0.71,
      text: "ΦΚΨ", bg: "#e6dac2", fg: "#292524" }, { u: -342.14, w: -20.8, flip: true, y0: 4.18, width: 1.91, height: 0.76,
      text: "ΦΚΨ", bg: "#e6dac2", fg: "#292524" }],
  },
} satisfies Override;

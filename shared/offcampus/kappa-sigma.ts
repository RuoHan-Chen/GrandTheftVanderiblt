import { toGrid } from "../grid";
import { PONG } from "../pongTables";
import type { Massing, Override, SlabTone, Volume } from "../buildingSpecs";

const slabs: NonNullable<Massing["slabs"]> = [],
  signs: NonNullable<Massing["signs"]> = [];
const doors: NonNullable<Massing["doors"]> = [],
  featureWindows: NonNullable<Massing["featureWindows"]> = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];
const volumes: Volume[] = [];
function box(
  u: number,
  w: number,
  y: number,
  a: number,
  b: number,
  h: number,
  tone: SlabTone,
  facade?: string,
  turn?: number,
) {
  slabs.push({
    u: [u - a / 2, u + a / 2],
    w: [w - b / 2, w + b / 2],
    y0: y,
    h,
    tone,
    facade,
    ...(turn ? { turn } : {}),
    ...(tone === "patio" ? { facadeGrade: true } : {}),
  });
}
// +u faces the promenade. The veranda returns along +w toward Vanderbilt Place.
const brick = "brick_student_center";
const beams: NonNullable<Massing["beams"]> = [];
function wing(
  u: Volume["u"],
  w: Volume["w"],
  eave: number,
  ridge = 0,
  ridgeAlong: "u" | "w" = "u",
  white = false,
  y0 = 0,
) {
  volumes.push({
    u,
    w,
    eave,
    y0,
    roof: ridge ? "gable" : "flat",
    ridge,
    ridgeAlong,
    roofColor: "slate",
    bands: [],
    plainRoof: true,
    roofSoffit: true,
    eaveOver: 0.17,
    rakeTone: "white",
    gableTone: white ? "white" : "divinityBrick",
    ...(white ? { solidWall: "white" } : { facade: brick }),
  });
}
wing([-323.45, -306.53], [104.55, 116.7], 7.85, 2.53);
wing([-315.1, -306.7], [95.7, 104.55], 4.47, 1.82, "w");
wing([-323.52, -315.1], [101.08, 104.55], 5.75, 1.25);
// KSig-001 and IMG_6028: the gable cuts diagonally across the corner
// between two square returns. Measure along the arcade from the entry pier.
function porchPoint(across: number, out = 0): [number, number] {
  return [-308 + (out - across) * Math.SQRT1_2, 120.38 + (out + across) * Math.SQRT1_2];
}
const [leftU, leftW] = porchPoint(7.5);
const returnSpan = 2.65;
const towerU = leftU - returnSpan;
const towerEnd = 127.28;
const towerBase = 8.08;
wing([-319.62, towerU], [116.7, towerEnd], towerBase);
const porch: [number, number][] = [
  [towerU, 116.7], [-308, 116.7], porchPoint(0), porchPoint(7.5), [towerU, leftW],
];
volumes.push({
  u: [towerU, -310.65], w: [116.7, leftW - 2.65],
  outline: [[towerU, 116.7], [-310.65, 116.7], [-310.65, 119.28],
    [leftU - 1.1, leftW - 2.65], [towerU, leftW - 2.65]],
  eave: 4.95, roof: "flat", facade: "brick_nphc_brown", bands: [], y0: 0,
}, {
  u: [towerU, -308], w: [116.7, leftW], outline: porch,
  y0: 4.95, eave: 7.86, roof: "flat", solidWall: "white", bands: [],
});
const [gu, gw] = porchPoint(3.75, -2.45);
volumes.push({
  u: [gu - 2.45, gu + 2.45], w: [gw - 3.75, gw + 3.75], turn: 45,
  eave: 7.86, y0: 7.8, roof: "gable", ridge: 0.94, ridgeAlong: "u",
  plainRoof: true, roofSoffit: true, gableTone: "white", rakeTone: "white",
  solidWall: "white", bands: [], eaveOver: 0.17,
});
// A smaller projecting gable steps down to the rear utility wing.
wing([-314.85, -306.27], [101.58, 104.55], 7.49, 1.02);
face(-306.27, 103.14, "u").sash(5.44, 0.8, 1.55);
face(-306.27, 103.14, "u").panel(1.68, 2.96, 0.14, "limestone");
// Recessed windows, stone heads and narrow horizontal courses.
function face(u: number, w: number, axis: "u" | "w", flip = false, turn = 0) {
  const s = flip ? -1 : 1;
  function panel(
    y: number,
    a: number,
    h: number,
    tone: SlabTone,
    d = 0.08,
    out = 0.05,
    x = 0,
  ) {
    if (turn) {
      const c = Math.cos(turn * Math.PI / 180), sin = Math.sin(turn * Math.PI / 180);
      box(u + out * c - x * sin, w + out * sin + x * c, y, d, a, h, tone, undefined, turn);
    } else if (axis === "u") box(u + s * out, w + x, y, d, a, h, tone);
    else box(u + x, w + s * out, y, a, d, h, tone);
  }
  function sash(y: number, a = 0.87, h = 1.72) {
    panel(y, a, h, "limestone");
    panel(y + 0.06, a - 0.12, h - 0.12, "towerGlass", 0.06, 0.104);
    panel(y + h * 0.49, a, 0.055, "white", 0.06, 0.139);
    panel(y + h, a + 0.18, 0.12, "limestone", 0.17, 0.08);
    panel(y - 0.05, a + 0.09, 0.09, "limestone", 0.18, 0.08);
  }
  function door(y: number, cream = false, tone: SlabTone = "divinityBrick") {
    doors.push({
      u,
      w,
      axis,
      flip,
      turn,
      y,
      height: 2.21,
      width: 1.03,
      visual: false,
    });
    panel(y, 1.14, 2.28, "iron");
    panel(y, 1.04, 2.22, cream ? "limestone" : tone, 0.068, 0.113);
    panel(y + 2.25, 1.23, 0.13, "limestone", 0.18, 0.1);
    if (cream) panel(y + 1, 0.7, 0.91, "towerGlass", 0.04, 0.17);
    panel(y + 0.94, 0.15, 0.055, tone === "garlandCoralDeep" ? "towerGlassPale" : "iron", 0.13, 0.2, -0.36);
  }
  return { panel, sash, door };
}
for (const w of [106.55, 110.42, 114.29]) {
  const wall = face(-306.53, w, "u");
  wall.sash(1.82);
  wall.sash(5.54);
}
face(-306.7, 99.98, "u").sash(1.82);
for (const [u, w, length] of [
  [-306.53, 110.625, 12.15],
  [-306.7, 100.125, 8.85],
] as const)
  face(u, w, "u").panel(1.68, length, 0.14, "limestone", 0.14);
face(-310.9, 95.7, "w", true).panel(1.68, 8.4, 0.14, "limestone");
for (const w of [104.61, 116.55, 95.82])
  box(
    w === 95.82 ? -306.59 : -306.41,
    w,
    0.04,
    0.112,
    0.12,
    w === 95.82 ? 4.43 : 7.81,
    "white",
  );
for (const w of [104.58, 116.66])
  box(-315, w, 7.76, 17.25, 0.29, 0.18, "white");
for (const u of [-315.12, -306.66]) box(u, 100.12, 4.35, 0.3, 9, 0.2, "white");
for (const y of [3.94, 4.03, 4.12, 4.21])
  face(-306.53, 109.3, "u").panel(y, 0.62, 0.047, "slate");
featureWindows.push(
  {
    axis: "u",
    u: -306.52,
    w: 110.62,
    y: 8.33,
    width: 0.87,
    height: 0.87,
    round: true,
    glassTone: "limestone",
    trimTone: "white",
  },
  {
    axis: "u",
    u: -307.98,
    w: 118.54,
    turn: 0,
    y: 6.03,
    width: 0.86,
    height: 0.86,
    trim: 0.055,
    clearGlass: true,
    round: true,
    trimTone: "white",
    glassTone: "garlandGlass",
  },
);
signs.push({
  axis: "w",
  u: -307.24,
  w: 116.74,
  y0: 6.4,
  width: 1.39,
  height: 0.95,
  text: "ΚΣ",
  bg: "transparent",
  fg: "#fffaf0",
});
// Run the arch soffits, cornice and fascia in the same frame as each bay.
function bay(u: number, w: number, turn: number, span: number) {
  const c = Math.cos(turn * Math.PI / 180);
  const s = Math.sin(turn * Math.PI / 180);
  function piece(x: number, out: number, y: number, length: number, depth: number, h: number, tone: SlabTone) {
    box(u + c * out - s * x, w + s * out + c * x, y, depth, length, h, tone,
      tone === "brick" ? brick : undefined, turn);
  }

  const opening = span - 0.44;
  const n = 24;
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n - 0.5;
    const y = 4.55 - 0.19 * (2 * t) ** 2;
    piece(t * opening, -0.21, y, opening / n + 0.002, 0.42, 4.96 - y, "brick");
    // Textured masonry has vertical faces only. Close the underside.
    piece(t * opening, -0.21, y - 0.015, opening / n + 0.003, 0.423, 0.04, "divinityBrick");
    piece(t * opening, 0.008, y, opening / n - 0.014, 0.025, 0.19, "divinityBrick");
  }
  piece(0, -0.14, 4.92, span + 0.12, 0.49, 0.14, "white");
  piece(0, 0, 5.06, span + 0.16, 0.35, 0.055, "slate");
  piece(0, 0, 5.115, span + 0.16, 0.39, 0.08, "white");
  piece(0, 0, 7.68, span + 0.15, 0.24, 0.1, "limestone");
  piece(0, 0, 7.78, span + 0.19, 0.38, 0.14, "white");
}
bay(-308, 118.54, 0, 3.68);
bay(leftU - returnSpan / 2, leftW, 90, returnSpan);
for (const x of [1.25, 3.75, 6.25]) bay(...porchPoint(x), 45, 2.5);
for (const x of [0, 2.5, 5, 7.5])
  box(...porchPoint(x, -0.21), 1.81, 0.42, 0.44, 3.14, "brick", brick, 45);
for (const [u, w] of [[-308.21, 116.93], [-308.21, 120.3],
  [leftU - 0.09, leftW - 0.21], [towerU + 0.21, leftW - 0.21]] as const)
  box(u, w, 1.81, 0.42, 0.44, 3.14, "brick", brick);
for (const x of [0, 7.5])
  box(...porchPoint(x, 0.04), 1.81, 0.09, 0.09, 3.13, "white");
for (const x of [1.5, 6]) {
  face(...porchPoint(x), "u", false, 45).sash(5.83, 0.77, 1.43);
  face(...porchPoint(x, -2.65), "u", false, 45).sash(2.39, 0.72, 1.69);
}
for (let i = -5; i <= 5; i++)
  box(...porchPoint(3.75 + i * 0.72, 0.02), 5.2, 0.044, 0.047, 2.48, "limestone", undefined, 45);
face(-310.65, 118.38, "u").door(1.81);
face(...porchPoint(3.75, -2.65), "u", false, 45).door(1.81, true);
for (const x of [3.54, 3.96]) {
  const panel = face(...porchPoint(x, -2.65), "u", false, 45).panel;
  panel(1.98, 0.34, 0.67, "stone", 0.035, 0.161);
  panel(2.02, 0.28, 0.59, "limestone", 0.03, 0.18);
}
for (const x of [-0.13, 7.63])
  beams.push({
    from: [...porchPoint(3.75, 0.14), 8.8],
    to: [...porchPoint(x, 0.14), 7.81],
    width: 0.19, depth: 0.21, tone: "white",
  });
box(-306.45, 116.35, 1.81, 0.56, 0.58, 0.88, "slate");
signs.push({
  axis: "u",
  u: -306.13,
  w: 116.35,
  y0: 2.78,
  width: 0.47,
  height: 0.34,
  text: "FDC",
  bg: "#ae2527",
  fg: "#fff",
});
// Continuous glass and stepped coping follow the same footprint as the shaft.
const towerCenter = (towerU - 319.62) / 2;
const towerWidth = towerU + 319.62;
const towerLength = towerEnd - 116.7;
const midW = towerEnd - towerLength / 2;
function band(y: number, h: number, projection: number, tone: SlabTone) {
  box(towerCenter, midW, towerBase + y, towerWidth + 2 * projection,
    towerLength + 2 * projection, h, tone);
}
band(-0.07, 0.13, 0.09, "limestone");
band(0.06, 0.76, 0.015, "towerGlassPale");
for (const u of [-319.62, towerU])
  for (let i = 0; i <= 10; i++)
    box(u, 116.7 + i * towerLength / 10, towerBase, 0.11, 0.075, 0.84, "white");
for (const w of [116.7, towerEnd])
  for (let i = 0; i <= 3; i++)
    box(-319.62 + i * towerWidth / 3, w, towerBase, 0.075, 0.11, 0.84, "white");
band(0.82, 0.12, 0.11, "white");
band(0.94, 0.1, 0.21, "limestone");
band(1.04, 0.13, 0.29, "white");
band(1.17, 0.045, 0.31, "slate");
signs.push({
  axis: "w", u: towerCenter, w: towerEnd + 0.06, y0: 6.05, width: 1.26, height: 0.88,
  text: "ΚΣ", bg: "transparent", fg: "#eeeae3",
});
// IMG_6030: the fire door faces the approach on the short return.
// The separate alley door is around the corner on the long wall.
const fireU = -321.86, fireW = 116.7, fireY = 1.51;
const fire = face(fireU, fireW, "w");
fire.door(fireY, false, "garlandCoralDeep");
signs.push({
  axis: "w", u: fireU, w: fireW + 0.16, y0: fireY + 1.38,
  width: 0.31, height: 0.33, text: "FIRE\nSPRINKLER\nROOM",
  bg: "#a32931", fg: "#ffffff",
});
for (const y of [0.18, 1.04, 1.94])
  fire.panel(fireY + y, 0.036, 0.12, "garlandMetal", 0.044, 0.15, 0.5);
fire.panel(fireY + 1.04, 0.046, 0.046, "towerGlassPale", 0.045, 0.16, -0.41);
fire.panel(3.61, 0.15, 0.15, "garlandCoralDeep", 0.14, 0.1, -0.99);
fire.panel(3.68, 0.11, 0.04, "white", 0.04, 0.18, -0.99);
box(-322.95, fireW, 2.04, 1, 0.12, 0.12, "limestone");
box(-320.46, fireW, 2.04, 1.68, 0.12, 0.12, "limestone");
box(-321.54, 116.82, 7.68, 4.05, 0.26, 0.17, "white");
box(-323.43, 116.81, 1.4, 0.11, 0.13, 6.39, "white");
box(-319.74, 118.11, 1.36, 0.13, 0.13, 6.58, "white");
face(-319.62, 121.33, "u", true).panel(2.04, 9.22, 0.12, "limestone");
for (const w of [106.9, 111.4, 114.7]) face(-323.45, w, "u", true).sash(5.51);
face(-323.45, 112.5, "u", true).door(1.5);
face(-323.45, 110.62, "u", true).panel(2.04, 12.13, 0.12, "limestone");
box(fireU, 118.87, fireY - 0.18, 1.28, 4.34, 0.18, "patio");
box(-323.87, 120.4, fireY - 0.18, 2.74, 1.28, 0.18, "patio");
for (const u of [-322.98, -323.92, -324.72])
  shrubs.push({ u, w: 117.62, size: [1.08, 1.17, 1.12] });
// A continuous terrace follows the three arcade faces to the tower.
const terrace: [number, number][] = [
  [towerU, 116.7], [-304.71, 116.7], [-304.78, 120.81],
  [-312.03, 128.06], [towerU + 0.1, 128.06], [towerU + 0.1, towerEnd], [towerU, towerEnd],
];
// The Vanderbilt Place flight cuts through the capped wall opposite the tower.
const streetU = -313.95, streetW = 128.06, streetWidth = 2.18;
const leftEnd = streetU - streetWidth / 2;
const rightEnd = streetU + streetWidth / 2;
export function onKsigSteps(x: number, z: number): boolean {
  const [u, w] = toGrid(60.2, x, z);
  // Include the half-length of a generated bench, so neither end overlaps.
  return Math.abs(u - streetU) < streetWidth / 2 + 0.85 && w > streetW - 0.3 && w < 130.4;
}
for (const [u, w, length, turn] of [
  [-304.84, 120.17, 1.46, 0],
  [-308.39, 124.51, 10.31, 45],
  [(towerU + leftEnd) / 2, streetW, leftEnd - towerU, 90],
  [(rightEnd - 312) / 2, streetW, -312 - rightEnd, 90],
  [towerU + 0.1, 127.67, 0.96, 0],
] as const) {
  box(u, w, 0.25, 0.26, length, 1.82, "brick", brick, turn);
  box(u, w, 2.07, 0.33, length + 0.1, 0.09, "stone", undefined, turn);
}
for (const x of [1.1, 6.4]) {
  for (const dx of [-0.67, 0.67])
    box(...porchPoint(x + dx, -1.49), 1.81, 0.49, 0.11, 0.46, "deck", undefined, 45);
  box(...porchPoint(x, -1.49), 2.27, 0.57, 1.71, 0.085, "deck", undefined, 45);
  for (let i = 0; i < 4; i++)
    box(...porchPoint(x, -1.74), 2.37 + i * 0.115, 0.08, 1.72, 0.087, "deck", undefined, 45);
}
// Slatted seat on the open terrace, parallel to the diagonal parapet.
function seat(x: number, y: number, width: number, depth: number, height: number) {
  box(...porchPoint(x, 1.81), y, depth, width, height, "slate", undefined, 45);
}
for (const x of [2.1, 3.8]) seat(x, 1.81, 0.09, 0.46, 0.45);
seat(2.95, 2.26, 1.93, 0.5, 0.07);
for (let i = 0; i <= 12; i++)
  box(...porchPoint(2.05 + 0.15 * i, 1.59), 2.32, 0.06, 0.075, 0.44, "slate", undefined, 45);
box(...porchPoint(2.95, 1.59), 2.76, 0.08, 1.93, 0.08, "stone", undefined, 45);
for (const x of [1, 2.35, 3.7, 5.05, 6.4]) {
  const [u, w] = porchPoint(x, 3.3);
  shrubs.push({ u, w, size: [1.35, 1.4, 1.35] });
}
for (const w of [98.8, 105.4, 113.55])
  shrubs.push({ u: -305.56, w, size: [1.27, 0.82, 1.34] });
// IMG_6022: the brick base carries a balcony level with the stone course.
const balconyY = 1.8;
// KSig-001: the west walk widens into the deck above the AEPi court.
// Keep the outside edge clear of the neighboring fence as it turns.
const walkLeft = -326.765,
  walkRight = -325.235;
const entryW = 101.08,
  courtCorner = -323.42;
// Extend the main bay only. The west landing stops short of the AEPi fence.
const deckEdge = 93.26;
const railW = deckEdge + 0.14;
const railing = {
  height: 1.08,
  pitch: 0.12,
  y: balconyY,
  tone: "iron",
} as const;
const fences: NonNullable<Massing["fences"]> = [
  {
    ...railing,
    points: [
      [-315.24, 95.7],
      [-315.24, railW],
      [courtCorner, railW],
      [courtCorner, 96.81],
      [walkLeft + 0.1, 96.81],
      [walkLeft + 0.1, entryW],
    ],
  },
  {
    ...railing,
    points: [
      [walkRight, entryW - 0.1],
      [-323.52, entryW - 0.1],
    ],
  },
];
for (const [u, w, a, b] of [
  [-315.24, (95.7 + railW) / 2, 0.28, 95.7 - railW],
  [-319.32, railW, 8.5, 0.28],
  [courtCorner, (railW + 96.81) / 2, 0.3, 96.81 - railW],
  [-325.04, 96.81, 3.28, 0.18],
  [walkLeft + 0.12, 98.945, 0.18, 4.27],
  [-324.38, entryW - 0.12, 1.72, 0.18],
] as const) {
  box(u, w, -0.23, a, b, 1.94, "brick", brick);
}
box(
  -319.355,
  (deckEdge + entryW) / 2,
  balconyY - 0.1,
  8.51,
  entryW - deckEdge,
  0.1,
  "patio",
);
const extension = -323.61 - walkLeft;
box(
  walkLeft + extension / 2,
  98.89,
  balconyY - 0.1,
  extension,
  4.38,
  0.1,
  "patio",
);
box(-310.61, 93.31, -0.24, 1.52, 0.81, 1.47, "garlandMetal");
box(-310.61, 93.31, 1.23, 1.57, 0.86, 0.07, "slate");
box(-310.61, 92.89, 0.01, 0.043, 0.04, 1.22, "iron");
// DJ faces the open deck. Leave a metre behind the console for the operator.
const djU = -316.81,
  djW = 97.35;
function booth(
  x: number,
  z: number,
  y: number,
  a: number,
  b: number,
  h: number,
  tone: SlabTone,
) {
  box(djU + x, djW + z, balconyY + y, a, b, h, tone);
}
booth(0, 0, 0, 0.67, 2.42, 1, "iron");
booth(0, 0, 1, 0.85, 2.58, 0.075, "deck");
for (let i = -8; i <= 8; i++)
  booth(-0.35, i * 0.14, 0.04, 0.05, 0.115, 0.91, "stripDeck");
signs.push({
  axis: "u",
  flip: true,
  u: djU - 0.39,
  w: djW,
  y0: balconyY + 0.16,
  width: 1.86,
  height: 0.7,
  text: "ΚΣ",
  bg: "#164036",
  fg: "#fff4d1",
  border: "#efbb53",
});
// Twin decks, mixer, raised laptop and matching speaker stacks.
booth(0, 0, 1.075, 0.56, 1.78, 0.08, "iron");
booth(-0.26, 0, 1.16, 0.055, 0.47, 0.33, "slate");
booth(-0.295, 0, 1.29, 0.02, 0.09, 0.08, "white");
for (let i = -2; i <= 2; i++) {
  booth(0.07, i * 0.084, 1.155, 0.26, 0.02, 0.012, "slate");
  booth(i % 2 ? 0.12 : 0.02, i * 0.084, 1.167, 0.045, 0.052, 0.03, "white");
}
for (const side of [-1, 1]) {
  const z = side * 1.69;
  for (const turn of [0, 45]) {
    box(
      djU,
      djW + side * 0.57,
      balconyY + 1.155,
      0.365,
      0.365,
      0.032,
      "slate",
      undefined,
      turn,
    );
    box(
      djU,
      djW + side * 0.57,
      balconyY + 1.187,
      0.31,
      0.31,
      0.018,
      "iron",
      undefined,
      turn,
    );
  }
  booth(0, side * 0.57, 1.205, 0.1, 0.1, 0.01, "recYellow");
  booth(0.15, z, 0, 0.69, 0.69, 0.68, "iron");
  booth(0.15, z, 0.68, 0.12, 0.12, 0.48, "slate");
  booth(0.15, z, 1.16, 0.51, 0.65, 0.98, "iron");
  for (const [y, size, x] of [
    [0.07, 0.54, -0.2],
    [1.22, 0.49, -0.11],
    [1.8, 0.23, -0.11],
  ] as const)
    featureWindows.push({
      u: djU + x,
      w: djW + z,
      axis: "u",
      flip: true,
      y: balconyY + y,
      width: size,
      height: size,
      round: true,
      clearGlass: true,
      trimTone: "slate",
      glassTone: "garlandBronze",
      trim: 0.035,
    });
}
// Two sagging strands of warm bulbs along the rail and above the booth.
function lights(u: number, w: number, du: number, dw: number, count: number) {
  const point = (t: number): [number, number, number] => [
    u + t * du,
    w + t * dw,
    balconyY + 2.91 - 1.54 * t * (1 - t),
  ];
  for (let i = 0; i <= count; i++) {
    const [x, z, y] = point(i / count);
    if (i === 0 || i === count) {
      // The second strand starts at the first strand's end post.
      if (i || du) box(x, z, balconyY, 0.075, 0.075, 2.91, "iron");
    } else {
      box(x, z, y - 0.085, 0.042, 0.042, 0.085, "iron");
      box(x, z, y - 0.18, 0.095, 0.095, 0.105, "festoon");
    }
    if (i)
      beams.push({
        from: point((i - 1) / count),
        to: point(i / count),
        width: 0.026,
        depth: 0.026,
        tone: "iron",
      });
  }
}
lights(-323.32, 93.55, 7.64, 0, 14);
lights(-315.68, 93.55, 0, 6.54, 12);
// White rakes and short cornice returns visible from the promenade.
for (const [u, w, height, rise, half] of [
  [-306.52, 110.625, 7.85, 2.53, 6.075],
  [-306.26, 103.065, 7.49, 1.02, 1.485],
] as const) {
  for (const side of [-1, 1]) {
    beams.push({
      from: [u + 0.12, w, height + rise],
      to: [u + 0.12, w + side * (half + 0.13), height - 0.06],
      width: 0.22,
      depth: 0.24,
      tone: "white",
    });
    box(
      u + 0.08,
      w + side * (half - 0.42),
      height - 0.13,
      0.33,
      1.08,
      0.17,
      "limestone",
    );
  }
}
for (const side of [-1, 1])
  beams.push({
    from: [-310.9, 95.56, 6.29],
    to: [-310.9 + side * 4.32, 95.56, 4.42],
    width: 0.22,
    depth: 0.22,
    tone: "white",
  });
// The far wall and balcony are partly hidden. Carry the sash spacing around the return.
face(-319.62, 123.85, "u", true).sash(5.48);
face(-319.62, 118.06, "u", true).sash(5.48);
for (const u of [-321.58, -317.44]) face(u, 101.08, "w", true).sash(2.33);
face(-319.4, 101.08, "w", true).door(balconyY);
// Regulation-size folding table with painted sidelines. The cups on it belong to src/systems/beerPong.ts.
const { u: pongU, w: pongW } = PONG.kappaSigma;
const tableTop = balconyY + 0.76;
box(pongU, pongW, tableTop - 0.063, 0.76, 2.44, 0.063, "recTurf");
for (const side of [-1, 1]) {
  box(pongU + side * 0.36, pongW, tableTop, 0.026, 2.44, 0.008, "white");
  box(pongU, pongW + side * 1.2, tableTop, 0.7, 0.026, 0.008, "white");
  for (const x of [-0.29, 0.29])
    box(pongU + x, pongW + side * 0.87, balconyY, 0.05, 0.055, 0.7, "iron");
  box(pongU, pongW + side * 0.87, balconyY + 0.21, 0.6, 0.04, 0.04, "slate");
}
box(pongU, pongW, tableTop, 0.71, 0.025, 0.008, "white");
// Ice chest against the rail, outside the throwing lanes.
box(-318.7, 94, balconyY, 0.88, 0.54, 0.47, "cupRed");
box(-318.7, 94, balconyY + 0.47, 0.91, 0.57, 0.09, "white");
for (const u of [-319.15, -318.25])
  box(u, 94, balconyY + 0.32, 0.055, 0.21, 0.06, "white");
for (const w of [118.5, 122.8, 124])
  shrubs.push({ u: -320.46, w, size: [1.23, 0.88, 1.41] });
box(-306.39, 116.12, 1.41, 0.47, 0.61, 0.4, "slate");
export const KAPPA_SIGMA: Override = {
  family: "F7",
  recipe: "greek-east",
  levels: 2,
  floorHeight: 3.2,
  wall: brick,
  trim: "white_column",
  roof: "gable",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 60.2,
    baseH: 0,
    volumes,
    doors,
    slabs,
    fences,
    signs,
    shrubs,
    featureWindows,
    beams,
    stairs: [
      {
        u: streetU,
        w: streetW,
        axis: "w",
        y0: 1.28,
        rise: 0.53,
        width: streetWidth,
        minW: streetWidth,
        risers: 3,
        landing: 0.44,
        tread: 0.35,
        brickCheeks: true,
        slopedCheeks: true,
        cheekWidth: 0.24,
        cheekHeight: 0.15,
        tone: "patio",
      },
      {
        u: -304.71,
        w: 118.38,
        axis: "u",
        y0: 0.55,
        rise: 1.26,
        width: 1.82,
        minW: 1.82,
        risers: 7,
        tread: 0.31,
        landing: 0.52,
        rails: true,
        brickCheeks: true,
        slopedCheeks: true,
        cheekWidth: 0.34,
        cheekHeight: 0.25,
        tone: "patio",
      },
    ],
    // Carry the walk up the last 31 cm to the open side of the balcony.
    ramps: [{
      u: [walkLeft, walkRight],
      w: [entryW, 104.75],
      axis: "w",
      y: [balconyY, 1.49],
      foundation: true,
      tone: "paving",
    }],
    // Stop the raised lawn at 2402's court and follow the AEPi retaining wall.
    pavements: [
      { points: terrace, y: 1.81, tone: "patio", foundation: true },
      {
        points: [
          [-329.7, 96.39],
          [-323.48, 96.16],
          [-323.48, 105],
          [-329.7, 105],
        ],
        y: 1.41,
        tone: "lawn",
        skirt: "lawn",
        foundation: true,
      },
    ],
    walks: [
      {
        points: [[streetU, streetW + 1.14], [streetU, 130.95]],
        width: streetWidth,
        tone: "sidewalk",
      },
      {
        points: [
          [-302.35, 118.38],
          [-297.28, 118.38],
        ],
        width: 2.44,
        tone: "sidewalk",
      },
      {
        points: [
          [-326, 104.75],
          [-326, 132.2],
        ],
        width: 1.53,
      },
      {
        points: [[-325.235, 112.5], [-323.45, 112.5]],
        width: 1.1,
      },
    ],
  },
};

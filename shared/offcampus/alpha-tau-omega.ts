import type { Massing, Override } from "../buildingSpecs";
import { houseDetails } from "./houseDetails";
import { PONG } from "../pongTables";
import { pongTable } from "./yardTable";

const { wall, box, beam, slabs, beams, windowCuts, doors } = houseDetails();
const front = wall("w", -25.3),
  rear = wall("w", -49.7, true),
  street = wall("u", -481.9, true),
  east = wall("u", -462.3);
const court = 1.27,
  floor = 1.58,
  turnHeight = (court + floor) / 2,
  yard = 0.23,
  brick = "brick_nphc_buff",
  dark = "garlandBronze";
type Face = typeof front;

// Tall dark sashes sit back from the brickwork. Only the sill projects.
function sash(
  f: Face,
  x: number,
  y: number,
  h: number,
  width: number,
  split = true,
) {
  f.window(x, y, width, h, "towerGlassPale", dark);
  if (split) f.panel(x, y + h * 0.5, width - 0.11, 0.06, dark, -0.06, 0.065);
}
for (const w of [
  -47.83, -45.42, -43.01, -40.6, -38.19, -35.78, -31.26, -28.85, -26.44,
]) {
  sash(street, w, 1.87, 2.28, 0.97);
  sash(east, w, 1.87, 2.28, 0.97);
  if (w < -33) sash(east, w, 0.47, 0.73, 0.89, false);
}
sash(front, -464.23, 1.86, 2.29, 0.86);
sash(rear, -466.0, 2.46, 1.27, 1.25, false);
sash(rear, -469.46, 2.46, 1.27, 1.87, false);
rear.panel(-469.46, 2.51, 0.058, 1.15, dark, -0.06, 0.05);
rear.panel(-469.46, 3.96, 1.3, 0.36, dark);
for (let i = 0; i < 4; i++)
  rear.panel(-469.46, 4 + i * 0.075, 1.22, 0.025, "garlandMetal", 0.1, 0.035);

function entry(
  f: Face,
  x: number,
  axis: "u" | "w",
  flip: boolean,
  double: boolean,
  glass = false,
) {
  const [u, w] = f.point(x, floor, 0),
    width = double ? 1.98 : 1.14;
  doors.push({
    u,
    w,
    axis,
    flip,
    y: floor,
    width,
    height: 2.34,
    visual: false,
  });
  const span = width + 1.28;
  f.panel(x, floor, span, 2.73, dark, 0.01, 0.06);
  for (const side of [-1, 1]) {
    f.panel(
      x + side * (width / 2 + 0.32),
      floor + 0.075,
      0.49,
      2.2,
      glass ? "towerGlassPale" : "stadiumFrosted",
      0.052,
      0.034,
    );
    f.panel(
      x + side * (span / 2 + 0.38),
      floor + 1.79,
      0.26,
      0.54,
      "iron",
      0.095,
      0.2,
    );
    f.panel(
      x + side * (span / 2 + 0.38),
      floor + 1.86,
      0.19,
      0.4,
      "festoon",
      0.21,
      0.08,
    );
  }
  f.panel(x, floor + 2.38, span - 0.14, 0.29, "towerGlass", 0.05, 0.03);
  for (const s of double ? [-1, 1] : [0]) {
    const a = double ? width / 2 : width,
      c = x + (s * a) / 2;
    f.panel(c, floor + 0.03, a - 0.045, 2.26, "stadiumCharcoal", 0.058, 0.047);
    if (glass)
      f.panel(c, floor + 0.14, a - 0.16, 2.07, "towerGlassPale", 0.09, 0.03);
    f.panel(
      c - (s || -1) * (a / 2 - 0.13),
      floor + 0.93,
      0.044,
      0.31,
      "garlandMetal",
      0.158,
      0.13,
    );
  }
}
// Street View shows a recessed timber pair with a deep glazed transom.
const doorX = -470.22;
windowCuts.push({ u: doorX, w: -25.3, y: floor, width: 3.44, height: 2.92 });
const recess = wall("w", -25.91);
doors.push({
  u: doorX,
  w: -25.91,
  axis: "w",
  y: floor,
  width: 1.96,
  height: 2.34,
  visual: false,
});
recess.panel(doorX, floor, 3.5, 2.96, "iron");
recess.panel(doorX, floor + 2.36, 3.34, 0.52, "glass", 0.105, 0.04);
for (const side of [-1, 1]) {
  const x = doorX + side * 0.498;
  recess.panel(x, floor, 0.978, 2.3, "woodOrange", 0.125, 0.06);
  for (let i = 0; i < 3; i++)
    recess.panel(
      x,
      floor + 0.15 + i * 0.72,
      0.76,
      0.55,
      "stripDeck",
      0.167,
      0.028,
    );
  recess.panel(
    doorX + side * 0.1,
    floor + 1,
    0.076,
    0.14,
    "garlandMetal",
    0.22,
    0.08,
  );
  recess.panel(
    doorX + side * 1.35,
    floor + 0.045,
    0.62,
    2.25,
    "stadiumFrosted",
    0.114,
    0.04,
  );
  recess.panel(
    doorX + side * 1.014,
    floor + 2.34,
    0.056,
    0.56,
    "iron",
    0.14,
    0.04,
  );
  box(doorX + side * 1.75, -25.58, floor, 0.095, 0.72, 2.97, "brick").facade =
    brick;
  front.panel(
    doorX + (side < 0 ? -7.35 : 3.04),
    3.55,
    0.14,
    0.32,
    "iron",
    0.09,
    0.18,
  );
}
box(doorX, -25.6, 4.48, 3.5, 0.74, 0.08, "limestone");
pad(doorX, -25.61, 3.46, 0.62, floor);
entry(street, -33.5, "u", true, false);
entry(rear, -475.4, "w", true, true, true);
front.panel(-473.63, floor, 1.17, 2.96, "slate");
box(-477, -35.4, 4.29, 1.18, 1.18, 2.81, "brick").facade = brick;
box(-477, -35.4, 7.1, 1.31, 1.31, 0.12, dark);
for (const u of [-482.47, -461.73]) {
  box(u, -37.5, 4.32, 1.14, 26.82, 0.13, "limestone");
  box(u, -37.5, 4.38, 1.15, 26.82, 0.16, "garlandBronze");
  for (const w of [-48.9, -36.74, -25.89])
    box(u < -470 ? -481.97 : -462.23, w, 0.06, 0.115, 0.115, 4.45, dark);
}
// Deep gable-end shade and dark rake boards.
for (const [w, sign] of [
  [-25.3, 1],
  [-49.7, -1],
] as const) {
  for (const side of [-1, 1]) {
    const a = -472.1,
      b = a + side * 10.94;
    beam(
      [a, w + sign * 0.61, 5.72],
      [b, w + sign * 0.61, 4.42],
      1.22,
      "limestone",
      0.17,
    );
    beam(
      [a, w + sign * 1.2, 5.82],
      [b, w + sign * 1.2, 4.52],
      0.17,
      "garlandBronze",
      0.18,
    );
  }
}
function pad(u: number, w: number, a: number, b: number, y: number) {
  const slab = box(u, w, -0.13, a, b, y + 0.13, "patio");
  slab.foundation = true;
  slab.facadeGrade = true;
}
// The steps descend to a lower paved court. The accessible route folds back at the east end.
pad(-477.42, -23.34, 8.96, 3.92, court);
pad(-470.94, -24.47, 4, 1.66, floor);
pad(-470.94, -22.51, 4, 2.26, court);
pad(-463.08, -22.98, 1.56, 3.6, turnHeight);
const runs: NonNullable<Massing["ramps"]> = [];
for (const [w, left, right] of [
  [-23.88, floor, turnHeight],
  [-22.08, court, turnHeight],
] as const) {
  runs.push({
    axis: "u",
    u: [-468.94, -463.86],
    w: [w - 0.9, w + 0.9],
    y: [left, right],
    tone: "patio",
    foundation: true,
  });
  for (const edge of [w - 0.855, w + 0.855]) {
    for (const h of [0.51, 0.93])
      beam([-468.94, edge, left + h], [-463.86, edge, right + h], 0.042);
    for (let i = 0; i <= 3; i++)
      box(
        -468.94 + (5.08 * i) / 3,
        edge,
        left + ((right - left) * i) / 3,
        0.045,
        0.045,
        0.95,
        "iron",
      );
  }
}
for (const z of [-24.735, -21.225])
  beam([-463.86, z, turnHeight + 0.93], [-462.4, z, turnHeight + 0.93], 0.045);
for (const z of [-24.735, -22.98, -21.225])
  box(-462.4, z, turnHeight, 0.045, 0.045, 0.95, "iron");
beam(
  [-462.4, -24.735, turnHeight + 0.93],
  [-462.4, -21.225, turnHeight + 0.93],
  0.045,
);
box(-474.05, -24.69, court, 2.22, 1.22, 1.55 - court, "brick").facade = brick;
box(-474.05, -24.69, 1.55, 2.31, 1.3, 0.09, "stone");
pad(-483.15, -23.34, 2.5, 3.92, court);
pad(-473.35, -20.95, 22.1, 0.86, court);
pad(-482.42, -33.5, 1.04, 2.62, floor);
pad(-475.4, -50.49, 3.22, 1.58, floor);
pad(-472.1, -53.94, 20.24, 5.48, yard);
pad(-467.6, -50.45, 10.6, 1.56, yard);
pad(-479.64, -50.46, 5.16, 1.56, yard);
function stone(u: number, w: number, a: number, b: number, top: number) {
  box(u, w, 0, a, b, top - 0.095, "towerConcrete");
  // Stagger the exposed courses along the south retaining wall.
  if (a > 5) {
    for (let row = 0; row < 5; row++) {
      const count = Math.ceil(a / 0.72) + (row % 2);
      const width = a / count;
      for (let i = 0; i < count; i++)
        box(
          u - a / 2 + (i + 0.5) * width,
          w + b / 2,
          top - 0.845 + row * 0.15,
          width - 0.016,
          0.046,
          0.139,
          (i + row) % 3 === 0 ? "patio" : "stone",
        );
    }
  }
  box(u, w, top - 0.095, a + 0.06, b + 0.06, 0.095, "limestone");
}
stone(-478.29, -20.42, 12.72, 0.47, 1.44);
stone(-465.37, -20.42, 6.98, 0.47, 1.44);
stone(-484.41, -22.88, 0.47, 4.92, 1.44);
stone(-462.11, -22.88, 0.47, 4.92, 1.44);
stone(-482.99, -35.3, 2.18, 0.84, 1.59);
const shrubs: NonNullable<Massing["shrubs"]> = [];
for (const u of [
  -483, -481.7, -480.4, -479.1, -477.8, -476.5, -475.2, -473.9, -472.6, -468.3,
  -467, -465.7, -464.4, -463.1,
])
  shrubs.push({ u, w: -19.79, size: [1.19, 0.81, 1.04] });
for (let i = 0; i < 8; i++)
  shrubs.push({ u: -482.68, w: -31.64 + i * 0.83, size: [1.47, 1.05, 1.36] });
for (let i = 0; i < 6; i++)
  shrubs.push({ u: -483.72, w: -56.7 + i * 1.89, size: [1.79, 2.27, 1.89] });
for (let i = 0; i < 7; i++)
  shrubs.push({ u: -480 + i * 2.33, w: -57.48, size: [1.25, 1.46, 1.21] });

// Capped return and scored concrete at the street end of the terrace.
for (let i = 0; i < 6; i++) {
  const w = -24.9 + i * 0.78;
  box(-484.66, w, 0.39, 0.056, 0.759, 0.92, i % 2 ? "stone" : "towerConcrete");
}
for (let i = 0; i < 6; i++)
  box(-483.23 + i * 1.79, -22.98, court, 0.013, 4.56, 0.004, "stone");
for (const w of [-23.7, -22.1])
  box(-478.61, w, court, 11.06, 0.014, 0.004, "stone");
for (const w of [-24.7, -23.62, -22.57, -21.37])
  shrubs.push({ u: -485.15, w, size: [1.03, 0.74, 1.11] });
// Screened iron enclosure with a pedestrian opening at the northeast corner.
const fences: NonNullable<Massing["fences"]> = [];
function screen(a: number, b: number, c: number, d: number) {
  const along = a !== c;
  fences.push({
    points: [
      [a, b],
      [c, d],
    ],
    height: 1.98,
    pitch: 0.155,
    y: yard,
    tone: "iron",
  });
  box(
    (a + c) / 2,
    (b + d) / 2,
    yard + 0.1,
    along ? c - a : 0.046,
    along ? 0.046 : d - b,
    1.76,
    "stadiumCharcoal",
  );
}
screen(-482.22, -56.68, -464.8, -56.68);
screen(-463.12, -56.68, -461.98, -56.68);
screen(-461.98, -56.68, -461.98, -49.7);
screen(-482.22, -56.68, -482.22, -49.7);
screen(-482.22, -49.7, -481.87, -49.7);
screen(-462.32, -49.7, -461.98, -49.7);
for (const u of [-477, -473.8]) {
  beam([u, -49.72, 2.56], [u, -51.28, 2.56], 0.06);
  beam([u, -51.28, floor], [u, -51.28, 2.56], 0.07);
}
// The hoop itself is the shared playable one, placed in shared/basketballHoops.ts.
// Party setup at the west end. Leave the stairs, gate and basketball lane open.
const booth = -53.24;
box(-481.1, booth, yard, 2.12, 5.35, 0.12, "stripDeck");
const stage = yard + 0.12;
box(-480.58, booth, stage, 0.76, 2.55, 1, "deck");
box(-480.58, booth, stage + 1, 0.87, 2.71, 0.09, "iron");
box(-480.14, booth, stage + 1, 0.02, 2.7, 0.036, "festoon");
box(-480.58, booth, stage + 1.09, 0.46, 0.56, 0.05, "garlandMetal");
box(-480.36, booth, stage + 1.14, 0.04, 0.56, 0.34, "slate");
for (const side of [-1, 1]) {
  const w = booth + side * 2;
  for (const angle of [0, 45])
    box(-480.58, booth + side * 0.78, stage + 1.09, 0.39, 0.39, 0.045, "slate", angle);
  box(-480.89, w, stage, 0.7, 0.78, 1.83, "iron");
  for (const [h, r] of [[0.47, 0.31], [1.18, 0.24], [1.59, 0.09]] as const) {
    const point = (i: number): [number, number, number] => [
      -480.525,
      w + r * Math.cos(i * Math.PI / 6),
      stage + h + r * Math.sin(i * Math.PI / 6),
    ];
    for (let i = 0; i < 12; i++) beam(point(i), point(i + 1), 0.029, "stadiumGold");
    box(-480.52, w, stage + h - r * 0.3, 0.05, r * 0.6, r * 0.6, "slate");
  }
}
pongTable({ box, beam }, PONG.ato);

// Strings of warm bulbs between the rear wall and the fence posts.
for (const u of [-481.7, -477.5, -473.25, -469.05]) {
  box(u, -56.56, yard, 0.075, 0.075, 3.87, "iron");
  const cable = (i: number): [number, number, number] => [
    u, -49.7 - 0.686 * i, 4.06 - 0.54 * Math.sin(Math.PI * i / 10),
  ];
  for (let i = 1; i <= 10; i++) {
    beam(cable(i - 1), cable(i), 0.023);
    if (i === 10) continue;
    const [x, w, y] = cable(i);
    box(x, w, y - 0.09, 0.046, 0.046, 0.095, "iron");
    box(x, w, y - 0.2, 0.106, 0.106, 0.12, "festoon");
  }
}

// Low seating faces the court, with a cooler at each end.
for (const u of [-476.45, -474.3, -472.15]) {
  box(u, -56.02, yard, 2.12, 0.86, 0.31, "stripDeck");
  box(u, -56.37, yard + 0.31, 2.12, 0.18, 0.59, "signBlue");
  for (const s of [-1, 1])
    box(u + s * 0.525, -55.93, yard + 0.31, 1.03, 0.66, 0.16, "recSlot");
}
for (const u of [-478.13, -470.49]) {
  box(u, -56.04, yard, 0.82, 0.53, 0.46, "cupRed");
  box(u, -56.04, yard + 0.46, 0.86, 0.57, 0.08, "white");
  box(u, -55.77, yard + 0.32, 0.25, 0.043, 0.05, "white");
}

export const ATO: Override = {
  family: "F7",
  recipe: "greek-west",
  levels: 1,
  floorHeight: 3.6,
  wall: brick,
  trim: "stone",
  roof: "gable",
  parapet: false,
  parts: [],
  confidence: "high",
  needsPhoto: false,
  massing: {
    grid: 58.5,
    baseH: 0,
    volumes: [
      {
        u: [-481.9, -462.3],
        w: [-49.7, -25.3],
        eave: 4.52,
        roof: "gable",
        ridge: 1.3,
        ridgeAlong: "w",
        roofColor: "garlandSlate",
        facade: brick,
        bands: [],
        gableTone: "stadiumTan",
        rakeTone: "garlandBronze",
        gableTrim: 0.04,
        roofSoffit: true,
        eaveOver: 1.13,
        plainRoof: true,
      },
    ],
    slabs,
    doors,
    beams,
    windowCuts,
    shrubs,
    fences,
    signs: [
      {
        u: -480.18,
        w: booth,
        axis: "u",
        y0: stage + 0.1,
        width: 2.36,
        height: 0.8,
        text: "ΑΤΩ",
        fg: "#ffda79",
        bg: "#163f76",
        border: "#e7b84a",
      },
      {
        u: -480.17,
        w: -25.22,
        axis: "w",
        y0: 3.1,
        width: 1.97,
        height: 0.78,
        text: "Α Τ Ω",
        fg: "#211e22",
        bg: "transparent",
      },
      {
        u: -473.63,
        w: -25.19,
        axis: "w",
        y0: 2.71,
        width: 1,
        height: 1.45,
        text: "ΑΤΩ",
        layout: "stacked",
        bg: "transparent",
        fg: "#b9bcb3",
      },
    ],
    stairs: [
      {
        axis: "w",
        u: -470.22,
        w: -23.64,
        y0: court,
        rise: floor - court,
        width: 2.68,
        minW: 2.68,
        tread: 0.49,
        landing: 0.18,
        risers: 3,
        bare: true,

        light: true,
      },
      {
        axis: "u",
        flip: true,
        u: -482.94,
        w: -33.5,
        y0: 0.65,
        rise: 0.93,
        width: 2.5,
        minW: 2.5,
        tread: 0.29,
        landing: 0.17,
        risers: 6,
        bare: true,
        rails: true,
        light: true,
      },
      {
        axis: "w",
        flip: true,
        u: -475.4,
        w: -51.28,
        y0: yard,
        rise: floor - yard,
        width: 3.2,
        minW: 3.2,
        tread: 0.28,
        landing: 0.16,
        risers: 8,
        rails: true,
        bare: true,
        light: true,
      },
    ],
    ramps: [
      ...runs,
      {
        axis: "w",
        u: [-471.53, -468.91],
        w: [-20.52, -18.85],
        y: [court, 1.01],
        tone: "limestone",
        foundation: true,
      },
      {
        axis: "u",
        u: [-490.5, -484.56],
        w: [-34.75, -32.25],
        y: [0.11, 0.65],
        tone: "paving",
        foundation: true,
      },
      {
        axis: "w",
        u: [-464.8, -463.12],
        w: [-58.25, -56.68],
        y: [0.01, yard],
        tone: "paving",
        foundation: true,
      },
    ],
    // The shared concrete walk (way/1053160445) meets the ramp directly.
    patioTables: [
      { u: -476.74, w: -23.09, y: court, tone: "deck", cafe: true },
    ],
  },
};

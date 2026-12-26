import type { Massing, Override, Volume, SlabTone } from "../buildingSpecs";
import { PONG } from "../pongTables";
import { pongTable } from "./yardTable";
import { houseDetails } from "./houseDetails";

// The lawn is uphill (+w). The upper floor opens directly onto the south terrace.
const { wall, box, beam, slabs, beams, doors, windowCuts } = houseDetails();
const brick = "brick_peabody_plain",
  deck = 3.07,
  court = 0.46;
const east = wall("u", -406.2),
  west = wall("u", -424.6, true),
  north = wall("w", -46.9, true);
const volumes: Volume[] = [];
function wing(u: [number, number], w: [number, number], eave: number) {
  volumes.push({
    u,
    w,
    eave,
    roof: "flat",
    roofColor: "bronze",
    facade: brick,
    bands: [],
  });
  const x = (u[0] + u[1]) / 2,
    z = (w[0] + w[1]) / 2,
    a = u[1] - u[0],
    b = w[1] - w[0];
  box(x, z, eave - 0.32, a + 0.19, b + 0.19, 0.31, "limestone");
  box(x, z, eave - 0.01, a + 0.32, b + 0.32, 0.107, "recBrown");
}
wing([-424.6, -406.2], [-46.9, -31.2], 6.76);
wing([-424.6, -413.84], [-31.2, -23.5], 6.82);
wing([-413.84, -403.9], [-31.2, -21.5], 6.91);
function masonry(
  u: number,
  w: number,
  y: number,
  a: number,
  b: number,
  h: number,
  cap = true,
) {
  box(u, w, y, a, b, h, "brick").facade = brick;
  if (cap) box(u, w, y + h, a + 0.07, b + 0.07, 0.09, "limestone");
}
masonry(-407.31, -30.21, 6.78, 1.32, 1.51, 2.66);
box(-407.31, -30.21, 9.53, 0.74, 0.84, 0.18, "garlandBronze");
// Continuous fascia and shaded porch soffit. The entry sits two metres behind the sunroom.
box(-419.23, -22.45, 6.29, 11.34, 2.72, 0.47, "limestone");
box(-419.23, -22.45, 6.76, 11.44, 2.83, 0.16, "recBrown");
box(-408.84, -21.19, 6.4, 10.53, 1.14, 0.47, "limestone");
box(-408.84, -21.19, 6.87, 10.67, 1.26, 0.15, "recBrown");
for (const u of [-424.3, -418.48, -417.34, -414.03]) {
  masonry(u, -21.7, deck, 0.34, 0.38, 3.24, false);
}
box(-417.91, -21.73, 4.1, 0.88, 0.14, 2.17, "stadiumCharcoal");
const fascia = wall("w", -21.5),
  entry = wall("w", -23.5);
type Face = typeof entry;
function windowUnit(
  f: Face,
  x: number,
  y: number,
  width: number,
  h: number,
  glass: SlabTone = "bcmGlass",
  trim: SlabTone = "garlandBronze",
) {
  const [u, w] = f.point(x, y, 0);
  windowCuts.push({ u, w, y: y + 0.01, width: width - 0.02, height: h - 0.02 });
  for (const side of [-1, 1]) {
    f.panel(x + (side * (width - 0.076)) / 2, y, 0.076, h, trim, -0.068, 0.157);
    f.panel(
      x,
      y + ((side + 1) * (h - 0.076)) / 2,
      width - 0.15,
      0.076,
      trim,
      -0.068,
      0.157,
    );
  }
  f.panel(x, y + 0.068, width - 0.136, h - 0.136, glass, -0.143, 0.026);
  f.panel(x, y - 0.067, width + 0.072, 0.073, trim, 0.022, 0.17);
}
// Black metal windows have continuous center lights and short vents above and below.
function steel(f: Face, x: number, y: number, width: number, h: number) {
  windowUnit(f, x, y, width, h, "towerGlassPale");
  for (const s of [-1, 1]) {
    f.panel(
      x,
      y + h * (0.5 + s * 0.243),
      width - 0.14,
      0.067,
      "garlandBronze",
      -0.086,
      0.067,
    );
    for (const j of [-1, 1])
      f.panel(
        x + j * width * (s < 0 ? 0.22 : 0.165),
        y + (s < 0 ? 0.055 : 0.74 * h),
        0.054,
        h * 0.235,
        "garlandBronze",
        -0.084,
        0.072,
      );
  }
}
windowUnit(fascia, -408.88, 3.23, 8.85, 3.03, "towerGlass", "white");
for (let i = 1; i < 6; i++)
  fascia.panel(
    -413.305 + (8.85 * i) / 6,
    3.26,
    0.089,
    2.96,
    "white",
    -0.044,
    0.133,
  );
for (let i = 1; i < 5; i++)
  fascia.panel(
    -408.88,
    3.23 + (i * 3.03) / 5,
    8.76,
    0.068,
    "white",
    -0.046,
    0.135,
  );
windowUnit(entry, -421.29, 4.77, 3.62, 0.96, "towerGlassPale", "limestone");
for (const x of [-422.18, -420.4])
  entry.panel(x, 4.79, 0.069, 0.91, "limestone", -0.046, 0.11);
function glazed(
  f: Face,
  axis: "u" | "w",
  flip: boolean,
  x: number,
  y: number,
  width: number,
  h: number,
) {
  const [u, w] = f.point(x, y, 0);
  doors.push({ axis, flip, u, w, y, width, height: h, visual: false });
  windowUnit(f, x, y, width, h, "towerGlassPale");
  f.panel(x, y, 0.093, h, "garlandBronze", -0.026, 0.112);
  for (const s of [-1, 1]) {
    f.panel(x + s * 0.12, y + 0.86, 0.06, 0.46, "garlandBronze", 0.058, 0.098);
    f.panel(
      x + s * width * 0.25,
      y + 0.07,
      width * 0.45,
      0.14,
      "garlandBronze",
      -0.036,
      0.13,
    );
  }
}
glazed(entry, "w", false, -415.83, deck, 2.03, 2.29);
for (const x of [-417.11, -414.55])
  windowUnit(entry, x, deck, 0.5, 2.29, "towerGlassPale");
windowUnit(entry, -415.83, 5.4, 3.08, 0.77, "towerGlassPale");
for (const u of [-423.87, -405.79, -405.25]) {
  box(u, -21.11, 6.01, 0.25, 0.27, 0.39, "garlandBronze");
  box(u, -20.96, 6.05, 0.16, 0.046, 0.15, "towerConcrete");
}
// East projection and service recess (IMG_6063–6064).
steel(wall("u", -403.9), -26.29, 3.87, 3.77, 2.03);
steel(east, -33.73, 4.1, 2.43, 1.85);
steel(east, -38.2, 4.1, 2.75, 1.85);
steel(east, -44.18, 1.09, 2.48, 1.84);
for (const w of [-35.51, -37.63])
  windowUnit(east, w, 1.13, 1.05, 1.66, "bcmGlass");
east.panel(-33.37, 0.55, 1.27, 2.32, "garlandBronze");
east.panel(-33.37, 0.57, 1.14, 2.22, "white", 0.114, 0.06);
east.panel(-33.81, 1.52, 0.072, 0.18, "iron", 0.18, 0.093);
east.panel(-33.37, 3.06, 0.4, 0.19, "towerConcrete", 0.12, 0.25);
doors.push({
  axis: "u",
  u: -406.2,
  w: -33.37,
  y: 0.55,
  width: 1.14,
  height: 2.22,
  visual: false,
});
for (const w of [-39.52, -40.16, -41.34]) {
  east.panel(
    w,
    1.29,
    w === -41.34 ? 1.02 : 0.46,
    0.85,
    "towerConcrete",
    0.175,
    0.31,
  );
  east.panel(w, 0.27, 0.067, 1.11, "garlandMetal", 0.161, 0.09);
}
for (const y of [3.17, 3.73])
  east.panel(-37.28, y, 6.06, 0.058, "recPole", 0.097, 0.06);
for (const w of [-34.28, -36.65, -40.28])
  east.panel(w, 0.36, 0.069, 3.41, "recPole", 0.1, 0.065);
for (const w of [-39.52, -40.16])
  east.panel(w, 1.63, 0.23, 0.24, "recWhite", 0.36, 0.085);
for (const w of [-38.47, -38.76])
  east.panel(w, 1.67, 0.19, 0.22, "terracotta", 0.2, 0.36);
for (const w of [-30.57, -29.18]) {
  box(-403.22, w, 0.74, 1.14, 1.17, 1.27, "recSlot");
  for (let i = 0; i < 9; i++)
    box(-402.64, w, 0.91 + 0.106 * i, 0.033, 1, 0.036, "towerConcrete");
  box(-403.22, w, 2, 1.18, 1.19, 0.061, "towerConcrete");
}
wall("u", -403.9).panel(-30.9, 0.73, 0.11, 5.95, "white", 0.102, 0.126);
// West wall and rear service yard.
for (const w of [-26.13, -30, -35.22, -40.17, -44.53])
  steel(west, w, 4.01, 2.3, 1.88);
for (const w of [-35.22, -40.17]) steel(west, w, 1.04, 2.3, 1.75);
glazed(west, "u", true, -44.53, 0.24, 1.79, 2.31);
for (const [i, u] of [-422.18, -417.68, -413.17, -408.69].entries()) {
  steel(north, u, 4.05, 2.71, 1.91);
  if (i !== 1) steel(north, u, 1.03, 2.71, 1.85);
  north.panel(u - 1.8, 5.95, 0.26, 0.15, "recSlot", 0.169, 0.38);
}
glazed(north, "w", true, -417.68, court, 1.94, 2.32);
for (const u of [-424.37, -411.04, -406.48])
  north.panel(u, court, 0.098, 6.05, "limestone", 0.116, 0.115);
const pavements: NonNullable<Massing["pavements"]> = [];
function pad(a: number, b: number, c: number, d: number, y: number) {
  pavements.push({
    points: [
      [a, c],
      [b, c],
      [b, d],
      [a, d],
    ],
    y,
    tone: "paving",
    foundation: true,
    finish: "jointed",
  });
}
pad(-424.5, -413.84, -23.5, -20.14, deck);
pad(-418.56, -413.84, -20.14, -18.48, deck);
// Fold the ramp along the west side of the front steps. Leave both landings clear of rails.
pad(-424.49, -422.91, -20.14, -16.88, 2.54);
// Keep the masonry outside the ramp foundation. Wrap the level turning pad.
masonry(-423.7, -16.79, 1.29, 1.58, 0.17, 1.32);
masonry(-424.57, -17.62, 1.29, 0.17, 1.83, 1.32);
for (const w of [-16.79, -18.53])
  beam([-424.5, w, 3.45], [-422.91, w, 3.45], 0.055);
beam([-424.5, -18.53, 3.45], [-424.5, -16.79, 3.45], 0.055);
box(-424.5, -18.53, 2.61, 0.06, 0.06, 0.86, "iron");
for (const u of [-424.5, -422.91])
  box(u, -16.79, 2.63, 0.06, 0.06, 0.84, "iron");
for (let i = 0; i < 16; i++) {
  const t = (i + 0.5) / 16;
  masonry(
    -422.91 + t * 5.96,
    -16.84,
    1.29,
    5.96 / 16,
    0.16,
    1.32 - t * 0.532,
    false,
  );
}
beam(
  [-422.91, -16.84, 2.65],
  [-416.95, -16.84, 2.118],
  0.17,
  "limestone",
  0.085,
);
for (const w of [-18.49, -16.84]) {
  for (let i = 0; i <= 4; i++) {
    const u = -422.91 + i * 1.49,
      y = 2.54 - i * 0.133;
    box(u, w, y, 0.049, 0.049, 0.91, "iron");
  }
  beam([-422.91, w, 3.45], [-416.95, w, 2.918], 0.061);
}
for (const w of [-18.5, -20.09]) {
  for (let i = 0; i <= 3; i++) {
    const u = -422.91 + i * 1.45,
      y = 2.54 + i * 0.17667;
    box(u, w, y, 0.049, 0.049, 0.91, "iron");
  }
  beam([-422.91, w, 3.45], [-418.56, w, 3.98], 0.061);
}
pad(-413.84, -404.09, -21.5, -18.48, deck);
pad(-406.2, -404.56, -34.19, -32.55, 0.55);
pad(-426.23, -424.6, -45.59, -43.47, 0.24);
pad(-425.82, -404.95, -57.34, -46.9, court);
const fences: NonNullable<Massing["fences"]> = [];
for (const [lo, hi] of [
  [-418.56, -416.95],
  [-414.71, -404.02],
] as const) {
  masonry((lo + hi) / 2, -18.53, 1.15, hi - lo, 0.24, deck - 1.15);
  fences.push({
    points: [
      [lo, -18.53],
      [hi, -18.53],
    ],
    height: 0.89,
    pitch: 0.13,
    y: deck + 0.084,
  });
}
for (const [u, end] of [
  [-424.42, -23.5],
  [-404.15, -21.5],
] as const) {
  masonry(u, (end - 18.53) / 2, 1.15, 0.24, -18.53 - end, deck - 1.15);
  fences.push({
    points: [
      [u, end],
      [u, -18.53],
    ],
    height: 0.89,
    pitch: 0.13,
    y: deck + 0.084,
  });
}
// Rear street wall and its limestone-capped pilasters sit inside the sidewalk.
masonry(-415.43, -57.28, -0.13, 21.29, 0.32, 2.84);
box(-415.43, -57.46, 0.08, 21.27, 0.14, 0.78, "towerConcrete");
for (let i = 0; i <= 4; i++) {
  const u = -425.87 + i * 5.22;
  masonry(u, -57.29, 0.12, 0.58, 0.61, 2.88);
  box(u, -57.29, 3.08, 0.73, 0.76, 0.13, "limestone");
}
for (const u of [-425.77, -405.04]) {
  fences.push(
    {
      points: [
        [u, -57.26],
        [u, -53.78],
      ],
      y: court,
      height: 2.15,
      pitch: 0.14,
    },
    {
      points: [
        [u, -51.31],
        [u, -46.93],
      ],
      y: court,
      height: 2.15,
      pitch: 0.14,
    },
  );
  for (const [a, b] of [
    [-57.24, -53.8],
    [-51.28, -46.99],
  ] as const)
    box(u, (a + b) / 2, court + 0.13, 0.017, b - a, 1.68, "stadiumCharcoal");
}
// Wood counter, canopy, equipment booth and storage shed visible through the gate.
box(-415.12, -52.31, court, 2.32, 1.07, 1.12, "deck");
box(-415.12, -52.31, court + 1.12, 2.44, 1.2, 0.096, "garlandBronze");
for (const u of [-416.21, -414.03])
  box(u, -51.88, court, 0.116, 0.11, 2.59, "deck");
box(-415.12, -52.3, court + 2.59, 2.64, 1.62, 0.148, "garlandBronze");
box(-410.29, -50.36, court, 1.38, 2.42, 1.16, "stadiumCharcoal");
box(-410.85, -50.36, court + 1.16, 0.17, 2.4, 0.79, "garlandBronze");
box(-410.29, -50.36, court + 1.14, 1.5, 2.53, 0.09, "recSlot");
volumes.push({
  u: [-409.39, -406.96],
  w: [-49.67, -47.28],
  eave: 2.48,
  roof: "gable",
  ridge: 0.66,
  ridgeAlong: "w",
  roofColor: "slate",
  plainRoof: true,
  solidWall: "stadiumCharcoal",
  bands: [],
});
// Hang the open gate back along the fence, outside the route across the yard.
fences.push({
  points: [
    [-405.18, -53.78],
    [-405.18, -56.12],
  ],
  height: 2.1,
  pitch: 0.14,
  y: court,
});
for (const u of [-405.05, -425.77]) {
  for (const w of [-53.78, -51.31])
    box(u, w, court, 0.095, 0.095, 2.28, "iron");
}
// Horizontal slats on the wooden counter and dark stepped bench facing the gate.
for (let i = 0; i < 9; i++)
  box(
    -413.927,
    -52.31,
    court + 0.07 + i * 0.117,
    0.065,
    1.09,
    0.095,
    "recBrown",
  );
for (let i = 0; i < 6; i++)
  box(-415.12, -51.86, court + 1.26 + i * 0.196, 2.08, 0.07, 0.17, "recBrown");
box(-409.37, -50.36, court, 0.73, 2.42, 0.47, "stadiumCharcoal");
box(-409.38, -50.36, court + 0.47, 0.75, 2.45, 0.054, "recSlot");
box(-408.17, -49.7, court, 1.29, 0.07, 1.79, "deck");
for (const x of [-408.8, -407.54])
  box(x, -49.76, court, 0.067, 0.058, 1.89, "limestone");
// Party layout is an interpretation. Keep the gate-to-gate lane free.
pongTable({ box, beam }, PONG.sigmaNu);
for (const u of [-422, -415, -409]) {
  const point = (i: number): [number, number, number] => [
    u,
    -46.91 - i,
    4.26 - 0.62 * Math.sin((Math.PI * i) / 10),
  ];
  box(u, -56.91, court, 0.08, 0.08, 3.86, "iron");
  for (let i = 1; i <= 10; i++) {
    beam(point(i - 1), point(i), 0.024);
    const [x, w, y] = point(i);
    box(x, w, y - 0.16, 0.105, 0.105, 0.14, "festoon");
  }
}
for (const u of [-420, -417.8, -415.6]) {
  box(u, -56.24, court, 2.09, 0.86, 0.35, "deck");
  box(u, -56.58, court + 0.35, 2.09, 0.19, 0.54, "stadiumCharcoal");
  for (const s of [-1, 1])
    box(u + s * 0.51, -56.13, court + 0.35, 1, 0.64, 0.13, "recSlot");
}
for (const u of [-422.1, -413.65]) {
  box(u, -56.14, court, 0.79, 0.51, 0.45, "cupRed");
  box(u, -56.14, court + 0.45, 0.83, 0.55, 0.08, "white");
}
// Bike stands outside the wall, with a mulch bed between the stone plinth and paving.
pavements.push({
  points: [
    [-425.96, -57.67],
    [-404.84, -57.67],
    [-404.84, -59.24],
    [-425.96, -59.24],
  ],
  tone: "mulch",
});
for (let i = 0; i < 9; i++) {
  const u = -420.51 + i * 1.48,
    y = 0.87 + i * 0.012;
  for (const d of [-0.36, 0.36])
    box(u, -59.85 + d, 0.14, 0.055, 0.055, y - 0.14, "towerConcrete");
  const point = (a: number): [number, number, number] => [
    u,
    -59.85 + 0.36 * Math.cos(a),
    y + 0.36 * Math.sin(a),
  ];
  for (let j = 0; j < 8; j++)
    beam(
      point((j * Math.PI) / 8),
      point(((j + 1) * Math.PI) / 8),
      0.052,
      "towerConcrete",
    );
}
const shrubs: NonNullable<Massing["shrubs"]> = [];
for (const u of [-414, -412.6, -411.2, -409.8])
  shrubs.push({ u, w: -17.72, size: [1.46, 0.51, 1.16] });
pavements.push({
  points: [
    [-414.54, -18.41],
    [-404.02, -18.41],
    [-402.26, -17.67],
    [-406.47, -15.89],
    [-412.54, -16.42],
  ],
  tone: "mulch",
});
for (const w of [-23, -24.2, -25.4, -26.6, -27.8])
  shrubs.push({ u: -403.28, w, size: [1.42, 0.52, 1.32] });
export const SIGMA_NU: Override = {
  family: "F7",
  recipe: "greek-mid",
  levels: 2,
  floorHeight: 3.3,
  wall: brick,
  trim: "white_column",
  roof: "flat",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 58.8,
    baseH: 0,
    volumes,
    doors,
    slabs,
    beams,
    windowCuts,
    pavements,
    fences,
    shrubs,
    signs: [
      {
        u: -417.91,
        w: -21.63,
        axis: "w",
        y0: 4.32,
        width: 0.85,
        height: 1.86,
        text: "ΣΝ",
        layout: "stacked",
        fg: "#fff6dc",
        bg: "transparent",
      },
      {
        u: -410.74,
        w: -50.36,
        axis: "u",
        y0: 1.75,
        width: 1.26,
        height: 0.57,
        text: "ΣΝ",
        fg: "#fff6dc",
        bg: "transparent",
      },
    ],
    stairs: [
      {
        axis: "w",
        u: -415.83,
        w: -18.48,
        width: 2.24,
        minW: 2.24,
        risers: 7,
        tread: 0.3,
        rise: 1.15,
        y0: 1.92,
        landing: 0.19,
        bare: true,
        rails: true,
        light: true,
      },
    ],
    ramps: [
      {
        axis: "u",
        u: [-422.91, -416.95],
        w: [-18.47, -16.94],
        y: [2.54, 2.008],
        tone: "paving",
        foundation: true,
      },
      {
        axis: "u",
        u: [-422.91, -418.56],
        w: [-20.14, -18.47],
        y: [2.54, deck],
        tone: "paving",
        foundation: true,
      },
      {
        axis: "u",
        u: [-404.95, -403.22],
        w: [-53.77, -51.32],
        y: [court, 0.37],
        foundation: true,
        tone: "paving",
      },
      {
        axis: "u",
        u: [-427.58, -425.82],
        w: [-53.77, -51.32],
        y: [0.09, court],
        foundation: true,
        tone: "paving",
      },
    ],
    walks: [
      {
        points: [
          [-415.83, -16.52],
          [-415.83, -15.24],
        ],
        width: 2.24,
        tone: "sidewalk",
      },
      {
        points: [
          [-426.23, -44.53],
          [-431.76, -44.53],
        ],
        width: 1.9,
        tone: "sidewalk",
      },
    ],
    patioTables: [{ u: -421.67, w: -21.89, y: deck, tone: "deck", cafe: true }],
  },
};

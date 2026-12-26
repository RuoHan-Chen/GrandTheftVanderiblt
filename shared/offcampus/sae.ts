import type { Override, Volume, Massing, SlabTone } from "../buildingSpecs";
import { PONG } from "../pongTables";
import { pongTable } from "./yardTable";
import { houseDetails } from "./houseDetails";
import { windowFrame } from "./windowFrame";

// 25th Avenue faces +u. Kensington Place faces +w. Heights follow the lidar fit.
const { box, beam, wall, windowCuts, slabs, doors, beams } = houseDetails();
const stone = "greek_west_stone";
const volumes: Volume[] = [];
function block(
  u: [number, number],
  w: [number, number],
  eave: number,
  ridge = 0,
  y0?: number,
) {
  const v: Volume = {
    u,
    w,
    eave,
    roof: ridge ? "hip" : "flat",
    roofColor: ridge ? "garlandSlate" : "gravel",
    facade: stone,
    bands: [],
    y0,
  };
  if (ridge)
    Object.assign(v, {
      ridge,
      plainRoof: true,
      roofSoffit: true,
      eaveOver: 0.42,
    });
  volumes.push(v);
  return v;
}
function pier(
  u: number,
  w: number,
  y: number,
  a: number,
  b: number,
  h: number,
) {
  box(u, w, y, a, b, h, "limestone").facade = stone;
  box(u, w, y + h - 0.1, a + 0.09, b + 0.09, 0.13, "limestone");
}
function sash(
  face: ReturnType<typeof wall>,
  x: number,
  y: number,
  width = 1.26,
  h = 2,
  glass: SlabTone = "towerGlassPale",
) {
  face.window(x, y, width, h, glass, "garlandBronze");
  face.panel(
    x,
    y + h * 0.52,
    width - 0.13,
    0.055,
    "garlandBronze",
    -0.05,
    0.044,
  );
  face.panel(x, y - 0.11, width + 0.18, 0.12, "limestone", 0.035, 0.2);
}
block([-533.6, -517.6], [-27.6, -7.6], 9, 5);
block([-537, -533.6], [-27.7, -17.6], 8.95, 2.4);
block([-548.6, -533.6], [-17.6, -10.5], 4.39);
for (let i = 0; i < 10; i++)
  pier(-548.14 + i * 1.56, -10.7, 4.39, 0.83, 0.4, 0.42);
block([-548.9, -544.1], [-30.1, -17.6], 4).roofColor = "sage";
block([-534, -530.6], [-11, -6.92], 10.27);
for (const u of [-533.66, -532.3, -530.94]) {
  for (const w of [-7.21, -10.68]) pier(u, w, 10.27, 0.62, 0.56, 0.63);
}
for (const u of [-533.66, -530.94])
  for (const w of [-8.39, -9.52]) pier(u, w, 10.27, 0.57, 0.6, 0.63);
block([-517.6, -515.45], [-20.1, -14.5], 8.93).outline = [
  [-517.6, -20.1],
  [-516.2, -19.48],
  [-515.45, -18.16],
  [-515.45, -16.44],
  [-516.2, -15.12],
  [-517.6, -14.5],
];
pier(-516.6, -20.45, 0, 1.07, 1.14, 12.18);
// Dormers on the hipped roof and broad projecting cornice.
block([-528.5, -523.6], [-11.85, -7.73], 10.45, 1.15, 8.69);
block([-521.9, -517.64], [-19.5, -15.46], 10.66, 1.24, 8.72);
block([-532, -527], [-27.48, -23], 10.37, 1.12, 8.7);
block([-533.85, -529.5], [-18.8, -15.2], 10.68, 1.22, 8.7);
for (const w of [-18.0, -16])
  sash(wall("u", -533.85, true), w, 9.2, 1.18, 1.07);
for (const u of [-531, -529.5, -528])
  sash(wall("w", -27.48, true), u, 9.2, 1.14, 0.94);
box(-525.6, -17.6, 8.77, 16.66, 20.65, 0.21, "garlandBronze");
for (const u of [-527.36, -526.05, -524.74])
  sash(wall("w", -7.73), u, 9.18, 1.12, 0.98);
for (const w of [-18.4, -16.6]) sash(wall("u", -517.64), w, 9.17, 1.28, 1.12);

// Each curved window is cut into its own facet. The glass and meeting rail sit inside the stone jambs.
function facet(
  u: number,
  w: number,
  degrees: number,
  y: number,
  width: number,
) {
  const a = (degrees * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  function panel(
    x: number,
    bottom: number,
    l: number,
    h: number,
    tone: SlabTone,
    d: number,
    depth: number,
  ) {
    box(
      u + c * d - s * x,
      w + s * d + c * x,
      bottom,
      depth,
      l,
      h,
      tone,
      degrees,
    );
  }
  windowFrame(
    [],
    panel,
    "u",
    0,
    0,
    y,
    width,
    2,
    "garlandBronze",
    "towerGlassPale",
    0.14,
  );
  windowCuts.push({ u, w, y: y + 0.01, width: width - 0.02, height: 1.98 });
  panel(0, y + 1.07, width - 0.12, 0.06, "garlandBronze", -0.08, 0.045);
  panel(0, y - 0.11, width + 0.11, 0.12, "limestone", 0.035, 0.18);
}
const tu = -518.6,
  tw = -9.6,
  r = 2.55;
const tower = block([tu - r, tu + r], [tw - r, tw + r], 10.56);
for (let i = 0; i < 12; i++) {
  const turn = i * 30,
    a = (turn * Math.PI) / 180;
  const u = tu + 2.26 * Math.cos(a),
    w = tw + 2.26 * Math.sin(a);
  box(u, w, 10.56, 0.41, 0.71, 0.66, "limestone", turn).facade = stone;
  box(u, w, 11.22, 0.49, 0.78, 0.085, "limestone", turn);
  box(u, w, 10.42, 0.52, 1.36, 0.14, "limestone", turn);
}
tower.outline = Array.from({ length: 12 }, (_, i) => {
  const a = ((30 * i - 15) * Math.PI) / 180;
  return [tu + r * Math.cos(a), tw + r * Math.sin(a)];
});
const east = wall("u", -517.6),
  south = wall("w", -7.6);
for (const y of [1.9, 5.94]) {
  for (const angle of [-30, 0, 30, 60, 90, 120]) {
    const a = (angle * Math.PI) / 180,
      d = r * Math.cos(Math.PI / 12);
    facet(tu + d * Math.cos(a), tw + d * Math.sin(a), angle, y, 1.11);
  }
  for (const side of [-1, 1])
    facet(
      -515.825,
      -17.3 + side * 1.52,
      (side * Math.atan2(0.75, 1.32) * 180) / Math.PI,
      y,
      1.23,
    );
  facet(-515.45, -17.3, 0, y, 1.38);
  sash(east, -13.32, y, 1.06);
  sash(wall("w", -6.92), -532.3, y, 1.47);
  sash(wall("u", -534, true), -8.7, y, 1.22);
  for (const w of [-25.56, -22.9, -19.86]) sash(wall("u", -537, true), w, y);
  for (const u of [-535, -531.7, -528.4, -525.1, -521.6, -519.4])
    sash(wall("w", -27.6, true), u, y);
}
for (const w of [-26.16, -23.48, -21.81]) sash(east, w, 5.94, 1.06);
for (const u of [-529.2, -526.38, -523.56, -522.02]) sash(south, u, 5.94);
for (const w of [-14.38, -12.33]) sash(wall("u", -533.6, true), w, 5.96);
for (const u of [-546.56, -543.15, -536.53])
  sash(wall("w", -10.5), u, 0.77, 1.48, 2.72, "towerGlassPale");
for (const w of [-28.26, -25.4, -22.4, -19.6])
  sash(wall("u", -548.9, true), w, 1, 1.22, 1.94);

// Two independent porches, with a central flight on Kensington and a narrower one on 25th.
const pavements: NonNullable<Massing["pavements"]> = [];
const stairs: NonNullable<Massing["stairs"]> = [];
function porch(
  axis: "u" | "w",
  plane: number,
  x: number,
  span: number,
  depth: number,
) {
  const face = wall(axis, plane),
    edge = plane + depth;
  const at = (a: number, b: number): [number, number] =>
    axis === "u" ? [b, a] : [a, b];
  const half = span / 2,
    landing = at(x, edge);
  pavements.push({
    points: [
      at(x - half, plane),
      at(x + half, plane),
      at(x + half, edge),
      at(x - half, edge),
    ],
    y: 1.2,
    tone: "paving",
    foundation: true,
  });
  for (const side of [-1, 1]) {
    const end = at(x + side * (half - 0.15), plane + depth / 2);
    pier(
      ...end,
      0,
      axis === "u" ? depth : 0.3,
      axis === "u" ? 0.3 : depth,
      1.28,
    );
  }
  face.panel(
    x,
    4.58,
    span + 0.66,
    0.24,
    "garlandBronze",
    depth / 2,
    depth + 0.66,
  );
  face.panel(x, 4.82, span + 0.78, 0.12, "slate", depth / 2, depth + 0.78);
  for (const sign of [-1, 1]) {
    const a = x + sign * (half - 0.49);
    pier(...at(a, edge - 0.46), 1.2, 0.85, 0.85, 3.4);
    pier(
      ...at(x + sign * (half / 2 + 0.62), edge - 0.18),
      0,
      axis === "u" ? 0.38 : half - 1.24,
      axis === "u" ? half - 1.24 : 0.38,
      1.81,
    );
    sash(face, x + sign * (half - 0.99), 1.87, 1.14, 2.06, "towerGlassPale");
    face.panel(x + sign * 1.19, 2.85, 0.15, 0.26, "festoon", 0.11, 0.18);
  }
  doors.push({
    u: at(x, plane)[0],
    w: at(x, plane)[1],
    axis,
    y: 1.2,
    width: 1.84,
    height: 2.68,
    visual: false,
  });
  face.panel(x, 1.2, 2.06, 2.86, "garlandBronze", 0.04, 0.11);
  for (const sign of [-1, 1]) {
    face.panel(x + sign * 0.47, 1.35, 0.86, 2.53, "door", 0.11, 0.06);
    face.panel(x + sign * 0.47, 1.94, 0.72, 1.77, "towerGlassPale", 0.15, 0.03);
    face.panel(
      x + sign * 0.1,
      2.15,
      0.05,
      0.38,
      "buttrickBronzeCast",
      0.19,
      0.08,
    );
  }
  stairs.push({
    axis,
    u: landing[0],
    w: landing[1],
    width: 2.48,
    minW: 2.48,
    rise: 1.2,
    y0: 0,
    risers: 7,
    landing: 0.24,
    tread: 0.34,
    bare: true,
    light: true,
  });
}
porch("u", -517.6, -24.18, 6.78, 3.77);
porch("w", -7.6, -525.84, 7.94, 3.53);
// The runner covers the middle of each Kensington tread in IMG_6150.
const southFlight = stairs[1]!;
for (let i = 0; i < southFlight.risers!; i++) {
  const depth = i === 0 ? southFlight.landing! : southFlight.tread!;
  const offset = i === 0 ? 0 : southFlight.landing! + (i - 1) * depth;
  const top = southFlight.rise! * (1 - i / southFlight.risers!);
  box(
    southFlight.u,
    southFlight.w + offset + depth / 2,
    top - 0.006,
    1.04,
    depth + 0.01,
    0.021,
    "stripGreen",
  );
}
const annex = wall("w", -10.5);
annex.door(-539.84, 0.24, 1.74, true, "towerGlassPale");
pavements.push({
  points: [
    [-541, -10.5],
    [-538.68, -10.5],
    [-538.68, -8.46],
    [-541, -8.46],
  ],
  y: 0.24,
  tone: "paving",
  foundation: true,
});
const shrubs: NonNullable<Massing["shrubs"]> = [];
for (const side of [-1, 1]) {
  const u = southFlight.u + side * 1.69;
  const planter = box(u, -1.81, 0, 0.8, 1.59, 0.52, "stadiumCharcoal");
  planter.onGround = true;
  shrubs.push({ u, w: -1.81, y: 0.49, size: [0.82, 0.55, 1.38] });
}
for (const u of [
  -547.6, -546.3, -545, -543.7, -542.4, -537.8, -536.5, -535.2, -533.9, -532.6,
])
  shrubs.push({ u, w: -5.06, size: [1.68, 1.51, 1.36] });
for (const u of [-521, -519.6, -518.2, -516.8])
  shrubs.push({ u, w: -6.16, size: [1.55, 0.82, 1.17] });
box(-509.4, -9.2, 0, 0.107, 0.107, 10.3, "limestone");
box(-509.4, -9.2, 10.3, 0.19, 0.18, 0.18, "buttrickBronzeCast");
// Party setup in the three-sided north court. Keep a clear lane from the gate to the stage.
const center = -540.55,
  floor = 0.59,
  stage = 0.755;
const yardSigns: NonNullable<Massing["signs"]> = [];
function terrace(
  left: number,
  right: number,
  start: number,
  end: number,
  y: number,
  finish: "boards" | "jointed",
) {
  pavements.push({
    points: [
      [left, start],
      [right, start],
      [right, end],
      [left, end],
    ],
    y,
    foundation: true,
    tone: "patio",
    finish,
  });
}
terrace(-544.1, -537, -29.65, -20.4, floor, "jointed");
terrace(-544.1, -537, -20.4, -17.6, stage, "boards");
// Return each screened panel to the stone wall, keeping the approach clear.
const yardFence: NonNullable<Massing["fences"]> = [];
for (const [a, b, c] of [
  [-541.65, -544.1, -30.1],
  [-539.45, -517.6, -27.6],
] as const) {
  yardFence.push({
    points: [
      [a, -30.76],
      [b, -30.76],
      [b, c],
    ],
    pitch: 0.145,
    height: 1.86,
    y: 0.4,
    tone: "iron",
  });
  box(
    (a + b) / 2,
    -30.76,
    0.44,
    Math.abs(b - a),
    0.021,
    1.42,
    "stadiumCharcoal",
  );
  box(b, (c - 30.76) / 2, 0.44, 0.021, c + 30.76, 1.42, "stadiumCharcoal");
  // A continuous kickboard meets the falling grade without crossing the gate.
  box((a + b) / 2, -30.76, -0.32, Math.abs(b - a), 0.048, 0.78, "iron");
  box(b, (c - 30.76) / 2, -0.32, 0.048, c + 30.76, 0.78, "iron");
  const bays = Math.ceil(Math.abs(b - a) / 2.5);
  for (let i = 1; i < bays; i++)
    box(a + ((b - a) * i) / bays, -30.76, 0.1, 0.076, 0.076, 2.15, "iron");
  for (const x of [a, b]) box(x, -30.76, 0.1, 0.103, 0.103, 2.22, "iron");
}
box(center, -20.4, stage - 0.11, 7.08, 0.04, 0.082, "stadiumGold");
// Timber console with gold trim, decks, mixer and a raised laptop.
box(center, -19.32, stage, 2.78, 0.74, 0.96, "iron");
for (let i = -10; i <= 10; i++)
  box(center + i * 0.13, -19.7, stage + 0.035, 0.101, 0.045, 0.89, "stripDeck");
box(center, -19.32, stage + 0.96, 2.92, 0.87, 0.085, "deck");
box(center, -19.76, stage + 0.96, 2.92, 0.026, 0.04, "festoon");
yardSigns.push({
  u: center,
  w: -19.75,
  y0: stage + 0.14,
  width: 1.91,
  height: 0.68,
  axis: "w",
  flip: true,
  text: "ΣΑΕ",
  fg: "#ffda74",
  bg: "#421968",
  border: "#ffce58",
});
box(center, -19.32, 1.8, 1.86, 0.52, 0.075, "iron");
for (let i = -2; i <= 2; i++) {
  box(center + i * 0.082, -19.3, 1.875, 0.027, 0.29, 0.012, "slate");
  box(
    center + i * 0.082,
    -19.26 + (i % 2) * 0.09,
    1.89,
    0.06,
    0.04,
    0.02,
    "white",
  );
}
box(center, -19.55, 1.88, 0.51, 0.047, 0.34, "garlandMetal");
box(center, -19.58, 2, 0.1, 0.02, 0.079, "white");
for (const side of [-1, 1]) {
  for (let i = 0; i < 4; i++)
    box(
      center + side * 0.58,
      -19.32,
      1.875,
      0.39,
      0.16,
      0.028,
      "slate",
      i * 45,
    );
  const x = center + side * 2.24;
  box(x, -19.11, stage, 0.82, 0.71, 1.99, "iron");
  for (const [h, r] of [
    [0.46, 0.325],
    [1.29, 0.255],
    [1.75, 0.105],
  ] as const) {
    for (let i = 0; i < 12; i++) {
      const v = (i * Math.PI) / 6,
        t = v + Math.PI / 6;
      beam(
        [x + r * Math.cos(v), -19.48, stage + h + r * Math.sin(v)],
        [x + r * Math.cos(t), -19.48, stage + h + r * Math.sin(t)],
        0.034,
        "stadiumGold",
      );
    }
    box(x, -19.49, stage + h - r * 0.29, r * 0.58, 0.05, r * 0.58, "slate");
  }
}
// Large chapter banner on the blank stone wall.
yardSigns.push({
  u: center,
  w: -17.68,
  y0: 2.24,
  width: 3.82,
  height: 1.76,
  axis: "w",
  flip: true,
  text: "ΣΑΕ",
  fg: "#ffdc85",
  bg: "#40165f",
  border: "#efb547",
});
// Paired strings of bulbs dip between the walls, clear of the windows.
for (const [row, w] of [-20.77, -23.68, -26.62, -29.39].entries()) {
  const cable = (i: number): [number, number, number] => [
    center - 3.55 + (i * 7.1) / 12,
    w,
    4.21 - 0.54 * Math.sin((Math.PI * i) / 12),
  ];
  for (let i = 1; i <= 12; i++) {
    const p = cable(i);
    beam(cable(i - 1), p, 0.024);
    if (i === 12) continue;
    const [x, z, y] = p;
    box(x, z, y - 0.117, 0.048, 0.048, 0.12, "iron");
    box(x, z, y - 0.224, 0.125, 0.125, 0.128, "festoon");
    if (row % 2 === 1 && i % 2 === 0) {
      const c = i % 4 === 0 ? "stadiumGold" : "stripBlue";
      for (let j = 0; j < 4; j++)
        box(
          x + 0.29,
          z,
          y - 0.11 - j * 0.091,
          0.33 - j * 0.081,
          0.025,
          0.096,
          c,
        );
    }
  }
}
pongTable({ box, beam }, PONG.sae);
// Lounge along the blank wall opposite the table, with a cooler at each end.
for (const z of [-24.05, -26.25]) {
  box(-543.47, z, floor, 0.92, 2.11, 0.31, "deck");
  box(-543.87, z, floor + 0.31, 0.21, 2.11, 0.55, "stripBlue");
  for (const d of [-0.51, 0.51])
    box(-543.35, z + d, floor + 0.31, 0.69, 0.98, 0.16, "stadiumTan");
  for (const s of [-1, 1])
    box(-543.47, z + s * 0.995, floor + 0.31, 0.92, 0.11, 0.28, "stripBlue");
}
for (const z of [-22.19, -28.06]) {
  box(-543.39, z, floor, 0.52, 0.87, 0.43, "cupRed");
  box(-543.39, z, floor + 0.43, 0.56, 0.91, 0.082, "white");
  box(-543.115, z, floor + 0.24, 0.04, 0.27, 0.06, "white");
}

export const SAE: Override = {
  family: "F7",
  recipe: "greek-west",
  levels: 2,
  floorHeight: 4,
  wall: stone,
  trim: "stone",
  roof: "hip",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 60.1,
    baseH: 0,
    volumes,
    doors,
    stairs,
    slabs,
    beams,
    windowCuts,
    pavements,
    shrubs,
    ramps: [
      {
        u: [-541.65, -539.45],
        w: [-31.04, -29.65],
        y: [0.43, floor],
        axis: "w",
        tone: "paving",
        foundation: true,
      },
    ],
    signs: [
      ...yardSigns,
      ...[..."ΣΑΕ"].map((text, i) => {
        const turn = 65 - i * 25,
          a = (turn * Math.PI) / 180;
        return {
          text,
          turn,
          u: tu + 2.61 * Math.cos(a),
          w: tw + 2.61 * Math.sin(a),
          width: 1.04,
          height: 1.27,
          y0: 8.41,
          bg: "transparent",
          fg: "#211f26",
        };
      }),
    ],
    fences: [
      ...yardFence,
      {
        points: [
          [-548.5, -10.5],
          [-548.5, -4.72],
          [-540.89, -4.72],
        ],
        height: 1.4,
        pitch: 0.15,
      },
      {
        points: [
          [-538.79, -4.72],
          [-534, -4.72],
          [-534, -7.7],
        ],
        height: 1.4,
        pitch: 0.15,
      },
    ],
    walks: [
      { points: [[-511.68, -24.2], [-504.4, -24.2]], width: 2.48, tone: "sidewalk" },
      {
        points: [
          [-539.84, -8.46],
          [-539.84, 1.9],
        ],
        width: 2.08,
        tone: "sidewalk",
      },
      {
        points: [
          [-525.84, -2.18],
          [-525.84, 1.9],
        ],
        width: 2.48,
        tone: "sidewalk",
      },
    ],
  },
};

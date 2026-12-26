// Morgan and Lewis share the 1962 upper-floor envelope. Their podiums meet different grades.
import type { Massing, Override, Slab, Volume } from "./buildingSpecs";

type Span = [number, number];

interface Tower {
  grid: number;
  u: Span;
  w: Span;
  podium: number;
  roof: number;
  stairW: Span;
  stairTop: number;
  penthouses: Array<{ u: Span; w: Span; top: number }>;
}

const FLOOR_ROWS = 10;
const FACADE_BAYS = 27;
const FIN_WIDTH = 0.16;
const FIN_PROJECTION = 0.62;
const BEAM_HEIGHT = 0.18;
const SILL_HEIGHT = 1.05;
const PANE_DEPTH = 0.02;
const MULLION_WIDTH = 0.045;
const END_PANEL_DEPTH = 0.12;
const STAIR_PROJECTION = 1.04;
const STAIR_GLASS_HEIGHT = 0.37;
const STAIR_GLASS_PITCH = 0.67;

const span = (center: number, width: number): Span => [center - width / 2, center + width / 2];

const solid = (u: Span, w: Span, eave: number, solidWall: "brick" | "stone" | "alumniBrick",
  y0?: number, roofColor: Volume["roofColor"] = "gravel"): Volume => ({
  u, w, eave, roof: "flat", roofColor, solidWall, ...(y0 === undefined ? {} : { y0 }),
});

function towerSlabs({ u, w, podium, roof, stairW, stairTop }: Tower): Slab[] {
  const pitch = (u[1] - u[0]) / FACADE_BAYS;
  const floor = (roof - podium) / FLOOR_ROWS;
  const strips: Slab[] = [];
  for (const face of w) {
    const sign = face === w[0] ? -1 : 1;
    const panel = (from: number, to: number): Span => sign < 0 ? [face - to, face - from] : [face + from, face + to];
    const edge: Span = [u[0] - FIN_WIDTH / 2, u[1] + FIN_WIDTH / 2];
    for (let i = 0; i <= FACADE_BAYS; i++) {
      strips.push({ u: span(u[0] + i * pitch, FIN_WIDTH), w: panel(-0.02, FIN_PROJECTION), y0: podium, h: roof - podium, tone: "towerConcrete" });
    }
    for (let level = 0; level < FLOOR_ROWS; level++) {
      const y = podium + level * floor;
      strips.push({ u: edge, w: panel(-0.01, FIN_PROJECTION), y0: y, h: BEAM_HEIGHT, tone: "towerConcrete" });
      strips.push({ u, w: panel(0, PANE_DEPTH), y0: y + SILL_HEIGHT, h: floor - SILL_HEIGHT, tone: "towerGlass", faceW: sign });
      for (let i = 0; i < FACADE_BAYS; i++) {
        const center = u[0] + (i + 0.5) * pitch;
        strips.push({
          u: span(center, MULLION_WIDTH), w: panel(PANE_DEPTH, PANE_DEPTH + MULLION_WIDTH),
          y0: y + SILL_HEIGHT, h: floor - SILL_HEIGHT, tone: "white", faceW: sign,
        });
        if ((level * 19 + i * 7 + (sign > 0 ? 5 : 0)) % 13 < 4) {
          strips.push({
            u: [center + MULLION_WIDTH, center + 0.41 * pitch], w: panel(PANE_DEPTH, PANE_DEPTH + 0.006),
            y0: y + SILL_HEIGHT, h: floor - SILL_HEIGHT, tone: "towerGlassPale", faceW: sign,
          });
        }
      }
    }
  }

  for (const end of u) {
    const sign = end === u[0] ? -1 : 1;
    const back: Span = sign < 0 ? [end - END_PANEL_DEPTH, end] : [end, end + END_PANEL_DEPTH];
    strips.push(
      { u: back, w: [w[0], stairW[0]], y0: podium, h: roof - podium, tone: "patio" },
      { u: back, w: [stairW[1], w[1]], y0: podium, h: roof - podium, tone: "patio" },
    );
    const projection: Span = sign < 0 ? [end - STAIR_PROJECTION, end] : [end, end + STAIR_PROJECTION];
    const recess: Span = sign < 0 ? [end - STAIR_PROJECTION + 0.13, end - 0.25] : [end + 0.25, end + STAIR_PROJECTION - 0.13];
    strips.push({ u: projection, w: stairW, y0: stairTop - 0.14, h: 0.14, tone: "patio" });
    for (let y = podium + 0.26; y + STAIR_GLASS_HEIGHT < stairTop; y += STAIR_GLASS_PITCH) {
      for (const edge of stairW) {
        strips.push({ u: recess, w: span(edge, 0.025), y0: y, h: STAIR_GLASS_HEIGHT, tone: "glass" });
      }
    }
  }
  return strips;
}

function terraceRail(u: Span, w: number, y: number): Slab[] {
  const postWidth = 0.06;
  const height = 0.95;
  const count = Math.ceil((u[1] - u[0]) / 1.75);
  const railDepth = span(w, postWidth);
  return [
    { u, w: railDepth, y0: y + height - postWidth, h: postWidth, tone: "iron" },
    { u, w: railDepth, y0: y + 0.2, h: postWidth, tone: "iron" },
    ...Array.from({ length: count + 1 }, (_, i): Slab => ({
      u: span(u[0] + (u[1] - u[0]) * i / count, postWidth),
      w: railDepth, y0: y, h: height, tone: "iron",
    })),
    ...Array.from({ length: count * 5 - 1 }, (_, i): Slab => ({
      u: span(u[0] + (u[1] - u[0]) * (i + 1) / (count * 5), 0.025),
      w: railDepth, y0: y + 0.2, h: height - 0.2, tone: "iron",
    })),
  ];
}

function addTower(tower: Tower, ground: Massing): Massing {
  const { u, w, podium, roof, stairW, stairTop, penthouses } = tower;
  const endA: Span = [u[0] - STAIR_PROJECTION, u[0] + 0.07];
  const endB: Span = [u[1] - 0.07, u[1] + STAIR_PROJECTION];
  const coping = 0.18;
  return {
    ...ground,
    volumes: [
      ...ground.volumes,
      solid(u, w, roof, "brick", podium),
      solid(endA, stairW, stairTop - 0.14, "brick"),
      solid(endB, stairW, stairTop - 0.14, "brick"),
      ...penthouses.map(({ u, w, top }) => solid(u, w, top, "stone", roof, "membrane")),
    ],
    slabs: [
      ...(ground.slabs ?? []),
      ...towerSlabs(tower),
      { u, w: [w[0] - FIN_PROJECTION, w[0] + coping], y0: roof - coping, h: coping, tone: "stone" },
      { u, w: [w[1] - coping, w[1] + FIN_PROJECTION], y0: roof - coping, h: coping, tone: "stone" },
      { u: [u[0] - END_PANEL_DEPTH, u[0] + coping], w, y0: roof - coping, h: coping, tone: "stone" },
      { u: [u[1] - coping, u[1] + END_PANEL_DEPTH], w, y0: roof - coping, h: coping, tone: "stone" },
    ],
  };
}

// Short ends register to the OSM corners; the 27 bay divisions come from the supplied 2nd-floor plans.
// LiDAR main roof planes are 34.5 and 35.4 m above the respective baked datums.
const morgan: Tower = {
  grid: 7.34, u: [-870.8, -821], w: [-218.75, -202.2], podium: 6.05, roof: 34.5,
  stairW: [-212.4, -208.55], stairTop: 37.38,
  penthouses: [
    { u: [-860.35, -856.05], w: [-213.9, -205.3], top: 38.14 },
    { u: [-855.3, -849.2], w: [-213.3, -210.15], top: 37.58 },
    { u: [-837.7, -832.6], w: [-214.35, -205.6], top: 38.12 },
  ],
};

const lewis: Tower = {
  grid: 6.18, u: [-909.5, -860.15], w: [-184, -167.5], podium: 6.95, roof: 35.4,
  stairW: [-177.45, -173.65], stairTop: 38.23,
  penthouses: [
    { u: [-900.0, -895.1], w: [-179.55, -170.7], top: 39.14 },
    { u: [-888.8, -878.3], w: [-177.9, -171.9], top: 38.54 },
    { u: [-888.1, -884.15], w: [-175.8, -173.2], top: 39.96 },
    { u: [-876.5, -872.1], w: [-179.4, -170.7], top: 39.13 },
  ],
};

const MORGAN_THRESHOLD = 2.78;
const MORGAN_WEST_WALL = -215.8;
const MORGAN_DOOR_U = -851.45;
const MORGAN_EAST_TERRACE = 2.95; // level with the heads of the flights down to the lawn
const MORGAN_EAST_EDGE = -197.35; // the flights and rails along it are in chaffinSite.ts
const MORGAN_EAST_WALL = -204.55;
const MORGAN_DOOR_W = 2.65;
const LEWIS_THRESHOLD = 3.94;
const LEWIS_COURT_WALL = -181.25;
const LEWIS_DOOR_U = -881.3;
const LEWIS_DOOR_W = 2.55;
const LEWIS_PICTURE_WALL = LEWIS_COURT_WALL - 0.66;

function lobbyGlass(u: Span, wall: number, y: number, height: number, bays: number, transom?: number, east = false): Slab[] {
  const station = (i: number) => u[0] + (u[1] - u[0]) * i / bays;
  const frame = 0.065;
  const glass: Span = east ? [wall - 0.008, wall + 0.026] : [wall - 0.026, wall + 0.008];
  const metal: Span = east ? [glass[1], wall + 0.062] : [wall - 0.062, glass[0]];
  return [
    ...Array.from({ length: bays }, (_, i): Slab => ({
      u: [station(i), station(i + 1)], w: glass, y0: y, h: height,
      tone: i % 3 === 1 ? "towerGlassPale" : "towerGlass",
    })),
    ...Array.from({ length: bays + 1 }, (_, i): Slab => ({
      u: span(station(i), frame), w: metal, y0: y, h: height, tone: "towerConcrete",
    })),
    ...[y, y + height - frame, ...(transom === undefined ? [] : [y + transom])].map((y0): Slab => ({
      u, w: metal, y0, h: frame, tone: "towerConcrete",
    })),
  ];
}

const morganGround: Massing = {
  grid: morgan.grid,
  volumes: [
    solid([-867.25, -824.5], [MORGAN_WEST_WALL, MORGAN_EAST_WALL], morgan.podium, "alumniBrick"),
    solid([-870.7, -867.2], [-214.1, -207], morgan.podium, "alumniBrick"),
    solid([-824.6, -821.1], [-214.1, -207], morgan.podium, "alumniBrick"),
    ...[-864.9, -856.6, -844.6, -835.65, -826.3].map((u) =>
      solid(span(u, 0.84), [-218.55, -217.72], morgan.podium, "brick")),
    ...[-851.2, -839.7, -830.2].map((u) =>
      solid(span(u, 0.82), [-203.04, -202.22], morgan.podium, "brick")),
  ],
  doors: [{ u: MORGAN_DOOR_U, w: MORGAN_WEST_WALL, y: MORGAN_THRESHOLD, width: MORGAN_DOOR_W, height: 2.51, axis: "w", flip: true, glazed: true }],
  slabs: [
    { u: [-867.0, -821.15], w: [-219.02, MORGAN_WEST_WALL], y0: MORGAN_THRESHOLD - 0.13, h: 0.13, tone: "towerConcrete", facadeGrade: true, foundation: true },
    { u: [-865.5, -841.25], w: [-204.58, MORGAN_EAST_EDGE], y0: MORGAN_EAST_TERRACE - 0.13, h: 0.13, tone: "towerConcrete", facadeGrade: true, foundation: true },
    ...lobbyGlass([-855.35, MORGAN_DOOR_U - MORGAN_DOOR_W / 2 - 0.1], MORGAN_WEST_WALL, MORGAN_THRESHOLD + 0.12, 2.47, 3, 1.98),
    ...lobbyGlass([MORGAN_DOOR_U + MORGAN_DOOR_W / 2 + 0.1, -847.75], MORGAN_WEST_WALL, MORGAN_THRESHOLD + 0.12, 2.47, 2, 1.98),
    ...lobbyGlass([-865.6, -857.2], MORGAN_EAST_WALL, 3.12, 2.55, 8, 1.95, true),
    ...lobbyGlass([-850.65, -844.2], MORGAN_EAST_WALL, 3.12, 2.55, 6, 1.95, true),
    ...lobbyGlass([-837.85, -831.35], MORGAN_EAST_WALL, 2.6, 3.07, 6, 2.45, true),
    { u: [-857.2, -851.65], w: [MORGAN_EAST_WALL, MORGAN_EAST_WALL + 0.037], y0: 3.07, h: 2.91, tone: "towerConcrete" },
    { u: [-844.2, -840.15], w: [MORGAN_EAST_WALL, MORGAN_EAST_WALL + 0.037], y0: 3.07, h: 2.91, tone: "towerConcrete" },
    ...terraceRail([-847.85, -821.32], -218.95, MORGAN_THRESHOLD),
  ],
  ramps: [{ u: [-852.8, -850.15], w: [-223.28, -219.02], y: [2.64, MORGAN_THRESHOLD], axis: "w", tone: "paving" }],
};

const lewisGround: Massing = {
  grid: lewis.grid,
  volumes: [
    solid([-904.2, -865.25], [LEWIS_COURT_WALL, -168.9], lewis.podium, "alumniBrick"),
    solid([-890.55, -885.25], [LEWIS_PICTURE_WALL, LEWIS_COURT_WALL + 0.07], lewis.podium, "brick"),
    solid([-909.5, -903.95], [-180.65, -174.9], lewis.podium, "alumniBrick"),
    solid([-865.35, -860.2], [-176.95, -172.65], lewis.podium, "alumniBrick"),
    solid([-876.75, -860.1], [-168.47, -153.1], 3.98, "alumniBrick"),
    ...[-904.5, -895.1, -883.5, -873.75, -864.7].map((u) =>
      solid(span(u, 0.78), [-183.85, -183.05], lewis.podium, "brick")),
  ],
  doors: [{ u: LEWIS_DOOR_U, w: LEWIS_COURT_WALL, y: LEWIS_THRESHOLD, width: LEWIS_DOOR_W, height: 2.42, axis: "w", flip: true, glazed: true }],
  slabs: [
    { u: [-904.1, -860.3], w: [-184.12, LEWIS_COURT_WALL], y0: LEWIS_THRESHOLD - 0.12, h: 0.12, tone: "patio", facadeGrade: true },
    ...lobbyGlass([-889.95, -885.85], LEWIS_PICTURE_WALL, LEWIS_THRESHOLD + 0.66, 1.53, 3),
    ...lobbyGlass([-884.55, LEWIS_DOOR_U - LEWIS_DOOR_W / 2 - 0.1], LEWIS_COURT_WALL, LEWIS_THRESHOLD + 0.12, 2.4, 2, 1.91),
    ...lobbyGlass([LEWIS_DOOR_U + LEWIS_DOOR_W / 2 + 0.1, -877.7], LEWIS_COURT_WALL, LEWIS_THRESHOLD + 0.12, 2.4, 2, 1.91),
    // Continue the apron around the end pier to the stair core. Keep the slot open to the west.
    { u: [-865.26, -860.3], w: [LEWIS_COURT_WALL, -176.95], y0: LEWIS_THRESHOLD - 0.12, h: 0.12, tone: "patio", facadeGrade: true },
    { u: [-865.26, -860.3], w: [-184.58, -184.12], y0: LEWIS_THRESHOLD - 0.12, h: 0.12, tone: "patio", facadeGrade: true },
    { u: [-865.26, -860.3], w: [-184.58, -184.43], y0: 0, h: LEWIS_THRESHOLD - 0.12, foundation: true, tone: "towerConcrete" },
  ],
  ramps: [{ u: [-882.64, -879.96], w: [-187.08, -184.12], y: [3.89, LEWIS_THRESHOLD], axis: "w", tone: "patio", foundation: true }],
};

function override(recipe: string, massing: Massing, needsPhoto: boolean): Override {
  return {
    family: "F6", recipe, levels: FLOOR_ROWS + 1, floorHeight: 2.845,
    wall: "brick_red", trim: "concrete", roof: "flat", parapet: false,
    parts: [], confidence: "high", needsPhoto, massing,
  };
}

export const HIGHLAND_TOWERS: Readonly<Record<string, Override>> = {
  "way/544413645": override("morgan-house", addTower(morgan, morganGround), false),
  "way/544413646": override("lewis-house", addTower(lewis, lewisGround), true),
};

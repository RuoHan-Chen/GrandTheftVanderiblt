// Furniture and finishes shared by the two Chaffin Place apartment types (chaffin.ts and chaffinTown.ts).
// Drawn in meters on one plan sheet: x runs from the front door to the back of the unit, y across it.
import { CHAFFIN_FITS } from "../chaffinFit";
import type { InteriorPlan, PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanPrism, PlanRect, PlanWall, Side } from "../interiorPlan";

export type Color = readonly [number, number, number, number];
export type Span = readonly [number, number];

const SCALE = 100, LEFT = 2.5, TOP = 5;
export const px = (x: number): number => Math.round((x + LEFT) * SCALE);
export const py = (y: number): number => Math.round((y + TOP) * SCALE);
export const rect = (x: Span, y: Span): PlanRect => [px(x[0]), px(x[1]), py(y[0]), py(y[1])];
export const point = (x: number, y: number): PlanPoint => [px(x), py(y)];

export const WALL = 0.1, HALF = WALL / 2;
/** Underside of the drop ceiling. */
export const CEILING = 2.45;

/** A glowing color as it should look: undoes the warm tint of the shared lamp material (CONFIG.ebiInterior.fixtureEmissive). */
export const lit = (r: number, g: number, b: number): Color => [r, g / 0.88, b / 0.64, 1];

export const CREAM: Color = [0.87, 0.85, 0.78, 1], WHITE: Color = [0.9, 0.9, 0.88, 1], TRIM: Color = [0.8, 0.78, 0.71, 1], GRID: Color = [0.72, 0.7, 0.66, 1];
export const BASE: Color = [0.2, 0.145, 0.125, 1], BLACK: Color = [0.045, 0.045, 0.05, 1], IRON: Color = [0.09, 0.09, 0.1, 1], BRONZE: Color = [0.3, 0.24, 0.15, 1], STEEL: Color = [0.66, 0.67, 0.68, 1];
export const OAK: Color = [0.68, 0.42, 0.19, 1], MAPLE: Color = [0.74, 0.5, 0.29, 1], NAVY: Color = [0.07, 0.09, 0.2, 1], CHAIR: Color = [0.1, 0.15, 0.16, 1];
export const LEATHER: Color = [0.72, 0.68, 0.55, 1], WEAVE: Color = [0.36, 0.27, 0.25, 1], WEAVE_DARK: Color = [0.23, 0.18, 0.22, 1], TABLE: Color = [0.64, 0.38, 0.24, 1];
export const GLASS: Color = [0.62, 0.68, 0.7, 1], TILE: Color = [0.82, 0.82, 0.79, 1], GROUT: Color = [0.55, 0.55, 0.52, 1], LAMP = lit(1, 0.98, 0.93);

export const BODY: Color = [0.8, 0.8, 0.78, 1], COUNTER: Color = [0.93, 0.93, 0.9, 1], PULL: Color = [0.45, 0.44, 0.4, 1];

export const box = (x: Span, y: Span, z: number, h: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect: rect(x, y), y: z, h, color, surface });
export const seat = (x: Span, y: Span, z: number, h: number, color: Color, faces: Side): PlanFixture => ({ ...box(x, y, z, h, color), seat: { faces, rise: 0 } });
export const repeat = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));

export const wallX = (y: number, x: Span, openings: readonly PlanOpening[] = []): PlanWall => ({ dir: "x", at: py(y), from: px(x[0]), to: px(x[1]), t: WALL * SCALE, openings });
export const wallY = (x: number, y: Span, openings: readonly PlanOpening[] = []): PlanWall => ({ dir: "y", at: px(x), from: py(y[0]), to: py(y[1]), t: WALL * SCALE, openings });
/** Named doors get a leaf that swings. */
export const doorX = (x: Span, name?: string): PlanOpening => ({ kind: "door", a: px(x[0]), b: px(x[1]), head: 2.05, name });
export const doorY = (y: Span, name?: string): PlanOpening => ({ kind: "door", a: py(y[0]), b: py(y[1]), head: 2.05, name });

/** The two bedrooms of a unit are mirror images: `X` and `side` turn rear bedroom positions into front ones. */
export interface Hand { X: (a: number, b: number) => Span; side: (s: Side) => Side }
export const AS_DRAWN: Hand = { X: (a, b) => [a, b], side: (s) => s };
export const mirrored = (sum: number): Hand => ({ X: (a, b) => [sum - b, sum - a], side: (s) => (s === "left" ? "right" : s === "right" ? "left" : s) });

/** Brown vinyl base and the thin line under the ceiling panels, on both faces of every wall. */
export const wallTrim = (walls: readonly PlanWall[]): PlanFixture[] => walls.flatMap((w) => {
  const out: PlanFixture[] = [], end = w.to - 5;
  let from = w.from + 5;
  for (const o of [...[...(w.openings ?? [])].sort((p, q) => p.a - q.a), { a: end, b: end }]) {
    for (const [z, h, deep, color] of [[0, 0.1, 1, BASE], [2.12, 0.012, 0.6, TRIM]] as const) for (const s of [1, -1]) {
      if (o.a - from < (z ? 30 : 3)) continue;
      const near = w.at + s * w.t / 2, far = near + s * deep, across: Span = [Math.min(near, far), Math.max(near, far)];
      out.push({ rect: w.dir === "x" ? [from, o.a, ...across] : [...across, from, o.a], y: z, h, color });
    }
    from = o.b;
  }
  return out;
});

/** Panels hung just under the ceiling slab, dark enough not to wash out right beside a lamp. */
export const drop = (x: Span, y: Span): PlanFixture => box(x, y, CEILING - 0.007, 0.037, [0.8, 0.785, 0.75, 1]);

/** Drop ceiling: two foot tiles, with a lit one where the photos show it. */
export const ceiling = (x: Span, y: Span, lamps: readonly PlanPoint[] = []): PlanFixture[] => {
  const T = 0.61, z = CEILING - 0.012;
  return [
    ...repeat(Math.floor((x[1] - x[0]) / T), (i) => box([x[0] + (i + 1) * T - 0.012, x[0] + (i + 1) * T + 0.012], y, z, 0.012, GRID)),
    ...repeat(Math.floor((y[1] - y[0]) / T), (i) => box(x, [y[0] + (i + 1) * T - 0.012, y[0] + (i + 1) * T + 0.012], z, 0.012, GRID)),
    ...lamps.map(([i, j]) => box([x[0] + i * T + 0.02, x[0] + (i + 1) * T - 0.02], [y[0] + j * T + 0.02, y[0] + (j + 1) * T - 0.02], z - 0.004, 0.012, LAMP, "glow")),
  ];
};

/** Wood look vinyl: boards laid front to back, each in three streaks of its own shade. */
const PLANK: readonly Color[] = [[0.66, 0.46, 0.25, 1], [0.71, 0.51, 0.29, 1], [0.57, 0.37, 0.19, 1], [0.68, 0.48, 0.27, 1], [0.74, 0.55, 0.33, 1], [0.61, 0.41, 0.21, 1], [0.7, 0.5, 0.28, 1]];
export const planks = (x: Span, y: Span): PlanPrism[] => {
  const width = 0.05, length = 1.2, out: PlanPrism[] = [];
  for (let j = 0; y[0] + j * width < y[1] - 0.001; j++) {
    const row = Math.floor(j / 3), a = y[0] + j * width, b = Math.min(y[1], a + width);
    for (let i = 0, from = x[0]; from < x[1] - 0.001; i++) {
      const to = Math.min(x[1], x[0] + (i + 1 - ((row * 5) % 8) / 8) * length);
      if (to <= from) continue;
      out.push({ points: [point(from, a), point(to, a), point(to, b), point(from, b)], y: 0.008, h: 0, color: PLANK[(i * 3 + row * 5 + j * j + i * j) % PLANK.length]! });
      from = to;
    }
  }
  return out;
};

/** Floor length vertical blinds, lit from behind, with a valance. `into` points from the wall into the room. */
export const blinds = (wall: number, into: 1 | -1, y: Span): PlanFixture[] => {
  const x = (a: number, b: number): Span => (into > 0 ? [wall + a, wall + b] : [wall - b, wall - a]);
  const n = Math.round((y[1] - y[0]) / 0.1), pitch = (y[1] - y[0]) / n;
  return [
    box(x(0, 0.02), [y[0] - 0.06, y[1] + 0.06], 0.02, 2.24, BLACK),
    box(x(0.02, 0.03), y, 0.08, 2.14, lit(0.72, 0.82, 0.95), "glow"),
    ...repeat(n, (i) => box(x(0.06, 0.066 + (i % 2) * 0.008), [y[0] + i * pitch, y[0] + (i + 0.9) * pitch], 0.05, 2.17, i % 2 ? lit(0.86, 0.87, 0.88) : lit(0.79, 0.8, 0.82), "glow")),
    box(x(0, 0.11), [y[0] - 0.08, y[1] + 0.08], 2.22, 0.1, CREAM),
  ];
};

export const drawers = (x: Span, y: Span, h: number, n: number, face: Side, color: Color, columns = 1): PlanFixture[] => {
  const across = face === "top" || face === "bottom", [a, b] = across ? x : y, wide = (b - a) / columns, tall = (h - 0.08) / n;
  const front = (from: number, to: number, out: number, z: number, high: number, c: Color): PlanFixture => {
    const at = face === "top" ? y[0] : face === "bottom" ? y[1] : face === "left" ? x[0] : x[1], s = face === "top" || face === "left" ? -1 : 1;
    const deep: Span = s > 0 ? [at, at + out] : [at - out, at];
    return across ? box([from, to], deep, z, high, c) : box(deep, [from, to], z, high, c);
  };
  return [
    box(x, y, 0, h, color, "solid"),
    ...repeat(columns * n, (k) => {
      const c = a + (k % columns) * wide, z = 0.06 + Math.floor(k / columns) * tall;
      return [front(c + 0.02, c + wide - 0.02, 0.012, z, tall - 0.02, color.map((v, i) => (i < 3 ? v * 0.92 : v)) as unknown as Color), front(c + wide / 2 - 0.06, c + wide / 2 + 0.06, 0.03, z + tall * 0.55, 0.03, IRON)];
    }).flat(),
  ];
};

/** Black loft bed: `deck` is the height of the frame the mattress lies on. */
export const bed = ({ X }: Hand, x: Span, y: Span, deck: number, posts: number, rail: "low" | "high"): PlanFixture[] => {
  const p = 0.07, ends = [[x[0], x[0] + p], [x[1] - p, x[1]]] as const, sides = [[y[0], y[0] + p], [y[1] - p, y[1]]] as const, open = rail === "low" ? sides[0] : sides[1];
  return [
    ...ends.flatMap((e) => [
      ...sides.map((s) => box(X(...e), s, 0, posts, IRON)),
      ...[0.3, 0.62, 0.94, 1.26].filter((z) => z < deck - 0.1).map((z) => box(X(e[0] + 0.02, e[1] - 0.02), y, z, 0.06, IRON)),
      ...(posts > deck + 0.3 ? [box(X(e[0] + 0.02, e[1] - 0.02), y, posts - 0.12, 0.06, IRON)] : []),
    ]),
    ...sides.map((s) => box(X(...x), [s[0] + 0.015, s[1] - 0.015], deck - 0.09, 0.09, IRON)),
    box(X(x[0] + 0.05, x[1] - 0.05), [y[0] + 0.03, y[1] - 0.03], deck, 0.19, NAVY, "solid"),
    ...[0.12, 0.24, 0.36].map((z) => box(X(x[0] + 0.55, x[0] + 1.6), open, deck + z, 0.035, IRON)),
    ...[0.55, 1.565].map((at) => box(X(x[0] + at, x[0] + at + 0.035), open, deck - 0.06, 0.455, IRON)),
  ];
};

export const deskChair = ({ X, side }: Hand, x: number, y: number, color: Color = CHAIR): PlanFixture[] => [
  seat(X(x - 0.22, x + 0.22), [y - 0.24, y + 0.24], 0.4, 0.07, color, side("right")),
  box(X(x - 0.25, x - 0.2), [y - 0.24, y + 0.24], 0.58, 0.26, color),
  ...[-0.24, 0.215].flatMap((s) => [box(X(x - 0.22, x + 0.22), [y + s, y + s + 0.025], 0, 0.025, BLACK), box(X(x - 0.22, x - 0.195), [y + s, y + s + 0.025], 0, 0.6, BLACK), box(X(x + 0.195, x + 0.22), [y + s, y + s + 0.025], 0, 0.42, BLACK)]),
];

/** The leaning ladder at the foot of a high bed: `foot` is where it stands, `y` its two rails. */
export const ladder = ({ X }: Hand, foot: number, y: Span): PlanBeam[] => {
  const x = (v: number): number => px(X(v, v)[0]), at = (t: number): number => x(foot + 0.53 * t), iron = { color: IRON };
  return [
    ...y.map((side): PlanBeam => ({ from: [at(0), py(side), 0], to: [at(1), py(side), 1.5], size: [0.05, 0.07], ...iron })),
    ...[0.2, 0.42, 0.64, 0.86].map((t): PlanBeam => ({ from: [at(t), py(y[0]), 1.5 * t], to: [at(t), py(y[1]), 1.5 * t], size: [0.05, 0.04], ...iron })),
  ];
};

/** Upholstered seat for one or more, its back on the side away from `faces`. */
export const sofa = (x: Span, y: Span, faces: Side, places: number, color: Color, dark: Color): PlanFixture[] => {
  const across = faces === "top" || faces === "bottom", along = across ? x : y, deep = across ? y : x, flip = faces === "bottom" || faces === "right";
  const place = (a: Span, d: Span, z: number, h: number, c: Color, extra?: Side): PlanFixture => {
    const real: Span = flip ? [deep[0] + d[0], deep[0] + d[1]] : [deep[1] - d[1], deep[1] - d[0]], [p, q] = across ? [a, real] : [real, a];
    return extra ? seat(p, q, z, h, c, extra) : box(p, q, z, h, c, "solid");
  };
  const arm = 0.15, depth = deep[1] - deep[0], wide = (along[1] - along[0] - 2 * arm) / places;
  return [
    place(along, [0, 0.2], 0.08, 0.74, dark),
    ...[along[0], along[1] - arm].map((a) => place([a, a + arm], [0.2, depth], 0.08, 0.5, dark)),
    place([along[0] + arm, along[1] - arm], [0.2, depth - 0.02], 0.08, 0.2, dark),
    ...repeat(places, (i) => [
      place([along[0] + arm + i * wide + 0.01, along[0] + arm + (i + 1) * wide - 0.01], [0.32, depth], 0.28, 0.16, color, faces),
      { ...place([along[0] + arm + i * wide + 0.01, along[0] + arm + (i + 1) * wide - 0.01], [0.18, 0.34], 0.42, 0.42, color), surface: "detail" as const },
    ]).flat(),
  ];
};
export const lowTable = (x: Span, y: Span, h: number, top: Color = TABLE, legs: Color = BLACK): PlanFixture[] => [
  box(x, y, h - 0.04, 0.04, top, "solid"),
  ...[x[0] + 0.03, x[1] - 0.07].flatMap((a) => [y[0] + 0.03, y[1] - 0.07].map((b) => box([a, a + 0.04], [b, b + 0.04], 0, h - 0.04, legs))),
];
export const diningChair = (x: number, y: number, faces: Side, cushion: Color = WEAVE, frame: Color = BLACK): PlanFixture[] => {
  const s = faces === "left" || faces === "top" ? 1 : -1, back = (a: number, b: number): Span => (s > 0 ? [a, b] : [-b, -a]);
  const at = (d: Span, w: Span, z: number, h: number, c: Color): PlanFixture => (faces === "left" || faces === "right" ? box([x + d[0], x + d[1]], [y + w[0], y + w[1]], z, h, c) : box([x + w[0], x + w[1]], [y + d[0], y + d[1]], z, h, c));
  return [
    seat([x - 0.2, x + 0.2], [y - 0.2, y + 0.2], 0.4, 0.07, cushion, faces),
    ...[-0.2, 0.17].flatMap((w) => [at(back(0.17, 0.2), [w, w + 0.03], 0, 0.86, frame), at(back(-0.2, -0.17), [w, w + 0.03], 0, 0.4, frame)]),
    at(back(0.165, 0.205), [-0.22, 0.22], 0.84, 0.04, frame),
    ...repeat(5, (i) => at(back(0.18, 0.19), [-0.12 + i * 0.055, -0.11 + i * 0.055], 0.47, 0.38, frame)),
  ];
};

export const bin = (x: Span, y: Span): PlanFixture[] => [box(x, y, 0, 0.38, BASE), box([x[0] + 0.02, x[1] - 0.02], [y[0] + 0.02, y[1] - 0.02], 0.375, 0.008, BLACK)];
/** Cabinet doors on a face looking up the plan (toward the bedrooms) or down it, with upright pulls. */
export const cabinetX = (x: Span, y: number, into: 1 | -1, z: number, h: number, n: number, pull: number): PlanFixture[] => repeat(n, (i) => {
  const wide = (x[1] - x[0]) / n, a = x[0] + i * wide, near = (d: number, e: number): Span => (into > 0 ? [y + d, y + e] : [y - e, y - d]), knob = i % 2 ? a + 0.05 : a + wide - 0.08;
  return [box([a + 0.008, a + wide - 0.008], near(0, 0.015), z, h, WHITE), box([knob, knob + 0.03], near(0.015, 0.03), pull, 0.11, PULL)];
}).flat();

/** Slider window with vertical blinds: half open on trees over the brick building across the court, or shut. */
export const bedroomWindow = ({ X }: Hand, wall: number, win: Span, shut: boolean): PlanFixture[] => {
  const sill = 1.2, high = 1.05, pane = high - 0.12, middle = (win[0] + win[1]) / 2, n = 14, pitch = (win[1] - win[0]) / n;
  const view = [[0, 0.34, lit(0.42, 0.33, 0.32)], [0.34, 0.4, lit(0.24, 0.5, 0.4)], [0.74, 0.26, lit(0.55, 0.78, 0.9)]] as const;
  return [
    box(X(wall - 0.03, wall), win, sill, high, BLACK),
    ...view.flatMap(([z, h, color]) => ([[win[0] + 0.06, middle - 0.035], [middle + 0.035, win[1] - 0.06]] as const).map((y) => box(X(wall - 0.04, wall - 0.03), y, sill + 0.06 + z * pane, h * pane, color, "glow"))),
    ...repeat(n, (i) => box(X(wall - 0.08, wall - 0.074 + (i % 2) * 0.004), [win[0] + i * pitch, win[0] + (i + (shut ? 0.9 : 0.42)) * pitch], sill, high, i % 2 ? lit(0.84, 0.87, 0.88) : lit(0.77, 0.81, 0.83), "glow")),
    box(X(wall - 0.11, wall), [win[0] - 0.05, win[1] + 0.05], sill + high - 0.02, 0.1, CREAM),
  ];
};

/** Counter with a double sink along the outside wall `side`, from `x0` to the end wall `x1`, and the electric range on that end wall. */
export const kitchenRun = ({ X }: Hand, x0: number, x1: number, side: number): PlanFixture[] => {
  const y = (a: number, b: number): Span => [side - a, side - b], from = x1 - 0.65, sink = x1 - 1.75;
  return [
    box(X(x0, x1), y(0.6, 0), 0.09, 0.79, BODY, "solid"), box(X(x0, x1), y(0.63, 0), 0.88, 0.04, COUNTER), box(X(x0, x1), y(0.02, 0), 0.92, 0.1, COUNTER),
    ...cabinetX(X(x0 + 0.02, from), side - 0.6, -1, 0.12, 0.55, 4, 0.5), box(X(x0 + 0.03, sink - 0.1), y(0.615, 0.6), 0.7, 0.16, WHITE), box(X(sink - 0.08, from), y(0.615, 0.6), 0.7, 0.16, WHITE), box(X(x0 + 0.45, x0 + 0.65), y(0.63, 0.615), 0.77, 0.03, PULL),
    box(X(sink, sink + 0.8), y(0.54, 0.08), 0.915, 0.012, STEEL), ...[0.04, 0.43].map((d) => box(X(sink + d, sink + d + 0.33), y(0.5, 0.14), 0.925, 0.006, [0.34, 0.35, 0.36, 1])), box(X(sink + 0.39, sink + 0.42), y(0.32, 0.07), 1.1, 0.03, STEEL), box(X(sink + 0.39, sink + 0.42), y(0.1, 0.07), 0.92, 0.2, STEEL),
    box(X(x0, x1), y(0.32, 0), 1.4, 0.75, BODY), ...cabinetX(X(x0 + 0.02, x1 - 0.35), side - 0.32, -1, 1.42, 0.71, 5, 1.47), box(X(sink, sink + 0.9), y(0.12, 0.04), 1.37, 0.03, LAMP, "glow"),
    // Range, its back panel and hood, and the cabinets over it.
    box(X(x1 - 0.64, x1), y(1.4, 0.64), 0.05, 0.86, WHITE, "solid"), box(X(x1 - 0.655, x1 - 0.64), y(1.36, 0.68), 0.1, 0.13, COUNTER), box(X(x1 - 0.655, x1 - 0.64), y(1.36, 0.68), 0.26, 0.5, COUNTER), box(X(x1 - 0.66, x1 - 0.654), y(1.22, 0.82), 0.4, 0.2, [0.3, 0.31, 0.33, 1]), box(X(x1 - 0.69, x1 - 0.665), y(1.32, 0.72), 0.72, 0.03, WHITE),
    box(X(x1 - 0.07, x1), y(1.4, 0.64), 0.91, 0.2, WHITE), box(X(x1 - 0.08, x1 - 0.07), y(1.12, 0.92), 0.98, 0.07, BLACK), ...[0.5, 0.26].flatMap((d) => [1.26, 0.94].map((w) => box(X(x1 - d, x1 - d + 0.17), y(w, w - 0.17), 0.91, 0.012, BLACK))),
    box(X(x1 - 0.45, x1), y(1.4, 0.64), 1.45, 0.12, BODY), box(X(x1 - 0.46, x1 - 0.45), y(1.24, 0.79), 1.48, 0.04, [0.4, 0.4, 0.4, 1]),
    box(X(x1 - 0.32, x1), y(1.4, 0.32), 1.57, 0.58, BODY),
    ...[1.4, 1.02].map((w) => box(X(x1 - 0.335, x1 - 0.32), y(w, w - 0.36), 1.59, 0.54, WHITE)), ...[1.08, 0.98].map((w) => box(X(x1 - 0.35, x1 - 0.335), y(w, w - 0.03), 1.63, 0.11, PULL)),
  ];
};

/** A closed louvered closet door laid on the face `y` of a wall, on the side `into`. */
export const louvered = (x: Span, y: number, into: 1 | -1): PlanFixture[] => {
  const near = (d: number, e: number): Span => (into > 0 ? [y + d, y + e] : [y - e, y - d]);
  return [
    box([x[0] - 0.04, x[1] + 0.04], near(0, 0.015), 0, 2.12, TRIM), box(x, near(0, 0.035), 0.02, 2.03, WHITE),
    ...repeat(16, (i) => box([x[0] + 0.1, x[1] - 0.1], near(0.035, 0.042), 1.12 + i * 0.05, 0.022, [0.5, 0.49, 0.45, 1])), box([x[0] + 0.05, x[0] + 0.11], near(0.035, 0.09), 0.95, 0.06, BRONZE),
  ];
};

/** Black steel front door laid over the exit leaf in the wall whose inside face is `wall`, with its lever, closer and frame. */
export const frontDoor = (wall: number, y: number, lever: 1 | -1): PlanFixture[] => {
  const across = (a: number, b: number): Span => (lever > 0 ? [y + a, y + b] : [y - b, y - a]);
  return [
    box([wall - 0.04, wall + 0.015], [y - 0.54, y + 0.54], 0, 2.34, BLACK), box([wall + 0.015, wall + 0.03], [y - 0.45, y + 0.45], 0.02, 2.05, IRON),
    box([wall + 0.03, wall + 0.08], across(0.26, 0.4), 1, 0.025, STEEL), box([wall + 0.03, wall + 0.09], across(-0.4, -0.1), 1.95, 0.06, STEEL),
  ];
};

/** Bathroom vanity on the wall `back`, facing down the plan (`into` 1) or up it. */
export const vanity = (x: Span, back: number, into: 1 | -1): PlanFixture[] => {
  const y = (a: number, b: number): Span => (into > 0 ? [back + a, back + b] : [back - b, back - a]), middle = (x[0] + 0.34 + x[1]) / 2;
  return [
    ...drawers([x[0], x[0] + 0.34], y(0, 0.56), 0.8, 4, into > 0 ? "bottom" : "top", CREAM), box([x[0] + 0.34, x[1]], y(0, 0.56), 0.08, 0.72, CREAM, "solid"), ...cabinetX([x[0] + 0.36, x[1] - 0.02], back + into * 0.56, into, 0.12, 0.5, 2, 0.5),
    box(x, y(0, 0.6), 0.8, 0.04, COUNTER), box(x, y(0, 0.02), 0.84, 0.1, COUNTER), box([x[0] + 0.02, x[1] - 0.02], y(0, 0.015), 0.98, 1.12, GLASS), box([x[0] + 0.18, x[1] - 0.18], y(0, 0.09), 2.16, 0.1, LAMP, "glow"),
    box([middle - 0.24, middle + 0.24], y(0.16, 0.5), 0.84, 0.006, TILE), box([middle - 0.19, middle + 0.19], y(0.2, 0.46), 0.846, 0.004, [0.7, 0.71, 0.7, 1]),
    box([middle - 0.015, middle + 0.015], y(0.08, 0.26), 0.95, 0.025, STEEL), box([middle - 0.015, middle + 0.015], y(0.08, 0.11), 0.84, 0.13, STEEL),
  ];
};
/** Small square floor tiles. */
export const tiles = (x: Span, y: Span): PlanFixture[] => {
  const pitch = 0.104;
  return [
    box(x, y, 0, 0.014, TILE),
    ...repeat(Math.floor((x[1] - x[0]) / pitch), (i) => box([x[0] + (i + 1) * pitch, x[0] + (i + 1) * pitch + 0.004], y, 0.013, 0.003, GROUT)),
    ...repeat(Math.floor((y[1] - y[0]) / pitch), (i) => box(x, [y[0] + (i + 1) * pitch, y[0] + (i + 1) * pitch + 0.004], 0.013, 0.003, GROUT)),
  ];
};
/** Bathtub: a shell with the water side left open. */
export const tub = (x: Span, y: Span): PlanFixture[] => [
  box(x, y, 0, 0.32, WHITE, "solid"),
  ...([[[x[0], x[0] + 0.08], y], [[x[1] - 0.08, x[1]], y], [x, [y[0], y[0] + 0.08]], [x, [y[1] - 0.08, y[1]]]] as const).map(([a, b]) => box(a, b, 0.32, 0.08, COUNTER, "solid")),
];
/** Refrigerator between `y`, its doors toward `faces`. */
export const fridge = (x: Span, y: Span, faces: "bottom" | "right" | "left"): PlanFixture[] => {
  const front = (out: Span, across: Span, z: number, h: number, c: Color): PlanFixture => {
    if (faces === "bottom") return box([x[0] + across[0], x[0] + across[1]], [y[1] + out[0], y[1] + out[1]], z, h, c);
    return box(faces === "right" ? [x[1] + out[0], x[1] + out[1]] : [x[0] - out[1], x[0] - out[0]], [y[0] + across[0], y[0] + across[1]], z, h, c);
  };
  const wide = faces === "bottom" ? x[1] - x[0] : y[1] - y[0];
  return [
    box(x, y, 0.03, 1.62, WHITE, "solid"), front([0, 0.05], [0.01, wide - 0.01], 0.08, 1.03, COUNTER), front([0, 0.05], [0.01, wide - 0.01], 1.13, 0.51, COUNTER),
    front([0.05, 0.09], [0.05, 0.08], 0.6, 0.48, WHITE), front([0.05, 0.09], [0.05, 0.08], 1.16, 0.3, WHITE),
  ];
};
/** Smoke detectors. */
export const detectors = (at: readonly Span[]): PlanFixture[] => at.map(([x, y]) => box([x - 0.07, x + 0.07], [y - 0.07, y + 0.07], CEILING - 0.06, 0.05, WHITE));

/** One unit behind a building's fitted front door. The frame hangs on that door, so inside and outside always line up:
 * `door` is its place on the sheet, and walking in heads right on the sheet. */
export function behindDoor(letter: string, way: string, elevation: number, door: PlanPoint, unit: Pick<InteriorPlan, "floors" | "stairs">): InteriorPlan {
  const { grid, doors } = CHAFFIN_FITS[way]!, fitted = doors![0]!;
  return {
    slug: `chaffin${letter}`, buildingId: way, grid, elevation, storey: CEILING + 0.15,
    frame: { px: door, uw: [fitted.u, fitted.w], pxPerM: SCALE, top: fitted.axis === "u" ? "-w" : "+u" },
    finish: { floor: [0.64, 0.44, 0.24, 1], ceiling: [1.1, 1.08, 1.03, 1], wall: CREAM, door: WHITE, stair: [0.33, 0.29, 0.245, 1], rail: TRIM },
    lightColor: [1, 0.96, 0.88], lightRange: 7,
    ...unit,
  };
}

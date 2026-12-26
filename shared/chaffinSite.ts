import type { Fence, GardenWall, Massing, Pavement, Slab, Stair, Tube } from "./buildingSpecs";
import { gridPoint, toGrid } from "./grid";

// The grounds between the six Chaffin Place blocks: flights, sloped walks, retaining walls, planters and rails.
// Plan positions are read off the 2017 and 2022 city aerials, heights off the 2022 county lidar, railings and materials off the one
// Street View panorama in the court (March 2026). One grid for the whole block, turned like the buildings: u north, w east.
export const CHAFFIN_GRID = 6.8;

type P3 = [u: number, w: number, y: number];
type Span = [number, number];
const mid = ([a, b]: Span): number => (a + b) / 2;

/** Turns heights in the game's world into heights above a building's base. Only the parts the Chaffin models use. */
export function onBase(base: number, m: Partial<Massing>): Massing {
  const y = (v: number): number => v - base, at = ([u, w, h]: P3): P3 => [u, w, y(h)];
  const low = <T extends { y0?: number }>(part: T): T => part.y0 === undefined ? part : { ...part, y0: y(part.y0) };
  return {
    grid: CHAFFIN_GRID, ...m,
    volumes: (m.volumes ?? []).map((v) => ({ ...low(v), eave: y(v.eave) })),
    slabs: m.slabs?.map(low), stairs: m.stairs?.map(low),
    doors: m.doors?.map((d) => ({ ...d, y: y(d.y) })),
    tubes: m.tubes?.map((t) => ({ ...t, from: at(t.from), to: at(t.to) })),
    fences: m.fences?.map((f): Fence => typeof f.y === "number" ? { ...f, y: y(f.y) } : { ...f, y: f.y?.map(y) }),
    pathRamps: m.pathRamps?.map((r) => ({ ...r, points: r.points.map(at) })),
    patioTables: m.patioTables?.map((t) => ({ ...t, y: y(t.y) })),
    gardenWalls: m.gardenWalls?.map((g) => ({ ...g, points: g.points.map(at) })),
    pavements: m.pavements?.map((p): Pavement => p.y === undefined ? p : { ...p, y: y(p.y) }),
  };
}

interface Flight { u: Span; w: Span; foot: number; top: number; risers: number; up: "-u" | "-w"; landing?: number }
/** A straight flight that fills the box u, w and climbs toward `up`. The landing reaches back over the ground at its head. */
const flight = ({ u, w, foot, top, risers, up, landing = 0.6 }: Flight): Stair => {
  const along = up === "-u" ? u : w, across = up === "-u" ? w : u, width = across[1] - across[0];
  return {
    u: up === "-u" ? u[0] - landing : mid(u), w: up === "-u" ? mid(w) : w[0] - landing, ...(up === "-w" ? { axis: "w" as const } : {}),
    width, minW: width, y0: foot, rise: top - foot, risers, landing, tread: (along[1] - along[0]) / (risers - 1), bare: true, tone: "patio",
  };
};

export const CHAFFIN_FLIGHTS = {
  morganNorth: flight({ u: [-839.3, -835.3], w: [-210.4, -207.6], foot: 1.42, top: 3.05, risers: 11, up: "-u" }),
  morganLawn: flight({ u: [-850, -846.7], w: [-205.3, -201.6], foot: 1.5, top: 3.05, risers: 10, up: "-w" }),
  lewis: flight({ u: [-862, -856.9], w: [-178.8, -176.5], foot: 1.44, top: 3.6, risers: 14, up: "-u" }),
  // Six worn treads set across the corner between the court and block D.
  court: { u: -828.25, w: -178.75, turn: 45, width: 2.5, minW: 2.5, y0: -0.5, rise: 0.82, risers: 6, landing: 0.6, tread: 0.36, bare: true, tone: "patio" } as Stair,
  besideD: flight({ u: [-834.2, -831.6], w: [-181.6, -179.3], foot: 0.32, top: 1.38, risers: 7, up: "-u" }),
  blockF: flight({ u: [-842.8, -839.6], w: [-152, -149.9], foot: -1.18, top: 0.24, risers: 9, up: "-u" }),
  southOfC: flight({ u: [-824, -822.1], w: [-158.4, -154.5], foot: -2.08, top: -0.55, risers: 10, up: "-w" }),
  besideF: flight({ u: [-828, -825.4], w: [-148.9, -146.8], foot: -2, top: -1.2, risers: 6, up: "-u" }),
  north: flight({ u: [-793.3, -790.8], w: [-173.7, -170.9], foot: -3.12, top: -2.1, risers: 7, up: "-u" }),
  forecourtA: flight({ u: [-816.5, -813.5], w: [-199.9, -198.5], foot: -0.54, top: 0.02, risers: 4, up: "-w" }),
  passageEast: flight({ u: [-827.1, -821.7], w: [-138.5, -137.7], foot: -2.66, top: -2.22, risers: 3, up: "-w", landing: 1 }),
} satisfies Record<string, Stair>;

interface Cut { grid: number; u: Span; w: Span; y: number; y1?: number; ease?: number; lowerOnly?: true; polygon?: [number, number][] }
/** The ground has one height every 2 m, too coarse for steps and walls. These cuts keep it under every tread and level at the foot of each wall. */
export const CHAFFIN_CUTS: Cut[] = [
  ...Object.values(CHAFFIN_FLIGHTS as Record<string, Stair>).flatMap((s): Cut[] => {
    const grid = CHAFFIN_GRID + (s.axis === "w" ? 90 : 0) + (s.turn ?? 0), [u, w] = toGrid(grid, ...gridPoint(CHAFFIN_GRID, s.u, s.w)); // u runs down the flight
    const head = u + s.landing!, foot = head + s.tread! * (s.risers! - 1), side = s.width / 2;
    return [
      { grid, u: [foot, foot + 1.6], w: [w - side, w + side], y: s.y0! - 0.04, ease: 0.9 },
      { grid, u: [head - 0.3, foot + 0.3], w: [w - side - 0.6, w + side + 0.6], y: s.y0! + s.rise! - 0.35, y1: s.y0! - 0.08, lowerOnly: true },
    ];
  }),
  // Foot of the raised bed beside Morgan's flight, and the paved levels between C and F.
  { grid: CHAFFIN_GRID, u: [-839.5, -833.5], w: [-207.6, -196], y: 1.36, lowerOnly: true, polygon: [[-833.5, -207.6], [-838, -207.6], [-838, -202.5], [-839.5, -200.6], [-839.5, -196], [-833.5, -196]] },
  { grid: CHAFFIN_GRID, u: [-824.6, -821.6], w: [-154.4, -142], y: -2.09, lowerOnly: true },
  { grid: CHAFFIN_GRID, u: [-839.5, -835], w: [-151.9, -146.8], y: -1.2, lowerOnly: true },
  { grid: CHAFFIN_GRID, u: [-846, -843.2], w: [-152.5, -150], y: 0.24, ease: 0.8 },
  // Under the landing between the two flights beside D.
  { grid: CHAFFIN_GRID, u: [-831.6, -827], w: [-181.6, -178], y: 0.2, ease: 0.4 },
  // Head of the flight beside Lewis, and the bed held up along its north side.
  { grid: CHAFFIN_GRID, u: [-865, -862.3], w: [-180, -175.5], y: 3.6, ease: 1 },
  { grid: CHAFFIN_GRID + 90, u: [-176, -160], w: [858.6, 861.2], y: 2.7, y1: 0.65, ease: 0.8 },
];

const box = (u: Span, w: Span, y0: number, top: number, look: Partial<Slab>): Slab => ({ u, w, y0, h: top - y0, ...look });
const brick = { brick: true, brickTop: true } as const, concrete = { tone: "patio" } as const, timber = { tone: "door" } as const;

/** Curb or low concrete wall along a line, in level blocks. `y` is its top. */
const curb = (points: readonly P3[], width: number, h: number): Slab[] => points.slice(1).map(([u, w, y], i): Slab => {
  const [pu, pw, py] = points[i]!, du = u - pu, dw = w - pw, half = Math.hypot(du, dw) / 2 + width / 4, cu = (u + pu) / 2, cw = (w + pw) / 2;
  return { u: [cu - half, cu + half], w: [cw - width / 2, cw + width / 2], turn: Math.atan2(dw, du) * 180 / Math.PI, y0: (y + py) / 2 - h, h, tone: "patio" };
});

/** Round pipe railing: two lines and a post at every point. `y` is the ground. */
const pipeRail = (points: readonly P3[], tone: Tube["tone"], heights: readonly number[] = [0.5, 0.95], posts = true): Tube[] => [
  ...points.slice(1).flatMap(([u, w, y], i) => heights.map((h): Tube => ({ from: [points[i]![0], points[i]![1], points[i]![2] + h], to: [u, w, y + h], radius: 0.03, tone }))),
  ...(posts ? points.map(([u, w, y]): Tube => ({ from: [u, w, y - 0.2], to: [u, w, y + heights[heights.length - 1]! + 0.02], radius: 0.035, tone })) : []),
];
/** The points of a long straight rail, no more than 2.4 m apart. */
const between = ([u0, w0, y0]: P3, [u1, w1, y1]: P3): P3[] => {
  const n = Math.ceil(Math.hypot(u1 - u0, w1 - w0) / 2.4);
  return Array.from({ length: n + 1 }, (_, i) => [u0 + (u1 - u0) * i / n, w0 + (w1 - w0) * i / n, y0 + (y1 - y0) * i / n]);
};

/** Raised bed: walls of one thickness round a rectangle, soil just under their top. */
const bed = (u: Span, w: Span, foot: number, top: number, soil: number, t: number): Slab[] => [
  ...u.map((at, i) => box(i ? [at - t, at] : [at, at + t], w, foot, top, brick)),
  ...w.map((at, i) => box([u[0] + t, u[1] - t], i ? [at - t, at] : [at, at + t], foot, top, brick)),
  box([u[0] + t, u[1] - t], [w[0] + t, w[1] - t], foot, soil, { tone: "mulch" }),
];

// Timber posts and grey pipes round the court flight, on past its landing to block D and to the garden wall.
const courtPosts: Record<string, P3> = { footE: [-827.55, -176.05, -0.45], topE: [-828.95, -177.45, 0.32], wallE: [-831.35, -179.05, 0.35], footW: [-825.6, -178, -0.45], topW: [-827, -179.4, 0.32], wallW: [-827, -181.55, 0.32] };
const courtRails = [["footE", "topE"], ["topE", "wallE"], ["footW", "topW"], ["topW", "wallW"]].flatMap(([a, b]) => pipeRail([courtPosts[a!]!, courtPosts[b!]!], "zerfossUnit", [0.45, 0.9], false));

const slabs: Slab[] = [
  ...Object.values(courtPosts).map(([u, w, y]) => box([u - 0.12, u + 0.12], [w - 0.12, w + 0.12], y - 0.4, y + 1.05, timber)),
  // Tall brick garden wall from block E to the flight beside D, turning south along the flight.
  box([-831.35, -831.07], [-179.25, -172.85], -0.6, 2.35, brick), box([-834.2, -831.35], [-179.25, -178.97], -0.2, 2.35, brick),
  // Wide first treads of the flight up to block F, running to its wall, and the wall on the open side.
  box([-839.6, -839.2], [-152, -147.6], -1.6, -1.04, concrete), box([-842.9, -838.5], [-152.25, -152], -1.6, 0.35, brick),
  // Morgan's flight down to the lawn: a wall on the north side, a coping on the south.
  box([-846.7, -846.4], [-205.3, -200.9], 0.9, 3.15, brick), box([-850.3, -850], [-205.3, -200], 0.9, 1.95, concrete), box([-850.3, -850], [-205.3, -203.4], 1.9, 3.12, concrete), box([-851.1, -850.85], [-202.7, -199.9], 1, 2.25, concrete),
  ...curb([[-850.2, -202, 1.85], [-850.3, -199.5, 1.8], [-851, -198.2, 1.85], [-852.2, -197.2, 1.85], [-854, -195.6, 2.15], [-855.3, -193.8, 2.3], [-856, -192, 2.35], [-855.8, -190.5, 2.2]], 0.42, 0.75),
  // Curb beside the court flight's landing.
  box([-831.5, -827.1], [-181.75, -181.6], -0.3, 0.42, concrete),
  // Raised brick bed between A and B, and the low wall across the steps from it.
  ...bed([-813.4, -810.3], [-201.7, -197.5], -1.3, 0.67, 0.55, 0.3),
  box([-818.76, -816.5], [-197.85, -197.55], -0.9, 0.8, brick), box([-816.8, -816.5], [-200.3, -197.85], -0.9, 0.8, brick),
  // North of F: a box for the Japanese maple with a low edge, then a sloping bed held up above the passage.
  ...bed([-828, -824.3], [-159, -155], -2.4, -0.5, -0.62, 0.22),
  box([-824.95, -824.7], [-155, -149], -2.5, -1.35, brick), box([-828.1, -827.95], [-155, -149], -1.6, -0.78, concrete),
  box([-824.25, -824], [-158.4, -154.5], -2.5, -0.45, brick),
  // Low wall behind block C.
  box([-806, -802.5], [-155.6, -155.35], -3.4, -2.1, concrete),
  // The lip and side curb of the ramp under the B to C beam.
  box([-811, -810.7], [-175.2, -173.7], -1.7, -1.03, concrete), box([-811.2, -806.8], [-173.75, -173.5], -1.8, -0.88, concrete),
  // Air conditioners, set down as the aerials show them.
  ...([[-834.7, -159.1], [-835.9, -159.1], [-821.7, -194.2], [-821.7, -192.8], [-821.7, -186.5], [-821.7, -185], [-797, -217.3], [-798.2, -217.3], [-799.6, -217.3], [-801.2, -202.3], [-802.4, -202.3], [-803.6, -202.3],
    [-801.5, -174.3], [-802.6, -174.3], [-803.8, -174.3], [-808, -172.6], [-809, -172.6], [-810.2, -172.6], [-805.6, -164.5], [-805.6, -163.3], [-805.6, -161.8], [-809, -150], [-809, -148.5], [-809, -147],
    [-811.7, -138.4], [-813.2, -138.4], [-814.3, -138.4], [-815.8, -138.4]] as const).map(([u, w]): Slab => ({ u: [u - 0.4, u + 0.4], w: [w - 0.4, w + 0.4], onGround: true, h: 0.8, tone: "zerfossUnit", cap: true, capTone: "stadiumCharcoal" })),
];

// Wall lights, two dome cameras on short arms, and the drain in the court, read off the court panorama.
const light = (axis: "u" | "w", face: number, sign: 1 | -1, along: number, y: number): Slab => {
  const out: Span = sign < 0 ? [face - 0.15, face + 0.02] : [face - 0.02, face + 0.15], run: Span = [along - 0.15, along + 0.15];
  return box(axis === "u" ? out : run, axis === "u" ? run : out, y - 0.1, y + 0.1, { tone: "zerfossUnit" });
};
slabs.push(
  light("u", -812.4, -1, -189.9, 3.15), light("u", -812.4, -1, -182.3, 3.05), light("w", -202.94, 1, -811.6, 2.85), light("w", -181.67, 1, -824.3, 4.1), light("w", -181.67, 1, -833.9, 4.2), light("u", -818.51, -1, -171.9, 3.2),
  box([-818.95, -818.5], [-173.23, -173.17], 2.5, 2.56, { tone: "white" }), box([-819.08, -818.82], [-173.33, -173.07], 2.32, 2.5, { tone: "white" }),
  box([-823.13, -823.07], [-181.68, -181.23], 4.25, 4.31, { tone: "white" }), box([-823.23, -822.97], [-181.36, -181.1], 4.07, 4.25, { tone: "white" }),
);

/** Saw cut in the paving, as a thin strip. The panels and the scored circle are where the 2022 aerial shows them. */
const joint = ([u0, w0]: [number, number], [u1, w1]: [number, number]): [number, number][] => {
  const n = 0.015 / Math.hypot(u1 - u0, w1 - w0), du = (w1 - w0) * n, dw = (u0 - u1) * n;
  return [[u0 - du, w0 - dw], [u1 - du, w1 - dw], [u1 + du, w1 + dw], [u0 + du, w0 + dw]];
};
const circle = Array.from({ length: 25 }, (_, i): [number, number] => [-816.05 + 1.42 * Math.sin(i * Math.PI / 12), -177.95 + 1.42 * Math.cos(i * Math.PI / 12)]);
const courtJoints = [
  joint([-817.5, -177.9], [-822.6, -177.9]), joint([-817.2, -176.1], [-822.6, -176.1]), joint([-816.9, -180.3], [-819.75, -180.3]), joint([-819.75, -183], [-819.75, -176.1]), ...circle.slice(1).map((p, i) => joint(circle[i]!, p)),
  [[-815.15, -190.3], [-814.65, -190.3], [-814.65, -189.8], [-815.15, -189.8]] as [number, number][],
];

const wall = (points: P3[], side: 1 | -1, width = 0.3): GardenWall => ({ points, side, width, kind: "commons", level: true });

export const CHAFFIN_SITE: Partial<Massing> = {
  stairs: Object.values(CHAFFIN_FLIGHTS),
  slabs,
  pathRamps: [{ points: [[-813.7, -174.45, -0.66], [-812.4, -174.45, -0.7], [-811, -174.45, -1.03]], width: 1.6, flush: true, tone: "libraryAggregate" }],
  pavements: [
    // Landing over the court, the lawn behind the garden wall, and the raised bed beside Morgan's north flight.
    { points: [[-831.7, -181.6], [-831.7, -179.25], [-828.85, -177.75], [-827.05, -179.5], [-827.05, -181.6]], y: 0.32, tone: "paving", foundation: true, finish: "aggregate" },
    { points: [[-836, -179], [-836, -172.85], [-831.35, -172.85], [-831.35, -179]], y: 1.37, tone: "lawn", foundation: true },
    { points: [[-839.6, -207.55], [-835.35, -207.55], [-835.35, -204.6], [-838.4, -201.5], [-839.6, -201.4]], y: 2.75, tone: "lawn", foundation: true },
    // Paving right up to the flights and walls, where the survey stops short.
    ...([
      [[-835.5, -210.6], [-835.5, -207.6], [-832.6, -207.6], [-832.6, -210.6]], [[-850, -201.8], [-846.7, -201.8], [-846.7, -199.2], [-850, -199.2]], [[-857.2, -178.9], [-857.2, -176.4], [-855.4, -176.4], [-855.4, -178.9]],
      [[-836.6, -181.6], [-836.6, -179.1], [-833.9, -179.1], [-833.9, -181.6]], [[-840, -152], [-840, -147], [-837.6, -147], [-837.6, -152]], [[-824.7, -154.8], [-824.7, -136.8], [-821.6, -136.8], [-821.6, -154.8]],
      [[-790.9, -173.8], [-790.9, -170.8], [-788.8, -170.8], [-788.8, -173.8]], [[-796, -173.8], [-796, -170.8], [-793.2, -170.8], [-793.2, -173.8]], [[-845.2, -152], [-845.2, -149.8], [-842.6, -149.8], [-842.6, -152]],
      [[-816.5, -202.4], [-816.5, -196.2], [-813.5, -196.2], [-813.5, -202.4]],
    ] as [number, number][][]).map((points): Pavement => ({ points, tone: "paving" })),
    // Leaf covered soil on both sides of the curved curb.
    ...([[[-851, -202.7], [-850.3, -202.7], [-850.4, -199.6], [-851, -199]], [[-850.6, -197.7], [-849.9, -195.5], [-850, -192], [-853, -190.5], [-855.2, -191], [-854.9, -193.5], [-853.4, -195.8], [-851.8, -197.1]]] as [number, number][][])
      .map((points): Pavement => ({ points, tone: "mulch" })),
  ],
  groundPaint: [
    // The older red-brown aggregate of the court, beside the pale one, and the ramp's landing.
    { points: [[-818.6, -171.2], [-820.6, -170.4], [-822.3, -166.4], [-825, -164], [-828.1, -162], [-828.1, -159.1], [-824.2, -159.1], [-822, -158.6], [-820.8, -161.8], [-821.7, -164.6], [-821, -168], [-818.6, -168.4]], tone: "homewoodWalk", layer: 1 },
    ...courtJoints.map((points) => ({ points, tone: "libraryAggregate" as const, layer: 2 })),
  ],
  gardenWalls: [
    wall([[-839.6, -207.55, 2.9], [-835.3, -207.55, 2.9]], 1), wall([[-835.3, -207.55, 2.9], [-835.3, -204.55, 2.9], [-838.4, -201.4, 2.9], [-839.6, -201.3, 2.9]], -1),
    // The bed along Lewis's north side.
    wall([[-857.3, -176.4, 2.3], [-857.3, -172, 2.05], [-857.3, -167, 1.5], [-857.6, -163, 1.15], [-858.5, -160, 0.85], [-860, -157, 0.6]], -1),
  ],
  tubes: [
    ...courtRails,
    ...pipeRail([[-839.9, -209.1, 3.05], [-839.2, -209.1, 3.05], [-835.3, -209.1, 1.42], [-834.9, -209.1, 1.42]], "iron"),
    ...pipeRail(between([-839.8, -205.35, 3.05], [-846.5, -205.35, 3.05]), "iron"), ...pipeRail(between([-850.2, -205.35, 3.05], [-863.2, -205.2, 3.04]), "iron"),
    ...pipeRail(between([-863.2, -205.2, 3.05], [-863.2, -179.2, 3.6]), "iron"),
    ...pipeRail([[-862, -178.9, 3.6], [-856.9, -178.9, 1.44]], "iron"), ...pipeRail([[-862, -176.4, 3.6], [-856.9, -176.4, 1.44]], "iron"), ...pipeRail(between([-862.3, -175.2, 3.72], [-862.3, -167.8, 3.72]), "iron"),
    ...pipeRail([[-834.3, -181.45, 1.38], [-831.6, -181.45, 0.32]], "zerfossUnit", [0.9]),
    ...pipeRail([[-842.9, -152.1, 0.35], [-839.6, -152.1, -0.75], [-838.5, -152.1, -0.75]], "iron", [0.6]),
    ...pipeRail([[-824.1, -158.5, -0.5], [-824.1, -154.5, -1.5]], "iron", [0.5, 0.95]),
    ...pipeRail([[-828, -148.98, -1.2], [-825.4, -148.98, -2]], "iron"),
    ...pipeRail([[-793.4, -173.8, -2.1], [-790.8, -173.8, -3.12]], "iron"), ...pipeRail([[-793.4, -170.8, -2.1], [-790.8, -170.8, -3.12]], "iron"),
    ...pipeRail([[-811.3, -175.12, -0.95], [-810.3, -175.12, -1.1]], "iron", [0.35, 0.9]), ...pipeRail([[-811.3, -173.62, -0.9], [-810.3, -173.62, -0.9]], "iron", [0.35, 0.9]),
    // Black posts round the beds north of F, and the posts by the forecourt steps.
    ...pipeRail(between([-824.4, -159, -0.5], [-828, -159, -0.5]), "iron"), ...pipeRail(between([-828.02, -159, -0.5], [-828.02, -149, -0.95]), "iron"), ...pipeRail(between([-824.8, -154.4, -1.35], [-824.8, -149, -1.35]), "iron"),
    ...[-197.1, -196.4, -195.7, -195].map((w): Tube => ({ from: [-816.9, w, -0.9], to: [-816.9, w, 0.3], radius: 0.05, tone: "iron" })),
  ],
  patioTables: [{ u: -825.8, w: -161, y: -0.57, tone: "iron", arms: true }],
};

/** One building model carrying the parts of another. */
export const joined = (a: Massing, b: Massing): Massing => ({
  ...a, ...b, volumes: [...a.volumes, ...b.volumes], doors: a.doors, fences: a.fences,
  slabs: [...(a.slabs ?? []), ...(b.slabs ?? [])], tubes: [...(a.tubes ?? []), ...(b.tubes ?? [])], pavements: [...(a.pavements ?? []), ...(b.pavements ?? [])],
});

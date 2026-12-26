// Cook Out at 1809 West End Avenue, on the road to Lower Broadway. The street is on the -w side, downtown at +u.
// Plan: roof outline, drives, islands and roof units read off the 2026 Metro aerial (data/reference/cook-out/plan.png).
// Walls: a 2026 photo of the front and an older one of the +u side. The -u side repeats what the +u side shows, and the back
// and the kitchen half are guessed from the aerial's walls in shadow. Roof height is the 2022 lidar.
import type { FeatureWindow, FittedBeam, FittedSign, GardenWall, Massing, Pavement, PavementTone, Slab, SlabTone, Tube } from "./buildingSpecs";

type Span = [number, number];
type Pt = [number, number];
/** Floor inside, roof and parapet top above the building base, meters. The lot rises about a meter from the street to the back. */
const FLOOR = 0.95, ROOF = 6.4, TOP = 7.1;
const BRICK = "brick_cook_out", STONE = "stone_house_cream", RUBBLE = "stone_house_brown";
const RED: SlabTone = "cupRed";

export const COOK_OUT_OUTLINE: Pt[] = [[720.5, -113.05], [720.5, -95.3], [732, -95.3], [732, -105.8], [733.6, -105.8], [733.6, -115], [732, -115], [732, -120.2], [730.9, -120.2],
  [730.9, -121.5], [723.4, -121.5], [723.4, -120.2], [722.5, -120.2], [722.5, -113.05]];

type Face = "+u" | "-u" | "+w" | "-w";
/** A box on a wall: `at` is the wall line, a to b runs along it, and it stands `out` proud of the wall and `into` behind it. */
const on = (face: Face, at: number, [a, b]: Span, [y0, y1]: Span, out: number, look: Pick<Slab, "tone" | "facade">, into = 0.05): Slab => {
  const across: Span = face.startsWith("+") ? [at - into, at + out] : [at - out, at + into];
  return { ...(face.endsWith("u") ? { u: across, w: [a, b] } : { u: [a, b], w: across }), y0, h: y1 - y0, ...look };
};

// Red metal band round the top, white membrane behind it.
const parapet = COOK_OUT_OUTLINE.flatMap(([u, w], i): Slab[] => {
  const [v, z] = COOK_OUT_OUTLINE[(i + 1) % COOK_OUT_OUTLINE.length]!;
  const [u0, u1, w0, w1] = [Math.min(u, v), Math.max(u, v), Math.min(w, z), Math.max(w, z)];
  const side: Face = u === v ? (z > w ? "-u" : "+u") : v > u ? "+w" : "-w"; // the outline runs clockwise from the -u end
  const run: Span = u === v ? [w0 - 0.1, w1 + 0.1] : [u0 - 0.1, u1 + 0.1], at = u === v ? u : w;
  return [on(side, at, run, [ROOF - 0.05, TOP - 0.1], 0.08, { tone: RED }, 0.2), on(side, at, [run[0] - 0.04, run[1] + 0.04], [TOP - 0.1, TOP], 0.13, { tone: RED }, 0.22),
    on(side, at - (side.startsWith("+") ? 0.2 : -0.2), u === v ? [w0, w1] : [u0, u1], [ROOF - 0.05, TOP - 0.12], 0, { tone: "bakerWhite" }, 0.04)];
});

/** Pale ledge stone over the brick, with a brick ledge under it. */
const stone = (face: Face, at: number, run: Span, y0 = 4.35): Slab[] => [on(face, at, run, [y0, ROOF], 0.06, { facade: STONE }), on(face, at, run, [y0 - 0.12, y0], 0.1, { tone: "catRust" })];
const rubble = (face: Face, at: number, run: Span): Slab => on(face, at, run, [4.9, ROOF], 0.07, { facade: RUBBLE });

const walls: Slab[] = [
  ...stone("-w", -121.5, [724.1, 730.2]), rubble("-w", -121.5, [723.4, 724.1]), rubble("-w", -121.5, [730.2, 730.9]),
  rubble("-u", 723.4, [-121.5, -120.2]), rubble("+u", 730.9, [-121.5, -120.2]), rubble("-w", -120.2, [722.5, 723.4]), rubble("-w", -120.2, [730.9, 732]),
  ...stone("+u", 732, [-119.2, -115]), rubble("+u", 732, [-120.2, -119.2]), ...stone("-u", 722.5, [-119.2, -113.05]), rubble("-u", 722.5, [-120.2, -119.2]),
  ...stone("-w", -113.05, [721.1, 722.5]), ...stone("-w", -115, [732, 733]),
  ...stone("+u", 733.6, [-114, -106.8]), ...stone("+u", 732, [-104.8, -96.3]), ...stone("-u", 720.5, [-112, -96.3]), ...stone("+w", -95.3, [721.5, 731]),
];

/** One glass leaf in a pale metal frame. */
const leaf = (at: number, u: number): Slab[] => [on("-w", at, [u - 0.5, u + 0.5], [FLOOR, FLOOR + 2.15], 0.05, { tone: "medSilver" }), on("-w", at, [u - 0.41, u + 0.41], [FLOOR + 0.95, FLOOR + 2.06], 0.08, { tone: "olinGlass" }),
  on("-w", at, [u - 0.41, u + 0.41], [FLOOR + 0.22, FLOOR + 0.87], 0.08, { tone: "olinGlass" })];
/** Sill just over the floor, like the photos. The interior uses the same two heights. */
export const WINDOW = { sill: 0.05, height: 2.3 } as const;
const glass = { trimTone: "medSilver", glassTone: "bcmGlass", trim: 0.07, transomFraction: 0.33, depth: 0.05 } as const; // the warm room behind the reflections below
const big = { y: FLOOR + WINDOW.sill, height: WINDOW.height, ...glass } as const;
const featureWindows: FeatureWindow[] = [
  { u: 727.2, w: -121.5, axis: "w", flip: true, width: 6.4, columns: 4, ...big },
  { u: 732, w: -117.35, width: 3.3, columns: 3, ...big },
  { u: 722.5, w: -117.35, flip: true, width: 3.3, columns: 3, ...big },
  { u: 733.6, w: -107.7, y: FLOOR + 1, width: 1.6, height: 1.3, columns: 2, ...glass, transomFraction: undefined }, // drive through
];
/** Blue grey reflection between the glass (0.1 m out) and its bars (0.125 m). */
const pane = (face: Face, at: number, run: Span, y: Span): Slab => ({ ...on(face, at, run, y, 0.112, { tone: "recGlass" }), only: face, mirror: { clear: 0.55, calm: 0.75 } });
const PANES: Span = [FLOOR + WINDOW.sill + 0.07, FLOOR + WINDOW.sill + WINDOW.height - 0.07];
const panes = [pane("-w", -121.5, [724.07, 730.33], PANES), pane("+u", 732, [-118.93, -115.77], PANES), pane("-u", 722.5, [-118.93, -115.77], PANES), pane("+u", 733.6, [-108.43, -106.97], [FLOOR + 1.07, FLOOR + 2.23])];

/** A red standing seam awning: a wedge on the wall with raised seams. `deep` is how far it stands out. */
const awning = (face: Face, at: number, [a, b]: Span, y: number, deep: number, rise: number, thin?: number): { ramp: NonNullable<Massing["ramps"]>[number]; ribs: FittedBeam[] } => {
  const sign = face.startsWith("+") ? 1 : -1, edge = at + sign * deep, along = face.endsWith("u"), across: Span = [Math.min(at, edge), Math.max(at, edge)];
  const point = (s: number, out: number, h: number): [number, number, number] => along ? [out, s, h] : [s, out, h];
  const n = Math.max(2, Math.round((b - a) / 0.42));
  return {
    // The ramp hangs 0.3 m below its low edge (CONFIG.massing.ramp.skirt): that is the fascia.
    ramp: { ...(along ? { u: across, w: [a, b], axis: "u" } : { u: [a, b], w: across, axis: "w" }), y: sign > 0 ? [y + rise, y] : [y, y + rise], tone: RED, ...(thin ? { canopyThickness: thin } : {}) },
    ribs: Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n).map((s) => ({ from: point(s, edge, y + 0.02), to: point(s, at, y + rise + 0.02), width: 0.04, depth: 0.05, tone: RED })),
  };
};
const awnings = [awning("-w", -121.5, [723.9, 730.6], 3.45, 0.95, 0.75, 0.14), awning("-w", -113.05, [720.6, 722.4], 3.65, 0.9, 0.75), awning("-w", -115, [732.05, 733.5], 3.65, 0.9, 0.75), awning("+u", 733.6, [-108.8, -106.6], 3.65, 1.2, 0.8)];

const sign = (u: number, w: number, axis: "u" | "w", flip: boolean, y0: number, width: number, height: number, text: string, bg: string, fg: string): FittedSign => ({ u, w, axis, ...(flip ? { flip } : {}), y0, width, height, text, bg, fg });
const BOARD = "#17171a", LOGO = "#f0242c";
const LIT = { lit: true } as const, NAME = { ...LIT, outline: "#ffffff" } as const;
const front = (u: number, y0: number, width: number, height: number, text: string, fg: string, fontScale: number): FittedSign => ({ ...sign(u, -121.84, "w", true, y0, width, height, text, BOARD, fg), ...LIT, fontScale });
// The pole sign stands edge on to the street: its faces look up and down West End.
const POLE = { u: 729.45, w: -123.7 };
const poleSigns = [1, -1].flatMap((s): FittedSign[] => [
  { ...sign(POLE.u + s * 0.64, POLE.w, "u", s < 0, 7.35, 2.1, 1.75, "COOK\nOUT", BOARD, LOGO), ...NAME },
  { ...sign(POLE.u + s * 0.64, POLE.w, "u", s < 0, 7.08, 2.1, 0.24, "FRESH BURGERS", BOARD, "#ffffff"), ...LIT },
  sign(POLE.u + s * 0.34, POLE.w, "u", s < 0, 3.4, 2.25, 1.35, "BURGER TRAY\nTHE BEST DEAL\nTWO SIDES AND\nA MILKSHAKE", "#f1f1ec", "#1b1b1e"),
]);
const signs: FittedSign[] = [
  { ...front(726.85, 5.44, 4.6, 0.99, "COOKOUT", LOGO, 1.75), ...NAME }, front(728.05, 5.03, 3.4, 0.4, "FRESH BURGERS", "#ffffff", 1.3), front(725.45, 5.03, 1.5, 0.4, "BBQ", "#f5d327", 1.3),
  front(728.4, 4.62, 2.7, 0.4, "HOT DOGS", LOGO, 1.3), front(725.75, 4.62, 2.3, 0.4, "SHAKES", "#5b7dff", 1.3),
  sign(724.4, -121.7, "w", true, 3.02, 0.6, 0.2, "1809", "#2a2422", "#f3ecd9"),
  { ...sign(724.8, -121.66, "w", true, 2.3, 1.1, 0.6, "OPEN\nLATE", "#1c2126", "#ff4a40"), ...LIT }, // neon in the last pane
  ...[723.7, 730.65].map((u) => ({ ...sign(u, -121.6, "w", true, 1.9, 0.45, 0.5, "DINING\nROOM\nOPEN", "#f4f2ec", "#b5121b"), border: "#b5121b", fontScale: 0.7 })), // code posters, too small to read in the photo
  ...poleSigns,
  sign(726.3, -92.16, "w", false, 1.75, 1.5, 0.9, "ORDER HERE", "#b5121b", "#ffffff"), // drive through board: the aerial shows a post here, its face is a guess
];

const box = (u: Span, w: Span, y0: number, h: number, tone: SlabTone): Slab => ({ u, w, y0, h, tone });
const unit = (u: Span, w: Span, h: number): Slab => box(u, w, ROOF, h, "medSilver");
const stub = (u: number, w: number, y0: number, h: number, radius: number, tone: SlabTone, mouth?: SlabTone): Tube => ({ from: [u, w, y0], to: [u, w, y0 + h], radius, tone, ...(mouth ? { mouth } : {}) });
const roof: Slab[] = [
  unit([726.7, 728.1], [-111.9, -109.7], 1.1), unit([724.9, 727.1], [-105.9, -104.5], 1.3), unit([727.7, 728.1], [-106.3, -105.2], 0.7), unit([729.95, 730.4], [-110.5, -109.4], 0.5), unit([728.9, 730], [-102.7, -101.1], 0.9), unit([724.4, 725.3], [-103.5, -102.5], 0.6),
  ...[-103.5, -102, -100.5].map((w) => unit([722.9, 723.6], [w, w + 1], 0.8)),
];

// Ground. The island rings start and end at the walls.
const ISLAND_FRONT: Pt[] = [[720.4, -113.1], [720.4, -121.1], [720.9, -122.6], [722.2, -123.8], [723.8, -124.7], [725.4, -125.1], [728.4, -125.1], [730.4, -124.9], [731.9, -124.2], [733, -123.1], [733.5, -121.6], [733.6, -115]];
const ISLAND_BACK: Pt[] = [[733.8, -105.8], [733.9, -95.3], [733.4, -93.4], [732.2, -92], [730.4, -91.3], [728.4, -91.1], [725.7, -91.2], [723.4, -91.8], [721.7, -93.1], [720.4, -95.3]];
const STREET_BED: Pt[] = [[735.8, -131.7], [735.8, -129.4], [735, -128.9], [725, -128.9], [722.6, -128.5], [720.3, -127.6], [720.3, -131.7]];
const CORNER_BED: Pt[] = [[746.3, -131.7], [746.3, -130.2], [744.8, -129.2], [743.2, -128.9], [742.2, -129.4], [742, -131.7]];
const SIDE_BED: Pt[] = [[714.8, -131.7], [714.9, -126], [714, -120], [713.5, -116], [713.2, -103], [713.1, -91.5], [712.1, -91.5], [712.1, -131.7]];
const rect = (u0: number, u1: number, w0: number, w1: number): Pt[] => [[u0, w0], [u0, w1], [u1, w1], [u1, w0]];
/** A thin painted line between two points. */
const line = ([u, w]: Pt, [v, z]: Pt, half = 0.06): Pt[] => { const l = Math.hypot(v - u, z - w), a = (-(z - w) / l) * half, b = ((v - u) / l) * half; return [[u + a, w + b], [v + a, z + b], [v - a, z - b], [u - a, w - b]]; };
/** A white lane arrow, `turn` degrees from +u toward +w. */
const arrow = (u: number, w: number, turn: number): Pt[] => { const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180);
  return ([[1, 0], [0.1, 0.42], [0.1, 0.14], [-1, 0.14], [-1, -0.14], [0.1, -0.14], [0.1, -0.42]] as const).map(([a, b]): Pt => [u + a * c - b * s, w + a * s + b * c]); };
/** STOP across the lane: it reads along +u with the tops of the letters toward the street. Strokes on a box 1 wide and 2 tall. */
const STOP = ([[[1, 1.75], [0.7, 2], [0.2, 2], [0, 1.5], [1, 0.55], [0.8, 0], [0.3, 0], [0, 0.25]], [[0, 2], [1, 2]], [[0.5, 2], [0.5, 0]], [[0.3, 0], [0, 0.4], [0, 1.6], [0.3, 2], [0.7, 2], [1, 1.6], [1, 0.4], [0.7, 0], [0.3, 0]], [[0, 0], [0, 2], [0.8, 2], [1, 1.5], [0.8, 1], [0, 1]]] as const)
  .flatMap((stroke, n) => { const u0 = 738.27 + [0, 1, 1, 2, 3][n]! * 0.56, at = ([a, b]: readonly [number, number]): Pt => [u0 + a * 0.38, -112.05 - b * 0.35]; return stroke.slice(1).map((p, i) => line(at(stroke[i]!), at(p), 0.05)); });
const stalls = [-126.9, -122.3, -119.4, -116.3, -113.4, -110.4, -107.4, -104.3, -101.2, -98.3, -95.4, -92.5];
// All of it is paving in the shared ground layer, where the smaller area wins: islands over asphalt, painted lines over both. That layer is drawn
// over what is just above it from far off, so nothing may run under the building: the lot is two halves that follow the walls.
const O = COOK_OUT_OUTLINE, W0 = -131.7, W1 = -91, MID = 727, BACK = -95.3, FRONT = -121.5;
const pave = (tone: PavementTone, ...rings: Pt[][]): Pavement[] => rings.map((points): Pavement => ({ points, tone }) as Pavement);
const pavements: Pavement[] = [
  ...pave("lotAsphalt", [[712.1, W0], [712.1, W1], [MID, W1], [MID, BACK], O[1]!, O[0]!, O[13]!, O[12]!, O[11]!, O[10]!, [MID, FRONT], [MID, W0]], [[MID, W0], [MID, FRONT], O[9]!, O[8]!, O[7]!, O[6]!, O[5]!, O[4]!, O[3]!, O[2]!, [MID, BACK], [MID, W1], [747.2, W1], [747.2, W0]]),
  ...pave("sportsplexGrass", [...ISLAND_FRONT, ...O.slice(6)], rect(712.4, 713.7, -130, -116.8)), ...pave("mulch", [...ISLAND_BACK, ...O.slice(1, 4)]), ...pave("catDrop", STREET_BED, CORNER_BED, SIDE_BED),
  ...pave("patio", rect(720.4, 722.5, -121.6, -113.1), rect(732, 733.5, -121.6, -115), rect(727.5, 729.1, -95.2, -91.4), rect(726, 726.9, -95.2, -91.4)),
  ...pave("catYellow", [[733.6, -115], [734.9, -115], [734.7, -114], [733.9, -112.4], [733.6, -112.4]], line([737.3, -112.5], [737.3, -94]), line([737.3, -94], [736.3, -91.2]), ...stalls.map((w) => line([745.8, w], [741.8, w + 1.5])), line([745.8, -124.3], [741.5, -122.6]), line([741.5, -122.6], [741.5, -120.7]),
    ...[0, 1, 2, 3].map((i) => line([745.3 - i, -124 + i * 0.4], [744.6 - i, -121.9 + i * 0.4]))),
  ...pave("signBlue", rect(742.1, 743.6, -125.3, -123.9), rect(742.1, 743.6, -120, -118.6)),
  ...pave("white", ...STOP, arrow(739.6, -125.6, 270), arrow(737.5, -116.3, 235), arrow(735.5, -101.9, 270), arrow(715.8, -121.7, 90)),
];

/** Concrete curb with a sloping top: its height follows the ground from point to point, so long runs get one every 2 m. */
const curb = (points: readonly Pt[], h = 0.14, kind: GardenWall["kind"] = "pebble"): GardenWall => ({ side: 1, width: 0.18, kind, points: points.flatMap(([u, w], i): [number, number, number][] => {
  const [v, z] = points[i + 1] ?? [u, w], n = Math.max(1, Math.round(Math.hypot(v - u, z - w) / 2));
  return Array.from({ length: n }, (_, k) => [u + ((v - u) * k) / n, w + ((z - w) * k) / n, h]);
}) });
const curbs = [curb(ISLAND_FRONT.slice(1)), curb(ISLAND_BACK), curb(STREET_BED.slice(1, 6)), curb(CORNER_BED.slice(1, 5)), curb(SIDE_BED.slice(0, 6)), curb([[712, -130], [712, -103]], 0.45, "sill")];
const site: Slab[] = [
  ...stalls.slice(0, -1).map((w): Slab => ({ u: [745.5, 745.7], w: [w + 0.5, w + 2.3], h: 0.14, onGround: true, tone: "rowConcrete" })),
  box([732, 733.5], [-116.6, -115], 0.3, FLOOR - 0.3, "rowConcrete"), // landing at the head of the ramp
  // Pole sign: cabinet with a red cap, and the letter board below it.
  box([POLE.u - 0.55, POLE.u + 0.55], [POLE.w - 1.18, POLE.w + 1.18], 7, 2.55, "iron"), box([POLE.u - 0.68, POLE.u + 0.68], [POLE.w - 1.3, POLE.w + 1.3], 9.55, 0.16, RED),
  box([POLE.u - 0.25, POLE.u + 0.25], [POLE.w - 1.25, POLE.w + 1.25], 3.3, 1.55, "iron"),
  box([724.5, 729.9], [-121.74, -121.45], 4.6, 1.85, "iron"), box([724.4, 730], [-121.85, -121.45], 6.45, 0.1, RED), // front sign board
  // Yellow burger beside the name, on the front and on both faces of the pole sign.
  box([729.2, 729.75], [-121.86, -121.7], 5.45, 0.42, "recYellow"), box([729.3, 729.65], [-121.86, -121.7], 5.87, 0.22, "recYellow"),
  box([POLE.u - 0.64, POLE.u + 0.64], [POLE.w - 0.3, POLE.w + 0.3], 9.14, 0.24, "recYellow"),
  box([725.5, 727.1], [-92.5, -92.26], 1.65, 1.1, "iron"), box([726.2, 726.4], [-92.46, -92.3], 0.6, 1.1, "iron"),
  box([730.6, 731.5], [-95.3, -94.9], 1.4, 1.3, "medSilver"), box([723.1, 723.7], [-95.3, -94.8], 1.2, 0.7, "medSilver"), // service boxes on the back wall
];
const posts = Array.from({ length: 18 }, (_, i): Tube => { const w = -124.8 + i * 1.84, u = 717.8 - 1.1 * Math.min(1, i / 9), y = -0.5 + 0.045 * i; return stub(u, w, y, 0.95 + 0.012 * i, 0.045, "white"); });

export const COOK_OUT: Massing = {
  grid: 59.1,
  baseH: 0,
  volumes: [{ u: [720.5, 733.6], w: [-121.5, -95.3], outline: COOK_OUT_OUTLINE, eave: ROOF, roof: "flat", roofColor: "membrane", floors: 1, bands: [], facade: BRICK }],
  slabs: [...parapet, ...walls, ...leaf(-113.05, 721.45), ...leaf(-115, 732.8), ...panes, ...roof, ...site],
  gardenWalls: curbs,
  featureWindows,
  doors: [
    { name: "Steps door", u: 721.45, w: -113.05, axis: "w", flip: true, y: FLOOR, width: 1, height: 2.15, glazed: true, visual: false },
    { name: "Ramp door", u: 732.8, w: -115, axis: "w", flip: true, y: FLOOR, width: 1, height: 2.15, glazed: true, visual: false },
  ],
  stairs: [{ u: 721.45, w: -113.05, axis: "w", flip: true, width: 1.9, minW: 1.9, y0: 0.25, rise: FLOOR - 0.25, risers: 4, tread: 0.32, landing: 1.3, tone: "rowConcrete", bare: true, rails: true }],
  ramps: [{ u: [732, 733.5], w: [-121.6, -116.6], axis: "w", y: [0.45, FLOOR], tone: "rowConcrete" }, ...awnings.map((a) => a.ramp)],
  fences: [{ points: [[733.42, -121.4], [733.42, -116.6]], y: [0.45, FLOOR], height: 1, pitch: 0.16, tone: "iron" }],
  beams: awnings.flatMap((a) => a.ribs),
  tubes: [
    stub(POLE.u, POLE.w, -0.3, 7.4, 0.26, RED), ...posts,
    stub(732.5, -122.1, 0.3, 1.1, 0.33, "iron"), // bin by the ramp
    stub(733.75, -105.5, 0.8, 1.1, 0.09, "recYellow"),
    // Dark grease ducts and pipes over the kitchen, read off the aerial as one untidy cluster.
    ...([[[728.2, -102.4], [728.2, -97.2], 0.16], [[729.7, -101], [729.7, -96.9], 0.13], [[728.2, -99.8], [730.2, -99.8], 0.12], [[728.9, -98.3], [730.3, -98.3], 0.08], [[727.9, -97.4], [729.7, -97.4], 0.08], [[727.2, -104.5], [728.2, -102.4], 0.06]] as const).map(([a, b, radius]): Tube => ({ from: [...a, ROOF + 0.24], to: [...b, ROOF + 0.24], radius, tone: "iron" })),
    stub(723.4, -105.9, ROOF, 1.2, 0.3, "medSilver", "iron"), stub(724.7, -100, ROOF, 0.7, 0.35, "medSilver"),
    ...([[727.65, -111.35], [726.6, -105.5], [726.6, -104.85]] as const).map(([u, w], i) => stub(u, w, ROOF + (i ? 1.3 : 1.1), 0.05, 0.3, "iron")),
  ],
  signs,
  pavements,
};

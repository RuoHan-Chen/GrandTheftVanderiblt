// What stands on the sidewalks of Lower Broadway and around it: lanterns, bollards, trees, carts, the food truck lots, the shuttle stops and
// the river wall. Pure positions; shapes are drawn by src/world/broadwayStreet.ts. Sources: docs/broadway.md.
import { FIFTH_BACK_BENCHES, FIFTH_BACK_TREES } from "./fifthBack";
import type { Sign } from "./kit";
import { BROADWAY, CROSS, curbsAt, street, toStreet } from "./frame";
import { LOTS, lotPoint } from "./lots";

export interface Post { x: number; z: number; yaw: number }
export interface StreetSpot { u: number; w: number; /** Degrees from facing down Broadway toward the river, clockwise. */ turn: number }
const RAD = Math.PI / 180;
export const place = (s: StreetSpot): Post => { const [x, z] = street(s.u, s.w); return { x, z, yaw: (BROADWAY.grid + s.turn) * RAD }; };

/** Doors onto Broadway in street coordinates, so nothing is planted in front of one. */
/** Mouths of the alleys and lots, kept open like doors. */
export const DRIVES = [{ u: 62.4, side: "N", w: 3.6 }, { u: 164.5, side: "N", w: 3.6 }, { u: 68.8, side: "S", w: 3.6 }, { u: 185.2, side: "S", w: 3.6 }] as const;
const DOORS = [...LOTS.flatMap((l) => l.doors.map((d) => ({ u: lotPoint(l, d.x)[0], side: l.side, w: d.w }))), ...DRIVES];
export const clearOfDoor = (u: number, side: "N" | "S", gap: number): boolean => DOORS.every((d) => d.side !== side || Math.abs(d.u - u) > d.w / 2 + gap);
/** Meters to the nearest cross street's curb: negative on the crossing. */
const toCorner = (u: number): number => Math.min(...CROSS.map((c) => Math.abs(u - c.u) - c.half));
const range = (a: number, b: number, step: number): number[] => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
const SIDES = [["N", -1], ["S", 1]] as const;
/** Distance of the curb from the middle of the street, on one side. */
export const curb = (u: number, side: "N" | "S"): number => Math.abs(curbsAt(u)[side === "N" ? 0 : 1]);

/** Double black lanterns with a banner, both sides from 7th to 1st. */
export const LANTERNS: readonly (StreetSpot & { side: "N" | "S" })[] = SIDES.flatMap(([side, s]) => range(-372, 282, 21.5).flatMap((u0) => {
  for (const du of [0, 2, -2, 4, -4]) { const u = u0 + (side === "N" ? 0 : 9) + du; if (toCorner(u) > 4.5 && clearOfDoor(u, side, 0.9)) return [{ u, w: s * (curb(u, side) + 0.75), turn: s > 0 ? -90 : 90, side }]; }
  return [];
}));
export const broadwayLamps = (): { x: number; z: number }[] => LANTERNS.map((l) => { const [x, z] = street(l.u, l.w); return { x, z }; });

/** Steel bollards along both curbs from 5th to 2nd, then the row the city raises across the roadway on closed nights, here lowered flush with the asphalt so cars can pass. */
export const BOLLARDS: readonly StreetSpot[] = [
  ...SIDES.flatMap(([side, s]) => range(-117, 192, 2.1).filter((u) => toCorner(u) > 1.6 && DRIVES.every((d) => d.side !== side || Math.abs(d.u - u) > d.w / 2 + 0.2) && LANTERNS.every((l) => l.side !== side || Math.abs(l.u - u) > 0.6)).map((u) => ({ u, w: s * (curb(u, side) + 0.42), turn: 0 }))),
];
export const CLOSURE: readonly StreetSpot[] = range(0, 8, 1).map((i) => ({ u: -115.6, w: -9 + i * 2.55, turn: 0 }));

/** Street trees: the arena side, Fifth + Broadway and the last block before the river. Broadway between 5th and 2nd has none. */
const TREES: readonly (readonly [number, number, number])[] = [
  [-363, -10.95, 6], [-349, -10.95, 6.4], [-335, -10.95, 6], [-302, -10.95, 5.6], [-255, 16.4, 6.2], [-242, 16.4, 6], [-229, 16.4, 6.4], [-218.5, 16.4, 6], [-203, 16.4, 6.2], [-190, 16.4, 6], [-226.5, -21, 6.6], [-226.5, -33, 6.4], [-226.5, -46, 6.6],
  [303, -24, 7], [304, -52, 7.4], [302, 26, 7], [303, 52, 7.2], ...FIFTH_BACK_TREES, [322, 82, 7], [322, 92, 7.4], [319, 128, 7.2],
];
export const broadwayTrees = (): { x: number; z: number; height: number; crownRadius: number; genus: string }[] => TREES.map(([u, w, height]) => { const [x, z] = street(u, w); return { x, z, height, crownRadius: height * 0.3, genus: "Quercus" }; });

export type PieceKind = "hotdogCart" | "foodTruck" | "canopy" | "pedalTavern" | "partyWagon" | "trash" | "newsBoxes" | "busker" | "bench" | "planter" | "shelter" | "picnic" | "barrels" | "bikeRack" | "guitarStatue" | "mailbox";
export interface Piece extends StreetSpot { kind: PieceKind; tone?: string; sign?: Sign; }
const board = (lines: readonly string[], bg: string, ink: string, w = 2.4, h = 0.7, tube?: string): Sign => ({ x: 0, y: 0, w, h, lines, bg, ink, ...(tube ? { tube, neon: 1 } : { neon: 0.5 }) });
const near = (u: number, side: "N" | "S", in_ = 0.95): number => (side === "N" ? -1 : 1) * (curb(u, side) + in_);

/** Half the length a piece takes along the curb. */
const HALF: Partial<Record<PieceKind, number>> = { hotdogCart: 1, busker: 0.95, trash: 0.35, newsBoxes: 0.85, mailbox: 0.3, bench: 0.95, bikeRack: 1.3 };
/** Moves a piece on the sidewalk along the curb until it is clear of doors, corners and lanterns. */
function settled(p: Piece): Piece {
  const half = HALF[p.kind], side = p.w < 0 ? "N" : "S";
  if (half === undefined || Math.abs(p.w) > 16 || p.u > 280) return p;
  const free = (u: number): boolean => toCorner(u) > half + 1.2 && clearOfDoor(u, side, half + 0.45) && LANTERNS.every((l) => l.side !== side || Math.abs(l.u - u) > half + 0.5);
  for (let d = 0; d < 9; d += 0.5) for (const u of [p.u + d, p.u - d]) if (free(u)) return { ...p, u, w: (side === "N" ? -1 : 1) * (Math.abs(p.w) - curb(p.u, side) + curb(u, side)) };
  return p;
}

export const PIECES: readonly Piece[] = ([
  // On the sidewalks
  { kind: "hotdogCart", u: -112, w: near(-112, "N", 1.0), turn: -90, tone: "awningRed", sign: board(["HOT DOGS", "ask about the onions"], "#b3201b", "#fff3d6", 1.7, 0.5) },
  { kind: "hotdogCart", u: 13, w: near(13, "S", 0.95), turn: 90, tone: "yellow", sign: board(["HOT DOGS", "legally food"], "#f3b71b", "#4a1610", 1.7, 0.5) },
  { kind: "busker", u: -57, w: near(-57, "N", 1.2), turn: -90, sign: board(["REQUESTS $20", "that one song $100"], "#efe4c8", "#2b2018", 0.9, 0.6) },
  { kind: "busker", u: 62, w: near(62, "N", 1.2), turn: -90, sign: board(["WE KNOW", "that one, yes"], "#efe4c8", "#2b2018", 0.9, 0.6) },
  { kind: "busker", u: 209 + 8, w: near(217, "S", 1.0), turn: 90, sign: board(["TIPS", "for the drummer's therapy"], "#efe4c8", "#2b2018", 0.9, 0.6) },
  ...([[-104, "S"], [-73, "N"], [-30, "S"], [-14, "N"], [31, "N"], [48, "S"], [96, "N"], [112, "S"], [152, "S"], [186, "N"], [226, "S"], [262, "N"], [-190, "N"], [-240, "S"], [-310, "N"]] as const).map(([u, side]): Piece => ({ kind: "trash", u, w: near(u, side, 1.0), turn: side === "N" ? 90 : -90 })),
  ...([[-128 + 10.5, "S"], [-11, "S"], [129 + 4, "N"]] as const).map(([u, side]): Piece => ({ kind: "newsBoxes", u, w: near(u, side, 1.0), turn: side === "N" ? 90 : -90 })),
  { kind: "mailbox", u: 40, w: near(40, "S", 0.95), turn: -90 },
  ...([[-206, "S"], [-249, "S"], [-340, "N"], [-200, "N"]] as const).map(([u, side]): Piece => ({ kind: "bench", u, w: near(u, side, 1.0), turn: side === "N" ? -90 : 90 })),
  ...FIFTH_BACK_BENCHES.map(([u, w, turn]): Piece => ({ kind: "bench", u, w, turn })),
  { kind: "bikeRack", u: -262, w: near(-262, "S", 1.1), turn: 90 },
  // The arena corner and the paseo by Fifth + Broadway
  { kind: "planter", u: -152, w: 23, turn: 0 }, { kind: "planter", u: -141, w: 29, turn: 20 }, { kind: "planter", u: -146, w: 18.6, turn: -8 }, { kind: "guitarStatue", u: -148, w: 36, turn: -120 },
  { kind: "bench", u: -219, w: -33, turn: -90 }, { kind: "bench", u: -219, w: -40, turn: -90 },
  // 315 Broadway: the gap with the food trucks
  { kind: "foodTruck", u: 65.2, w: 22.5, turn: -90, tone: "yellow", sign: board(["CORN DOGS", "bigger than advised"], "#f6c21c", "#a11a16", 4.4, 0.9, "#ff5a36") },
  { kind: "foodTruck", u: 71.6, w: 22.5, turn: -90, tone: "blue", sign: board(["THE CITY'S GYRO", "napkins cost extra"], "#1d4f9c", "#ffffff", 4.4, 0.9, "#7cc4ff") },
  { kind: "picnic", u: 65.4, w: 28.6, turn: 0 }, { kind: "picnic", u: 71.4, w: 31.5, turn: 0 }, { kind: "partyWagon", u: 68.4, w: 45, turn: 90, tone: "rose", sign: board(["WOO!", "a rolling apology"], "#d93a86", "#fff4c7", 4.8, 0.8, "#ff7fc0") },
  // 2nd Avenue lot: stalls under a green barrel canopy
  { kind: "canopy", u: 186.4, w: 24, turn: 90, tone: "green", sign: board(["BROADWAY FOOD YARD"], "#1f4a2c", "#fdf2cf", 6.4, 0.8, "#8fe08a") },
  { kind: "foodTruck", u: 181, w: 34.5, turn: -90, tone: "awningRed", sign: board(["HOT CHICKEN", "mild is a rumor"], "#a5201a", "#ffe9b8", 4.4, 0.9, "#ff5a3c") },
  { kind: "foodTruck", u: 187.4, w: 34.5, turn: -90, tone: "mint", sign: board(["TACOS & REGRET"], "#1f7a5c", "#fff6d8", 4.4, 0.9, "#7ff0c4") },
  { kind: "foodTruck", u: 193.6, w: 34.5, turn: -90, tone: "white", sign: board(["LEMONADE", "nine dollars"], "#fff8dc", "#c33a1c", 4.4, 0.9) },
  { kind: "picnic", u: 182.5, w: 23.5, turn: 90 }, { kind: "picnic", u: 190.4, w: 23.5, turn: 90 }, { kind: "pedalTavern", u: 187, w: 45, turn: 90, tone: "awningRed", sign: board(["PEDAL TAVERN", "legs sold separately"], "#7a1714", "#ffe9b8", 4.2, 0.55, "#ffcf5a") },
  { kind: "barrels", u: 180, w: 18.4, turn: 0 }, { kind: "barrels", u: 194.4, w: 18.4, turn: 0 },
  { kind: "barrels", u: 232, w: -33, turn: 0 }, { kind: "picnic", u: 238, w: -34, turn: 0 }, { kind: "picnic", u: 262, w: -34, turn: 0 },
  // Riverfront Park
  { kind: "bench", u: 314, w: -8, turn: 0 }, { kind: "bench", u: 314, w: 8, turn: 0 }, { kind: "bench", u: 319, w: 15, turn: 0 }, { kind: "trash", u: 312, w: 1, turn: 0 },
] as readonly Piece[]).map(settled);

/** Shuttle between campus and Broadway: where the shelters stand, where you step off, and where the bus waits. x and z are world meters. */
export interface Stop<Id extends string = "campus" | "broadway"> { id: Id; name: string; at: Post; arrive: Post; bus?: Post; prompt: string; to: Id }
const stopAt = place({ u: -162.6, w: -15.4, turn: 90 }), off = place({ u: -158, w: -13, turn: 0 }), busAt = place({ u: -162.6, w: -8.6, turn: 180 });
export const STOPS: readonly Stop[] = [
  // Kirkland Circle, where no traffic runs
  { id: "campus", name: "Broadway shuttle", at: { x: 18.9, z: 51.9, yaw: -0.48 }, arrive: { x: 12.9, z: 50.6, yaw: 1.1 }, bus: { x: 17, z: 56.1, yaw: 1.09 }, prompt: "Ride the shuttle to Broadway", to: "broadway" },
  { id: "broadway", name: "Shuttle to campus", at: stopAt, arrive: off, bus: busAt, prompt: "Ride the shuttle back to campus", to: "campus" },
];

/** The John Seigenthaler Pedestrian Bridge, south of the strip: deck heights every so far along it (lidar), its two edges, and where the trusses and
 * piers stand. You can walk out over the water to the barrier; past it the bridge is scenery, bending toward the stadium. */
export const BRIDGE = {
  w: [128, 138.8], deck: [[131, -38.05], [140, -37], [150, -35.7], [160, -34.5], [170, -33.3], [180, -32], [190, -30.8], [200, -30.1], [220, -29.1], [240, -28.1], [260, -27.1], [280, -26.1], [300, -25.3], [320, -24.7], [340, -24.1], [345, -24]],
  solid: 190, trussFrom: 214, trussTo: 344, panel: 8.125, trussHeight: 6.6, piers: [193.5, 215, 247, 278, 299, 331], barrier: 342, beyond: [[345, 133.4, -24], [480, 98, -24], [560, 77, -29]],
} as const;
/** Deck height at u, or null off its ends. */
export function bridgeDeck(u: number): number | null {
  const d = BRIDGE.deck, i = d.findIndex(([q]) => q >= u);
  if (i < 0 || u < d[0]![0]) return null;
  if (i === 0) return d[0]![1];
  const [u0, y0] = d[i - 1]!, [u1, y1] = d[i]!;
  return y0 + ((y1 - y0) * (u - u0)) / (u1 - u0);
}

/** On the solid ramp of the bridge, where nothing else may be planted. */
export const onRamp = (x: number, z: number): boolean => { const [u, w] = toStreet(x, z); return u > BRIDGE.deck[0]![0] - 3 && u < BRIDGE.solid + 6 && w > BRIDGE.w[0] - 0.6 && w < BRIDGE.w[1] + 0.6; };

/** The top of the river bank as [u, w]: a railing runs along it. */
export const RIVER_WALL: readonly (readonly [number, number])[] = [[305, -92], [306, -80], [307, -40], [312, -26], [325.5, -18], [326, 0], [334, 38], [335.5, 60], [338, 88], [347, 118], [350, 128]];
/** The east bank, seen across the water: a green slope with trees, and the stadium behind it. Not reachable. */
export const FAR_BANK = { u: [462, 640], w: [-330, 330], y: [-47.9, -40.5], water: -47.25, shore: 302, cell: 6, trees: 110, stadium: { u: 600, w: 60, rx: 62, rz: 100, h: 34 } } as const;

/** A banner on every other lantern, one design. */
export const BANNER: Sign = { x: 0, y: 2.35, w: 0.62, h: 1.35, lines: ["MUSIC", "CITY"], blade: 0.1, stacked: true, bg: "#1d3f74", ink: "#fdf3d6" };
/** Where a piece carries its sign: height, and how far out from its middle. */
export const SIGN_AT: Partial<Record<PieceKind, readonly [number, number]>> = { hotdogCart: [0.42, 0.46], foodTruck: [2.62, 1.2], canopy: [3.5, 3.05], pedalTavern: [2.55, 1.3], partyWagon: [0.55, 1.28], busker: [0.42, 0.78] };

/** Cars in the Hard Rock's little lot and the gap at 315. None at the kerbs, where traffic drives. turn as for pieces. */
export const PARKED: readonly (StreetSpot & { kind: "sedan" | "suv" | "pickup" | "van"; paint: number })[] = [
  ...[230.5, 233.6, 239.9, 243, 249.3, 252.4, 255.6, 262, 265.1, 271.4].map((u, i) => ({ u, w: -22.6, turn: 90, kind: (["sedan", "suv", "pickup", "sedan", "suv"] as const)[i % 5]!, paint: i })),
  ...[40, 46.4, 53].map((w, i) => ({ u: 73, w, turn: 0, kind: (["suv", "sedan", "pickup"] as const)[i]!, paint: i + 5 })),
];

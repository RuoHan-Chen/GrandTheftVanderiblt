// The two places Broadway crosses on a bridge: over the interstate, and over the Gulch (11th Avenue, the greenway and the railroad).
// Plan off OpenStreetMap, deck heights off the 2022 lidar, ground below off the USGS bare earth, all in local meters.

/** The decks as x, z and height. tools/python/road_terrain.py reads this list and fills the ground up to it, so the streets at both ends
 * keep their grade; openUnder then digs out what is really open below. */
export const DECK_POINTS: readonly (readonly (readonly [number, number, number])[])[] = [
  [[1176, 829, -21.5], [1193, 838, -22.4], [1210, 847, -23.6], [1228, 857, -24.6], [1246, 866, -25.5]],
  [[1628, 1069, -20.5], [1575, 1041, -20.2], [1539, 1022, -20.1], [1504, 1004, -20.4], [1486, 994, -20.9], [1469, 985, -21.6]],
];

type Along = readonly (readonly [s: number, y: number])[];
export interface RoadBridge {
  name: "interstate" | "gulch";
  way: string; // the stretch of Broadway on it
  a: readonly [number, number]; b: readonly [number, number]; // its ends; s runs from a to b, and w is meters right of that line
  deck: Along;
  open: readonly [number, number]; // s of the two abutment faces
  floor: Along; // the ground below
  piers: readonly number[]; // s of each row of columns
}

const plan = [
  { name: "interstate", way: "road/way/27877543", a: [1183.84, 833.44], b: [1242.16, 863.35], open: [9, 61],
    floor: [[9, -30.6], [14, -31], [28, -30.9], [40, -30.8], [54, -31.2], [61, -31.4]], piers: [33.1] },
  { name: "gulch", way: "road/way/223687992", a: [1618.79, 1064.09], b: [1481.64, 990.64], open: [14, 151.5],
    floor: [[14, -27.3], [50, -27.3], [58, -27.95], [110, -28], [125, -28.4], [151.5, -28.6]], piers: [36, 58, 84.8, 107, 131] },
] as const;

/** Half the bridge's width, to the outside of the parapet, and the half width of its asphalt. */
export const BRIDGE_HALF = 14.2, BRIDGE_CURB = 10.9;
/** Height of the sidewalk over the asphalt. It ramps down to the street at both ends. */
export const deckCurb = (b: Line, s: number): number => 0.15 * Math.max(0, Math.min(1, s / 2, (bridgeLength(b) - s) / 2));
/** The bank the ground bake builds reaches 16 m to each side. */
const DUG_HALF = 17.9;

type Line = Pick<RoadBridge, "a" | "b">;
export const bridgeLength = ({ a, b }: Line): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** Meters along the bridge from its first end, and to the right of its middle. */
export function toBridge(q: Line, x: number, z: number): [s: number, w: number] {
  const { a, b } = q, l = bridgeLength(q), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
  return [(x - a[0]) * dx + (z - a[1]) * dz, (x - a[0]) * dz - (z - a[1]) * dx];
}
export function fromBridge(q: Line, s: number, w: number): [x: number, z: number] {
  const { a, b } = q, l = bridgeLength(q), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
  return [a[0] + dx * s + dz * w, a[1] + dz * s - dx * w];
}

/** Straight between the points, flat past the ends. */
export function along(points: Along, s: number): number {
  const i = points.findIndex((p) => p[0] >= s);
  if (i <= 0) return points[i < 0 ? points.length - 1 : 0]![1];
  const [s0, y0] = points[i - 1]!, [s1, y1] = points[i]!;
  return y0 + ((y1 - y0) * (s - s0)) / (s1 - s0);
}

export const ROAD_BRIDGES: readonly RoadBridge[] = plan.map((p, i) => ({ ...p, deck: DECK_POINTS[i]!.map(([x, z, y]) => [toBridge(p, x, z)[0], y] as const) }));

/** Pieces of footway cut out where they run along a deck (tools/build/road.ts) end in this. The bridge draws its own sidewalks. */
export const DECK_PIECE = "#deck";
export const isDeckWay = (id: string): boolean => id.endsWith(DECK_PIECE) || ROAD_BRIDGES.some((b) => b.way === id);

/** The bridge whose deck covers (x, z), grown by margin meters, or null. */
export const bridgeOver = (x: number, z: number, margin = 0): RoadBridge | null => ROAD_BRIDGES.find((b) => {
  const [s, w] = toBridge(b, x, z);
  return s > -margin && s < bridgeLength(b) + margin && Math.abs(w) < BRIDGE_HALF + margin;
}) ?? null;

type HeightAt = (x: number, z: number) => number;
const DECK_EASE = 8;
const DECK_SEAT = 2; // the street is measured this far before the bridge: under the deck itself the ground is lowered out of its way
const APRON = 5; // meters of street before each bridge
const DIG_IN = 3; // the dug ground starts this far inside the abutments, which hide its edge
/** Height of a deck's asphalt at (s, w). Its ends meet the street on both sides of the road, whatever the ground grading made of it. */
export function deckLevel(b: RoadBridge, groundAt: HeightAt): (s: number, w: number) => number {
  const l = bridgeLength(b), side = BRIDGE_CURB - 2;
  const miss = (s: number, w: number): number => groundAt(...fromBridge(b, s, w)) - along(b.deck, s);
  const [a0, a1, b0, b1] = [miss(-DECK_SEAT, -side), miss(-DECK_SEAT, side), miss(l + DECK_SEAT, -side), miss(l + DECK_SEAT, side)] as const;
  return (s, w) => {
    const t = (w / side + 1) / 2;
    return along(b.deck, s) + (a0 + (a1 - a0) * t) * Math.max(0, Math.min(1, 1 - s / DECK_EASE)) + (b0 + (b1 - b0) * t) * Math.max(0, Math.min(1, 1 - (l - s) / DECK_EASE));
  };
}
/** Height of the deck's pavement or sidewalk at (x, z), or -Infinity off the bridges. */
export function roadDeck(groundAt: HeightAt): HeightAt {
  const levels = new Map<RoadBridge, ReturnType<typeof deckLevel>>();
  return (x, z) => {
    const b = bridgeOver(x, z);
    if (!b) return -Infinity;
    const [s, w] = toBridge(b, x, z);
    let level = levels.get(b);
    if (!level) levels.set(b, (level = deckLevel(b, groundAt)));
    return level(s, w) + (Math.abs(w) > BRIDGE_CURB ? deckCurb(b, s) : 0);
  };
}

/** How far under a deck something must be to count as below it rather than on it. */
export const LEVEL_GAP = 3;
/** The level something at height y is on: the deck when it is on or over it, else the ground. */
export const onLevel = (deck: HeightAt, ground: HeightAt) => (x: number, z: number, y = -Infinity): number => {
  const d = deck(x, z);
  return d > -Infinity && y > d - LEVEL_GAP ? d : ground(x, z);
};

/** Interstate ramps that pass under a flyover the game leaves out, where the ground is still filled to the flyover: [x, z, height] at both ends. */
export const RAMP_CUTS: readonly (readonly [readonly [number, number, number], readonly [number, number, number]])[] = [
  [[1106, 957, -27.1], [1157, 898, -31.1]],
  [[1173, 996, -31.3], [1138, 1039, -32]],
];
const RAMP_HALF = 5, RAMP_WALL = 4; // meters from the middle to the foot of the walls, and their rise over run

/** Digs the filled banks back out between the abutments, down to slack meters over the ground really there, and keeps the rest clear of the deck. */
export function openUnder(heights: { adjust(x0: number, z0: number, x1: number, z1: number, fn: (x: number, z: number, h: number) => number): void }, slack = 0): void {
  for (const b of ROAD_BRIDGES) {
    const [x0, x1] = [b.a[0], b.b[0]].sort((p, q) => p - q) as [number, number], [z0, z1] = [b.a[1], b.b[1]].sort((p, q) => p - q) as [number, number];
    heights.adjust(x0 - DUG_HALF, z0 - DUG_HALF, x1 + DUG_HALF, z1 + DUG_HALF, (x, z, h) => {
      const [s, w] = toBridge(b, x, z);
      const inside = Math.min(s, bridgeLength(b) - s);
      if (Math.abs(w) > DUG_HALF || inside < -APRON) return h;
      if (inside < 1) return Math.abs(w) > BRIDGE_HALF ? h : Math.max(h, along(b.deck, s) - 0.1); // the last of the street: grading the sidewalks down the banks pulls it low
      return Math.min(h, s > b.open[0] - DIG_IN && s < b.open[1] + DIG_IN ? along(b.floor, s) + slack : along(b.deck, s) - (inside < 3 ? 0.1 : 0.4)); // hardly at the ends, or the street would dip before the deck
    });
  }
  for (const [a, b] of RAMP_CUTS) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz, pad = RAMP_HALF + 4;
    heights.adjust(Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, (x, z, h) => {
      const t = ((x - a[0]) * dx + (z - a[1]) * dz) / len2, w = Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / Math.sqrt(len2);
      return t < 0 || t > 1 || w > pad ? h : Math.min(h, a[2] + (b[2] - a[2]) * t + slack + Math.max(0, w - RAMP_HALF) * RAMP_WALL);
    });
  }
}

type Pt = [number, number];
/** The runs of a line that are not under a deck, for people on foot: the crowd knows one height for each spot, and over a bridge that is the deck. */
export function openAir(points: readonly (readonly [number, number])[], step = 1): Pt[][] {
  const runs: Pt[][] = [[]];
  points.forEach((p, i) => {
    const q = points[i - 1] ?? p, n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / step));
    const near = bridgeOver(p[0], p[1], n * step) || bridgeOver(q[0], q[1], n * step) || ROAD_BRIDGES.some((b) => toBridge(b, ...q)[1] * toBridge(b, ...p)[1] < 0);
    for (let k = near ? 1 : n; k <= n; k++) {
      const at: Pt = [q[0] + ((p[0] - q[0]) * k) / n, q[1] + ((p[1] - q[1]) * k) / n];
      if (bridgeOver(at[0], at[1], 1)) runs.push([]); else runs[runs.length - 1]!.push(at);
    }
  });
  return runs.filter((r) => r.length > 1);
}

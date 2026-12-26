// What public/world/roads.json holds: written by tools/build/roads.ts, read by the game. Meters, headings as everywhere (0 north, clockwise).
export type Control = "signal" | "allWay" | "stop" | "none";

/** One way into a junction. yaw is the heading of a driver arriving on it. */
export interface Arm {
  yaw: number;
  line: number; // meters from the junction's middle back to the stop line
  half: number; // half the road's width
  lanes: number; // lanes arriving, turn lanes included
  left: number; // of those, lanes that only turn left
  oneway?: true; // nobody leaves by it
  stops?: true; // has a stop sign
  mph: number;
  name?: string;
}
export interface Junction {
  x: number; z: number;
  radius: number; // the longest line
  control: Control;
  axis: number; // heading of the main street, which gets the first green
  arms: Arm[];
  name: string;
  source: string; // who says so: city, osm, aerial, or rule (worked out from the road classes)
}
/** What a road in paths.json is like, by its id. */
export interface RoadInfo {
  name?: string;
  lanes: readonly [number, number]; // along the way's own direction, and against it (0 on a one-way road)
  center?: true; // a two-way left turn lane in the middle
  mph: number; posted?: true; // posted: the limit is mapped, so it may have a sign
  freeway?: true; // lanes between two shoulders, no curbs, and no stopping at the lights of the streets beside it
  cars?: number; // a day, both ways
}
/** A turn from one road to another at a point that is not allowed, or (only) the single one that is. */
export interface TurnRule { from: string; to: string; x: number; z: number; only?: true; kind: string }
/** crossings: painted crosswalks. unpainted: places to cross with no paint. buses: bus stops. */
export interface RoadsJson { ways: Record<string, RoadInfo>; junctions: Junction[]; turns: TurnRule[]; crossings: [number, number][]; unpainted: [number, number][]; buses: [number, number][] }

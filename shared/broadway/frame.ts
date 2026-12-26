// Lower Broadway, downtown Nashville: a second area at its true place, 2.3 km north-east of Kirkland Hall, on its own island of ground.
// Every position along the street is written as (u, w): u runs down Broadway toward the river from the middle of 4th Avenue, w is
// meters right of the street's middle line (south, toward the arena). Building faces stand at w = -16 and +15.7.
import { gridPoint, toGrid } from "../grid";

export const BROADWAY = { grid: 61.8, x: 2300.86, z: 1427.49 } as const;
type P = [number, number];
const [U0, W0] = toGrid(BROADWAY.grid, BROADWAY.x, BROADWAY.z);

/** World meters of a point given along the street. */
export const street = (u: number, w: number): P => gridPoint(BROADWAY.grid, u + U0, w + W0);
/** And back. */
export const toStreet = (x: number, z: number): P => { const [u, w] = toGrid(BROADWAY.grid, x, z); return [u - U0, w - W0]; };
/** Offsets from street coordinates to the absolute grid the building fits use. */
export const GRID_U = U0, GRID_W = W0;

/** A street the storefront kit can build along: u runs along it from (x, z) on the grid's heading, w to its right. curb: meters from the middle line. */
export interface StreetFrame { grid: number; x: number; z: number; curb: (u: number, side: "N" | "S") => number; paved?: false }
export const onFrame = (f: StreetFrame | undefined, u: number, w: number): P => { if (!f) return street(u, w); const [a, b] = toGrid(f.grid, f.x, f.z); return gridPoint(f.grid, u + a, w + b); };
/** What to add to street coordinates to get the absolute grid the building fits use. */
export const frameOffset = (f: StreetFrame | undefined): P => (f ? toGrid(f.grid, f.x, f.z) : [U0, W0]);
export const frameGrid = (f: StreetFrame | undefined): number => f?.grid ?? BROADWAY.grid;

/** The area that is mapped and built. */
export const EXTENT = { u: [-470, 372], w: [-178, 178] } as const;
export const onBroadway = (x: number, z: number): boolean => { const [u, w] = toStreet(x, z); return u > EXTENT.u[0] - 40 && u < EXTENT.u[1] + 60 && w > EXTENT.w[0] - 40 && w < EXTENT.w[1] + 40; };
/** Whether a point is on the downtown ground, past where the road from campus ends (its chunks start at x 1792). */
export const downtown = (x: number): boolean => x >= 1792;

/** Front lawns up by 7th and 8th, and the one in Riverfront Park, as [from u, to u, from w, to w]. Everything else downtown is paved. */
export const LAWNS = [[-470, -391.5, -29, -15.6], [-470, -391.5, 15.8, 25], [-377, -331, 16.2, 21], [300, 325, 74, 148]] as const;
export const onLawn = (x: number, z: number): boolean => { const [u, w] = toStreet(x, z); return LAWNS.some((l) => u > l[0] && u < l[1] && w > l[2] && w < l[3]); };
/** Curbs, read from the 1 m elevation scan: [from u, to u, north curb, south curb]. */
export const CURBS: readonly (readonly [number, number, number, number])[] = [
  [-470, -262, -10.6, 11.6], [-262, -133, -9.6, 11.8], [-133, -8, -10.9, 12.1], [-8, 118, -9.7, 12.1], [118, 196, -9.6, 12.2], [196, 300, -9, 10],
];
export const curbsAt = (u: number): readonly [number, number] => { const c = CURBS.find((q) => u < q[1]) ?? CURBS.at(-1)!; return [c[2], c[3]]; };
/** Cross streets: middle and half width of the roadway at Broadway. */
export const CROSS = [
  { name: "7th Avenue", u: -383, half: 5 }, { name: "6th Avenue", u: -277, half: 6 }, { name: "Rep. John Lewis Way", u: -126.7, half: 5.4 }, { name: "4th Avenue", u: 0, half: 5 },
  { name: "3rd Avenue", u: 124, half: 5 }, { name: "2nd Avenue", u: 204.5, half: 6.5 }, { name: "1st Avenue", u: 288, half: 6 },
] as const;

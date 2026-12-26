// The two roads from campus to Lower Broadway: Broadway itself, up to the start of the built strip, and West End Avenue until it joins
// Broadway at 16th. Read off OpenStreetMap, local meters. tools/python/road_terrain.py reads the constants below out of this file.
export const ROAD_LINE: readonly (readonly [number, number])[] = [[500, 240], [572, 318], [614, 367], [690, 452], [746, 514], [797, 571], [897, 679], [1102, 790], [1184, 833], [1339, 916], [1442, 971], [1687, 1100], [1747, 1131], [1860, 1191], [1890, 1207]];
export const WEST_END_LINE: readonly (readonly [number, number])[] = [[337, 369], [400, 407], [444, 435], [486, 460], [519, 480], [579, 517], [612, 536], [648, 558], [690, 583], [747, 619], [797, 642], [840, 658], [892, 676]];
/** Ground is baked, and buildings stand, this far each side of both lines, meters. */
export const ROAD_MARGIN = 60;
/** One more square of ground north of West End Avenue: without it Hayes Street would be cut off and start again 50 m on. */
export const ROAD_CHUNKS = [[2, 4]] as const;

/** Distance from a point to the nearer of the two roads, meters. */
export function fromRoad(x: number, z: number): number {
  let best = Infinity;
  for (const line of [ROAD_LINE, WEST_END_LINE]) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return best;
}

// Only retired OSM objects, never names or coordinates: new buildings can reuse a site.
// Sources and scope: docs/fit-reports/campus-sites.md.
export const DEMOLISHED: ReadonlyMap<string, string> = new Map([
  ["way/544597260", "Community Partnership House"],
  // Not demolished: a second OSM record wrapping way/544597160, which drew the club twice in the same place.
  ["relation/7782343", "University Club of Nashville (duplicate record)"],
  // The unnamed block on the Peabody lawn between the Kennedy Center and Home Economics: open lawn, a disc golf course (user request).
  ["way/1073870766", "Unnamed block on the Peabody lawn"],
  // The old hospital block where the lobby and drop-off of the Jim Ayers Tower are now (satellite view, VUMC 2025 and 2026).
  ["way/370608817", "Hospital block on the Jim Ayers Tower site"],
  // Not a building: the blue awning at the south end of the VA hospital, drawn as an open roof by shared/fitVaMedicalCenter.ts.
  ["way/724187556", "VA hospital awning"],
  // Centennial Park, docs/centennial-park.md: gone from Google Earth's October 2025 flight and the 2026 plans.
  ["way/490448785", "Centennial Event Shelter"],
  ["way/628221725", "Gunboat Tennessee Monument (a concrete ship prow, drawn by src/world/centennialMonuments.ts)"],
]);

/** A whole outline from the Vanderbilt GIS survey in place of the mapped one. */
const surveyed = (add: [number, number][]) => ({ grid: 6.8, drop: [0, Infinity] as const, add });

// Wings taken down from a building that otherwise stands: OSM corner numbers to drop, and the corners (building grid, degrees) put in their place, and outlines the map has wrong.
interface Trim { grid: number; drop: readonly [number, number]; add: readonly (readonly [number, number])[] }
export const TRIMMED: ReadonlyMap<string, Trim> = new Map<string, Trim>([
  // Stevenson Center 6, the south tower of the complex, 2026. The low connectors east of it stay. docs/fit-reports/stevenson.md.
  ["way/544597163", { grid: 5.5, drop: [6, 10], add: [[-427.6, 108.1], [-396.1, 108.1], [-396.1, 101.1], [-395.1, 101.1], [-395.1, 93.7]] }],
  // Chaffin Place, mapped up to 4 m off and each block at its own angle. docs/fit-reports/highland-quad.md.
  ["way/544413654", surveyed([[-812.38, -202.94], [-800.12, -202.94], [-800.12, -218.76], [-795.89, -218.76], [-795.89, -226.71], [-808.09, -226.71], [-808.09, -218.76], [-812.38, -218.76]])], // A
  ["way/544413652", surveyed([[-812.4, -175.25], [-800.14, -175.25], [-800.14, -191.1], [-795.91, -191.1], [-795.91, -199.05], [-808.1, -199.05], [-808.1, -191.1], [-812.4, -191.1]])], // B
  ["way/544413651", surveyed([[-809.95, -139.86], [-809.95, -155.12], [-806.83, -155.12], [-806.83, -170.82], [-814.27, -170.82], [-814.27, -173.33], [-818.51, -173.33], [-818.51, -157.93], [-821.55, -157.93], [-821.55, -137.35], [-817.42, -137.35], [-817.42, -139.86]])], // C
  ["way/544413653", surveyed([[-835.25, -181.67], [-822.98, -181.67], [-822.98, -197.45], [-818.76, -197.45], [-818.76, -205.47], [-831.04, -205.47], [-831.04, -197.45], [-835.25, -197.45]])], // D
  ["way/544413650", surveyed([[-839.2, -160.42], [-831.1, -160.42], [-831.1, -172.85], [-839.2, -172.85], [-839.2, -177], [-855.1, -177], [-855.1, -164.55], [-839.2, -164.55]])], // E
  ["way/544413649", surveyed([[-827.22, -134.86], [-827.22, -142.38], [-824.83, -142.38], [-824.83, -146.7], [-840.22, -146.7], [-840.22, -149.84], [-860.82, -149.84], [-860.82, -145.64], [-858.25, -145.64], [-858.25, -138.1], [-842.95, -138.1], [-842.95, -134.86]])], // F
]);

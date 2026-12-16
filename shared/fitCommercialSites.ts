import type { FeatureWindow, FittedDoor, Override, ParapetGable, Slab, Stair } from "./buildingSpecs";
import { exterior, site } from "./siteFit";

const garage = site(59.1, 351, -52);
const power = site(60.5, -208, 198);
const maintenance = site(7, -547, 608);
const village = site(7.1, -938, 358);
// Village at Vanderbilt frontage: the stepped brick parapet bays and tall arched
// glass panels repeat along the 21st Avenue face. Positions are in the site grid.
const VILLAGE_BAYS = [-34, 2, 20, 38];
const villageWest = (localU: number): [number, number] => village.point([localU, -16.04]);
const VILLAGE_GABLES: ParapetGable[] = VILLAGE_BAYS.map((localU) => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, width: 12.0, eave: 14.62, rise: 2.7, above: 0.5, apex: 1.0, kneeler: [3.0, 1.0], foot: 0.2, tone: "brick" };
});
const VILLAGE_ARCH_BAYS = [-34, -16, 2, 20, 38];
const VILLAGE_ARCH_WINDOWS: FeatureWindow[] = VILLAGE_ARCH_BAYS.map((localU) => {
  const [u, w] = villageWest(localU);
  const central = localU === 20;
  return { u, w, axis: "w", flip: true, y: localU === 20 ? 7.05 : localU === 2 ? 6.75 : 6.35, width: central ? 6.8 : 5.8, height: central ? 7.7 : 7.1, arch: central ? 1.45 : 1.25, depth: 0.22, trim: 0.18, columns: central ? 4 : 3, rows: 4, mullion: 0.03, trimTone: "white", glassTone: "towerGlass", muntinTone: "white", muntinWidth: 0.045 };
});
const VILLAGE_GABLE_VENTS: FeatureWindow[] = VILLAGE_BAYS.map((localU) => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, y: 15.15, width: 0.7, height: 0.48, depth: 0.12, trimTone: "white", glassTone: "glass" };
});
// Upper openings follow the close Street View rhythm: tall narrow lights beside each arch and a few broad
// horizontal ribbon windows between them, not an even grid of small punched windows.
const VILLAGE_UPPER_NARROW = VILLAGE_ARCH_BAYS.flatMap((arch) => [arch - 5.0, arch + 5.0]);
const VILLAGE_UPPER_WIDE: number[] = [];
const VILLAGE_UPPER_INFILL = [-25, -7, 11, 29, 47];
const villageRectWindow = (localU: number, y: number, width: number, height: number, columns = 2, rows = 2): FeatureWindow => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, y, width, height, columns, rows, depth: 0.12, trim: 0.08, trimTone: "white", glassTone: "towerGlass", muntinTone: "white", muntinWidth: 0.035 };
};
const VILLAGE_RECT_WINDOWS: FeatureWindow[] = [
  ...VILLAGE_UPPER_NARROW.map((localU): FeatureWindow[] => [
    villageRectWindow(localU, 6.85, 1.45, 2.05, 1, 2),
    villageRectWindow(localU, 10.15, 1.45, 2.05, 1, 2),
    villageRectWindow(localU, 12.9, 1.45, 1.35, 1, 1),
  ]).flat(),
  ...VILLAGE_UPPER_INFILL.map((localU): FeatureWindow[] => [
    villageRectWindow(localU, 6.85, 1.55, 2.05, 1, 2),
    villageRectWindow(localU, 10.15, 1.55, 2.05, 1, 2),
    villageRectWindow(localU, 12.9, 1.55, 1.35, 1, 1),
  ]).flat(),
  ...VILLAGE_UPPER_WIDE.flatMap((localU): FeatureWindow[] => [
    villageRectWindow(localU, 7.15, 5.4, 2.35, 3, 1),
    villageRectWindow(localU, 10.25, 4.8, 2.25, 3, 1),
    villageRectWindow(localU, 12.9, 4.6, 1.35, 3, 1),
  ]),
];

// Storefront counts come from the January 2025 west-frontage evidence brief. Negative localU
// south of the passage is the raised terrace: a recessed seating bay, then tenant bays 1510,
// 1512, 1514, and 1516. Positive localU is at grade with three smaller glazed assemblies.
const villageStorefrontWindow = (localU: number, y: number, width: number, columns: number): FeatureWindow => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, y, width, height: 2.25, depth: 0.16, trim: 0.07, columns, rows: 2, mullion: 0.03, trimTone: "iron", glassTone: "towerGlass", muntinTone: "iron", muntinWidth: 0.028 };
};
// Fixed panes are split around the single-leaf doors so the renderer does not discard the glazed
// assemblies as overlapping openings. Counting each door leaf as one vertical bay gives Dunkin ten
// bays, 1512 five, 1514 three, 1516 three, and the three north assemblies three, two, and four.
const VILLAGE_STOREFRONT_WINDOWS: FeatureWindow[] = [
  villageStorefrontWindow(5, 2.08, 5.2, 3),
  villageStorefrontWindow(-5.05, 2.08, 5.9, 7),
  villageStorefrontWindow(0.85, 2.08, 2.3, 2),
  villageStorefrontWindow(-14.3, 2.08, 2.4, 2),
  villageStorefrontWindow(-9.9, 2.08, 2.8, 2),
  villageStorefrontWindow(-20.88, 2.08, 2.25, 1),
  villageStorefrontWindow(-17.23, 2.08, 1.95, 1),
  villageStorefrontWindow(-27.2, 2.08, 1.6, 1),
  villageStorefrontWindow(-23.8, 2.08, 1.4, 1),
  villageStorefrontWindow(36.65, 0.72, 1.3, 1),
  villageStorefrontWindow(39.35, 0.72, 1.3, 1),
  villageStorefrontWindow(43.0, 0.72, 1.6, 1),
  villageStorefrontWindow(47.35, 0.72, 2.2, 2),
  villageStorefrontWindow(51.0, 0.72, 1.4, 1),
];
const VILLAGE_SERVICE_OPENINGS: FeatureWindow[] = [34.4].map((localU): FeatureWindow => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, y: 0.66, width: 1.45, height: 2.05, depth: 0.2, trim: 0.04, columns: 1, rows: 1, trimTone: "iron", glassTone: "iron" };
});
const villageEntry = village.entry("west", [0, -16], 2.13, [[-0.2, -23.9]], 2.5, 3.23, 0);
const villageStorefrontDoor = (localU: number, y: number): FittedDoor => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, y, width: 1.05, height: 2.2, glazed: true, storefront: true };
};
const VILLAGE_STOREFRONT_DOORS: FittedDoor[] = [
  ...[-1.2, -12.2, -19.1, -25.5].map((localU) => villageStorefrontDoor(localU, 2.08)),
  ...[38, 42.0, 49.4].map((localU) => villageStorefrontDoor(localU, 0.68)),
];
const VILLAGE_STOREFRONT_STAIRS: Stair[] = ([[5.8, 4.6, 1.53, 8], [-26.2, 3.6, 1.53, 8], [34.4, 1.6, 0.24, 2]] as [number, number, number, number][]).map(([localU, width, rise, risers]): Stair => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, width, y0: 0.55, rise, risers, tread: 0.32, tone: "patio", rails: risers > 2, railTone: "white", brickCheeks: risers > 2 };
});
const VILLAGE_RETAINING_RANGES: [number, number][] = [[7.4, 9.4], [-24.2, 3.8], [-51.5, -28.2]];
const VILLAGE_RETAINING_WALLS: Slab[] = VILLAGE_RETAINING_RANGES.flatMap(([a, b]): Slab[] => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, innerW] = village.point([0, -18.95]);
  const [, outerW] = village.point([0, -19.35]);
  const range = [Math.min(u0, u1), Math.max(u0, u1)] as [number, number];
  return [
    { u: range, w: [outerW, innerW], y0: 0.5, h: 1.48, facade: "brick_village_plain" },
    { u: range, w: [outerW - 0.04, innerW + 0.04], y0: 1.98, h: 0.12, tone: "limestone" },
  ];
});
const VILLAGE_STOREFRONT_PIERS: Slab[] = [9, 2, -8, -16, -23, -29, 32, 36, 40, 45, 53].map((localU): Slab => {
  const [u] = village.point([localU, 0]);
  const [, innerW] = village.point([0, -15.98]);
  const [, outerW] = village.point([0, -16.18]);
  return { u: [u - 0.43, u + 0.43], w: [outerW, innerW], y0: 0.55, h: 4.08, facade: "brick_village_plain" };
});
const VILLAGE_TERRACE_RAILS: Slab[] = ([[-7.8, 3.8], [-15.8, -8.3], [-23.8, -16.3]] as [number, number][]).flatMap(([a, b]): Slab[] => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, railW] = village.point([0, -19.42]);
  const range = [Math.min(u0, u1), Math.max(u0, u1)] as [number, number];
  const posts = Array.from({ length: Math.floor((b - a) / 0.38) + 1 }, (_, i) => a + i * 0.38);
  return [
    { u: range, w: [railW - 0.022, railW + 0.022], y0: 2.86, h: 0.045, tone: "white" },
    { u: range, w: [railW - 0.018, railW + 0.018], y0: 2.64, h: 0.032, tone: "white" },
    { u: range, w: [railW - 0.018, railW + 0.018], y0: 2.42, h: 0.032, tone: "white" },
    ...posts.map((localU): Slab => {
      const [u] = village.point([localU, 0]);
      return { u: [u - 0.018, u + 0.018], w: [railW - 0.018, railW + 0.018], y0: 1.98, h: 0.92, tone: "white" };
    }),
  ];
});
const VILLAGE_TERRACE_HEDGES: Slab[] = ([[7.4, 9.2], [-24.2, 3.6], [-50.5, -28.4]] as [number, number][]).map(([a, b]): Slab => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, innerW] = village.point([0, -18.25]);
  const [, outerW] = village.point([0, -18.82]);
  return { u: [Math.min(u0, u1), Math.max(u0, u1)], w: [outerW, innerW], y0: 1.98, h: 0.55, tone: "hedgeGreen" };
});
const VILLAGE_STOREFRONT_CANOPIES: Slab[] = ([[-3, 10.8]] as [number, number][]).map(([localU, width]): Slab => {
  const [a] = village.point([localU - width / 2, 0]);
  const [b] = village.point([localU + width / 2, 0]);
  const [, innerW] = village.point([0, -16.08]);
  const [, outerW] = village.point([0, -16.68]);
  return { u: [Math.min(a, b), Math.max(a, b)], w: [outerW, innerW], y0: 4.36, h: 0.16, tone: "iron" };
});
const VILLAGE_DRUM_CENTER: [number, number] = [-47, -8];
const VILLAGE_DRUM_RADIUS = 8.2;
const villageDrumLocal = (thetaDeg: number, radius: number): [number, number] => {
  const theta = thetaDeg * Math.PI / 180;
  return [VILLAGE_DRUM_CENTER[0] - radius * Math.cos(theta), VILLAGE_DRUM_CENTER[1] + radius * Math.sin(theta)];
};
const villageDrumWindow = (thetaDeg: number, y: number, width: number, height: number, rows: number): FeatureWindow => {
  const [localU, localW] = villageDrumLocal(thetaDeg, VILLAGE_DRUM_RADIUS + 0.16);
  const [u, w] = village.point([localU, localW]);
  return { u, w, axis: "u", flip: true, turn: -thetaDeg, y, width, height, depth: 0.13, trim: 0.055, columns: 1, rows, mullion: 0.025, trimTone: "white", glassTone: "towerGlass", muntinTone: "white", muntinWidth: 0.026 };
};
// Six fixed panes sit below one curved eyebrow canopy. Five tall narrow upper lights are confirmed;
// the uncertain partial edge return from the photo evidence is intentionally omitted.
const VILLAGE_DRUM_WINDOWS: FeatureWindow[] = [
  ...[-78, -64, -50, -36, -22, -8].map((theta) => villageDrumWindow(theta, 2.08, 1.12, 1.8, 2)),
  ...[-70, -52, -34, -16, 2].map((theta) => villageDrumWindow(theta, 6.55, 0.96, 3.25, 3)),
];
const villageDrumSlab = (thetaDeg: number, radius: number, halfLength: number, halfThickness: number, y0: number, h: number, tone: Slab["tone"], facade?: Slab["facade"]): Slab => {
  const [localU, localW] = villageDrumLocal(thetaDeg, radius);
  const [u, w] = village.point([localU, localW]);
  return { u: [u - halfThickness, u + halfThickness], w: [w - halfLength, w + halfLength], turn: -thetaDeg, y0, h, tone, facade };
};
const VILLAGE_DRUM_FOOTPRINT: [number, number][] = [
  villageDrumLocal(-90, VILLAGE_DRUM_RADIUS),
  ...Array.from({ length: 35 }, (_, i): [number, number] => villageDrumLocal(-85 + i * 5, VILLAGE_DRUM_RADIUS)),
  villageDrumLocal(90, VILLAGE_DRUM_RADIUS),
];
const VILLAGE_DRUM_CANOPY: Slab[] = [-75, -63, -51, -39, -27, -15, -3, 9].map((theta): Slab => villageDrumSlab(theta, VILLAGE_DRUM_RADIUS + 0.58, 1.05, 0.65, 4.02, 0.28, "iron"));
const villageDrumRetainingSlab = (thetaDeg: number): Slab => ({
  ...villageDrumSlab(thetaDeg, VILLAGE_DRUM_RADIUS + 3.0, 1.15, 0.28, 0, 1.65, "brick"),
  cap: true,
  capTone: "limestone",
});
const VILLAGE_DRUM_RETAINING: Slab[] = [-80, -70, -60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60, 70, 80].map((theta): Slab => villageDrumRetainingSlab(theta));
const VILLAGE_DRUM_PLANTING: Slab[] = [-75, -65, -55, -45, -35, -25, -15, -5, 5, 15, 25, 35, 45, 55, 65, 75].map((theta): Slab => villageDrumSlab(theta, VILLAGE_DRUM_RADIUS + 2.35, 1.05, 0.24, 1.42, 0.56, "hedgeGreen"));
const VILLAGE_STREET_TREES: [number, number, number, boolean][] = [
  [1.2, -21.0, 3.8, true],
  [-9.8, -21.0, 3.9, true],
  [-18.5, -21.0, 3.7, true],
  [-31.5, -21.0, 4.0, true],
  [31.4, -18.4, 3.2, false],
];
const VILLAGE_STREET_TREE_TRUNKS: Slab[] = VILLAGE_STREET_TREES.map(([localU, localW]): Slab => {
  const [u, w] = village.point([localU, localW]);
  return { u: [u - 0.09, u + 0.09], w: [w - 0.09, w + 0.09], y0: 0.1, h: 1.45, tone: "fenceWeathered" };
});
const VILLAGE_STREET_TREE_CANOPIES = VILLAGE_STREET_TREES.map(([localU, localW, height, evergreen], i) => {
  const [u, w] = village.point([localU, localW]);
  return { u, w, size: (evergreen ? [1.15, height, 1.15] : [2.35, height, 2.35]) as [number, number, number], kind: (evergreen ? "hedge" : "shrub") as "hedge" | "shrub", seed: 930 + i * 31, y: evergreen ? 0.9 : 1.15 };
});
const VILLAGE_PODIUM_CORNICE: Slab[] = ([[-50, 5], [33, 58]] as [number, number][]).map(([a, b]): Slab => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, innerW] = village.point([0, -15.98]);
  const [, outerW] = village.point([0, -16.26]);
  return { u: [Math.min(u0, u1), Math.max(u0, u1)], w: [outerW, innerW], y0: 4.42, h: 0.22, tone: "limestone" };
});
const villageArchFloor = (u: number) => 1.573 + (u - 342) * (2.241 - 1.573) / 35;
// Passage spans use the bearingOffset-rotated grid, while slabs use the site grid.
const villageArchSlab = (u: number, w: number, halfU: number, halfW: number, y0: number, h: number, tone: Slab["tone"], facade?: Slab["facade"]): Slab => ({
  u: [-(w + halfW), -(w - halfW)],
  w: [u - halfU, u + halfU],
  y0, h, tone, facade,
});
const VILLAGE_ARCH_PIERS: Slab[] = [350.5, 358.5, 366.5].flatMap((u): Slab[] => {
  const grade = villageArchFloor(u);
  return [
    villageArchSlab(u, 913.2, 0.59, 0.58, grade - 0.04, 3.42, undefined, "brick_village_plain"),
    villageArchSlab(u, 913.2, 0.69, 0.68, grade + 0.72, 0.13, "limestone"),
    villageArchSlab(u, 913.2, 0.71, 0.7, grade + 3.24, 0.14, "limestone"),
  ];
});

const VILLAGE_ROOF_RAILS: Slab[] = ([[-47, 9.5], [30.5, 56]] as [number, number][]).flatMap(([a, b]): Slab[] => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, railW] = village.point([0, -15.62]);
  const posts = Array.from({ length: Math.floor((b - a) / 3) + 1 }, (_, i) => a + i * 3);
  return [
    { u: [u0, u1], w: [railW - 0.025, railW + 0.025], y0: 15.92, h: 0.045, tone: "iron" },
    { u: [u0, u1], w: [railW - 0.02, railW + 0.02], y0: 15.35, h: 0.028, tone: "iron" },
    ...posts.map((localU): Slab => {
      const [u] = village.point([localU, 0]);
      return { u: [u - 0.018, u + 0.018], w: [railW - 0.018, railW + 0.018], y0: 15.2, h: 0.76, tone: "iron" };
    }),
  ];
});
const [VILLAGE_SIGN_U, VILLAGE_SIGN_W] = village.point([20, -16.35]);
const marriott = site(59.4, -660, -18);
const loews = site(58.8, 190, -199);
const holiday = site(58.7, -827, -68);
const grille = site(4.3, -1059, 250);

export const COMMERCIAL_SITES: Record<string, Override> = {
  "way/402074282": exterior("terrace-garage", "F6", "var_garage", 7, {
    ...garage.entry("east", [0, 19], 1.68, [[0.1, 26.7]], 2.2, 2.65, 1.6),
    volumes: [
      garage.flat(-46, 44, -19, 19, 22.7, { floors: 7, coping: true }),
      garage.plant(-45, -39, -18, -13, 22.7, 26.3),
      garage.plant(38, 44, -19, -14, 22.7, 26.3),
      garage.plant(-6, 6, 15, 18, 22.7, 32.7),
    ],
  }),
  "way/544662573": exterior("power-house", "F3", "brick_wilson_windows", 3, {
    ...power.entry("north", [26, -11], 0.83, [[32.7, -12]], 1.65, 2.7, 1.3),
    volumes: [
      power.flat(-25, -9, -24, 8, 19.6),
      power.flat(-9, 17, -24, -2, 22.1),
      power.flat(17, 26, -18, -4, 16),
      power.flat(-17, -6, 8, 23, 19),
      power.flat(-6, 24, 5, 23, 12.1),
      power.flat(-5, 24, 23, 27, 10.3),
      power.plant(-24, -19, -20, -17, 19.6, 23.2),
      power.plant(-23, -19, -14, -3, 19.6, 23.2),
    ],
  }),
  "way/544597167": exterior("peabody-maintenance", "F3", "brick_benson_plain", 1, {
    ...maintenance.entry("north", [-16, 1], 1.08, [[-9, 1]], 1.25, 2.4, 1.1),
    volumes: [
      maintenance.flat(-28, -16, -28, 0, 5.6),
      maintenance.flat(-32, -16, 0, 18, 5.5),
      maintenance.flat(-29, -18, 18, 28, 5.3),
      maintenance.flat(-18, 3, 19, 26, 4.9),
      maintenance.flat(-16, 0, -28, -17, 7.8),
      maintenance.flat(0, 31, -26, -13, 7.9),
      maintenance.plant(-13, -4, -22, -17, 7.8, 16.9),
      maintenance.plant(3, 23, -22, -15, 7.9, 16.3),
    ],
  }),
  "way/234871502": exterior("village-commercial", "F9", "brick_village", 4, {
    ...villageEntry,
    doors: [...(villageEntry.doors ?? []), ...VILLAGE_STOREFRONT_DOORS],
    baseH: 0.55,
    bayWidth: 4.2,
    volumes: [
      village.flat(-47, 9.5, -16, 19, 15.2, { facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, coping: true, copingWidth: 0.35, roofColor: "slate" }),
      village.flat(30.5, 56, -16, 19, 15.2, { facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, coping: true, copingWidth: 0.35, roofColor: "slate" }),
      village.flat(9.5, 30.5, -16, 19, 15.2, { y0: 5.45, floors: 3, facade: "brick_village_plain", omitBands: true, coping: true, copingWidth: 0.35, roofColor: "slate" }),
      village.polygon(VILLAGE_DRUM_FOOTPRINT, 13.4, { facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, roofColor: "slate" }),
      village.plant(-33, -25, 2, 12, 15.2, 16.1),
      village.plant(-12, -4, 4, 15, 15.2, 16),
      village.plant(19, 28, 3, 13, 15.2, 16.2),
    ],
    pavements: [
      { tone: "deck", points: [[-928.6, 326], [-907.4, 326], [-907.4, 342], [-928.6, 342]] },
      { tone: "deck", points: [[-928.6, 377], [-907.4, 377], [-907.4, 405], [-928.6, 405]] },
    ],
    walks: [
      { points: [[-985, 338], [-929, 338]], width: 7.5, tone: "sidewalk" },
      { points: [[-907, 338], [-885, 338]], width: 7.5, tone: "sidewalk" },
    ],
    passages: [{
      bearingOffset: 90,
      u: [342, 377],
      w: [904.5, 931.5],
      floor: [1.573, 2.241],
      top: 5.45,
      mouth: { width: 26.6, spring: 1.15, height: 3.58, parabolic: true, segments: 32 },
      vault: { width: 25.6, spring: 3.35, height: 3.35, parabolic: true, segments: 32 },
      bands: [3.95],
      foundation: true,
      atGrade: true,
      ceilingTone: "white", plainVault: true, flatCeiling: true, plainPortal: true, throat: 0.9, transition: 3.0,
      portalTone: "brick",
      interiorWalls: true,
      lanterns: [0.28, 0.5, 0.72],
      recesses: [],
    }],
    dome: { u: -985, w: 350, base: 13.35, radius: 7.15, drum: 0.65, rise: 3.05 },
    parapetGables: VILLAGE_GABLES,
    stairs: VILLAGE_STOREFRONT_STAIRS,
    slabs: [...VILLAGE_ROOF_RAILS, ...VILLAGE_STOREFRONT_CANOPIES, ...VILLAGE_DRUM_CANOPY, ...VILLAGE_RETAINING_WALLS, ...VILLAGE_DRUM_RETAINING, ...VILLAGE_DRUM_PLANTING, ...VILLAGE_TERRACE_RAILS, ...VILLAGE_TERRACE_HEDGES, ...VILLAGE_PODIUM_CORNICE, ...VILLAGE_ARCH_PIERS, ...VILLAGE_STOREFRONT_PIERS, ...VILLAGE_STREET_TREE_TRUNKS],
    boulders: VILLAGE_STREET_TREE_CANOPIES,
    featureWindows: [...VILLAGE_ARCH_WINDOWS, ...VILLAGE_GABLE_VENTS, ...VILLAGE_RECT_WINDOWS, ...VILLAGE_STOREFRONT_WINDOWS, ...VILLAGE_SERVICE_OPENINGS, ...VILLAGE_DRUM_WINDOWS],
    signs: [{ u: VILLAGE_SIGN_U, w: VILLAGE_SIGN_W, y0: 5.66, width: 15.2, height: 0.86, axis: "w", flip: true, text: "THE VILLAGE AT VANDERBILT", bg: "transparent", fg: "#ffffff", fontScale: 1.7 }],
  }),
  "way/544397720": exterior("marriott", "F9", "var_mid_buff", 10, {
    ...marriott.entry("east", [0, 25], 0.56, [[-0.4, 27.4]], 2.8, 3.15, 1.8),
    volumes: [
      marriott.polygon([[-24, 14], [-16, 14], [-19, 22], [-6, 25], [7, 25], [19, 25], [26, 22], [26, 14], [39, 14], [38, -23], [24, -25], [24, -15], [-2, -15], [-2, -27], [-15, -27], [-15, -16], [-28, -13], [-28, 9], [-24, 9]], 7.8, { groundFacade: "var_storefront" }),
      marriott.flat(-28, 38, -14, 14, 36, { y0: 7.8, floors: 8, coping: true }),
      marriott.polygon([[-28, -8], [-34, -9], [-38, -5], [-39, 0], [-37, 6], [-34, 9], [-28, 9]], 16.7, { facade: "glass_owen" }),
      marriott.plant(-17, -1, -14, -11, 36, 41.4),
      marriott.plant(-21, -11, -4, 6, 36, 40.6),
      marriott.plant(-14, -1, -11, -6, 36, 40.8),
    ],
  }),
  "way/544658976": exterior("loews-plaza", "F9", "var_office_grey", 12, {
    ...loews.entry("south", [-17, 12], 4.94, [[-34.1, 8.7], [-24, 12]], 2.65, 3.15, 2.5),
    volumes: [
      loews.flat(-52, -10, -44, -2, 45.2, { coping: true }),
      loews.flat(-10, 52, -18, 2, 44.9, { coping: true }),
      loews.polygon([[-17, 2], [52, 2], [52, 34], [49, 37], [32, 38], [-9, 38], [-15, 33], [-17, 28]], 14.5, { groundFacade: "var_storefront" }),
      loews.flat(-12, 8, 6, 29, 44.8, { y0: 14.5, floors: 9 }),
      loews.plant(-37, -10, -30, -10, 45.2, 56.2),
      loews.plant(-37, -11, -37, -31, 45.2, 53.4),
      loews.plant(-9, 19, -18, 2, 44.9, 50),
    ],
  }),
  "way/765336722": exterior("holiday-inn", "F9", "var_mid_buff", 10, {
    ...holiday.entry("west", [0, -16], 0.42, [[0, -21]], 2.75, 3, 2.4),
    volumes: [
      holiday.flat(-30, 25, -16, 11, 4.8, { groundFacade: "var_storefront" }),
      holiday.flat(-12, 0, -27, -16, 6.4),
      holiday.flat(-12, 25, 11, 23, 4.7),
      holiday.flat(-30, 25, -11, 11, 36.6, { y0: 4.8, floors: 9, coping: true }),
      holiday.flat(25, 30, -9, 13, 37.7, { coping: true }),
      holiday.plant(-20, -9, -4, 4, 36.6, 41.4),
      holiday.plant(-25, -10, 7, 11, 36.6, 38.4),
      holiday.plant(25, 30, -4, 4, 37.7, 41.1),
    ],
  }),
  "way/544658929": exterior("sportsmans-grille", "F3", "var_shop_charcoal", 2, {
    ...grille.entry("north", [6, -6], 1.0, [[12.3, -6]], 1.8, 2.6, 1.5),
    volumes: [
      grille.polygon([[-7, -16], [1, -16], [1, -13], [6, -13], [6, 12], [3, 15], [-6, 15], [-8, 12], [-8, -3]], 9.9, { roofColor: "membrane", coping: true, groundFacade: "var_storefront" }),
      grille.flat(6, 8, 1, 11, 4.5),
    ],
  }),
};

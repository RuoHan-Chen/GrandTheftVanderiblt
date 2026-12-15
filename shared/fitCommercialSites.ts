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
const VILLAGE_ARCH_BAYS = [-34, 2, 38];
const VILLAGE_ARCH_WINDOWS: FeatureWindow[] = VILLAGE_ARCH_BAYS.map((localU) => {
  const [u, w] = villageWest(localU);
  const central = localU === 20;
  return { u, w, axis: "w", flip: true, y: localU === 20 ? 7.05 : localU === 2 ? 6.75 : 6.35, width: central ? 6.8 : 5.8, height: central ? 7.7 : 7.1, arch: central ? 1.45 : 1.25, depth: 0.22, trim: 0.18, columns: central ? 4 : 3, rows: 4, mullion: 0.03, trimTone: "white", glassTone: "towerGlassPale", muntinTone: "white", muntinWidth: 0.045 };
});
const VILLAGE_GABLE_VENTS: FeatureWindow[] = VILLAGE_BAYS.map((localU) => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, y: 15.15, width: 0.7, height: 0.48, depth: 0.12, trimTone: "white", glassTone: "glass" };
});
// Upper openings follow the close Street View rhythm: tall narrow lights beside each arch and a few broad
// horizontal ribbon windows between them, not an even grid of small punched windows.
const VILLAGE_UPPER_NARROW = VILLAGE_ARCH_BAYS.flatMap((arch) => [arch - 6.0, arch - 4.0, arch + 4.0, arch + 6.0]);
const VILLAGE_UPPER_WIDE = [-16];
const VILLAGE_UPPER_INFILL = [-24, -10, 14, 26];
const villageRectWindow = (localU: number, y: number, width: number, height: number, columns = 2, rows = 2): FeatureWindow => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, y, width, height, columns, rows, depth: 0.12, trim: 0.08, trimTone: "white", glassTone: "towerGlassPale", muntinTone: "white", muntinWidth: 0.035 };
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
  villageRectWindow(20, 7.15, 5.8, 2.35, 4, 1),
  villageRectWindow(20, 10.25, 5.8, 2.25, 4, 1),
  villageRectWindow(20, 12.9, 5.2, 1.35, 4, 1),
];

const VILLAGE_STOREFRONT_SILLS: [number, number][] = [
  [-48, 2.47], [-43, 2.46], [-38, 2.45], [-33, 2.41], [-28, 2.09], [-23, 2.05], [-17, 2.13], [-12, 2.04],
  [-5, 1.98], [4, 2.31], [34, 2.24], [38, 2.3], [43, 2.35], [48, 2.4], [53, 2.4], [58, 2.63],
];
const VILLAGE_STOREFRONT_WINDOWS: FeatureWindow[] = VILLAGE_STOREFRONT_SILLS.map(([localU, y]): FeatureWindow => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, y, width: 4.6, height: 2.15, depth: 0.16, trim: 0.08, columns: 3, rows: 2, mullion: 0.035, trimTone: "iron", glassTone: "villageGlass", muntinTone: "iron", muntinWidth: 0.03 };
});
const villageEntry = village.entry("west", [0, -16], 2.13, [[-0.2, -23.9]], 2.5, 3.23, 0);
const VILLAGE_STOREFRONT_DOORS: FittedDoor[] = [-34, -10, 42].map((localU) => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, y: 2.08, width: 2.1, height: 2.2, glazed: true, storefront: true, sidelightWidth: 0.55 };
});
const VILLAGE_STOREFRONT_STAIRS: Stair[] = [-34, -10, 42].map((localU): Stair => {
  const [u, w] = villageWest(localU);
  return { u, w, axis: "w", flip: true, width: 4.2, y0: 0.55, rise: 1.53, risers: 8, tread: 0.32, tone: "patio", rails: true, railTone: "white" };
});
const VILLAGE_RETAINING_WALLS: Slab[] = ([[-50, -37], [-31, -13], [-7, 4], [34, 39.5], [44.5, 58]] as [number, number][]).flatMap(([a, b]): Slab[] => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, innerW] = village.point([0, -18.95]);
  const [, outerW] = village.point([0, -19.35]);
  const range = [Math.min(u0, u1), Math.max(u0, u1)] as [number, number];
  return [
    { u: range, w: [outerW, innerW], y0: 0.5, h: 1.28, facade: "brick_village_plain" },
    { u: range, w: [outerW - 0.04, innerW + 0.04], y0: 1.78, h: 0.12, tone: "limestone" },
  ];
});
const VILLAGE_STOREFRONT_PIERS: Slab[] = [-50, -36, -31, -13, -7, 4, 34, 39.5, 44.5, 58].map((localU): Slab => {
  const [u] = village.point([localU, 0]);
  const [, innerW] = village.point([0, -15.98]);
  const [, outerW] = village.point([0, -16.18]);
  return { u: [u - 0.28, u + 0.28], w: [outerW, innerW], y0: 0.55, h: 4.08, facade: "brick_village_plain" };
});
const VILLAGE_TERRACE_RAILS: Slab[] = ([[-50, -37], [-31, -13], [-7, 4], [34, 39.5], [44.5, 58]] as [number, number][]).flatMap(([a, b]): Slab[] => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, railW] = village.point([0, -19.42]);
  const range = [Math.min(u0, u1), Math.max(u0, u1)] as [number, number];
  const posts = Array.from({ length: Math.floor((b - a) / 1.55) + 1 }, (_, i) => a + i * 1.55);
  return [
    { u: range, w: [railW - 0.018, railW + 0.018], y0: 2.43, h: 0.035, tone: "white" },
    { u: range, w: [railW - 0.014, railW + 0.014], y0: 2.08, h: 0.024, tone: "white" },
    ...posts.map((localU): Slab => {
      const [u] = village.point([localU, 0]);
      return { u: [u - 0.014, u + 0.014], w: [railW - 0.014, railW + 0.014], y0: 1.82, h: 0.66, tone: "white" };
    }),
  ];
});
const VILLAGE_TERRACE_HEDGES: Slab[] = ([[-48, -37], [-31, -14], [-7, 2], [45, 57]] as [number, number][]).map(([a, b]): Slab => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, innerW] = village.point([0, -18.25]);
  const [, outerW] = village.point([0, -18.82]);
  return { u: [Math.min(u0, u1), Math.max(u0, u1)], w: [outerW, innerW], y0: 1.78, h: 0.35, tone: "hedgeGreen" };
});
const VILLAGE_STOREFRONT_CANOPIES: Slab[] = VILLAGE_STOREFRONT_SILLS.map(([localU, y]): Slab => {
  const [a] = village.point([localU - 2.05, 0]);
  const [b] = village.point([localU + 2.05, 0]);
  const [, innerW] = village.point([0, -16.08]);
  const [, outerW] = village.point([0, -16.68]);
  return { u: [Math.min(a, b), Math.max(a, b)], w: [outerW, innerW], y0: y + 2.25, h: 0.16, tone: "limestone" };
});
const VILLAGE_PODIUM_CORNICE: Slab[] = ([[-50, 5], [33, 58]] as [number, number][]).map(([a, b]): Slab => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, innerW] = village.point([0, -15.98]);
  const [, outerW] = village.point([0, -16.26]);
  return { u: [Math.min(u0, u1), Math.max(u0, u1)], w: [outerW, innerW], y0: 4.42, h: 0.22, tone: "limestone" };
});
const VILLAGE_SIGN_FASCIA: Slab[] = ([[9.8, 30.2]] as [number, number][]).map(([a, b]): Slab => {
  const [u0] = village.point([a, 0]);
  const [u1] = village.point([b, 0]);
  const [, innerW] = village.point([0, -15.96]);
  const [, outerW] = village.point([0, -16.2]);
  return { u: [Math.min(u0, u1), Math.max(u0, u1)], w: [outerW, innerW], y0: 5.28, h: 1.92, facade: "brick_village_plain" };
});
const villageArchFloor = (u: number) => 1.573 + (u - 342) * (2.241 - 1.573) / 35;
// Passage spans use the bearingOffset-rotated grid, while slabs use the site grid.
const villageArchSlab = (u: number, w: number, halfU: number, halfW: number, y0: number, h: number, tone: Slab["tone"], facade?: Slab["facade"]): Slab => ({
  u: [-(w + halfW), -(w - halfW)],
  w: [u - halfU, u + halfU],
  y0, h, tone, facade,
});
const VILLAGE_ARCH_PIERS: Slab[] = [350.5, 358.5, 366.5].flatMap((u): Slab[] =>
  [911.2, 924.8].flatMap((w): Slab[] => {
    const grade = villageArchFloor(u);
    return [
      villageArchSlab(u, w, 0.59, 0.58, grade - 0.04, 3.42, undefined, "brick_village_plain"),
      villageArchSlab(u, w, 0.71, 0.7, grade + 3.24, 0.14, "limestone"),
    ];
  }));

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
      village.polygon([[-30, -16], [-30, -20], [-47, -20], [-52, -18], [-55, -15], [-56, -10], [-55, -7], [-52, -4], [-47, -2], [-47, -16]], 13.4, { facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, roofColor: "slate" }),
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
      mouth: { width: 26.6, spring: 0.45, height: 4.45, parabolic: true, segments: 32 },
      vault: { width: 25.6, spring: 3.35, height: 3.35, parabolic: true, segments: 32 },
      bands: [3.95],
      foundation: true,
      atGrade: true,
      ceilingTone: "white", plainVault: true, flatCeiling: true, plainPortal: true, throat: 0.35, transition: 1.2,
      portalTone: "brick",
      interiorWalls: true,
      lanterns: [0.28, 0.5, 0.72],
      recesses: [],
    }],
    dome: { u: -981, w: 347, base: 13.35, radius: 7.15, drum: 0.65, rise: 3.05 },
    parapetGables: VILLAGE_GABLES,
    stairs: VILLAGE_STOREFRONT_STAIRS,
    slabs: [...VILLAGE_ROOF_RAILS, ...VILLAGE_STOREFRONT_CANOPIES, ...VILLAGE_RETAINING_WALLS, ...VILLAGE_TERRACE_RAILS, ...VILLAGE_TERRACE_HEDGES, ...VILLAGE_PODIUM_CORNICE, ...VILLAGE_SIGN_FASCIA, ...VILLAGE_ARCH_PIERS, ...VILLAGE_STOREFRONT_PIERS],
    featureWindows: [...VILLAGE_ARCH_WINDOWS, ...VILLAGE_GABLE_VENTS, ...VILLAGE_RECT_WINDOWS, ...VILLAGE_STOREFRONT_WINDOWS],
    signs: [{ u: VILLAGE_SIGN_U, w: VILLAGE_SIGN_W, y0: 5.90, width: 16.4, height: 1.18, axis: "w", flip: true, text: "THE VILLAGE AT VANDERBILT", bg: "transparent", fg: "#ffffff", fontScale: 2.0 }],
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

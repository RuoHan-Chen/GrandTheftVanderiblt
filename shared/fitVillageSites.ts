import type { Boulder, FeatureWindow, Massing, Override, Ramp, Slab, Tuft, Volume } from "./buildingSpecs";
import { exterior, site } from "./siteFit";

// Keep the four offsets and bearings independent: the end units step back
// from the center rows, and each foundation follows a different court.
const west = site(5.6, -971, 513);
const south = site(7.4, -980, 559);
const east = site(6.1, -954, 583);
const north = site(6.4, -918, 551);
const southeast = site(6.4, -991.2, 577.5);
const northeast = site(6.4, -910.9, 581.1);
const centralStepped = site(6.4, -939, 550.6);
const northNarrow = site(6.4, -927.4, 534.1);
const villageGarage = site(7.1, -952.6, 402.7);
const staff = site(60.3, -405, -104);
// Village townhome openings are fitted explicitly from the balcony/street references: red-brick ground floor,
// pale siding above, white-trimmed rectangular windows, glazed patio doors, and shallow black-metal upper balconies.
type TownSite = ReturnType<typeof site>;
type TownVolumeSpec = readonly [number, number, number, number];
const townCenters = (a: number, b: number): number[] => {
  const span = b - a, count = Math.max(1, Math.round(span / 3.4));
  return Array.from({ length: count }, (_, i) => a + span * ((i + 1) / (count + 1)));
};
const townWindow = (s: TownSite, localU: number, localW: number, y: number, axis: "u" | "w", flip: boolean, width: number, height: number, door = false): FeatureWindow => {
  const [u, w] = s.point([localU, localW]);
  return { u, w, y, width, height, axis, flip, columns: 2, rows: door ? 1 : 4, depth: 0.16, trim: 0.11, trimTone: "white", glassTone: door ? "olinGlass" : "towerGlassPale", muntinTone: "white", muntinWidth: 0.035 };
};
const townVent = (s: TownSite, localU: number, localW: number, axis: "u" | "w", flip: boolean): FeatureWindow => {
  const [u, w] = s.point([localU, localW]);
  return { u, w, y: 6.18, width: 0.42, height: 0.86, axis, flip, columns: 1, rows: 3, depth: 0.08, trim: 0.045, trimTone: "white", glassTone: "towerGlass", muntinTone: "white", muntinWidth: 0.025 };
};
const townBalconyW = (s: TownSite, localU: number, faceW: number, out: -1 | 1, y: number): Slab[] => {
  const [cu] = s.point([localU, 0]);
  const [, fw] = s.point([0, faceW]);
  const inner = out > 0 ? fw : fw - 1.25, outer = out > 0 ? fw + 1.25 : fw;
  const railW: [number, number] = out > 0 ? [outer - 0.04, outer + 0.04] : [inner - 0.04, inner + 0.04];
  return [
    { u: [cu - 1.55, cu + 1.55], w: [inner, outer], y0: y - 0.15, h: 0.18, tone: "towerConcrete" },
    { u: [cu - 1.55, cu + 1.55], w: railW, y0: y + 0.82, h: 0.04, tone: "iron" },
    { u: [cu - 1.55, cu + 1.55], w: railW, y0: y + 0.18, h: 0.028, tone: "iron" },
    ...[-1.4, -0.7, 0, 0.7, 1.4].map((off): Slab => ({ u: [cu + off - 0.018, cu + off + 0.018], w: railW, y0: y + 0.16, h: 0.7, tone: "iron" })),
  ];
};
const townBalconyU = (s: TownSite, faceU: number, localW: number, out: -1 | 1, y: number): Slab[] => {
  const [fu] = s.point([faceU, 0]);
  const [, cw] = s.point([0, localW]);
  const inner = out > 0 ? fu : fu - 1.25, outer = out > 0 ? fu + 1.25 : fu;
  const railU: [number, number] = out > 0 ? [outer - 0.04, outer + 0.04] : [inner - 0.04, inner + 0.04];
  return [
    { u: [inner, outer], w: [cw - 1.55, cw + 1.55], y0: y - 0.15, h: 0.18, tone: "towerConcrete" },
    { u: railU, w: [cw - 1.55, cw + 1.55], y0: y + 0.82, h: 0.04, tone: "iron" },
    { u: railU, w: [cw - 1.55, cw + 1.55], y0: y + 0.18, h: 0.028, tone: "iron" },
    ...[-1.4, -0.7, 0, 0.7, 1.4].map((off): Slab => ({ u: railU, w: [cw + off - 0.018, cw + off + 0.018], y0: y + 0.16, h: 0.7, tone: "iron" })),
  ];
};
const townhomeOpenings = (s: TownSite, volumes: readonly TownVolumeSpec[]): { featureWindows: FeatureWindow[]; slabs: Slab[]; shrubs: NonNullable<Massing["shrubs"]> } => {
  const featureWindows: FeatureWindow[] = [], slabs: Slab[] = [], shrubs: NonNullable<Massing["shrubs"]> = [];
  for (const [a, b, c, d] of volumes) {
    if (b - a > d - c) {
      featureWindows.push(townVent(s, a, (c + d) / 2, "u", true), townVent(s, b, (c + d) / 2, "u", false));
    } else {
      featureWindows.push(townVent(s, (a + b) / 2, c, "w", false), townVent(s, (a + b) / 2, d, "w", true));
    }
    const [ua] = s.point([a, 0]), [ub] = s.point([b, 0]);
    const [, wc] = s.point([0, c]), [, wd] = s.point([0, d]);
    const urange = [Math.min(ua, ub), Math.max(ua, ub)] as [number, number];
    const wrange = [Math.min(wc, wd), Math.max(wc, wd)] as [number, number];
    slabs.push(
      { u: urange, w: [wc - 0.045, wc + 0.045], y0: townBaseHeight - 0.05, h: 0.12, tone: "white" },
      { u: urange, w: [wd - 0.045, wd + 0.045], y0: townBaseHeight - 0.05, h: 0.12, tone: "white" },
      { u: [ua - 0.045, ua + 0.045], w: wrange, y0: townBaseHeight - 0.05, h: 0.12, tone: "white" },
      { u: [ub - 0.045, ub + 0.045], w: wrange, y0: townBaseHeight - 0.05, h: 0.12, tone: "white" },
    );
    for (const [faceW, out, flip] of [[d, 1, true], [c, -1, false]] as [number, -1 | 1, boolean][]) {
      townCenters(a, b).forEach((localU, i) => {
        const groundDoor = i % 2 === 0, upperDoor = i % 2 === 1;
        featureWindows.push(townWindow(s, localU, faceW, groundDoor ? 0.08 : 0.95, "w", flip, groundDoor ? 1.8 : 1.25, groundDoor ? 2.02 : 1.35, groundDoor));
        featureWindows.push(townWindow(s, localU, faceW, upperDoor ? 3.55 : 4.15, "w", flip, upperDoor ? 1.8 : 1.25, upperDoor ? 2.02 : 1.35, upperDoor));
        if (upperDoor) slabs.push(...townBalconyW(s, localU, faceW, out, 3.45));
        if (!groundDoor) {
          const [hu, hw] = s.point([localU, faceW + out * 0.32]);
          shrubs.push({ u: hu, w: hw, y: 0.02, h: 0.75, rx: 1.15, rz: 0.32, seed: Math.round((hu + 1000) * 13 + (hw + 1000) * 7) });
        }
      });
    }
    for (const [faceU, out, flip] of [[b, 1, false], [a, -1, true]] as [number, -1 | 1, boolean][]) {
      townCenters(c, d).forEach((localW, i) => {
        featureWindows.push(townWindow(s, faceU, localW, i % 2 === 0 ? 0.95 : 0.08, "u", flip, i % 2 === 0 ? 1.15 : 1.65, i % 2 === 0 ? 1.3 : 2.02, i % 2 === 1));
        featureWindows.push(townWindow(s, faceU, localW, i % 2 === 1 ? 3.55 : 4.15, "u", flip, i % 2 === 1 ? 1.75 : 1.15, i % 2 === 1 ? 2.02 : 1.3, i % 2 === 1));
        if (i % 2 === 1) slabs.push(...townBalconyU(s, faceU, localW, out, 3.45));
        if (i % 2 === 0) {
          const [hu, hw] = s.point([faceU + out * 0.32, localW]);
          shrubs.push({ u: hu, w: hw, y: 0.02, h: 0.75, rx: 0.32, rz: 1.15, seed: Math.round((hu + 1000) * 17 + (hw + 1000) * 11) });
        }
      });
    }
  }
  return { featureWindows, slabs, shrubs };
};
const townWalks = (s: TownSite, volumes: readonly TownVolumeSpec[]): NonNullable<Massing["walks"]> => volumes.flatMap(([a, b, c, d]): NonNullable<Massing["walks"]> => {
  if (b - a > d - c) {
    return [c - 1.15, d + 1.15].map((localW) => ({ points: [s.point([a, localW]), s.point([b, localW])], width: 1.7, tone: "sidewalk" as const }));
  }
  return [a - 1.15, b + 1.15].map((localU) => ({ points: [s.point([localU, c]), s.point([localU, d])], width: 1.7, tone: "sidewalk" as const }));
});
const townBaseHeight = 2.72;
const splitTownVolumes = (s: TownSite, specs: readonly TownVolumeSpec[], eaves: readonly number[], ridges: readonly number[]): Volume[] => specs.flatMap(([a, b, c, d], i): Volume[] => {
  const upper = s.roof(a, b, c, d, eaves[i]!, ridges[i]!, "gable");
  const { ridge: _ridge, ridgeAlong: _ridgeAlong, roof: _roof, smoothRoof: _smoothRoof, ...baseShape } = upper;
  return [
    { ...baseShape, eave: townBaseHeight, roof: "flat", omitRoof: true, roofColor: "membrane", facade: "brick_village_plain", blankFacade: "brick_village_plain", blankGroundFacade: "brick_village_plain" },
    { ...upper, y0: townBaseHeight },
  ];
});
const westTownVolumes: TownVolumeSpec[] = [[-21.5, -10.9, -9.8, 2.1], [-10.9, 11.2, -2.7, 9.4], [11.2, 22.4, -4.5, 6.9], [-4.5, 4.5, 5, 9.4]];
const southTownVolumes: TownVolumeSpec[] = [[-7.3, 3.8, -11.1, -0.7], [-5.5, 6.4, -0.7, 11.5]];
const eastTownVolumes: TownVolumeSpec[] = [[-27.6, -6.6, -6.1, 3.6], [-6.6, 15, -7.8, 3.6], [15, 27.3, -3.8, 7.6], [0, 9, -7.8, -1]];
const northTownVolumes: TownVolumeSpec[] = [[-8.2, -2, -4.5, 7.9], [-2, 3.6, -6.6, 4.5], [3.6, 8.7, -8.2, 2.5]];
const northNarrowTownVolumes: TownVolumeSpec[] = [[-7.3, 0, -3.4, 3.4], [0, 7.3, -3.4, 3.4]];
const centralTownVolumes: TownVolumeSpec[] = [[-8.5, -1, -8.2, 1.5], [-1, 7.8, -3.5, 8.2], [-4, 4, -0.5, 8.3]];
const southeastTownVolumes: TownVolumeSpec[] = [[-6.5, 3.5, -14.8, -4.8], [-3.5, 6.5, -4.8, 5.2], [-5.5, 4.5, 5.2, 14.8]];
const northeastTownVolumes: TownVolumeSpec[] = [[-5.7, 5.7, -11.6, 0], [-5.7, 5.7, 0, 11.6]];
const westTownEntry = west.entry("east", [0, 9.4], 1.53, [[0, 11.9]], 1.18, 2.35, 1.05);
const southTownEntry = south.entry("north", [3.8, -5], 0.5, [[4.8, -5]], 1.18, 2.35, 0.78);
const eastTownEntry = east.entry("west", [0, -7.8], 0.17, [[0, -11]], 1.18, 2.35, 1);
const northTownEntry = north.entry("south", [-8.2, 0], 1.26, [[-10.1, 0]], 1.18, 2.35, 1.05);
const westTownOpenings = townhomeOpenings(west, westTownVolumes);
const southTownOpenings = townhomeOpenings(south, southTownVolumes);
const eastTownOpenings = townhomeOpenings(east, eastTownVolumes);
const northTownOpenings = townhomeOpenings(north, northTownVolumes);
const northNarrowTownOpenings = townhomeOpenings(northNarrow, northNarrowTownVolumes);
const centralTownOpenings = townhomeOpenings(centralStepped, centralTownVolumes);
const southeastTownOpenings = townhomeOpenings(southeast, southeastTownVolumes);
const northeastTownOpenings = townhomeOpenings(northeast, northeastTownVolumes);


const southApartmentVolumes: Volume[] = [
  { u: [-974, -955], w: [419, 510], facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, eave: 13.4, roof: "hip", roofColor: "stadiumCharcoal", ridge: 1.8, ridgeAlong: "w" },
  { u: [-955, -925], w: [419, 437], facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, eave: 13.9, roof: "gable", roofColor: "stadiumCharcoal", ridge: 1.3, ridgeAlong: "u", smoothRoof: true },
  { u: [-955, -925], w: [487, 510], facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, eave: 13.8, roof: "gable", roofColor: "stadiumCharcoal", ridge: 1.3, ridgeAlong: "u", smoothRoof: true },
];

const northApartmentVolumes: Volume[] = [
  { u: [-913, -893], w: [415, 455], facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, eave: 14.5, roof: "hip", roofColor: "stadiumCharcoal", ridge: 1.4, ridgeAlong: "w" },
  { u: [-913, -893], w: [455, 481], facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, eave: 14.2, roof: "flat", roofColor: "stadiumCharcoal" },
  { u: [-913, -893], w: [481, 510], facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, eave: 14.4, roof: "hip", roofColor: "stadiumCharcoal", ridge: 1.4, ridgeAlong: "w" },
  { u: [-917, -913], w: [419, 427], facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, eave: 13.8, roof: "gable", roofColor: "stadiumCharcoal", ridge: 1.2, ridgeAlong: "u", smoothRoof: true },
  { u: [-917, -913], w: [494, 510], facade: "brick_village_plain", groundFacade: "brick_village_plain", omitBands: true, eave: 14.1, roof: "gable", roofColor: "stadiumCharcoal", ridge: 1.1, ridgeAlong: "u", smoothRoof: true },
];

const balconyBalusters = Array.from({ length: 13 }, (_, i) => -2.0 + i * (4 / 12));

const apartmentBalcony = (u: number, w: number, y: number, out: -1 | 1 = -1): Slab[] => {
  const floor: [number, number] = out < 0 ? [w - 1.25, w] : [w, w + 1.25];
  const rail: [number, number] = out < 0 ? [w - 1.29, w - 1.21] : [w + 1.21, w + 1.29];
  const front = balconyBalusters.map((offset): Slab => ({ u: [u + offset - 0.018, u + offset + 0.018], w: rail, y0: y + 0.2, h: 0.72, tone: "iron" }));
  const sideRails = [-1.7, 1.7].flatMap((edge): Slab[] => [
    { u: [u + edge - 0.035, u + edge + 0.035], w: floor, y0: y + 0.92, h: 0.04, tone: "iron" },
    { u: [u + edge - 0.035, u + edge + 0.035], w: floor, y0: y + 0.18, h: 0.028, tone: "iron" },
    { u: [u + edge - 0.025, u + edge + 0.025], w: [(floor[0] + floor[1]) / 2 - 0.025, (floor[0] + floor[1]) / 2 + 0.025], y0: y + 0.2, h: 0.72, tone: "iron" },
  ]);
  return [
    { u: [u - 1.7, u + 1.7], w: floor, y0: y - 0.18, h: 0.34, tone: "limestone" },
    { u: [u - 1.7, u + 1.7], w: rail, y0: y + 0.92, h: 0.04, tone: "iron" },
    { u: [u - 1.7, u + 1.7], w: rail, y0: y + 0.18, h: 0.028, tone: "iron" },
    ...front,
    ...sideRails,
  ];
};

const apartmentChimney = (u: number, w: number, out: -1 | 1, h: number): Slab[] => [
  { u: [u - 0.55, u + 0.55], w: out < 0 ? [w - 0.5, w + 0.14] : [w - 0.14, w + 0.5], y0: 0, h, tone: "limestone" },
  { u: [u - 0.67, u + 0.67], w: out < 0 ? [w - 0.6, w + 0.2] : [w - 0.2, w + 0.6], y0: h, h: 0.22, tone: "limestone" },
];

const sidingFaceU = (u: number, w: [number, number], h: number, out: -1 | 1): Slab =>
  ({ u: out < 0 ? [u - 0.1, u + 0.04] : [u - 0.04, u + 0.1], w, y0: 0.45, h, facade: "siding_village" });

const sidingFaceW = (u: [number, number], w: number, h: number, out: -1 | 1): Slab =>
  ({ u, w: out < 0 ? [w - 0.1, w + 0.04] : [w - 0.04, w + 0.1], y0: 0.45, h, facade: "siding_village" });


const apartmentBalconyU = (u: number, w: number, y: number, out: -1 | 1, half = 1.7): Slab[] => {
  const floor: [number, number] = out < 0 ? [u - 1.05, u] : [u, u + 1.05];
  const rail: [number, number] = out < 0 ? [u - 1.09, u - 1.01] : [u + 1.01, u + 1.09];
  const balusters = Array.from({ length: 13 }, (_, i) => -half + i * (2 * half / 12));
  const front = balusters.map((offset): Slab => ({ u: rail, w: [w + offset - 0.018, w + offset + 0.018], y0: y + 0.18, h: 0.72, tone: "iron" }));
  const sideRails = [-half, half].flatMap((edge): Slab[] => [
    { u: floor, w: [w + edge - 0.03, w + edge + 0.03], y0: y + 0.92, h: 0.032, tone: "iron" },
    { u: floor, w: [w + edge - 0.03, w + edge + 0.03], y0: y + 0.18, h: 0.026, tone: "iron" },
    { u: [(floor[0] + floor[1]) / 2 - 0.02, (floor[0] + floor[1]) / 2 + 0.02], w: [w + edge - 0.02, w + edge + 0.02], y0: y + 0.18, h: 0.72, tone: "iron" },
  ]);
  return [
    { u: floor, w: [w - half, w + half], y0: y - 0.16, h: 0.22, tone: "limestone" },
    { u: rail, w: [w - half, w + half], y0: y + 0.92, h: 0.032, tone: "iron" },
    { u: rail, w: [w - half, w + half], y0: y + 0.18, h: 0.026, tone: "iron" },
    ...front,
    ...sideRails,
  ];
};


const southCenterBay: Slab = { u: [-955.1, -954.3], w: [459, 465], y0: 0.45, h: 12.85, facade: "siding_village" };
const northCenterBay: Slab = { u: [-913.7, -912.9], w: [459, 465], y0: 0.45, h: 13.35, facade: "siding_village" };

const apartmentBaseStripW = (u0: number, u1: number, wallW: number, out: -1 | 1): Slab[] => {
  const count = Math.max(1, Math.round((u1 - u0) / 7));
  return Array.from({ length: count }, (_, i): Slab[] => {
    const a = u0 + (u1 - u0) * i / count, b = u0 + (u1 - u0) * (i + 1) / count;
    const inner = out > 0 ? wallW + 0.02 : wallW - 0.16;
    const outer = out > 0 ? wallW + 0.16 : wallW - 0.02;
    const course: [number, number] = out > 0 ? [wallW + 0.16, wallW + 0.18] : [wallW - 0.18, wallW - 0.16];
    return [
      { u: [a + 0.03, b - 0.03], w: [Math.min(inner, outer), Math.max(inner, outer)], h: 3.0, tone: "limestone" },
      ...[0.55, 1.1, 1.65, 2.2, 2.75].map((rise): Slab => ({ u: [a + 0.04, b - 0.04], w: course, onGround: true, rise, h: 0.025, tone: "patio" })),
    ];
  }).flat();
};
const apartmentUndercroftW = (u: number, wallW: number, out: -1 | 1): Slab[] => {
  const dark: [number, number] = out > 0 ? [wallW + 0.48, wallW + 0.51] : [wallW - 0.51, wallW - 0.48];
  const trim: [number, number] = out > 0 ? [wallW + 0.51, wallW + 0.55] : [wallW - 0.55, wallW - 0.51];
  const depth: [number, number] = out > 0 ? [wallW + 0.16, wallW + 0.55] : [wallW - 0.55, wallW - 0.16];
  return [
    { u: [u - 1.32, u + 1.32], w: dark, onGround: true, rise: 0.12, h: 2.08, tone: "bensonDark" },
    { u: [u - 1.5, u - 1.3], w: depth, onGround: true, h: 2.28, tone: "limestone" },
    { u: [u + 1.3, u + 1.5], w: depth, onGround: true, h: 2.28, tone: "limestone" },
    { u: [u - 1.5, u + 1.5], w: depth, onGround: true, rise: 2.24, h: 0.16, tone: "limestone" },
    { u: [u - 1.48, u - 1.32], w: trim, onGround: true, h: 2.28, tone: "limestone" },
    { u: [u + 1.32, u + 1.48], w: trim, onGround: true, h: 2.28, tone: "limestone" },
    { u: [u - 1.48, u + 1.48], w: trim, onGround: true, rise: 2.24, h: 0.16, tone: "limestone" },
  ];
};
const southApartmentUndercroft: Slab[] = [-966, -960, -934].flatMap((u) => apartmentUndercroftW(u, 510, 1));
const northApartmentUndercroft: Slab[] = [-907, -899].flatMap((u) => apartmentUndercroftW(u, 510, 1));
const parkingStripe = (u: number): [number, number][] => [[u - 0.035, 511.15], [u + 0.035, 511.15], [u + 0.035, 518.9], [u - 0.035, 518.9]];
const stripePositions = (u0: number, u1: number): number[] => Array.from({ length: Math.floor((u1 - u0) / 3.05) + 1 }, (_, i) => u0 + i * 3.05);
const southParkingStripes = stripePositions(-972.5, -926.5).map(parkingStripe);
const northParkingStripes = stripePositions(-916, -894).map(parkingStripe);
const southApartmentBase: Slab[] = [
  ...apartmentBaseStripW(-973.8, -925.4, 419, -1),
  ...apartmentBaseStripW(-973.8, -925.4, 510, 1),
];
const northApartmentBase: Slab[] = [
  ...apartmentBaseStripW(-916.8, -893.2, 415, -1),
  ...apartmentBaseStripW(-916.8, -893.2, 510, 1),
];
const southApartmentSlabs: Slab[] = [
  ...southApartmentBase,
  ...southApartmentUndercroft,
  ...[-954, -947, -940, -933].flatMap((u) => [3.25, 6.75, 10.25].flatMap((y) => apartmentBalcony(u, 419, y))),
  ...[-966, -960, -934].flatMap((u) => [3.25, 6.75, 10.25].flatMap((y) => apartmentBalcony(u, 510.12, y, 1))),
  ...[-958, -944, -930].flatMap((u) => apartmentChimney(u, 419, -1, 15.1)),
  ...[-971, -950, -928].flatMap((u) => apartmentChimney(u, 510, 1, 15.1)),
  ...[462].flatMap((w) => [3.25, 6.75, 10.25].flatMap((y) => apartmentBalconyU(-954.88, w, y, 1))),
  ...[450, 474].flatMap((w) => [6.75, 10.25].flatMap((y) => apartmentBalconyU(-954.88, w, y, 1))),
  ...[442, 482].flatMap((w) => apartmentBalconyU(-954.88, w, 10.25, 1)),
  sidingFaceU(-955, [437, 487], 13.15, 1),
  { u: [-954.94, -954.82], w: [437.2, 486.8], y0: 13.08, h: 0.18, tone: "stadiumCharcoal" },
  southCenterBay,
  { u: [-954.28, -954.2], w: [460.9, 463.1], h: 2.28, tone: "glass", onGround: true },
  { u: [-954.3, -954.18], w: [460.78, 460.92], h: 2.4, tone: "limestone", onGround: true },
  { u: [-954.3, -954.18], w: [463.08, 463.22], h: 2.4, tone: "limestone", onGround: true },
  { u: [-954.3, -954.18], w: [460.78, 463.22], h: 0.14, rise: 2.28, tone: "limestone", onGround: true },
  { u: [-954.92, -954.38], w: [458.96, 459.08], y0: 0.45, h: 12.8, tone: "white" },
  { u: [-954.92, -954.38], w: [464.92, 465.04], y0: 0.45, h: 12.8, tone: "white" },
  sidingFaceW([-954.8, -925.2], 437, 13.0, 1),
  sidingFaceW([-954.8, -925.2], 487, 13.0, -1),
];
const northApartmentSlabs: Slab[] = [
  ...northApartmentBase,
  ...northApartmentUndercroft,
  ...[-908, -904, -900].flatMap((u) => [3.25, 6.75, 10.25].flatMap((y) => apartmentBalcony(u, 415, y))),
  ...[-907, -903, -899].flatMap((u) => [3.25, 6.75, 10.25].flatMap((y) => apartmentBalcony(u, 509.12, y, 1))),
  ...[-910, -902, -894].flatMap((u) => apartmentChimney(u, 415, -1, 15.5)),
  ...[-912, -895].flatMap((u) => apartmentChimney(u, 510, 1, 15.5)),
  ...[462].flatMap((w) => [5.8, 8.7, 11.4].flatMap((y) => apartmentBalconyU(-913.70, w, y, -1, 2.35))),
  ...[451, 475].flatMap((w) => [6.75, 10.25].flatMap((y) => apartmentBalconyU(-913.12, w, y, -1))),
  ...[443, 483].flatMap((w) => apartmentBalconyU(-913.12, w, 10.25, -1)),
  sidingFaceU(-913, [427, 494], 13.65, -1),
  { u: [-913.18, -913.06], w: [427.2, 493.8], y0: 13.55, h: 0.18, tone: "stadiumCharcoal" },
  northCenterBay,
  { u: [-913.82, -913.74], w: [459.9, 464.1], y0: 3.18, h: 2.28, tone: "glass" },
  { u: [-913.86, -913.70], w: [459.62, 459.9], y0: 3.08, h: 2.4, tone: "limestone" },
  { u: [-913.86, -913.70], w: [464.1, 464.38], y0: 3.08, h: 2.4, tone: "limestone" },
  { u: [-913.86, -913.70], w: [459.62, 464.38], y0: 5.34, h: 0.22, tone: "limestone" },
  ...[460.9, 462, 463.1].map((w): Slab => ({ u: [-913.86, -913.72], w: [w - 0.025, w + 0.025], y0: 3.18, h: 2.16, tone: "limestone" })),
  { u: [-913.62, -913.08], w: [458.96, 459.08], y0: 0.45, h: 13.25, tone: "white" },
  { u: [-913.62, -913.08], w: [464.92, 465.04], y0: 0.45, h: 13.25, tone: "white" },
];

const apartmentSlidingDoor = (u: number, w: number, y: number, flip = false): FeatureWindow => ({
  u, w, y: y + 0.12, width: 2.75, height: 2.08, axis: "w", columns: 3, rows: 1, depth: 0.12, trim: 0.07, trimTone: "white", glassTone: "villageGlass", flip,
});
const apartmentExteriorWindow = (u: number, w: number, y: number, flip = false, width = 1.35): FeatureWindow => ({
  u, w, y, width, height: 1.48, axis: "w", columns: 2, rows: 2, depth: 0.1, trim: 0.07, trimTone: "white", glassTone: "villageGlass", flip,
});
const sparseExteriorWindows = (positions: number[], w: number, flip: boolean, ground = true): FeatureWindow[] =>
  positions.flatMap((u, i) => [0.85, 4.15, 7.65, 11.15].flatMap((y, row): FeatureWindow[] =>
    (i + row) % 3 === 1 || (!ground && row === 0) ? [] : [apartmentExteriorWindow(u, w, y, flip, row === 0 ? 1.5 : 1.28)],
  ));

const southExteriorDoors: FeatureWindow[] = [
  ...[-954, -947, -940, -933].flatMap((u) => [3.25, 6.75, 10.25].map((y) => apartmentSlidingDoor(u, 419, y, true))),
  ...[-966, -960, -934].flatMap((u) => [3.25, 6.75, 10.25].map((y) => apartmentSlidingDoor(u, 510.05, y))),
];
const northExteriorDoors: FeatureWindow[] = [
  ...[-908, -904, -900].flatMap((u) => [3.25, 6.75, 10.25].map((y) => apartmentSlidingDoor(u, 415, y, true))),
  ...[-907, -903, -899].flatMap((u) => [3.25, 6.75, 10.25].map((y) => apartmentSlidingDoor(u, 509.05, y))),
];

const southExteriorWindows: FeatureWindow[] = [
  ...sparseExteriorWindows([-970, -964, -958, -951, -943, -937, -929], 419, true),
  ...sparseExteriorWindows([-970, -955, -949, -942, -936, -928], 510.05, false, false),
];
const northExteriorWindows: FeatureWindow[] = [
  ...sparseExteriorWindows([-911.5, -906, -901.5, -896.5], 415, true),
  ...sparseExteriorWindows([-911, -905, -901, -896], 509.05, false, false),
];

const courtyardRect = (u0: number, u1: number, w0: number, w1: number): [number, number][] => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]];
const courtyardWalks: [number, number][][] = [
  courtyardRect(-915.3, -914, 460.7, 463.3),
  courtyardRect(-953.8, -925.7, 461.1, 462.9),
];
const courtyardNorthBorders: [number, number][][] = [
  courtyardRect(-915.3, -914, 463.3, 463.55),
];
const courtyardSouthBorders: [number, number][][] = [
  courtyardRect(-915.3, -914, 460.45, 460.7),
  courtyardRect(-953.8, -925.7, 462.9, 463.15),
  courtyardRect(-953.8, -925.7, 460.85, 461.1),
];
const courtyardBedWest: [number, number][] = [[-936, 460.8], [-932, 460.7], [-928, 460.2], [-926, 459.2], [-923, 457.5], [-920.5, 456.4], [-918, 457.4], [-916.2, 459.2], [-917, 454.5], [-918.5, 450.5], [-921.5, 448.0], [-925, 447.2], [-929, 448.0], [-932.5, 451.0], [-935, 455.0]];
const courtyardBedEast: [number, number][] = [[-936, 463.2], [-932, 463.3], [-928, 463.8], [-926, 464.8], [-923, 466.5], [-920.5, 467.6], [-918, 466.6], [-916.2, 464.8], [-917, 469.5], [-918.5, 473.5], [-921.5, 476.0], [-925, 476.8], [-929, 476.0], [-932.5, 473.0], [-935, 469.0]];

const courtyardShrubClusters = (w: number, seed0: number, side: -1 | 1): Boulder[] =>
  Array.from({ length: 11 }, (_, ci) => -935.8 + ci * 0.95).flatMap((cu, ci): Boulder[] =>
    [0, 1].map((k): Boulder => ({
      u: cu + (k - 0.5) * 0.72 + (((ci * 5 + k * 3 + seed0) % 5) - 2) * 0.12,
      w: w + (k ? 0.18 : -0.18) * side + (((ci * 7 + k * 5 + seed0) % 5) - 2) * 0.17,
      size: [1.02 + ((ci + k) % 3) * 0.16, 0.42 + ((ci + k) % 3) * 0.08, 0.78 + ((ci + k) % 2) * 0.16],
      turn: ((ci * 17 + k * 31 + seed0) % 31) - 15,
      kind: "shrub",
      seed: seed0 + ci * 7 + k,
    })),
  );
const courtyardShrubs: Boulder[] = [
  ...courtyardShrubClusters(459.7, 500, -1),
  ...courtyardShrubClusters(456.8, 540, -1),
  ...courtyardShrubClusters(453.9, 560, -1),
  ...courtyardShrubClusters(464.3, 580, 1),
  ...courtyardShrubClusters(467.2, 620, 1),
  ...courtyardShrubClusters(470.1, 640, 1),
  { u: -920.2, w: 457.0, size: [1.15, 0.28, 0.9], turn: 20, kind: "copper", seed: 701 },
  { u: -920.2, w: 467.0, size: [1.15, 0.28, 0.9], turn: 140, kind: "copper", seed: 702 },
];
const courtyardTufts: Tuft[] = [
  { u: -921.0, w: 458.7, h: 1.58, r: 0.78, copper: true, seed: 802 },
  { u: -917.3, w: 452.9, h: 1.82, r: 0.94, copper: true, seed: 803 },
  { u: -921.0, w: 465.3, h: 1.58, r: 0.78, copper: true, seed: 805 },
  { u: -917.3, w: 471.1, h: 1.82, r: 0.94, copper: true, seed: 806 },
  { u: -934.2, w: 458.4, h: 1.22, r: 0.58, copper: true, seed: 807 },
  { u: -929.4, w: 455.2, h: 1.36, r: 0.64, copper: true, seed: 808 },
  { u: -925.0, w: 459.4, h: 1.18, r: 0.55, copper: true, seed: 809 },
  { u: -934.2, w: 465.6, h: 1.22, r: 0.58, copper: true, seed: 810 },
  { u: -929.4, w: 468.8, h: 1.36, r: 0.64, copper: true, seed: 811 },
  { u: -925.0, w: 464.6, h: 1.18, r: 0.55, copper: true, seed: 812 },
];

const courtyardCircle = (u: number, w: number, r: number): [number, number][] =>
  Array.from({ length: 64 }, (_, i) => [u + r * Math.cos((2 * Math.PI * i) / 64), w + r * Math.sin((2 * Math.PI * i) / 64)]);
const courtyardCircleOuter = courtyardCircle(-920.5, 462, 5.8);
const courtyardCircleInner = courtyardCircle(-920.5, 462, 4.72);
const courtyardCircleMid = courtyardCircle(-920.5, 462, 3.8);
const courtyardCircleCore = courtyardCircle(-920.5, 462, 3.3);
const amenityPavilion: Volume = { u: [-907.8, -895.8], w: [526.2, 532.8], y0: 4.7, eave: 11.7, roof: "gable", ridge: 2.2, ridgeAlong: "u", roofColor: "stadiumCharcoal", facade: "brick_village_plain", groundFacade: "brick_village_plain", gableRake: true };
const amenityWestWing: Volume = { u: [-907.2, -896.2], w: [519, 526.2], y0: 4.7, eave: 10.65, roof: "gable", ridge: 1.55, ridgeAlong: "w", roofColor: "stadiumCharcoal", facade: "siding_village", groundFacade: "brick_village_plain", gableTone: "white", gableRake: true };
const amenityEastWing: Volume = { u: [-907.2, -896.2], w: [532.8, 539], y0: 4.7, eave: 10.65, roof: "gable", ridge: 1.55, ridgeAlong: "w", roofColor: "stadiumCharcoal", facade: "siding_village", groundFacade: "brick_village_plain", gableTone: "white", gableRake: true };
const amenityDeckY = 5.66;
const amenityDeck: [number, number][] = [[-929, 523], [-905, 523], [-905, 536], [-929, 536]];
const amenityPoolCoping: [number, number][] = [[-927.8, 526.35], [-927.15, 525.7], [-910.85, 525.7], [-910.2, 526.35], [-910.2, 532.85], [-910.85, 533.5], [-927.15, 533.5], [-927.8, 532.85]];
const amenityPoolTile: [number, number][] = [[-927.58, 526.42], [-927.12, 525.96], [-910.88, 525.96], [-910.42, 526.42], [-910.42, 532.78], [-910.88, 533.24], [-927.12, 533.24], [-927.58, 532.78]];
const amenityPoolWater: [number, number][] = [[-927.4, 526.62], [-927.07, 526.12], [-910.93, 526.12], [-910.6, 526.62], [-910.6, 532.58], [-910.93, 533.08], [-927.07, 533.08], [-927.4, 532.58]];

const amenityCheekSlabs: Slab[] = Array.from({ length: 10 }, (_, i): Slab[] => {
  const top = 6.22 + i * 0.26;
  const h = top - 5.66;
  const west: [number, number] = [526.2 - (i + 1) * 0.45, 526.2 - i * 0.45];
  const east: [number, number] = [532.8 + i * 0.45, 532.8 + (i + 1) * 0.45];
  return [west, east].flatMap((w): Slab[] => [
    { u: [-908.34, -907.82], w, y0: 5.66, h, facade: "brick_village_plain" },
    { u: [-908.12, -908.04], w, y0: top, h: 0.07, tone: "iron" },
  ]);
}).flat();

const amenityDetailSlabs: Slab[] = [
  { u: [-907.86, -907.8], w: [528.82, 530.18], y0: 5.66, h: 2.15, tone: "bensonDark" },
  { u: [-907.88, -907.78], w: [528.48, 528.82], y0: 5.66, h: 2.6, tone: "sage" },
  { u: [-907.88, -907.78], w: [530.18, 530.52], y0: 5.66, h: 2.6, tone: "sage" },
  { u: [-907.88, -907.78], w: [528.48, 530.52], y0: 8.03, h: 0.18, tone: "sage" },
  { u: [-907.96, -907.78], w: [527.15, 531.85], y0: 8.42, h: 0.16, tone: "limestone" },
  { u: [-908.31, -908.25], w: [528.95, 530.05], y0: 8.58, h: 1.12, tone: "glass" },
  { u: [-908.44, -908.34], w: [527.45, 531.55], y0: 8.73, h: 0.06, tone: "iron" },
  { u: [-908.44, -908.34], w: [527.45, 531.55], y0: 9.43, h: 0.06, tone: "iron" },
  ...[527.5, 527.95, 528.4, 528.85, 529.3, 529.75, 530.2, 530.65, 531.1, 531.5].map((w): Slab => ({ u: [-908.43, -908.35], w: [w - 0.025, w + 0.025], y0: 8.73, h: 0.72, tone: "iron" })),
  { u: [-907.65, -895.9], w: [526.16, 526.28], y0: 7.2, h: 4.1, facade: "siding_village" },
  { u: [-907.65, -895.9], w: [532.72, 532.84], y0: 7.2, h: 4.1, facade: "siding_village" },
  { u: [-900.28, -899.38], w: [527.08, 528.18], y0: 11.2, h: 3.15, facade: "brick_village_plain" },
  { u: [-900.38, -899.28], w: [526.98, 528.28], y0: 14.35, h: 0.16, tone: "limestone" },
];

const poolLounge = (u: number, w: number, flip = false): Slab[] => {
  const backPost: [number, number] = flip ? [w + 0.82, w + 0.88] : [w - 0.88, w - 0.82];
  return [
    { u: [u - 0.31, u + 0.31], w: [w - 0.78, w + 0.78], y0: amenityDeckY + 0.14, h: 0.055, tone: "bronze" },
    { u: [u - 0.34, u - 0.3], w: [w - 0.78, w + 0.78], y0: amenityDeckY + 0.1, h: 0.08, tone: "recBrown" },
    { u: [u + 0.3, u + 0.34], w: [w - 0.78, w + 0.78], y0: amenityDeckY + 0.1, h: 0.08, tone: "recBrown" },
    { u: [u - 0.3, u + 0.3], w: [w - 0.76, w - 0.72], y0: amenityDeckY, h: 0.17, tone: "recBrown" },
    { u: [u - 0.3, u + 0.3], w: [w + 0.72, w + 0.76], y0: amenityDeckY, h: 0.17, tone: "recBrown" },
    { u: [u - 0.28, u - 0.23], w: backPost, y0: amenityDeckY + 0.16, h: 0.42, tone: "recBrown" },
    { u: [u + 0.23, u + 0.28], w: backPost, y0: amenityDeckY + 0.16, h: 0.42, tone: "recBrown" },
  ];
};
const poolStairRailRamps: Ramp[] = [
  { u: [-908.38, -908.34], w: [521.7, 526.2], y: [8.82, 6.48], axis: "w", tone: "iron", canopyThickness: 0.025 },
  { u: [-907.86, -907.82], w: [521.7, 526.2], y: [8.82, 6.48], axis: "w", tone: "iron", canopyThickness: 0.025 },
  { u: [-908.38, -908.34], w: [532.8, 537.3], y: [6.48, 8.82], axis: "w", tone: "iron", canopyThickness: 0.025 },
  { u: [-907.86, -907.82], w: [532.8, 537.3], y: [6.48, 8.82], axis: "w", tone: "iron", canopyThickness: 0.025 },
];

const poolLoungeRamps: Ramp[] = [
  ...[-924.8, -922.8, -920.8, -918.8, -916.8].map((u): Ramp => ({ u: [u - 0.3, u + 0.3], w: [523.75, 524.35], y: [amenityDeckY + 0.82, amenityDeckY + 0.24], axis: "w", tone: "bronze", canopyThickness: 0.035 })),
  ...[-913.8, -911.6, -909.4, -907.8].map((u): Ramp => ({ u: [u - 0.3, u + 0.3], w: [535.65, 536.25], y: [amenityDeckY + 0.24, amenityDeckY + 0.82], axis: "w", tone: "bronze", canopyThickness: 0.035 })),
];

const poolLoungeSlabs: Slab[] = [
  ...[-924.8, -922.8, -920.8, -918.8, -916.8].flatMap((u) => poolLounge(u, 524.75)),
  ...[-913.8, -911.6, -909.4, -907.8].flatMap((u) => poolLounge(u, 535.25, true)),
];

const poolFenceSlabs: Slab[] = [
  ...[522.96, 536.04].flatMap((w): Slab[] => [
    { u: [-928.9, -905.1], w: [w - 0.025, w + 0.025], y0: amenityDeckY + 0.22, h: 0.025, tone: "iron" },
    { u: [-928.9, -905.1], w: [w - 0.03, w + 0.03], y0: amenityDeckY + 1.02, h: 0.03, tone: "iron" },
    ...[-928.7, -926.7, -924.7, -922.7, -920.7, -918.7, -916.7, -914.7, -912.7, -910.7, -908.7, -906.7, -905.3].map((u): Slab => ({ u: [u - 0.025, u + 0.025], w: [w - 0.025, w + 0.025], y0: amenityDeckY, h: 1.1, tone: "iron" })),
  ]),
  ...[-928.96, -905.04].flatMap((u): Slab[] => [
    { u: [u - 0.025, u + 0.025], w: [523, 527.1], y0: amenityDeckY + 1.02, h: 0.03, tone: "iron" },
    { u: [u - 0.025, u + 0.025], w: [532.1, 536], y0: amenityDeckY + 1.02, h: 0.03, tone: "iron" },
    ...[523.2, 525.2, 527, 532.2, 534.2, 535.8].map((w): Slab => ({ u: [u - 0.025, u + 0.025], w: [w - 0.025, w + 0.025], y0: amenityDeckY, h: 1.1, tone: "iron" })),
  ]),
];

const courtyardBench = (u: number, w: number, flip = false): Slab[] => {
  const back: [number, number] = flip ? [u + 0.2, u + 0.28] : [u - 0.28, u - 0.2];
  return [
    ...[-0.18, -0.06, 0.06, 0.18].map((offset): Slab => ({ u: [u + offset - 0.022, u + offset + 0.022], w: [w - 0.9, w + 0.9], rise: 0.42, h: 0.045, tone: "iron", onGround: true })),
    { u: back, w: [w - 0.9, w + 0.9], rise: 0.94, h: 0.055, tone: "iron", onGround: true },
    { u: back, w: [w - 0.9, w + 0.9], rise: 0.56, h: 0.035, tone: "iron", onGround: true },
    ...[-0.8, -0.64, -0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48, 0.64, 0.8].map((offset): Slab => ({ u: back, w: [w + offset - 0.018, w + offset + 0.018], rise: 0.52, h: 0.43, tone: "iron", onGround: true })),
    { u: [u - 0.2, u - 0.14], w: [w - 0.82, w - 0.76], rise: 0, h: 0.42, tone: "iron", onGround: true },
    { u: [u - 0.2, u - 0.14], w: [w + 0.76, w + 0.82], rise: 0, h: 0.42, tone: "iron", onGround: true },
    { u: [u + 0.14, u + 0.2], w: [w - 0.82, w - 0.76], rise: 0, h: 0.42, tone: "iron", onGround: true },
    { u: [u + 0.14, u + 0.2], w: [w + 0.76, w + 0.82], rise: 0, h: 0.42, tone: "iron", onGround: true },
  ];
};
const courtyardBenchSlabs: Slab[] = [
  ...courtyardBench(-922.2, 457.5),
  ...courtyardBench(-918.8, 457.5, true),
  ...courtyardBench(-922.2, 466.5),
  ...courtyardBench(-918.8, 466.5, true),
];

const garageDeckSlabs: Slab[] = [1.05, 4, 6.95, 9.9].flatMap((y): Slab[] => [
  { u: [-967.5, -937.7], w: [396.84, 396.94], y0: y, h: 1.35, tone: "iron" },
  { u: [-967.5, -937.7], w: [408.46, 408.56], y0: y, h: 1.35, tone: "iron" },
  { u: [-969.86, -969.76], w: [398.6, 406.8], y0: y, h: 1.35, tone: "iron" },
  { u: [-935.44, -935.34], w: [398.6, 406.8], y0: y, h: 1.35, tone: "iron" },
]);

const southCourtyardGable = { u: -954.35, w: 462, width: 6.8, eave: 13.25, rise: 2.25, above: 0.18, apex: 0.05, kneeler: [0.45, 0.2] as [number, number], foot: 0.1, tone: "limestone" as const };
const northCourtyardGable = { u: -913.65, w: 462, flip: true, width: 6.8, eave: 14.1, rise: 2.25, above: 0.18, apex: 0.05, kneeler: [0.45, 0.2] as [number, number], foot: 0.1, tone: "limestone" as const };


const courtWindow = (u: number, w: number, y: number, width: number, flip = false): FeatureWindow => ({
  u, w, y, width, height: width < 1 ? 2.05 : width > 1.55 ? 1.48 : 1.72, columns: 2, rows: 1, depth: 0.1, trim: 0.07, trimTone: "white", glassTone: "glass", flip,
});
const courtBalconyDoor = (u: number, w: number, y: number, flip = false): FeatureWindow => ({
  u, w, y: y + 0.06, width: 2.45, height: 2.22, columns: 3, depth: 0.2, trim: 0.12, trimTone: "white", glassTone: "glass", flip,
});

const amenityFeatureWindows: FeatureWindow[] = [
  { u: -907.86, w: 529.5, y: 8.45, width: 3.25, height: 2.6, arch: 1.15, columns: 1, depth: 0.24, trim: 0.14, trimTone: "brick", glassTone: "warmGlass", flip: true },
  ...[521.8, 524.1, 534.9, 537.2].map((w): FeatureWindow => ({ u: -907.26, w, y: 8.65, width: 1.7, height: 1.65, columns: 2, rows: 2, depth: 0.12, trim: 0.1, trimTone: "white", glassTone: "glass", flip: true })),
];

const courtyardWindowRows = [0.8, 3.85, 7.35, 10.85];
const courtyardBalconies = new Set(["3.85:462", "7.35:450", "7.35:462", "7.35:474", "10.85:442", "10.85:450", "10.85:462", "10.85:474", "10.85:482"]);
const courtyardWindowPositions = [438, 442, 446, 450, 456, 468, 474, 478, 482, 486];
const southGableVent: FeatureWindow = { u: -954.31, w: 462, y: 13.92, width: 0.55, height: 0.82, columns: 1, rows: 2, depth: 0.1, trimTone: "white", glassTone: "towerGlassPale" };
const northGableVent: FeatureWindow = { u: -913.69, w: 462, y: 14.12, width: 0.55, height: 0.82, columns: 1, rows: 2, depth: 0.1, trimTone: "white", glassTone: "towerGlassPale", flip: true };

const courtyardGroundOpenings = new Set([442, 450, 468, 478, 486]);
const courtyardSkippedOpenings = new Set(["3.85:438", "3.85:446", "3.85:474", "3.85:482", "7.35:438", "7.35:446", "7.35:468", "7.35:482", "10.85:438", "10.85:446", "10.85:474", "10.85:478"]);
const courtWidth = (w: number): number => w === 456 || w === 468 ? 0.72 : w === 438 || w === 446 || w === 474 || w === 482 ? 1.36 : 1.04;
const southCourtWindows: FeatureWindow[] = courtyardWindowRows.flatMap((y) => courtyardWindowPositions.flatMap((w) =>
  (courtyardBalconies.has(`${y}:${w}`) || courtyardSkippedOpenings.has(`${y}:${w}`) || (y === 0.8 && !courtyardGroundOpenings.has(w))) ? [] : [courtWindow(-954.86, w, y, courtWidth(w))],
));
const northCourtyardWindowRows = [3.8, 6.7, 9.6, 12.3];
const northCourtyardBalconies = new Set(["6.7:462", "9.6:450", "9.6:462", "9.6:474", "12.3:442", "12.3:450", "12.3:462", "12.3:474", "12.3:482"]);
const northCourtyardSkippedOpenings = new Set(["6.7:438", "6.7:446", "6.7:474", "6.7:482", "9.6:438", "9.6:446", "9.6:468", "9.6:482", "12.3:438", "12.3:446", "12.3:474", "12.3:478"]);
const northCourtWindows: FeatureWindow[] = northCourtyardWindowRows.flatMap((y) => courtyardWindowPositions.flatMap((w) =>
  (northCourtyardBalconies.has(`${y}:${w}`) || northCourtyardSkippedOpenings.has(`${y}:${w}`) || (y === 3.8 && !courtyardGroundOpenings.has(w))) ? [] : [courtWindow(-913.14, w, y, courtWidth(w), true)],
));
const southCourtBalconyDoors: FeatureWindow[] = [
  courtBalconyDoor(-954.31, 462, 3.25),
  ...[450, 474].map((w) => courtBalconyDoor(-954.88, w, 6.75)),
  courtBalconyDoor(-954.31, 462, 6.75),
  ...[442, 450, 474, 482].map((w) => courtBalconyDoor(-954.88, w, 10.25)),
];
const courtCenterDoor = (u: number, w: number, y: number): FeatureWindow => ({
  u, w, y: y + 0.06, width: 4.55, height: 2.22, columns: 4, depth: 0.2, trim: 0.1, trimTone: "white", glassTone: "towerGlassPale", flip: true,
});
const northCourtBalconyDoors: FeatureWindow[] = [
  courtCenterDoor(-913.69, 462, 5.8),
  ...[450, 474].map((w) => courtBalconyDoor(-913.12, w, 6.75, true)),
  courtCenterDoor(-913.69, 462, 8.7),
  ...[442, 450, 474, 482].map((w) => courtBalconyDoor(-913.12, w, 10.25, true)),
];

const southCenterUpperWindow: FeatureWindow = courtBalconyDoor(-954.31, 462, 10.25);
const northCenterUpperWindow: FeatureWindow = courtCenterDoor(-913.69, 462, 11.4);

const courtSideWindow = (u: number, w: number, y: number, flip = false): FeatureWindow => ({
  u, w, y, width: 1.65, height: 1.45, columns: 2, depth: 0.1, trimTone: "white", glassTone: "towerGlass", axis: "w", flip,
});
const courtSideBalconyDoor = (u: number, w: number, y: number, flip = false): FeatureWindow => ({
  u, w, y: y + 0.06, width: 2.0, height: 2.2, columns: 3, depth: 0.14, trimTone: "white", glassTone: "towerGlassPale", axis: "w", flip,
});
const courtyardSidePositions = [-953.5, -950.75, -948, -945.25, -942.5, -939.75, -937, -934.25, -931.5, -928.75, -926];
const courtyardSideBalconies = new Set([-950.75, -942.5, -934.25, -926]);
const courtyardSideWindows: FeatureWindow[] = courtyardWindowRows.flatMap((y) => courtyardSidePositions.flatMap((u) => {
  if (y > 3 && courtyardSideBalconies.has(u)) return [];
  return [
    courtSideWindow(u, 437, y),
    courtSideWindow(u, 487, y, true),
  ];
}));
const courtyardSideBalconyDoors: FeatureWindow[] = [...courtyardSideBalconies].flatMap((u) => [6.75, 10.25].flatMap((y) => [
  courtSideBalconyDoor(u, 437, y),
  courtSideBalconyDoor(u, 487, y, true),
]));
const courtyardSideBalconySlabs: Slab[] = [...courtyardSideBalconies].flatMap((u) => [6.75, 10.25].flatMap((y) => [
  ...apartmentBalcony(u, 437, y, 1),
  ...apartmentBalcony(u, 487, y, -1),
]));

southApartmentSlabs.push(...courtyardSideBalconySlabs);

const apartmentMassing = (volumes: Volume[], slabs: Slab[], gable: typeof southCourtyardGable): Massing => ({ grid: 7.4, baseH: 0, volumes, slabs, parapetGables: [gable] });

export const VILLAGE_SITES: Record<string, Override> = {
  "way/544597184": exterior("townhomes-west", "F7", "siding_village", 2, {
    ...westTownEntry,
    baseH: 0,
    slabs: [...(westTownEntry.slabs ?? []), ...westTownOpenings.slabs],
    shrubs: westTownOpenings.shrubs,
    walks: [...(westTownEntry.walks ?? []), ...townWalks(west, westTownVolumes)],
    featureWindows: westTownOpenings.featureWindows,
    volumes: splitTownVolumes(west, westTownVolumes, [8.1, 8.2, 8.5, 8.2], [1.6, 1.6, 1.95, 1.65]),
  }),
  "way/544597185": exterior("townhomes-south", "F7", "siding_village", 2, {
    ...southTownEntry,
    baseH: 0,
    slabs: [...(southTownEntry.slabs ?? []), ...southTownOpenings.slabs],
    shrubs: southTownOpenings.shrubs,
    walks: [...(southTownEntry.walks ?? []), ...townWalks(south, southTownVolumes)],
    featureWindows: southTownOpenings.featureWindows,
    volumes: splitTownVolumes(south, southTownVolumes, [6.9, 7.7], [1.65, 1.55]),
  }),
  "way/544597188": exterior("townhomes-east", "F7", "siding_village", 2, {
    ...eastTownEntry,
    baseH: 0,
    slabs: [...(eastTownEntry.slabs ?? []), ...eastTownOpenings.slabs],
    shrubs: eastTownOpenings.shrubs,
    walks: [...(eastTownEntry.walks ?? []), ...townWalks(east, eastTownVolumes)],
    featureWindows: eastTownOpenings.featureWindows,
    volumes: splitTownVolumes(east, eastTownVolumes, [8, 7.7, 8.8, 7.7], [2.05, 1.8, 1.45, 1.65]),
  }),
  "way/544597190": exterior("townhomes-north", "F7", "siding_village", 2, {
    ...northTownEntry,
    baseH: 0,
    slabs: [...(northTownEntry.slabs ?? []), ...northTownOpenings.slabs],
    shrubs: northTownOpenings.shrubs,
    walks: [...(northTownEntry.walks ?? []), ...townWalks(north, northTownVolumes)],
    featureWindows: northTownOpenings.featureWindows,
    volumes: splitTownVolumes(north, northTownVolumes, [7.5, 7.7, 7.5], [1.9, 1.95, 1.95]),
  }),
  "way/544597192": exterior("townhomes-north-narrow", "F7", "siding_village", 2, {
    grid: northNarrow.grid,
    baseH: 0,
    slabs: northNarrowTownOpenings.slabs,
    shrubs: northNarrowTownOpenings.shrubs,
    walks: townWalks(northNarrow, northNarrowTownVolumes),
    featureWindows: northNarrowTownOpenings.featureWindows,
    volumes: splitTownVolumes(northNarrow, northNarrowTownVolumes, [7.4, 7.55], [1.45, 1.95]),
  }),
  "way/544597191": exterior("townhomes-center-stepped", "F7", "siding_village", 2, {
    grid: centralStepped.grid,
    baseH: 0,
    slabs: centralTownOpenings.slabs,
    shrubs: centralTownOpenings.shrubs,
    walks: townWalks(centralStepped, centralTownVolumes),
    featureWindows: centralTownOpenings.featureWindows,
    volumes: splitTownVolumes(centralStepped, centralTownVolumes, [7.4, 7.55, 7.35], [1.95, 2.05, 1.3]),
  }),
  "way/544597186": exterior("townhomes-southeast", "F7", "siding_village", 2, {
    grid: southeast.grid,
    baseH: 0,
    slabs: southeastTownOpenings.slabs,
    shrubs: southeastTownOpenings.shrubs,
    walks: townWalks(southeast, southeastTownVolumes),
    featureWindows: southeastTownOpenings.featureWindows,
    volumes: splitTownVolumes(southeast, southeastTownVolumes, [7.4, 7.55, 7.6], [2.05, 2.05, 1.45]),
  }),
  "way/544597189": exterior("townhomes-northeast", "F7", "siding_village", 2, {
    grid: northeast.grid,
    baseH: 0,
    slabs: northeastTownOpenings.slabs,
    shrubs: northeastTownOpenings.shrubs,
    walks: townWalks(northeast, northeastTownVolumes),
    featureWindows: northeastTownOpenings.featureWindows,
    volumes: splitTownVolumes(northeast, northeastTownVolumes, [7.45, 7.55], [2.05, 1.95]),
  }),
  "way/730806661": exterior("village-garage", "F6", "concrete_village_garage", 4, {
    grid: villageGarage.grid,
    volumes: [
      villageGarage.flat(-17.2, 17.2, -5.8, 5.8, 11.8, { floors: 4, coping: true, copingWidth: 0.35, roofColor: "stadiumCharcoal" }),
      villageGarage.plant(12, 17, -5, 0, 11.8, 14.7),
      villageGarage.plant(-17, -12, 2, 5.5, 11.8, 14.3),
    ],
    slabs: garageDeckSlabs,
  }),
  "way/234871499": {
    family: "F3", recipe: "village-south-apartments", levels: 3, wall: "brick_college", trim: "limestone",
    massing: {
      ...apartmentMassing(southApartmentVolumes, southApartmentSlabs, southCourtyardGable),
      doors: [{ u: -954.31, w: 462, y: 0.35, width: 2.2, height: 2.35, glazed: true, storefront: true, sidelightWidth: 0.55, visual: false }],
      featureWindows: [...southExteriorDoors, ...southExteriorWindows, ...southCourtWindows, ...southCourtBalconyDoors, southCenterUpperWindow, ...courtyardSideWindows, ...courtyardSideBalconyDoors, southGableVent],
      pavements: [{ tone: "asphalt" as const, points: [[-974, 510.35], [-925, 510.35], [-925, 519.4], [-974, 519.4]] }, ...southParkingStripes.map((points) => ({ tone: "white" as const, points, layer: 2 }))],
    },
    confidence: "low", needsPhoto: true, parts: [],
    notes: "OSM footprint massing simplified into a U-shaped court block. Red brick outside, pale courtyard siding, black balconies and pale stair strips are verified; exact 3 versus 4 level count remains unresolved. Pool clubhouse geometry is a low-confidence manual aerial digitization.",
  },
  "way/234871500": {
    family: "F3", recipe: "village-north-apartments", levels: 3, wall: "brick_college", trim: "limestone",
    massing: {
      ...apartmentMassing(northApartmentVolumes, northApartmentSlabs, northCourtyardGable),
      doors: [{ u: -913.69, w: 462, y: 0.35, width: 2.2, height: 2.35, flip: true, glazed: true, storefront: true, sidelightWidth: 0.55, visual: false }, { u: -907.86, w: 529.08, y: 5.66, width: 0.92, height: 2.05, flip: true, paint: "navy" }],
      featureWindows: [...northExteriorDoors, ...northExteriorWindows, ...northCourtWindows, ...northCourtBalconyDoors, northCenterUpperWindow, northGableVent, ...amenityFeatureWindows],
      signs: [{ u: -907.88, w: 531.2, y0: 5.95, width: 1.65, height: 1.7, flip: true, text: "POOL RULES", subtitle: "NO LIFEGUARD", bg: "#f2eee4", fg: "#343638", fontScale: 0.62 }],
      volumes: [...northApartmentVolumes, amenityPavilion, amenityWestWing, amenityEastWing],
      slabs: [...northApartmentSlabs, ...amenityDetailSlabs, ...amenityCheekSlabs, ...poolLoungeSlabs, ...poolFenceSlabs, ...courtyardBenchSlabs],
      ramps: [...poolStairRailRamps, ...poolLoungeRamps],
      boulders: courtyardShrubs,
      pavements: [
        { tone: "asphalt" as const, points: [[-917, 510.35], [-893, 510.35], [-893, 519.4], [-917, 519.4]] },
        ...northParkingStripes.map((points) => ({ tone: "white" as const, points, layer: 2 })),
        { tone: "paving" as const, points: amenityDeck, y: amenityDeckY, foundation: true as const, finish: "jointed" as const },
        { tone: "redBrick" as const, points: amenityPoolCoping, y: amenityDeckY + 0.08 },
        { tone: "villagePoolTile" as const, points: amenityPoolTile, y: amenityDeckY + 0.09 },
        { tone: "villagePool" as const, points: amenityPoolWater, y: amenityDeckY + 0.1 },
        ...courtyardWalks.map((points) => ({ tone: "promenade" as const, points })),
        ...courtyardNorthBorders.map((points) => ({ tone: "redBrick" as const, points })),
        ...courtyardSouthBorders.map((points) => ({ tone: "redBrick" as const, points })),
        { tone: "mulch" as const, points: courtyardBedWest },
        { tone: "mulch" as const, points: courtyardBedEast },
        { tone: "redBrick" as const, points: courtyardCircleOuter, layer: 2 },
        { tone: "paving" as const, points: courtyardCircleInner, layer: 3 },
        { tone: "redBrick" as const, points: courtyardCircleMid, layer: 4 },
        { tone: "paving" as const, points: courtyardCircleCore, layer: 5 },
      ],
      tufts: [
        ...courtyardTufts,
      ],
      patioTables: [
        { u: -918, w: 535.2, y: amenityDeckY + 0.02, tone: "iron" as const, shade: "teal" as const },
        { u: -927.1, w: 534.7, y: amenityDeckY + 0.02, tone: "iron" as const, shade: "teal" as const },
        { u: -906.9, w: 524.5, y: amenityDeckY + 0.02, tone: "iron" as const, shade: "teal" as const },
        { u: -909.2, w: 527.4, y: amenityDeckY + 0.02, tone: "iron" as const },
        { u: -909.2, w: 531.6, y: amenityDeckY + 0.02, tone: "iron" as const },
      ],
    },
    confidence: "low", needsPhoto: true, parts: [],
    notes: "OSM footprint massing simplified into an elongated court block. Red brick outside, pale courtyard siding, black balconies and pale stair strips are verified; exact 3 versus 4 level count remains unresolved.",
  },
  // This is the narrow projecting return at Zeppos, not a detached house.
  "way/1389195623": exterior("staff-apartment", "F10", "brick_rothschild", 5, {
    ...staff.entry("north", [1.8, 0], 0.32, [[8.4, -0.3]], 1.35, 2.65, 0),
    volumes: [{ ...staff.roof(-1.6, 1.8, -4.3, 4.3, 22.2, 2.1, "gable"), floors: 5, brickDiaper: true }],
    featureWindows: [4.3, 8.5, 12.7, 16.9].flatMap(y => [-2.4, 0, 2.4].map(offset => ({
      u: -403.2, w: -104 + offset, y, width: 1.24, height: 2.18, columns: 2, profile: "sash" as const,
    }))),
  }),
};

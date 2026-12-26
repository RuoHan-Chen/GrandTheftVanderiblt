import type { Fence, GroundPaint, Massing, Pavement, Slab, Stair, Volume } from "./buildingSpecs";
import { ESB_PATIO, esbGarland } from "./esbGarland";
import { esbRoof } from "./esbRoof";
import { esbSouth, esbYard } from "./esbSouth";
import { ESB_STONE, rail, strip } from "./esbWalls";
import { box, clockwise, planVolume, type Plan } from "./wallBands";

// Science and Engineering Building with The Wond'ry (way/461630342), grid 8: u runs north, w runs east. esbSouth.ts is the Highland block,
// esbNorth.ts the brick bow, esbGarland.ts the glass corner and pavilion, esbRoof.ts the plant. This file holds the wing and the site.

/** The 25th Avenue stair and its landing run 20 degrees off the grid, square to the end of the retaining wall. */
const TURN = 20.2, HEAD: [number, number] = [-622.75, -230.85];
const along = (d: number, side = 0): [number, number] => {
  const a = TURN * Math.PI / 180;
  return [HEAD[0] - Math.cos(a) * d - Math.sin(a) * side, HEAD[1] - Math.sin(a) * d + Math.cos(a) * side];
};
const LANDING = 2.3;

function site(): { volumes: Volume[]; slabs: Slab[]; stairs: Stair[]; fences: Fence[]; pavements: Pavement[]; groundPaint: GroundPaint[]; boulders: NonNullable<Massing["boulders"]> } {
  const patio: Plan = [[-600, -228.35], [-621, -236], [-623.1, -229.2], [-622.4, -227], [-611, -224], [-603, -201.4], [-602.4, -207], [-603, -213], [-602.8, -219], [-602.1, -224.4]];
  const run = (from: number, to: number, side: number): Slab => {
    const [u, w] = along((from + to) / 2, side), half = (to - from) / 2;
    return { u: [u - half, u + half], w: [w - 0.17, w + 0.17], turn: TURN, y0: -1, h: LANDING + 1.3, tone: ESB_STONE };
  };
  const deck = along(5.75);
  // Aggregate bands across the plaza, traced on the Street View frame of February 2025.
  const bands: Plan[] = [
    [[-572.8, -194.4], [-585.2, -192.4]], [[-573.6, -193.9], [-573.6, -190.9], [-572.6, -188.9]], [[-572.6, -188.7], [-573.7, -186.2], [-572.6, -183.7], [-572.6, -177.7]],
    [[-572.8, -184], [-577.8, -184.1]], [[-578.2, -184.9], [-578.3, -192.9]], [[-579.4, -182.2], [-581.4, -174.6]], [[-581, -184.8], [-584.6, -186.4]],
  ];
  return {
    volumes: [
      planVolume(patio, ESB_PATIO, { solidWall: ESB_STONE }),
      // Garden wall in front of the pavilion, following its curve down to the lawn.
      planVolume(strip([[-586.9, -214.3], [-583.7, -207.6], [-581.8, -202.7], [-581, -197.4], [-580.5, -193.8]], 0.35), 3.9, { solidWall: ESB_STONE }),
    ],
    slabs: [
      { u: [deck[0] - 3.45, deck[0] + 3.45], w: [deck[1] - 1.35, deck[1] + 1.35], turn: TURN, y0: -1, h: LANDING + 1, tone: "patio" },
      run(-0.4, 9.2, -1.5), run(-0.4, 9.2, 1.5),
      // Tree pits of the plaza.
      ...([[-579.5, -183.6], [-581.5, -173], [-586.4, -160.5]] as const).map(([u, w], i): Slab => ({ u: [u - 1.3, u + 1.3], w: [w - 1.3, w + 1.3], turn: [0, 6, 14][i]!, onGround: true, h: 0.05, tone: "mulch" })),
    ],
    stairs: [
      { u: HEAD[0], w: HEAD[1], turn: TURN, flip: true, width: 2.7, y0: LANDING, rise: ESB_PATIO - LANDING, landing: 0.3, light: true, rails: true },
      { u: along(9)[0], w: along(9)[1], turn: TURN, flip: true, width: 2.7, y0: 0.45, rise: LANDING - 0.45, landing: 0.3, light: true, rails: true },
      // Steps down from the yard's service door to Highland.
      { u: -636.2, w: -215.4, flip: true, width: 2.6, y0: 1.75, rise: 2.2, landing: 1, light: true, rails: true },
      // A few steps up from the Highland walk to the lobby doors.
      { u: -626.7, w: -157.5, flip: true, width: 3.2, y0: 1.75, rise: 2.5, landing: 1.2, light: true, rails: true },
    ],
    fences: [
      rail([[-600.2, -228.7], [-620.8, -235.8], along(0.2, -1.5)], ESB_PATIO), rail([[-622.9, -229.3], [-622.4, -228.8]], ESB_PATIO),
      rail([along(2.6, -1.5), along(9, -1.5)], LANDING + 0.3), rail([along(2.6, 1.5), along(9, 1.5)], LANDING + 0.3),
    ],
    pavements: [
      { points: [[-572.6, -194.3], [-581, -193.6], [-586, -193], [-586, -174], [-588, -172], [-593, -162.6], [-593, -154.4], [-575, -154.4], [-572.6, -160]], tone: "patio" },
      { points: [[-600.6, -230.4], [-600, -237], [-606, -238], [-621, -238.4], [-631.5, -238.2], [-629, -235.4], [-621.6, -236.6]], tone: "mulch" },
    ],
    groundPaint: bands.map((path) => ({ points: clockwise(strip(path, 0.42)), tone: "libraryAggregate", layer: 1 })),
    boulders: [[-605.8, -236.6, 1.5, 0.6], [-613.4, -237, 1.4, 1], [-621.8, -237.5, 1.7, 0.7], [-632.6, -238.8, 1.6, 0.6], [-638.4, -234.4, 1.7, 0.8]]
      .map(([u, w, wide, high], i) => ({ u: u!, w: w!, size: [wide! * 0.7, high!, wide!] as [number, number, number], turn: 20 + i * 13, kind: i % 2 ? "karst" as const : "limestone" as const, seed: 461 + i })),
  };
}

const garland = esbGarland(), south = esbSouth(), yard = esbYard(), roof = esbRoof(), ground = site();

export const SCIENCE_ENGINEERING: Massing = {
  grid: 8,
  baseH: 0,
  bayWidth: 3,
  volumes: [
    ...south.volumes, ...garland.volumes, ...yard.volumes, ...ground.volumes, ...roof.volumes,
    // Wing to Olin Hall, and the link between the drum and the tower (lidar 13.4 m).
    box([-626.7, -592.9], [-162.6, -154], 13.4, { solidWall: ESB_STONE, roofColor: "uclubGravel" }),
    box([-601.6, -592.5], [-174.5, -162.5], 13.4, { solidWall: ESB_STONE, roofColor: "uclubGravel" }),
    box([-592.9, -592.2], [-155.4, -154], 13.6, { solidWall: ESB_STONE }),
  ].map((v) => v.outline ? { ...v, outline: clockwise(v.outline) } : v),
  windowCuts: [...garland.windowCuts, ...south.windowCuts],
  wallBands: [
    ...garland.wallBands, ...south.wallBands,
    { path: [[-592.9, -159.7], [-592.9, -155.4]], y: [3.6], h: 7, glass: "night", calm: 0.85, frame: "silver", pitch: 1.4, rails: [2.95] },
    { path: [[-592.9, -162.5], [-592.9, -159.7]], y: [6.55], h: 4.05, glass: "night", calm: 0.85, frame: "silver", pitch: 1.4 },
  ],
  tubes: [...garland.tubes, ...south.tubes, ...yard.tubes, ...roof.tubes],
  slabs: [
    ...garland.slabs, ...south.slabs, ...yard.slabs, ...roof.slabs, ...ground.slabs,
    // Two thin piers hold up the sloping hood over the way in.
    ...[-159.4, -157.6].map((w): Slab => ({ u: [-592.6, -592], w: [w - 0.25, w + 0.25], y0: 2.5, h: 9, tone: ESB_STONE })),
  ],
  // The hood rises from the drum toward Olin.
  ramps: [{ u: [-593, -591.9], w: [-162.6, -154.4], y: [12.2, 13.6], axis: "w", canopyThickness: 2.4, tone: ESB_STONE }],
  doors: [
    { name: "wondry", u: -592.9, w: -160.9, y: 3.65, width: 2, height: 2.6, glazed: true, storefront: true },
    { name: "patio", u: -609, w: -225.5, axis: "w", flip: true, y: ESB_PATIO, width: 1.4, height: 2.7, glazed: true },
    { name: "south", u: -636, w: -220.3, flip: true, y: 0.9, width: 1.1, height: 2.3 },
    // The lobby's Highland Ave entrance (100B): glass doors in the arch at the south end of the link to Olin.
    { name: "highland", u: -626.7, w: -157.5, flip: true, y: 4.25, width: 2.8, height: 2.6, glazed: true, storefront: true },
  ],
  fences: ground.fences,
  stairs: ground.stairs,
  pavements: ground.pavements,
  groundPaint: ground.groundPaint,
  boulders: ground.boulders,
};

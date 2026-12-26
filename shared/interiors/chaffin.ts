// Chaffin Place flats (buildings C and F): one two bedroom apartment behind the fitted front door of each.
// Walls, doors and windows are measured from the housing office's 3D tour of a flat. The tour shows the mirrored unit with the
// kitchen at the front, so the kitchen's place, the dining nook and the furniture follow the user's own video and photos.
// Seen in neither: the furniture of the front bedroom, copied from the rear one.
import type { InteriorPlan, PlanFixture, PlanFloor, PlanPoint, PlanPrism, PlanWall } from "../interiorPlan";
import {
  AS_DRAWN, BLACK, BODY, BRONZE, CEILING, COUNTER, CREAM, GLASS, HALF, IRON, LAMP, LEATHER, MAPLE, OAK, PULL, STEEL, TABLE, TILE,
  WALL, WEAVE, WEAVE_DARK, WHITE, bed, bedroomWindow, behindDoor, bin, blinds, box, cabinetX, ceiling, deskChair, detectors,
  diningChair, doorX, doorY, drawers, drop, fridge, frontDoor, kitchenRun, ladder, louvered, lowTable, mirrored, planks, point, py,
  rect, repeat, seat, sofa, tiles, tub, vanity, wallTrim, wallX, wallY, type Color, type Hand, type Span,
} from "./chaffinParts";

const FRONT = -0.58, REAR = 8.21, SIDE = 3.09, DIVIDER = -0.66;
const BED_FRONT = -1.815, BED_REAR = 9.745, BED_SIDE = -4.44;
const KITCHEN = { x0: 1.97, x1: 5.1, y0: 0.51, y1: 1.21 } as const;
const DOOR_Y = -0.02;

const REAR_ROOM = AS_DRAWN, FRONT_ROOM = mirrored(7.94);

const CLOSETS: readonly Span[] = [[-2.62, -1.84], [-3.36, -2.8], [-4.34, -3.54]]; // closet, vanity, closet
const bedroomWalls = ({ X }: Hand): PlanWall[] => [
  ...[-1.72, -2.72, -3.45].map((y) => wallX(y, X(5.39, 6.2))),
  wallY(X(6.2, 6.2)[0], [BED_SIDE, -1.72], CLOSETS.map((y) => doorY(y))),
];

const walls: PlanWall[] = [
  wallY(FRONT, [DIVIDER, SIDE], [{ kind: "exit", name: "Front door", a: py(DOOR_Y - 0.48), b: py(DOOR_Y + 0.48), out: "left" }]),
  wallY(REAR, [DIVIDER, SIDE]),
  wallX(SIDE, [FRONT, REAR]),
  wallX(DIVIDER, [BED_FRONT, BED_REAR], [doorX([3.55, 4.4])]),
  wallX(BED_SIDE, [BED_FRONT, BED_REAR]),
  wallY(BED_FRONT, [BED_SIDE, DIVIDER]),
  wallY(BED_REAR, [BED_SIDE, DIVIDER]),
  // Kitchen block: doorway to the dining nook, coat closet on the hall side.
  wallY(KITCHEN.x0, [KITCHEN.y0, SIDE], [doorY([1.33, 2.17])]),
  wallY(KITCHEN.x1, [KITCHEN.y0, SIDE]),
  wallX(KITCHEN.y0, [KITCHEN.x0, KITCHEN.x1], [doorX([4.08, 4.92], "Closet")]),
  wallX(KITCHEN.y1, [3.85, KITCHEN.x1]),
  wallY(3.85, [KITCHEN.y0, KITCHEN.y1]),
  // Bedroom hall, bathroom and the closets off them.
  wallY(2.56, [BED_SIDE, DIVIDER], [doorY([-1.61, -0.77], "Bedroom")]),
  wallY(5.39, [BED_SIDE, DIVIDER], [doorY([-1.61, -0.77], "Bedroom")]),
  wallX(-1.72, [2.56, 5.39], [doorX([2.7, 3.54], "Bathroom")]),
  wallY(3.73, [BED_SIDE, -1.72], [doorY([-3.76, -2.88], "Toilet")]),
  wallX(-2.84, [3.73, 5.39]),
  ...bedroomWalls(REAR_ROOM), ...bedroomWalls(FRONT_ROOM),
];

const bedroomFixtures = (hand: Hand): PlanFixture[] => {
  const { X, side } = hand, wall = BED_REAR - HALF, inner = DIVIDER - HALF, far = BED_SIDE + HALF;
  return [
    ...ceiling(X(5.44, wall), [far, inner], [[hand === REAR_ROOM ? 4 : 2, 3]]),
    ...bedroomWindow(hand, wall, [-2.4, -0.88], false),
    // Bed on the door wall with a double dresser under it, and the high bed in the far corner with its own dresser.
    ...bed(hand, [7.6, 9.66], [inner - 0.99, inner - 0.04], 1.02, 1.5, "low"),
    ...drawers(X(7.72, 9.2), [inner - 0.84, inner - 0.3], 0.78, 3, "top", MAPLE, 2),
    ...bed(hand, [7.6, 9.66], [far + 0.04, far + 0.99], 1.5, 1.56, "high"),
    ...drawers(X(7.72, 8.5), [far + 0.12, far + 0.84], 0.78, 3, "bottom", OAK),
    // Two desks under the window.
    box(X(9.08, 9.66), [-3.34, -2.4], 0.71, 0.04, OAK, "solid"),
    ...drawers(X(9.12, 9.64), [-2.8, -2.42], 0.71, 3, side("left"), OAK),
    box(X(9.12, 9.16), [-3.32, -2.8], 0.58, 0.13, OAK), box(X(9.1, 9.64), [-3.34, -3.3], 0, 0.71, OAK),
    box(X(9.08, 9.66), [-2.36, -1.76], 0.71, 0.035, TABLE, "solid"),
    ...[-2.36, -1.8].map((y) => box(X(9.1, 9.64), [y, y + 0.04], 0, 0.71, TABLE)),
    ...deskChair(hand, 8.98, -3.05), ...deskChair(hand, 8.98, -2.06),
    // Two open closets with a dressing table and mirror between them.
    ...[CLOSETS[0]!, CLOSETS[2]!].flatMap(([a, b]) => [box(X(5.44, 5.98), [a - 0.05, b + 0.05], 1.74, 0.03, WHITE), box(X(5.74, 5.77), [a - 0.05, b + 0.05], 1.62, 0.03, BRONZE)]),
    ...drawers(X(5.44, 6.06), [-3.39, -2.78], 0.78, 4, side("right"), WHITE),
    box(X(5.44, 6.1), [-3.4, -2.77], 0.78, 0.04, WHITE), box(X(5.44, 5.46), [-3.4, -2.77], 0.82, 0.1, WHITE),
    box(X(5.44, 5.455), [-3.38, -2.79], 0.94, 0.98, GLASS), box(X(5.62, 5.88), [-3.2, -2.96], 1.98, 0.09, LAMP, "glow"), box(X(5.61, 5.89), [-3.21, -2.95], 2.05, 0.06, BLACK),
    box(X(6.3, 6.52), [-3.26, -2.9], 0, 0.36, [0.1, 0.06, 0.05, 1]),
    box(X(6.25, 6.262), [-2.45, -1.95], 2.2, 0.17, [0.24, 0.18, 0.14, 1]),
  ];
};
const K0 = KITCHEN.x0 + HALF, K1 = KITCHEN.x1 - HALF, KS = SIDE - HALF, KY = KITCHEN.y1 + HALF;
const kitchen: PlanFixture[] = [
  ...kitchenRun(AS_DRAWN, K0, K1, KS),
  // Short counter on the other side of the range.
  box([4.44, K1], [KY, 1.62], 0.09, 0.79, BODY, "solid"), box([4.41, K1], [KY, 1.63], 0.88, 0.04, COUNTER), box([4.425, 4.44], [1.29, 1.6], 0.12, 0.55, WHITE), box([4.425, 4.44], [1.29, 1.6], 0.7, 0.16, WHITE), box([4.41, 4.425], [1.38, 1.52], 0.77, 0.03, PULL),
  // Refrigerator and tall pantry in the recess behind the hall wall.
  ...fridge([K0 + 0.06, 2.8], [KITCHEN.y0 + HALF, 1.24], "bottom"), box([K0, 2.82], [KITCHEN.y0 + HALF, 1.2], 1.78, CEILING - 1.78, BODY),
  box([2.84, 3.8], [KITCHEN.y0 + HALF, 1.22], 0, CEILING, BODY, "solid"), ...cabinetX([2.86, 3.78], 1.22, 1, 0.08, 2.05, 2, 1),
  ...ceiling([K0, K1], [KY, KS], [[1, 1], [2, 1], [3, 1]]),
];

const BX = 2.61, BY = BED_SIDE + HALF;
const bathroom: PlanFixture[] = [
  ...vanity([BX, 3.68], BY, 1),
  // Toilet roll and the two rubber ducks by the sink.
  box([BX + 0.14, BX + 0.25], [BY + 0.2, BY + 0.31], 0.84, 0.11, WHITE), ...[[0.36, 0.26], [0.4, 0.36]].flatMap(([a, b]) => [box([BX + a!, BX + a! + 0.05], [BY + b!, BY + b! + 0.04], 0.84, 0.03, [0.95, 0.76, 0.1, 1]), box([BX + a! + 0.03, BX + a! + 0.055], [BY + b! + 0.005, BY + b! + 0.035], 0.868, 0.025, [0.95, 0.76, 0.1, 1])]),
  box([BX + 0.03, BX + 0.05], [-3.55, -2.95], 1.5, 0.025, STEEL), box([3.63, 3.65], [-2.6, -2.1], 1.5, 0.025, STEEL),
  ...bin([BX + 0.03, BX + 0.28], [-3.1, -2.75]), ...bin([BX + 0.03, BX + 0.28], [-2.7, -2.32]),
  ...ceiling([BX, 3.68], [BY, -1.77], [[0, 2]]),
  // Toilet room: small square tiles, and the tub across the end behind a curtain.
  ...tiles([3.78, 5.34], [BY, -2.89]), ...tub([4.66, 5.34], [BY, -2.89]),
  box([4.68, 4.71], [BY, -2.89], 1.98, 0.025, STEEL), ...repeat(5, (i) => box([4.65 + (i % 2) * 0.03, 4.69 + (i % 2) * 0.03], [BY + 0.02 + i * 0.07, BY + 0.09 + i * 0.07], 0.2, 1.78, i % 2 ? WHITE : TILE)),
  seat([4.1, 4.4], [-3.94, -3.64], 0.38, 0.03, WHITE, "bottom"), box([4.0, 4.3], [-3.6, -3.3], CEILING - 0.05, 0.05, LAMP, "glow"),
];
/** The pipe chase across the corner of the toilet room, with the toilet standing square to it. */
const diagonal = (along: number, across: number): PlanPoint => point(4.02 + (along - across) * Math.SQRT1_2, -4.07 + (along + across) * Math.SQRT1_2);
const block = (along: Span, across: Span, y: number, h: number, color: Color, solid = false): PlanPrism => ({ points: [diagonal(along[0], across[0]), diagonal(along[1], across[0]), diagonal(along[1], across[1]), diagonal(along[0], across[1])], y, h, color, solid });
const toilet: PlanPrism[] = [
  { points: [point(3.78, BY), point(4.38, BY), point(3.78, -3.79)], y: 0, h: CEILING, color: CREAM, solid: true },
  block([0.03, 0.2], [-0.21, 0.21], 0.36, 0.38, WHITE), block([0.02, 0.21], [-0.22, 0.22], 0.74, 0.03, COUNTER), block([0.12, 0.5], [-0.1, 0.1], 0, 0.3, WHITE), block([0.2, 0.62], [-0.18, 0.18], 0.28, 0.11, WHITE),
];

const FS = SIDE - HALF, D0 = DIVIDER + HALF;
const rooms: PlanFixture[] = [
  ...frontDoor(FRONT + HALF, DOOR_Y, 1), ...louvered([4.6, 5.3], -1.67, 1),
  ...blinds(FRONT + HALF, 1, [0.62, 2.9]), ...blinds(REAR - HALF, -1, [-0.48, 2.9]),
  drop([FRONT, REAR], [DIVIDER, SIDE]), drop([2.61, 5.34], [-1.67, DIVIDER]),
  ...ceiling([FRONT + HALF, K0 - WALL], [D0, FS], [[2, 3]]), ...ceiling([K0 - WALL, K1 + WALL], [D0, KITCHEN.y0 - HALF]), ...ceiling([K1 + WALL, REAR - HALF], [D0, FS], [[2, 3]]), ...ceiling([2.61, 5.34], [-1.67, DIVIDER - HALF]),
  // Dining nook.
  box([0.18, 1.02], [1.83, 2.67], 0.72, 0.04, TABLE, "solid"), box([0.56, 0.64], [2.21, 2.29], 0.04, 0.68, BLACK), box([0.3, 0.9], [2.22, 2.28], 0, 0.05, BLACK), box([0.57, 0.63], [1.95, 2.55], 0, 0.05, BLACK),
  ...diningChair(0.04, 2.25, "right"), ...diningChair(1.18, 2.25, "left"), ...diningChair(0.6, 1.66, "bottom"), ...diningChair(0.6, 2.82, "top"),
  ...bin([1.68, 1.9], [0.82, 1.16]), box([1.908, 1.92], [0.66, 1.16], 2.22, 0.17, [0.24, 0.18, 0.14, 1]),
  // Coat closet: shelf, rod and a spare bed end.
  box([3.9, K1], [0.72, 1.16], 1.78, 0.03, WHITE), box([3.9, K1], [0.88, 0.91], 1.66, 0.03, STEEL), ...[4.1, 4.86].map((x) => box([x, x + 0.06], [1.1, 1.15], 0, 1.55, IRON)), ...[0.2, 0.45, 0.7, 0.95, 1.2, 1.45].map((z) => box([4.1, 4.92], [1.11, 1.14], z, 0.05, IRON)),
  // Living room.
  ...sofa([7.12, 7.96], [0.3, 2.35], "left", 3, LEATHER, [0.62, 0.58, 0.46, 1]), ...sofa([6.02, 6.86], [D0 + 0.03, D0 + 0.86], "bottom", 1, WEAVE, WEAVE_DARK), ...sofa([5.75, 6.6], [FS - 0.88, FS - 0.03], "top", 1, WEAVE, WEAVE_DARK),
  ...lowTable([6.25, 6.8], [0.75, 1.95], 0.42), ...lowTable([7.35, 7.95], [2.42, 2.98], 0.52),
  ...detectors([[4, -0.1], [3.9, -1.2], [7, -1.2], [0.9, -1.2]]),
];

const FLAT: PlanFloor = {
  id: "1", y: 0,
  slabs: [rect([FRONT - HALF, REAR + HALF], [DIVIDER, SIDE + HALF]), rect([BED_FRONT - HALF, BED_REAR + HALF], [BED_SIDE - HALF, DIVIDER])],
  walls,
  prisms: [...planks([FRONT, REAR], [DIVIDER, SIDE]), ...planks([BED_FRONT, 3.73], [BED_SIDE, DIVIDER]), ...planks([3.73, BED_REAR], [-2.84, DIVIDER]), ...planks([5.39, BED_REAR], [BED_SIDE, -2.84]), ...toilet],
  beams: [...ladder(REAR_ROOM, 7.05, [-4.2, -3.8]), ...ladder(FRONT_ROOM, 7.05, [-4.2, -3.8])],
  fixtures: [...wallTrim(walls), ...rooms, ...kitchen, ...bathroom, ...bedroomFixtures(REAR_ROOM), ...bedroomFixtures(FRONT_ROOM)],
  rooms: [
    { name: "dining nook", at: point(0.4, 0.6) }, { name: "kitchen", at: point(3.2, 1.8) }, { name: "living room", at: point(5.62, 0.9) },
    { name: "bedroom hall", at: point(4, -1.2) }, { name: "bathroom", at: point(3.25, -2.6) }, { name: "toilet", at: point(4.22, -3.31) },
    { name: "rear bedroom", at: point(7.1, -2.6) }, { name: "front bedroom", at: point(0.84, -2.6) },
  ],
  lights: ([[0.7, 1.4], [3.4, 1.8], [6.3, 1.2], [4, -0.9], [3.2, -3], [4.3, -3.4], [7.8, -2.5], [0.1, -2.5]] as const).map(([x, y]) => point(x, y)),
  hideLamps: true,
};

const door = point(FRONT, DOOR_Y);
export const CHAFFIN_FLATS: readonly InteriorPlan[] = [
  behindDoor("C", "way/544413651", 1900, door, { floors: [FLAT] }), behindDoor("F", "way/544413649", 2000, door, { floors: [FLAT] }),
];

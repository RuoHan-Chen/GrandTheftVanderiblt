// Chaffin Place townhouses (buildings A, B, D and E): living level behind the fitted front door, two bedrooms and the bath upstairs.
// Walls, doors, stair and furniture are measured from the housing office's 3D tour of a townhouse, in the mirrored hand that puts the
// sidelight on the same side as the outside model. Seen in no picture: the walls over the stair and the exact number of its steps.
import type { InteriorPlan, PlanFixture, PlanWall } from "../interiorPlan";
import {
  AS_DRAWN, BLACK, BODY, BRONZE, CEILING, COUNTER, CREAM, GLASS, HALF, LAMP, OAK, STEEL, TILE, TRIM, WHITE, bed, bedroomWindow,
  behindDoor, bin, blinds, box, ceiling, detectors, diningChair, doorX, doorY, drawers, drop, fridge, frontDoor, kitchenRun, ladder,
  lit, louvered, lowTable, mirrored, planks, point, px, py, rect, repeat, sofa, tiles, tub, vanity, wallTrim, wallX, wallY,
  type Color, type Hand, type Span,
} from "./chaffinParts";

const FRONT = -0.71, REAR = 8.5, LEFT_WALL = -0.935, RIGHT_WALL = 2.805;
const UP = { front: -2.06, rear: 10, bed0: 2.06, bed1: 5.93, hall: 1.18 } as const;
const STOREY = 3;
const DOOR_Y = 0.6;
const STAIR = { x0: 1.42, x1: 5.02, y0: LEFT_WALL + HALF - 0.035, y1: 0.04 } as const;
const L = LEFT_WALL + HALF, R = RIGHT_WALL - HALF;

const CHERRY: Color = [0.36, 0.13, 0.07, 1], TWEED: Color = [0.42, 0.43, 0.46, 1], TWEED_DARK: Color = [0.33, 0.34, 0.37, 1], SLATE: Color = [0.17, 0.18, 0.2, 1];
const BIRCH: Color = [0.8, 0.64, 0.42, 1], TAN: Color = [0.56, 0.3, 0.13, 1], SILVER: Color = [0.44, 0.45, 0.48, 1], OATMEAL: Color = [0.72, 0.68, 0.58, 1], CARPET: Color = [0.5, 0.46, 0.41, 1];

const REAR_ROOM = AS_DRAWN, FRONT_ROOM = mirrored(7.96);

const downWalls: PlanWall[] = [
  wallY(FRONT, [LEFT_WALL, RIGHT_WALL], [{ kind: "exit", name: "Front door", a: py(DOOR_Y - 0.48), b: py(DOOR_Y + 0.48), out: "left" }]),
  wallY(REAR, [LEFT_WALL, RIGHT_WALL]), wallX(LEFT_WALL, [FRONT, REAR]), wallX(RIGHT_WALL, [FRONT, REAR]),
  // Kitchen, with the refrigerator recess and the coat closet that opens beside the dining table.
  wallX(1.17, [FRONT, 2.79], [doorX([0.14, 1.02])]),
  wallY(2.79, [1.17, RIGHT_WALL], [doorY([2.2, 2.72])]),
  wallX(2.13, [2.02, 2.79]), wallY(2.02, [2.13, RIGHT_WALL]),
  // Stair, with a shut closet under it and shelves beyond.
  wallX(0.09, [STAIR.x0, 5.3]),
];

const upWalls: PlanWall[] = [
  wallY(UP.front, [LEFT_WALL, RIGHT_WALL]), wallY(UP.rear, [LEFT_WALL, RIGHT_WALL]), wallX(LEFT_WALL, [UP.front, UP.rear]), wallX(RIGHT_WALL, [UP.front, UP.rear]),
  // The head of the stair is boxed out of the front bedroom.
  // These and the parapet are thick enough to hide the open railing every plan stair gets.
  { ...wallX(0.09, [1.38, UP.bed0]), t: 12 }, wallY(1.38, [LEFT_WALL, 0.09]),
  wallY(UP.bed0, [0.09, RIGHT_WALL], [doorY([0.26, 1.1], "Bedroom")]),
  wallY(UP.bed1, [LEFT_WALL, RIGHT_WALL], [doorY([0.24, 1.08], "Bedroom")]),
  wallX(UP.hall, [UP.bed0, UP.bed1], [doorX([4.1, 4.92], "Bathroom")]),
  wallY(3.88, [UP.hall, RIGHT_WALL], [doorY([1.25, 2.07], "Toilet")]), wallY(5.04, [UP.hall, RIGHT_WALL]),
  // Parapet along the stair.
  { ...wallX(0.09, [UP.bed0, 5.04]), t: 12, style: "half" },
  // Closet ends in the bedrooms.
  ...[REAR_ROOM, FRONT_ROOM].map(({ X }) => wallX(UP.hall, X(UP.bed1, 6.6))),
];

/** Carpet on the treads, lighter than the risers, and plaster over the edges of the opening above. The count follows the stair's own riser height. */
const STEPS = 17;
const steps: PlanFixture[] = [
  ...repeat(STEPS, (i) => box([STAIR.x0 + (i * 3.6) / STEPS - 0.02, STAIR.x0 + ((i + 1) * 3.6) / STEPS], [L, STAIR.y1], ((i + 0.5) * STOREY) / STEPS, 0.014, CARPET)),
  box([STAIR.x0, STAIR.x1], [0.03, STAIR.y1], STOREY - 0.16, 0.17, CREAM), box([STAIR.x0, STAIR.x1], [L - 0.01, L + 0.004], STOREY - 0.16, 0.17, CREAM), box([STAIR.x0, STAIR.x0 + 0.01], [L, STAIR.y1], STOREY - 0.16, 0.17, CREAM),
];

const down: PlanFixture[] = [
  ...wallTrim(downWalls), ...frontDoor(FRONT + HALF, DOOR_Y, -1),
  // Sidelight between the door and the stair wall.
  box([FRONT + HALF, FRONT + HALF + 0.015], [-0.78, 0.06], 0.02, 2.32, BLACK), box([FRONT + HALF + 0.015, FRONT + HALF + 0.025], [-0.7, 0], 0.1, 2.05, lit(0.86, 0.92, 0.98), "glow"),
  ...blinds(REAR - HALF, -1, [-0.72, 2.6]),
  drop([FRONT, STAIR.x0 - HALF], [LEFT_WALL, RIGHT_WALL]), drop([STAIR.x0 - HALF, STAIR.x1], [0.09, RIGHT_WALL]), drop([STAIR.x1, REAR], [LEFT_WALL, RIGHT_WALL]),
  ...ceiling([FRONT + HALF, STAIR.x0 - HALF], [L, 1.12], [[1, 1]]), ...ceiling([STAIR.x0 - HALF, 5.2], [0.14, 1.12], [[1, 0]]), ...ceiling([2.84, 5.2], [1.12, R], [[2, 1]]), ...ceiling([5.2, REAR - HALF], [L, R], [[2, 3]]),
  // Bulkhead where the drop ceiling stops at the foot of the stair.
  box([STAIR.x0 - HALF - 0.04, STAIR.x0 - HALF], [L, 0.14], CEILING - 0.03, STOREY - CEILING, CREAM),
  // Kitchen.
  ...kitchenRun(mirrored(1.34), 0, 2, R), ...fridge([2.05, 2.72], [1.26, 2.04], "left"), box([2, 2.74], [1.22, 2.08], 1.78, CEILING - 1.78, BODY), box([1.96, 2], [1.24, 2.06], 1.8, 0.6, WHITE),
  ...ceiling([FRONT + HALF, 1.97], [1.22, R], [[1, 1], [2, 1]]),
  // Coat closet shelf and rod.
  box([2.07, 2.7], [2.18, R], 1.74, 0.03, WHITE), box([2.38, 2.41], [2.18, R], 1.62, 0.03, BRONZE),
  // Closet door under the stair, then open shelves.
  box([4.17, 4.8], [0.14, 0.175], 0.02, 2.03, WHITE), box([4.13, 4.84], [0.14, 0.155], 0, 2.1, TRIM), box([4.22, 4.28], [0.175, 0.23], 0.95, 0.06, BRONZE),
  box([STAIR.x1, STAIR.x1 + 0.02], [L, 0.04], 0, CEILING, CREAM, "solid"), ...[0.75, 1.15, 1.55, 1.95].map((z) => box([STAIR.x1 + 0.02, 5.28], [L, 0.04], z, 0.03, WHITE)),
  ...steps,
  // Dining table.
  box([3.73, 4.63], [1.44, 2.34], 0.72, 0.04, BIRCH, "solid"), box([4.14, 4.22], [1.85, 1.93], 0.04, 0.68, BLACK), box([3.9, 4.46], [1.86, 1.92], 0, 0.05, BLACK), box([4.15, 4.21], [1.61, 2.17], 0, 0.05, BLACK),
  ...diningChair(3.58, 1.89, "right", TAN, SILVER), ...diningChair(4.78, 1.89, "left", TAN, SILVER), ...diningChair(4.18, 1.3, "bottom", TAN, SILVER), ...diningChair(4.18, 2.46, "top", TAN, SILVER),
  // Living room.
  ...sofa([5.62, 7.56], [R - 0.88, R - 0.03], "top", 3, TWEED, TWEED_DARK), ...sofa([5.36, 6.22], [L + 0.03, L + 0.88], "bottom", 1, TWEED, TWEED_DARK), ...sofa([6.98, 7.84], [L + 0.03, L + 0.88], "bottom", 1, TWEED, TWEED_DARK),
  ...lowTable([6.27, 6.93], [L + 0.08, L + 0.7], 0.55, SLATE, SILVER), ...lowTable([7.62, 8.22], [R - 0.66, R - 0.06], 0.55, SLATE, SILVER), ...lowTable([6.2, 7.2], [0.75, 1.35], 0.42, SLATE, SILVER),
  ...bin([0.1, 0.36], [L + 0.05, L + 0.36]), ...bin([0.42, 0.68], [L + 0.05, L + 0.36]), ...detectors([[2.2, 0.6], [5.5, 0.7]]),
];

/** Loft bed over a cherry desk between two drawer units. `y` is the bed, `open` the side the desk is used from. */
const loft = (hand: Hand, y: Span, open: "top" | "bottom"): PlanFixture[] => {
  const { X } = hand, desk: Span = open === "bottom" ? [y[0] + 0.1, y[0] + 0.7] : [y[1] - 0.7, y[1] - 0.1], chair = open === "bottom" ? desk[1] + 0.12 : desk[0] - 0.12, s = open === "bottom" ? 1 : -1;
  const out = (a: number, b: number): Span => (s > 0 ? [chair + a, chair + b] : [chair - b, chair - a]);
  return [
    ...bed(hand, [7.85, 9.91], y, 1.5, 1.56, open === "bottom" ? "high" : "low"),
    box(X(7.95, 9.81), desk, 0.72, 0.04, CHERRY, "solid"), ...drawers(X(7.97, 8.55), desk, 0.72, 3, open, CHERRY), ...drawers(X(9.3, 9.79), desk, 0.72, 3, open, CHERRY),
    { ...box(X(8.7, 9.14), [chair - 0.22, chair + 0.22], 0.4, 0.07, OATMEAL), seat: { faces: open === "bottom" ? "top" : "bottom", rise: 0 } }, box(X(8.7, 9.14), out(0.2, 0.25), 0.56, 0.3, OATMEAL),
    ...[8.69, 9.12].flatMap((x) => [box(X(x, x + 0.03), [chair - 0.22, chair + 0.22], 0, 0.03, BLACK), box(X(x, x + 0.03), out(0.19, 0.22), 0, 0.6, BLACK), box(X(x, x + 0.03), out(-0.22, -0.19), 0, 0.42, BLACK)]),
  ];
};
const bedroom = (hand: Hand): PlanFixture[] => {
  const { X } = hand, wall = 9.95;
  return [
    ...ceiling(X(5.98, wall), [L, R], [[3, 3]]), ...bedroomWindow(hand, wall, [-0.8, 0.72], true), ...loft(hand, [L + 0.04, L + 0.99], "bottom"), ...loft(hand, [R - 0.99, R - 0.04], "top"),
    // Open closet along the inner wall.
    box(X(6.56, 6.6), [1.23, 1.35], 0, CEILING, CREAM), box(X(6.56, 6.6), [R - 0.12, R], 0, CEILING, CREAM), box(X(6.56, 6.6), [1.35, R - 0.12], 2.05, CEILING - 2.05, CREAM),
    box(X(5.98, 6.5), [1.23, R], 1.74, 0.03, WHITE), box(X(6.26, 6.29), [1.23, R], 1.62, 0.03, BRONZE), ...bin(X(6.7, 6.96), [2.35, 2.7]),
  ];
};
const up: PlanFixture[] = [
  ...wallTrim(upWalls), ...bedroom(REAR_ROOM), ...bedroom(FRONT_ROOM),
  // Dressing table and mirror in the rear bedroom, where the front one has the stair.
  ...drawers([5.98, 6.52], [L, -0.03], 0.78, 4, "right", WHITE), box([5.98, 6.56], [L, 0], 0.78, 0.04, WHITE), box([5.98, 5.995], [L + 0.05, -0.05], 0.94, 0.98, GLASS), box([5.98, 6.08], [-0.6, -0.3], 1.98, 0.1, LAMP, "glow"),
  // Hall, carpeted landing, linen closet.
  drop([UP.bed0, UP.bed1], [LEFT_WALL, UP.hall]), drop([1.38, UP.bed0], [LEFT_WALL, 0.09]), ...ceiling([2.11, 5.88], [L, 1.13], [[2, 2]]), box([STAIR.x1, 5.88], [L, 0.1], 0, 0.014, CARPET), ...louvered([5.16, 5.8], 1.13, -1), ...detectors([[3.2, 0.7], [7.2, 1], [0.7, 1]]),
  // Vanity room, then the tiled toilet room with the tub along the outside wall.
  ...vanity([3.93, 4.99], R, -1), ...ceiling([3.93, 4.99], [1.23, R], [[0, 0]]), ...bin([4.7, 4.95], [1.75, 2.05]),
  ...tiles([2.11, 3.83], [1.23, R]), ...tub([2.11, 3.83], [2.13, R]), box([2.11, 3.83], [2.15, 2.18], 1.98, 0.025, STEEL), ...repeat(5, (i) => box([3.4 + i * 0.08, 3.48 + i * 0.08], [2.12 + (i % 2) * 0.03, 2.16 + (i % 2) * 0.03], 0.2, 1.78, i % 2 ? WHITE : TILE)),
  box([2.11, 2.29], [1.4, 1.84], 0.36, 0.38, WHITE), box([2.105, 2.3], [1.39, 1.85], 0.74, 0.03, COUNTER), box([2.2, 2.6], [1.52, 1.72], 0, 0.3, WHITE), box([2.29, 2.74], [1.44, 1.8], 0.28, 0.1, WHITE),
  { ...box([2.3, 2.75], [1.43, 1.81], 0.38, 0.03, WHITE), seat: { faces: "right", rise: 0 } }, box([2.9, 3.2], [1.5, 1.8], CEILING - 0.05, 0.05, LAMP, "glow"),
];

const TOWNHOUSE: Pick<InteriorPlan, "floors" | "stairs"> = {
  floors: [
    {
      id: "1", y: 0, slabs: [rect([FRONT - HALF, REAR + HALF], [LEFT_WALL - HALF, RIGHT_WALL + HALF])], walls: downWalls, fixtures: down,
      prisms: planks([FRONT, REAR], [LEFT_WALL, RIGHT_WALL]),
      beams: [{ from: [px(STAIR.x0), py(L + 0.07), 0.9], to: [px(STAIR.x1), py(L + 0.07), STOREY + 0.9], size: [0.045, 0.06], color: OAK }], // handrail
      rooms: [{ name: "entry", at: point(0.4, 0) }, { name: "kitchen", at: point(0.9, 1.7) }, { name: "dining", at: point(3.4, 0.8) }, { name: "living room", at: point(5.6, 0.7) }],
      lights: ([[0.3, 0.2], [0.8, 1.8], [2.8, 0.6], [4.2, 1.6], [6.7, 1], [3.2, -0.4]] as const).map(([x, y]) => [px(x), py(y), CEILING] as const),
      hideLamps: true,
    },
    {
      id: "2", y: STOREY, slabs: [rect([UP.front - HALF, UP.rear + HALF], [LEFT_WALL - HALF, RIGHT_WALL + HALF])], walls: upWalls, fixtures: up,
      prisms: [...planks([UP.front, 1.37], [LEFT_WALL, 0.09]), ...planks([UP.front, UP.rear], [0.09, UP.hall]), ...planks([UP.front, UP.bed0], [UP.hall, RIGHT_WALL]), ...planks([3.88, UP.rear], [UP.hall, RIGHT_WALL]), ...planks([UP.bed1, UP.rear], [LEFT_WALL, 0.09])],
      beams: [...ladder(FRONT_ROOM, 7.3, [2, 2.4]), ...ladder(REAR_ROOM, 7.3, [2, 2.4])],
      rooms: [{ name: "upper hall", at: point(3.4, 0.6) }, { name: "front bedroom", at: point(0.6, 0.9) }, { name: "rear bedroom", at: point(7.2, 0.9) }, { name: "bathroom", at: point(4.45, 1.75) }, { name: "toilet", at: point(3.2, 1.67) }],
      lights: ([[0.1, 0.9], [2.8, 0.2], [4.8, 0.3], [4.45, 1.9], [3, 1.7], [7.9, 0.9]] as const).map(([x, y]) => point(x, y)),
      hideLamps: true,
    },
  ],
  stairs: [{ from: "1", to: "2", rect: rect([STAIR.x0, STAIR.x1], [STAIR.y0, STAIR.y1]), up: "right", shape: "straight" }],
};

const door = point(FRONT, DOOR_Y);
export const CHAFFIN_TOWNHOUSES: readonly InteriorPlan[] = ([["A", "way/544413654", 2100], ["B", "way/544413652", 2200], ["D", "way/544413653", 2300], ["E", "way/544413650", 2400]] as const)
  .map(([letter, way, elevation]) => behindDoor(letter, way, elevation, door, TOWNHOUSE));

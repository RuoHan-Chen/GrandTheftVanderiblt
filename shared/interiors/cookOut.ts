// Cook Out at 1809 West End, one public floor. There is no floor plan: the walls come from the footprint (shared/fitCookOut.ts), the
// finishes and the order of things from web photos of this store (2026-04 and undated collages). North-east (+u) is up and the street is
// on the left. Coordinates are centimeters from (u 734, w -122).
// Seen in photos: tile, ducts, lamps, counter and what stands on it, menu boards, neon, queue rails, booths, picnic table, the hallway beside
// the counter. Guessed: every distance inside, how many booths there are, the -u window wall, and where the hallway leads. The kitchen,
// restrooms and office are shut doors.
import { WINDOW } from "../fitCookOut";
import type { InteriorPlan, PlanBackdrop, PlanBeam, PlanFixture, PlanOpening, PlanPoint3, PlanRect, PlanTube, PlanWall } from "../interiorPlan";

type Color = PlanFixture["color"];
const white: Color = [0.86, 0.86, 0.85, 1], tile: Color = [0.065, 0.068, 0.08, 1], grout: Color = [0.3, 0.3, 0.31, 1], black: Color = [0.09, 0.09, 0.1, 1];
const floorTile: Color = [0.42, 0.42, 0.43, 1], floorJoint: Color = [0.26, 0.26, 0.27, 1], steel: Color = [0.62, 0.63, 0.64, 1], darkSteel: Color = [0.32, 0.33, 0.34, 1];
const red: Color = [0.78, 0.07, 0.07, 1], gold: Color = [0.72, 0.5, 0.17, 1], wood: Color = [0.8, 0.62, 0.4, 1], paper: Color = [0.93, 0.92, 0.9, 1], purple: Color = [0.24, 0.13, 0.42, 1];
const neonRed: Color = [1, 0.13, 0.1, 1], neonBlue: Color = [0.4, 0.65, 1.3, 1], shade: Color = [0.86, 0.7, 0.52, 1], bulb: Color = [1, 0.86, 0.6, 1];

/** Heights in meters: open black ceiling, black tile, window sill and head, menu boards. */
const CEILING = 4.2, TILED = 1.45, SILL = WINDOW.sill, HEAD = SILL + WINDOW.height, DOOR = 2.3, DROPPED = 2.6;
// Wall lines: street window, front room, bump out with the ramp door, counter hall, back of the kitchen.
const W = { street: 62, front: 192, bump: 712, hall: 907, corridor: 1040, back: 1290 } as const;
const T = 20, HALF = T / 2;

const box = (rect: PlanRect, y: number, top: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y, h: top - y, color, surface });
const solid = (rect: PlanRect, y: number, top: number, color: Color): PlanFixture => box(rect, y, top, color, "solid");
const row = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: T, openings });
const column = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: T, openings });
const gap = (a: number, b: number): PlanOpening => ({ kind: "open", a, b });
const shut = (a: number, b: number): PlanOpening => ({ kind: "shut", a, b });
const span = (a: number, b: number, step: number): number[] => Array.from({ length: Math.max(0, Math.ceil((b - a) / step) - 1) }, (_, i) => a + (i + 1) * step);

/** A wall surface: it runs along x or y at `at` and faces `out`. */
interface Face { along: "x" | "y"; at: number; out: 1 | -1 }
const on = ({ along, at, out }: Face, a: number, b: number, near: number, far: number, y: number, top: number, color: Color, surface?: PlanFixture["surface"]): PlanFixture => {
  const [c, d] = out > 0 ? [at + near, at + far] : [at - far, at - near];
  return box(along === "x" ? [a, b, c, d] : [c, d, a, b], y, top, color, surface);
};
/** Glossy black tile, 60 by 18 cm in running bond: one dark sheet with raised joints. */
function tiled(f: Face, a: number, b: number, top = TILED, y = 0): PlanFixture[] {
  const rows = Math.round((top - y) / 0.18), h = (top - y) / rows;
  return [on(f, a, b, 0, 1.5, y, top, tile), ...Array.from({ length: rows }, (_, r) => [on(f, a, b, 1.5, 1.8, y + r * h, y + r * h + 0.008, grout),
    ...span(a - (r % 2) * 30, b, 60).filter((p) => p > a + 2).map((p) => on(f, p, p + 0.8, 1.5, 1.8, y + r * h, y + (r + 1) * h, grout))]).flat()];
}

// Windows are gaps in the walls with their own sill, frame and clear glass, because they start lower than the shared window.
function storefront(f: Face, a: number, b: number, panes: number): PlanFixture[] {
  const frame = (p: number, q: number, y: number, top: number) => on(f, p, q, -6, 6, y, top, steel), low = SILL + (HEAD - SILL) / 3, pitch = (b - a) / panes;
  const jamb = (p: number, q: number) => on(f, p, q, -HALF, HALF + 1, SILL, TILED, tile);
  return [jamb(a, a + 1.5), jamb(b - 1.5, b), on(f, a, b, -HALF, HALF, 0, SILL, tile, "solid"), on(f, a, b, -HALF, HALF, HEAD, CEILING - 0.01, white, "solid"), on(f, a, b, -1, 1, SILL, HEAD, [0.8, 0.86, 0.9, 1], "glass"),
    frame(a, b, SILL, SILL + 0.06), frame(a, b, HEAD - 0.06, HEAD), frame(a, b, low - 0.03, low + 0.03), ...Array.from({ length: panes + 1 }, (_, i) => frame(a + i * pitch - 3, a + i * pitch + 3, SILL, HEAD))];
}
const STREET: Face = { along: "y", at: W.street, out: 1 }, RAMP_SIDE: Face = { along: "x", at: 212, out: 1 }, STEP_SIDE: Face = { along: "x", at: 1138, out: -1 };
/** Wall over a door that stops at its header. */
const over = (at: number, a: number, b: number): PlanFixture => solid([at - HALF, at + HALF, a, b], DOOR, CEILING - 0.01, white);

const walls: PlanWall[] = [
  column(W.street, 322, 1048, gap(365, 995)), row(322, W.street, W.front), row(1048, W.street, W.front), column(W.front, 212, 322), column(W.front, 1048, 1138),
  row(212, W.front, W.bump, gap(300, 630)), row(1138, W.front, W.hall, gap(300, 630)),
  { ...column(W.bump, 52, 212, { kind: "exit", name: "Ramp door", a: 72, b: 172, out: "left", glazed: true }), height: DOOR },
  row(52, W.bump, W.back), column(W.back, 52, 650, shut(520, 610)), row(650, 1000, W.back),
  column(W.hall, 780, 1138), { ...column(W.hall, 1138, 1338, { kind: "exit", name: "Steps door", a: 1205, b: 1305, out: "left", glazed: true }), height: DOOR },
  row(1338, W.hall, W.corridor), column(W.corridor, 780, 1338, shut(860, 950), shut(1060, 1150)), row(780, W.corridor, W.back), column(W.back, 650, 780, shut(670, 760)),
];

// Letters for the neon and the menu headings, as strokes on a box 1 wide and 1.5 tall.
const GLYPHS: Readonly<Record<string, readonly (readonly (readonly [number, number])[])[]>> = {
  A: [[[0, 0], [0.5, 1.5], [1, 0]], [[0.2, 0.6], [0.8, 0.6]]], B: [[[0, 0], [0, 1.5], [0.8, 1.4], [0.8, 0.9], [0, 0.8], [0.95, 0.65], [0.9, 0.1], [0, 0]]], C: [[[1, 1.2], [0.85, 1.42], [0.6, 1.5], [0.25, 1.3], [0.05, 0.85], [0.08, 0.4], [0.3, 0.08], [0.6, 0], [1, 0.25]]],
  D: [[[0, 0], [0, 1.5], [0.7, 1.3], [1, 0.75], [0.7, 0.15], [0, 0]]], E: [[[1, 1.5], [0, 1.5], [0, 0], [1, 0]], [[0, 0.8], [0.7, 0.8]]], F: [[[1, 1.5], [0, 1.5], [0, 0]], [[0, 0.8], [0.7, 0.8]]],
  G: [[[1, 1.3], [0.5, 1.5], [0, 1], [0, 0.4], [0.5, 0], [1, 0.3], [1, 0.7], [0.6, 0.7]]], H: [[[0, 0], [0, 1.5]], [[1, 0], [1, 1.5]], [[0, 0.75], [1, 0.75]]], N: [[[0, 0], [0, 1.5], [1, 0], [1, 1.5]]], I: [[[0.5, 0], [0.5, 1.5]]], K: [[[0, 0], [0, 1.5]], [[1, 1.5], [0, 0.65], [1, 0]]],
  L: [[[0, 1.5], [0, 0], [1, 0]]], M: [[[0, 0], [0, 1.5], [0.5, 0.6], [1, 1.5], [1, 0]]], O: [[[0.5, 1.5], [0.18, 1.3], [0.03, 0.9], [0.05, 0.45], [0.22, 0.1], [0.5, 0], [0.8, 0.15], [0.97, 0.6], [0.95, 1.05], [0.8, 1.38], [0.5, 1.5]]], Q: [[[0.5, 1.5], [0, 0.75], [0.5, 0], [1, 0.75], [0.5, 1.5]], [[0.6, 0.4], [1, 0]]],
  R: [[[0, 0], [0, 1.5], [0.8, 1.4], [0.8, 0.8], [0, 0.7], [1, 0]]], S: [[[1, 1.35], [0.4, 1.5], [0.05, 1.1], [0.9, 0.5], [0.6, 0], [0, 0.15]]], T: [[[0, 1.5], [1, 1.5]], [[0.5, 1.5], [0.5, 0]]], U: [[[0, 1.5], [0, 0.3], [0.5, 0], [1, 0.3], [1, 1.5]]],
  "4": [[[0.8, 0], [0.8, 1.5], [0, 0.5], [1, 0.5]]], "0": [[[0.5, 1.5], [0, 0.75], [0.5, 0], [1, 0.75], [0.5, 1.5]]], "+": [[[0.5, 0.4], [0.5, 1.1]], [[0.1, 0.75], [0.9, 0.75]]],
  // Joined handwriting: each letter comes in low on the left and leaves toward the next.
  o: [[[0.35, 0.7], [0.12, 0.55], [0.05, 0.25], [0.2, 0.02], [0.45, 0.05], [0.6, 0.35], [0.5, 0.62], [0.35, 0.7], [0.55, 0.52], [0.8, 0.55]]], k: [[[0, 0.1], [0.12, 0.3], [0.12, 1.45]], [[0.12, 0.3], [0.12, 0]], [[0.6, 0.78], [0.12, 0.35], [0.55, 0.02], [0.8, 0.15]]],
  u: [[[0, 0.5], [0.1, 0.7], [0.1, 0.2], [0.25, 0.02], [0.45, 0.2], [0.52, 0.7], [0.52, 0.15], [0.62, 0.02], [0.8, 0.15]]], t: [[[0, 0.1], [0.25, 0.7], [0.3, 1.3], [0.25, 0.2], [0.4, 0.02], [0.8, 0.15]], [[0.02, 0.88], [0.62, 0.95]]], i: [[[0, 0.1], [0.3, 0.7], [0.3, 0.15], [0.42, 0.02], [0.8, 0.15]], [[0.34, 0.95], [0.36, 1.03]]],
  e: [[[0, 0.1], [0.35, 0.3], [0.5, 0.55], [0.35, 0.7], [0.15, 0.5], [0.15, 0.2], [0.35, 0.02], [0.8, 0.15]]], g: [[[0.5, 0.6], [0.3, 0.7], [0.08, 0.45], [0.12, 0.1], [0.35, 0.08], [0.52, 0.65], [0.5, -0.3], [0.3, -0.5], [0.1, -0.3], [0.8, 0.15]]], h: [[[0, 0.1], [0.3, 0.9], [0.32, 1.4], [0.18, 1.4], [0.12, 1], [0.12, 0], [0.3, 0.6], [0.5, 0.65], [0.52, 0.1], [0.62, 0.02], [0.8, 0.15]]],
  r: [[[0, 0.1], [0.18, 0.78], [0.28, 0.6], [0.5, 0.6], [0.45, 0.15], [0.55, 0.02], [0.8, 0.15]]], s: [[[0, 0.1], [0.32, 0.75], [0.35, 0.45], [0.5, 0.2], [0.3, 0], [0.08, 0.1]], [[0.3, 0], [0.8, 0.15]]], a: [[[0.5, 0.6], [0.3, 0.7], [0.08, 0.45], [0.12, 0.1], [0.32, 0.05], [0.52, 0.65], [0.52, 0.15], [0.62, 0.02], [0.8, 0.15]]],
};
/** Room a letter takes along the line, in letter widths: small letters touch the next one. */
const advance = (ch: string): number => (/[a-z]/.test(ch) ? 0.8 : ch === " " ? 0.9 : 1.35);
/** Neon lettering on a wall, centred at `mid` along it, `size` meters tall, slanted like handwriting. */
function neon(f: Face, text: string, mid: number, y: number, size: number, color: Color, off: number, thick = 0.022, glow = true): PlanBeam[] {
  const unit = size / 1.5, total = [...text].reduce((sum, ch) => sum + advance(ch), 0), right = f.along === "y" ? -f.out : f.out; // which way the text reads along the wall
  const at = (i: number, [p, q]: readonly [number, number]): PlanPoint3 => {
    const a = mid + right * 100 * ([...text].slice(0, i).reduce((sum, ch) => sum + advance(ch), 0) - total / 2 + p + q * 0.18) * unit, c = f.at + f.out * off;
    return f.along === "x" ? [a, c, y + q * unit] : [c, a, y + q * unit];
  };
  return [...text].flatMap((ch, i) => (GLYPHS[ch] ?? []).flatMap((line) => line.slice(1).map((p, k) => ({ from: at(i, line[k]!), to: at(i, p), size: [thick, thick] as const, color, glow }))));
}

const NEON_WALL: Face = { along: "y", at: W.hall - HALF, out: -1 }, KITCHEN_WALL: Face = { along: "y", at: W.back - HALF, out: -1 }, HOOD: Face = { along: "y", at: 1190, out: -1 };
/** A lit menu board: black frame, a colored field, a heading and rows of small print that is only lines. */
function menu(f: Face, mid: number, y: number, heading: string, color: Color, second: Color): { fixtures: PlanFixture[]; beams: PlanBeam[] } {
  const a = mid - 38, b = mid + 38;
  return {
    fixtures: [on(f, a - 2, b + 2, 0, 6, y - 0.02, y + 0.84, black), on(f, a, b, 6, 6.6, y + 0.32, y + 0.82, color, "glow"), on(f, a, b, 6, 6.6, y, y + 0.32, second, "glow"),
      ...Array.from({ length: 9 }, (_, i) => on(f, a + 5 + (i % 3) * 2, b - 20 - ((i * 7) % 4) * 4, 6.6, 7, y + 0.05 + i * 0.065, y + 0.075 + i * 0.065, i % 4 === 3 ? [1, 0.85, 0.2, 1] : [0.95, 0.95, 0.95, 1], "glow")),
      ...Array.from({ length: 9 }, (_, i) => on(f, b - 12, b - 5, 6.6, 7, y + 0.05 + i * 0.065, y + 0.075 + i * 0.065, [0.95, 0.95, 0.95, 1], "glow"))],
    beams: neon(f, heading, mid, y + 0.69, 0.09, [1, 1, 1, 1], 8, 0.012),
  };
}
const inkBlack: Color = [0.03, 0.03, 0.035, 1], inkRed: Color = [0.72, 0.05, 0.05, 1], inkGreen: Color = [0.05, 0.42, 0.12, 1], inkBlue: Color = [0.07, 0.18, 0.75, 1];
const boards = [
  ...([["BURGERS", inkBlack, inkGreen], ["SIDES", inkRed, inkBlack], ["BBQ", inkGreen, inkBlack], ["SHAKES", inkBlue, inkBlue]] as const).map(([h, a, b], i) => menu(KITCHEN_WALL, 205 + i * 80, 2.2, h, a, b)),
  ...([["BURGERS", inkBlack, inkRed], ["MEALS", inkRed, inkBlack], ["CHICKEN", inkGreen, inkBlack]] as const).map(([h, a, b], i) => menu(HOOD, 442 + i * 80, 2.25, h, a, b)),
];

/** A crowd barrier: thick rounded tube frame with thin bars. The top rail is what stops people. */
function barrier(along: "x" | "y", at: number, from: number, to: number, color: Color): PlanFixture[] {
  const part = (a: number, b: number, half: number, y: number, top: number, surface: PlanFixture["surface"] = "detail") => box(along === "x" ? [a, b, at - half, at + half] : [at - half, at + half, a, b], y, top, color, surface);
  return [part(from, to, 2.2, 1, 1.05, "solid"), part(from, to, 1.5, 0.16, 0.2), ...[from, to - 4].map((a) => part(a, a + 4, 2.2, 0, 1.02, "solid")), ...[from + 12, to - 18].map((a) => box(along === "x" ? [a, a + 5, at - 24, at + 24] : [at - 24, at + 24, a, a + 5], 0, 0.03, color)),
    ...span(from, to, 13).map((a) => part(a - 0.8, a + 0.8, 0.8, 0.18, 1))];
}
/** Two red benches facing each other over a wood table. */
function booth(x: number, y: number): PlanFixture[] {
  const [a, b] = [x, x + 118], bench = (back: number, out: 1 | -1): PlanFixture[] => {
    const f: Face = { along: "x", at: back, out };
    const seat = (p: number): PlanFixture => ({ ...on(f, p, p + 58, 4, 44, 0.42, 0.46, red), seat: { faces: out > 0 ? "bottom" : "top", rise: 0, table: { ahead: 0.42, top: 0.75 } } });
    return [on(f, a, b, 0, 4, 0.42, 0.7, red, "solid"), ...[[12, 0.46, 0.5], [8, 0.5, 0.56], [5, 0.56, 0.66]].map(([d, y0, y1]) => on(f, a, b, 0, d!, y0!, y1!, red)), on(f, a, b, -3, 2, 0.7, 0.82, red, "solid"), on(f, a, b, -6, -2, 0.82, 0.93, red), // moulded back, leaning away from the table
      seat(a), seat(a + 60), ...[a + 12, b - 17].flatMap((p) => [on(f, p, p + 5, 4, 9, 0, 0.42, black), on(f, p, p + 5, 36, 41, 0, 0.42, black)])];
  };
  return [...bench(y, 1), ...bench(y + 158, -1), solid([a, b, y + 46, y + 112], 0.71, 0.75, wood), box([a, b, y + 45, y + 113], 0.7, 0.72, darkSteel), box([a + 54, a + 62, y + 74, y + 84], 0, 0.7, black), box([a + 35, a + 82, y + 72, y + 86], 0, 0.04, black)];
}
const picnic = (x: number, y: number): PlanFixture[] => [
  solid([x, x + 170, y + 45, y + 115], 0.72, 0.76, black),
  ...[y, y + 133].map((s, i): PlanFixture => ({ ...box([x, x + 170, s, s + 27], 0.42, 0.46, black), seat: { faces: i ? "top" : "bottom", rise: 0 } })),
  ...[x + 28, x + 136].flatMap((p) => [box([p, p + 5, y + 10, y + 150], 0.36, 0.42, black)]),
];

// The counter runs from the outside wall to the hallway: black tile, steel edge, registers at the far end and the shake station near the hallway.
const COUNTER: Face = { along: "y", at: 1000, out: -1 };
const registers = [110, 185, 260, 335].flatMap((y) => [box([1022, 1052, y, y + 30], 0.96, 1.02, black), box([1034, 1040, y + 11, y + 19], 1.02, 1.2, black), box([1036, 1041, y - 2, y + 34], 1.14, 1.4, black), box([1024, 1034, y + 34, y + 44], 0.96, 1.03, darkSteel)]);
const counter: PlanFixture[] = [
  solid([1000, 1068, 62, 640], 0, 0.92, tile), ...tiled(COUNTER, 62, 640, 0.9), solid([993, 1074, 62, 640], 0.92, 0.96, steel), on(COUNTER, 62, 640, 0, 4, 0, 0.07, darkSteel),
  ...[330, 560].map((y) => on(COUNTER, y, y + 2, 1.5, 2.6, 0.07, 0.92, steel)), ...registers,
  // Steel shake station, its glass guard strip and a tub of lids.
  box([1012, 1064, 490, 636], 0.96, 1.42, steel), box([1006, 1016, 494, 632], 1.42, 1.47, darkSteel), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => box([1004, 1007, 497 + i * 17, 508 + i * 17], 1.42, 1.48, i % 3 === 0 ? red : i % 3 === 1 ? gold : paper)),
  box([1008, 1040, 446, 482], 0.96, 1.14, black), box([1012, 1036, 450, 478], 1.14, 1.18, paper), box([1010, 1064, 394, 442], 0.96, 1.08, darkSteel),
];
// Behind it: drink cooler, shelf of boxes, prep line under the hood.
const behind: PlanFixture[] = [
  box([1205, 1280, 62, 140], 0, 2.05, [0.7, 0.72, 0.73, 1]), box([1203, 1206, 68, 134], 0.3, 1.85, [0.55, 0.85, 1, 1], "glow"), ...[0.62, 0.94, 1.26, 1.58].map((y) => box([1201, 1207, 68, 134], y, y + 0.02, darkSteel)),
  ...[0.35, 0.67, 0.99, 1.31, 1.63].flatMap((y, r) => Array.from({ length: 7 }, (_, i) => box([1200, 1204, 71 + i * 9, 77 + i * 9], y, y + 0.2, r % 2 ? [0.1, 0.3, 0.75, 1] : [0.9, 0.95, 1, 1]))),
  ...[0.2, 0.75, 1.3, 1.8].map((y) => box([1225, 1278, 165, 420], y, y + 0.03, steel)), ...[165, 290, 416].flatMap((y) => [box([1225, 1229, y, y + 4], 0, 1.83, steel)]),
  ...[0.23, 0.78, 1.33, 1.83].flatMap((y, r) => Array.from({ length: 6 }, (_, i) => box([1232, 1272, 172 + i * 41, 204 + i * 41 + (r % 2) * 3], y, y + 0.2 + ((i + r) % 3) * 0.05, (i + r) % 3 ? [0.75, 0.6, 0.42, 1] : paper))),
  box([1190, 1278, 440, 512], 0, 0.9, steel), box([1150, 1230, 402, 640], 0, 0.9, steel), box([1165, 1225, 410, 632], 0.9, 1.35, darkSteel),
  // Hood with the second row of boards on its front.
  box([1190, 1278, 398, 640], 2.2, 3.15, steel), box([1194, 1272, 404, 634], 2.14, 2.2, darkSteel),
  box([1060, 1100, 430, 560], 3.2, 3.75, gold), box([1056, 1060, 436, 554], 3.26, 3.69, darkSteel), // square supply box of the duct
  ...[[62, 520], [610, 640], [660, 670], [760, 770]].flatMap(([a, b]) => tiled(KITCHEN_WALL, a!, b!)), ...tiled({ along: "x", at: 62, out: 1 }, 1000, 1280),
  // Menu poster and a dark door on the outside wall at the end of the counter.
  box([1090, 1160, 62, 66], 1.55, 2.6, black), box([1094, 1156, 66, 67], 2.1, 2.55, inkRed, "glow"), box([1094, 1156, 66, 67], 1.6, 2.06, [0.85, 0.7, 0.15, 1], "glow"),
  box([925, 985, 62, 65], 0, 2.15, black), ...tiled({ along: "x", at: 62, out: 1 }, 985, 1000),
];

// Queue: in from the ramp door, along the windows and back to the registers.
const rails: PlanFixture[] = [...barrier("x", 500, 330, 560, red), ...barrier("x", 500, 575, 805, red), ...barrier("x", 385, 470, 690, black), ...barrier("x", 385, 700, 860, black), ...barrier("x", 285, 330, 560, black), ...barrier("y", 822, 505, 640, red)];
const seating: PlanFixture[] = [...[368, 540, 712, 884].flatMap((y) => booth(84, y)), ...[528, 700, 872].flatMap((y) => booth(350, y)), ...picnic(610, 800)];
const condiments: PlanFixture[] = [
  solid([838, 893, 800, 1080], 0.86, 0.9, steel), box([842, 890, 806, 1074], 0.25, 0.28, steel), ...[803, 1073].flatMap((y) => [839, 888].map((x) => box([x, x + 4, y, y + 4], 0, 0.86, steel))),
  ...[0, 1, 2, 3, 4, 5].map((i) => box([852, 882, 815 + i * 42, 845 + i * 42], 0.9, 1 + (i % 3) * 0.05, i % 3 === 0 ? black : i % 3 === 1 ? paper : [0.72, 0.55, 0.36, 1])),
];
const finishes: PlanFixture[] = [
  ...storefront(STREET, 365, 995, 4), ...storefront(RAMP_SIDE, 300, 630, 3), ...storefront(STEP_SIDE, 300, 630, 3), over(W.bump, 42, 202), over(W.hall, 1148, 1348),
  ...tiled({ along: "y", at: 72, out: 1 }, 332, 365), ...tiled({ along: "y", at: 72, out: 1 }, 995, 1038), ...tiled({ along: "x", at: 332, out: 1 }, 72, 202), ...tiled({ along: "x", at: 1038, out: -1 }, 72, 202),
  ...tiled({ along: "y", at: 202, out: 1 }, 222, 332), ...tiled({ along: "y", at: 202, out: 1 }, 1038, 1128), ...tiled({ along: "x", at: 222, out: 1 }, 202, 300), ...tiled({ along: "x", at: 222, out: 1 }, 630, 722),
  ...tiled({ along: "x", at: 1128, out: -1 }, 202, 300), ...tiled({ along: "x", at: 1128, out: -1 }, 630, 897), ...tiled({ along: "x", at: 62, out: 1 }, 722, 925), ...tiled(NEON_WALL, 780, 1128),
  ...tiled({ along: "x", at: 660, out: 1 }, 1000, 1280), ...tiled({ along: "x", at: 770, out: -1 }, 1028, 1280),
  // Door jambs, wall ends and the side corridor.
  ...tiled({ along: "y", at: 722, out: 1 }, 172, 222), ...tiled({ along: "x", at: 780, out: -1 }, 895, 919), ...tiled({ along: "y", at: 1000, out: -1 }, 638, 662), ...tiled({ along: "y", at: 917, out: 1 }, 780, 1205),
  ...tiled({ along: "y", at: 1030, out: -1 }, 768, 860), ...tiled({ along: "y", at: 1030, out: -1 }, 950, 1060), ...tiled({ along: "y", at: 1030, out: -1 }, 1150, 1328), ...tiled({ along: "x", at: 1328, out: -1 }, 917, 1030),
  // Black board behind the neon name, neon backing over the street window, purple banners, pictures.
  on(NEON_WALL, 830, 1070, 0, 3, 2, 2.85, black), on(STREET, 520, 840, HALF, HALF + 3, 2.45, 2.95, black), box([200, 206, 236, 306], 1.6, 3, purple), box([200, 206, 1056, 1116], 1.6, 3, purple),
  box([660, 700, 222, 225], 1.7, 2.3, inkBlue), box([700, 780, 1124, 1128], 1.8, 2.35, black), box([705, 775, 1123, 1124], 1.85, 2.3, [0.35, 0.3, 0.42, 1]),
  box([735, 840, 85, 165], 0, 0.012, [0.12, 0.12, 0.13, 1]), box([925, 1010, 1210, 1300], 0, 0.012, [0.12, 0.12, 0.13, 1]), // door mats
  solid([690, 735, 1075, 1120], 0, 1, black), box([688, 737, 1073, 1122], 1, 1.06, darkSteel), // bin
];
// Floor: gray tile 60 by 45 cm. Ceiling: black steel joists under a black deck.
const FLOORS: readonly PlanRect[] = [[72, 202, 332, 1038], [202, 722, 222, 1128], [722, 897, 62, 1128], [897, 993, 62, 780], [993, 1280, 660, 770], [917, 1030, 780, 1328]];
const joints = FLOORS.flatMap(([a, b, c, d]) => {
  const rows = [c, ...span(Math.floor(c / 45) * 45, d, 45).filter((y) => y > c), d];
  return rows.slice(1).flatMap((y, i) => { const r = Math.floor(y / 45), top = rows[i]!;
    return [...(y < d ? [box([a, b, y, y + 0.7], 0, 0.004, floorJoint)] : []), ...span(Math.floor(a / 60) * 60 + (r % 2) * 30 - 60, b, 60).filter((x) => x > a).map((x) => box([x, x + 0.7, top, y], 0, 0.004, floorJoint))]; });
});
const joists = [...span(72, 1280, 120)].map((x) => box([x, x + 6, x < 202 ? 332 : x < 722 ? 222 : 62, x < 202 ? 1038 : x < 897 ? 1128 : 640], 3.78, 4.04, [0.1, 0.1, 0.11, 1]));

// The two hallways have a lower ceiling with a light panel, and a wall over the way in (hallway photo). What stands in the kitchen side one is a guess.
const hallways: PlanFixture[] = [
  box([900, 1050, 790, 1348], DROPPED, DROPPED + 0.05, white), solid([897, 1040, 770, 790], DROPPED, CEILING - 0.01, white), box([945, 1005, 1000, 1120], DROPPED - 0.02, DROPPED, [1, 0.97, 0.88, 1], "glow"),
  box([1010, 1290, 650, 780], DROPPED, DROPPED + 0.05, white), solid([1000, 1020, 650, 780], DROPPED, CEILING - 0.01, white), box([1100, 1220, 685, 745], DROPPED - 0.02, DROPPED, [1, 0.97, 0.88, 1], "glow"),
  box([996, 999, 672, 712], 2.68, 2.88, inkBlue), box([996, 999, 724, 764], 2.68, 2.88, red), box([945, 985, 767, 770], 2.68, 2.88, red), // small hanging signs, blue and red
  // Kitchen side: shelf of boxes, mop sink with its bucket, stacked cartons, a sign on the end door and one on the wall.
  ...[0.3, 0.95, 1.6].flatMap((y, r) => [box([1090, 1200, 664, 690], y, y + 0.03, steel), ...[0, 1, 2].map((i) => box([1094 + i * 36, 1124 + i * 36, 666, 688], y + 0.03, y + 0.24 + ((i + r) % 2) * 0.1, (i + r) % 3 ? [0.75, 0.6, 0.42, 1] : paper))]), ...[1090, 1196].map((x) => box([x, x + 4, 664, 690], 0, 1.9, steel)),
  box([1030, 1080, 662, 694], 0, 0.3, paper), box([1036, 1074, 667, 689], 0.3, 0.31, darkSteel), box([1053, 1057, 662, 666], 0.8, 0.95, steel), box([1044, 1062, 671, 687], 0.31, 0.6, [0.95, 0.76, 0.1, 1]),
  box([1215, 1255, 663, 690], 0, 0.36, [0.72, 0.55, 0.36, 1]), box([1218, 1250, 664, 688], 0.36, 0.68, [0.78, 0.62, 0.42, 1]),
  box([1276, 1280, 695, 735], 1.6, 1.8, black), box([1130, 1175, 767, 770], 1.6, 2, paper), box([1134, 1171, 766, 767], 1.85, 1.96, red),
];

const LAMPS: readonly PlanPoint3[] = [[140, 520, 2.75], [140, 860, 2.75], [410, 330, 2.75], [410, 700, 2.75], [410, 1010, 2.75], [690, 640, 2.75], [700, 900, 2.75], [800, 270, 2.75], [935, 160, 2.75], [935, 360, 2.75], [935, 560, 2.75]];
/** Stanchions, two in front of the shake station and two in front of the condiment table, with a belt between each pair. */
const POSTS = [[952, 455], [952, 615], [800, 830], [800, 1040]] as const;
const belts = [solid([950, 954, 455, 615], 0.9, 0.96, black), solid([798, 802, 830, 1040], 0.9, 0.96, black)];
const tubes: PlanTube[] = [
  // Gold ducts: the main along the counter and a branch over the dining room.
  { from: [850, 64, 3.45], to: [850, 1126, 3.45], radius: 0.3, color: gold }, { from: [850, 610, 3.45], to: [205, 610, 3.45], radius: 0.24, color: gold }, { from: [850, 495, 3.45], to: [1060, 495, 3.47], radius: 0.22, color: gold },
  // Woven shades on cords, with the bulb showing below.
  ...LAMPS.flatMap(([x, y, h]): PlanTube[] => [{ from: [x, y, h - 0.17], to: [x, y, h + 0.16], radius: 0.225, endRadius: 0.13, color: shade }, { from: [x, y, h - 0.176], to: [x, y, h - 0.2], radius: 0.17, color: bulb, glow: true }]),
  // Stacks of cups, the tea urn.
  ...[402, 420, 438].map((y, i): PlanTube => ({ from: [1030, y, 1.08], to: [1030, y, 1.72 + i * 0.09], radius: 0.055, color: paper })), ...[411, 431].map((y): PlanTube => ({ from: [1050, y, 1.08], to: [1050, y, 1.6], radius: 0.055, color: paper })),
  ...[1.2, 1.38, 1.56].flatMap((h) => [402, 420, 438].map((y): PlanTube => ({ from: [1030, y, h], to: [1030, y, h + 0.025], radius: 0.058, color: red }))),
  { from: [1030, 466, 1.18], to: [1030, 466, 1.5], radius: 0.13, color: steel },
  { from: [206, 271, 2.45], to: [207.5, 271, 2.45], radius: 0.24, color: gold }, { from: [207.5, 271, 2.45], to: [208, 271, 2.45], radius: 0.17, color: purple }, // round badge on the purple banner
  ...POSTS.flatMap(([x, y]): PlanTube[] => [{ from: [x, y, 0], to: [x, y, 0.05], radius: 0.17, endRadius: 0.15, color: black }, { from: [x, y, 0.05], to: [x, y, 1], radius: 0.035, color: black }]),
  // Bent tube legs of the picnic table, splayed from the top to the floor.
  ...[640, 748].flatMap((x) => [1, -1].flatMap((s): PlanTube[] => [{ from: [x, 880 + s * 18, 0.72], to: [x, 880 + s * 48, 0.05], radius: 0.028, color: black }, { from: [x, 880 + s * 48, 0.05], to: [x, 880 + s * 66, 0.05], radius: 0.028, color: black }, { from: [x, 880 + s * 66, 0.05], to: [x, 880 + s * 66, 0.4], radius: 0.028, color: black }])),
];
const beams: PlanBeam[] = [
  ...boards.flatMap((b) => b.beams), ...neon(NEON_WALL, "Cook Out", 950, 2.24, 0.41, neonRed, 5, 0.026), ...neon(STREET, "40+ Fresh Shakes", 680, 2.58, 0.27, neonBlue, HALF + 5, 0.028),
  ...neon(KITCHEN_WALL, "Cookie Dough", 270, 3.46, 0.24, neonRed, 4, 0.018), ...neon(KITCHEN_WALL, "MILKSHAKES", 270, 3.14, 0.22, neonRed, 4, 0.02),
  ...LAMPS.map(([x, y, h]): PlanBeam => ({ from: [x, y, h + 0.12], to: [x, y, CEILING - 0.16], size: [0.015, 0.015], color: black })),
  ...[220, 420, 660, 900, 1040].map((y): PlanBeam => ({ from: [819, y, 3.42], to: [819, y + 45, 3.42], size: [0.03, 0.16], color: darkSteel })),
];

// Outside the glass: lawn, drive and West End to the left, the lot and its white wall above, the bank's lot below. The floor stands a meter over the street.
function outside(): PlanBackdrop {
  const boxes: PlanBackdrop["boxes"][number][] = [], add = (rect: PlanRect, y: number, top: number, color: Color) => boxes.push({ rect, y, h: top - y, color });
  const windows = (x: number, y0: number, y1: number, pane: Color) => { for (let y = y0 + 150; y < y1 - 200; y += 380) for (const h of [1, 5, 9, 13]) add([x, x + 12, y, y + 220], h, h + 1.9, pane); };
  add([-9000, 6000, -9000, 9000], -1.4, -1, [0.3, 0.3, 0.32, 1]); add([60, 2600, -3000, 40], -0.5, -0.3, [0.3, 0.3, 0.32, 1]); add([60, 2600, 1350, 5000], -1, -0.8, [0.32, 0.32, 0.34, 1]);
  add([-310, 40, 40, 1360], -1, -0.75, [0.4, 0.55, 0.24, 1]); add([-1150, -960, -4000, 5000], -1, -0.94, [0.72, 0.68, 0.6, 1]);
  add([-190, -140, 430, 480], -0.8, 5.5, [0.82, 0.08, 0.08, 1]); // pole of the sign
  add([-4600, -4300, -4000, -300], -1, 20, [0.7, 0.58, 0.42, 1]); windows(-4300, -4000, -300, [0.26, 0.34, 0.42, 1]);
  add([-4700, -4350, 200, 4200], -1, 18, [0.55, 0.28, 0.22, 1]); windows(-4350, 200, 4200, [0.3, 0.38, 0.46, 1]);
  add([-800, 3500, -1420, -1380], -0.5, 1.6, [0.86, 0.86, 0.84, 1]); add([-600, 3500, -2300, -2100], -0.5, 22, [0.62, 0.4, 0.32, 1]);
  for (let h = 3; h < 20; h += 3.6) add([-600, 3500, -2100, -2090], h, h + 1.8, [0.25, 0.33, 0.42, 1]);
  add([-500, 3500, 3600, 3800], -1, 6.5, [0.82, 0.82, 0.8, 1]); add([-300, 3300, 3590, 3600], 0.3, 2.8, [0.28, 0.36, 0.44, 1]);
  for (const [x, y] of [[150, -700], [480, -760]] as const) { add([x, x + 210, y, y + 460], 0.1, 0.8, [0.12, 0.12, 0.14, 1]); add([x + 15, x + 195, y + 120, y + 330], 0.8, 1.35, [0.2, 0.25, 0.3, 1]); }
  const sky: Color = [0.75, 0.9, 1.15, 1];
  add([-9200, -9000, -9000, 9000], -2, 60, sky); add([-9000, 6000, -9200, -9000], -2, 60, sky); add([-9000, 6000, 9000, 9200], -2, 60, sky);
  return { boxes, sun: [-0.4, 0.5, 0.8], shade: 0.72 };
}

export const COOK_OUT_INTERIOR: InteriorPlan = {
  slug: "cookOut",
  buildingId: "road/way/575898140",
  landmark: "Cook Out",
  grid: 59.1,
  elevation: 2000,
  storey: CEILING,
  frame: { px: [0, 0], uw: [734, -122], pxPerM: 100, top: "+u" },
  finish: { floor: floorTile, ceiling: [0.035, 0.035, 0.04, 1], wall: white, door: [0.42, 0.27, 0.16, 1], stair: steel, rail: steel },
  lightColor: [1, 0.93, 0.82],
  glass: { tint: [0.8, 0.88, 0.92], alpha: 0.12 },
  backdrop: outside(),
  floors: [{
    id: "1", y: 0,
    slabs: [[52, 192, 312, 1058], [192, 702, 202, 1148], [702, 897, 42, 1148], [897, 1300, 42, 790], [897, 1050, 790, 1348]],
    walls,
    rooms: [{ name: "Dining room", at: [270, 480] }, { name: "Queue", at: [935, 300] }, { name: "Hallway", at: [1200, 715] }, { name: "Side entrance", at: [980, 1200] }],
    lights: [[270, 500, 3], [270, 900, 3], [700, 700, 3], [780, 250, 3], [935, 450, 3], [1170, 250, 3.6], [1160, 715, 2.4], [975, 1080, 2.4]],
    hideLamps: true,
    fixtures: [...finishes, ...counter, ...behind, ...rails, ...belts, ...seating, ...condiments, ...joints, ...joists, ...boards.flatMap((b) => b.fixtures), ...hallways],
    beams,
    tubes,
  }],
};

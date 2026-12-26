// South of Terrace Place, between 21st and Broadway: the counseling center, the old red house, the Barbizon and the economists' block with its low
// garage, and the roof of solar panels in the parking lot. Outlines are the map's, looks Google Earth's October 2025 scan, heights the lidar's.
// u runs east north east along Terrace Place, w south toward Broadway.
import { box, type Lot, type Op, type Tone } from "../broadway/kit";
import { dark, grid, light, parts, ring, unit, walls } from "./belcourtEast";
import { hipped, lane, plate, post, type P2 } from "./campusRoofs";
import { flatRoof, noRoofKit, shell } from "./commonsEdge";
import { steps } from "./kitParts";
import type { Strip } from "./index";

// One long floor of rough red brick, thin windows in pairs down both sides, a brown awning at the far end.
function counseling(): Lot {
  const u: P2 = [-65, -49.3], front = 21.8, W = 15.7, D = 40.3, H = 5.4, k = shell("S", u, front), pairs = parts(1, D - 1, 9).flatMap((p) => [p - 0.75, p + 0.75]), b = k.back(D);
  for (const w of [k.left(), k.right(W)]) { grid(w, pairs, [0.9], 0.75, 3.1, dark); for (const p of parts(1, D - 1, 9)) w.op(p, 0.5, 2.6, 0.3, 0.1, "concrete"); w.op(D / 2, H - 0.35, D + 0.3, 0.45, 0.16, "trimWhite"); }
  b.op(W / 2, H - 0.35, W + 0.3, 0.45, 0.16, "trimWhite"); grid(b, [2.2, 13], [0.9], 1.2, 2.6, dark); b.door(9.6, 1.5, 2.3, "Counseling Center, awning door", -1.7); b.op(9.6, 0.95, 3.4, 0.5, 1.7, "brown");
  return {
    id: "way/544658967", name: "Vanderbilt University Psychological & Counseling Center", side: "S", u, front, depth: D, height: H, wall: "red", cover: 0,
    windows: [2.4, 5, 10.8, 13.4].map((x) => ({ x, y: 0.9, w: 0.95, h: 3.0, ...dark, cols: 1 })), doors: [{ x: W / 2, w: 1.9, h: 2.4, name: "Counseling Center" }],
    ops: [noRoofKit, ...k.ops, ...flatRoof(0, W, 0, D, H, "trimWhite", "fblr", 0.35, "trimWhite"), box(W / 2, H - 0.35, W + 0.3, 0.45, 0.16, "trimWhite"), box(W / 2, 2.75, 5.2, 0.22, 2.0, "brown"), ...[-2.3, 2.3].map((d) => post(W / 2 + d, -1.8, -0.4, 3.2, 0.1, "brown")), ...[-4.6, 4.6].map((d) => unit(W / 2 + d, -0.3, -1.2, 2.6, 0.9, 1.6, "brown")),
      ...([[5.1, 14.8, 2.5, 1.1, 2.5], [5.1, 27.8, 2.5, 1.1, 2.5], [11.8, 19.4, 3.5, 1.4, 3.5]] as const).map(([x, b, w, h, d]) => unit(x, H + 0.1, b, w, h, d, "roofTin")), unit(5.1, H + 0.12, 21.3, 0.28, 0.22, 17, "steel"),
      ...([[9.3, 7.5], [11.1, 13.7], [8, 24.2], [6.2, 38.8]] as const).map(([x, b]): Op => ({ k: "tank", x, y: H + 0.1, back: b, r: 0.28, h: 0.75, tone: "steel" }))],
    signs: [plate(W / 2, 3.2, ["COUNSELING CENTER", "come in, it is fine"], 3.8, 0.8, "#4b3427")], ...walls(k),
  };
}
// Red brick over a pale stone base, white eaves, a gray hip and one very proud white dormer over the door.
function redHouse(): Lot {
  const u: P2 = [2.5, 16.6], front = 26.2, W = 14.1, D = 13.4, E = 8.2, k = shell("S", u, front), F = [1.5, 5.3], f = k.front(), m = 9.6, soft = { ...light, frame: "white" as const, trim: 0.14 };
  for (const x of [2.2, 5.4]) grid(f, [x], F, 1.15, 2.0, soft); grid(f, [m, 12.4], [5.3], 1.15, 2.0, soft); grid(k.left(), [2.4, 5.4, 8.2, 11.2], F, 1.1, 2.0, soft); grid(k.right(W), [2.4, 6, 9.6], F, 1.1, 2.0, soft); grid(k.right(13.9), [14.4], F, 0.9, 1.8, soft); grid(k.back(17), [6.7], F, 1.1, 1.8, soft); grid(k.back(D), [2.4], F, 1.1, 1.8, soft);
  k.back(15.4).door(11.4, 1.0, 2.1, "Terrace Place house, yard door", -1.75);
  for (const w of [k.left(), k.right(W)]) { w.op(D / 2, 0, D, 0.9, 0.12, "stone"); w.op(D / 2, E - 0.4, D + 0.3, 0.4, 0.3, "trimWhite"); }
  return {
    id: "way/544658968", name: "Terrace Place house", side: "S", u, front, depth: D, height: E, wall: "red",
    outline: ring("S", u, front, [[W, 0], [W, D], [13.9, D], [13.9, 15.4], [8.9, 15.4], [8.9, 17], [4.6, 17], [4.6, D], [0, D], [0, 0]]), blocks: [{ x: [8.9, 13.9], back: [D, 15.4], top: E - 0.6, wall: "red" }, { x: [4.6, 8.9], back: [D, 17], top: E - 0.6, wall: "red" }],
    windows: [], doors: [{ x: m, w: 1.3, h: 2.4, name: "Terrace Place house" }],
    ops: [noRoofKit, ...k.ops, box(W / 2, 0, W, 0.9, 0.12, "stone"), box(W / 2, E - 0.4, W + 0.3, 0.4, 0.3, "trimWhite"), ...hipped(0, W, 0, D, E, 4.4, "steel", "trimWhite", 0.7), unit(9.3, E - 0.6, 15.2, 9.5, 0.25, 3.9, "trimWhite"),
      ...([[10.4, 5.2, E + 2.9], [10.4, 7.3, E + 2.9]] as const).map(([x, b, y]) => unit(x, y, b, 0.8, 0.12, 1.2, "ink")), ...([[2.7, 8.4, E + 2.0], [4.1, 11.2, E + 1.7], [6.3, 8.3, E + 3.2]] as const).map(([x, b, y]): Op => ({ k: "tank", x, y, back: b, r: 0.18, h: 0.45, tone: "trimWhite" })),
      // the dormer: a shingled body behind a stepped white face with a round top
      unit(m, E + 0.1, 1.6, 2.6, 2.6, 2.4, "steel"), { k: "poly", pts: [[m - 1.7, E + 0.2], [m + 1.7, E + 0.2], [m + 1.7, E + 1.5], [m + 0.95, E + 1.9], [m + 0.95, E + 2.8], [m + 0.5, E + 3.5], [m - 0.5, E + 3.5], [m - 0.95, E + 2.8], [m - 0.95, E + 1.9], [m - 1.7, E + 1.5]], out: 0.1, thick: 0.4, tone: "trimWhite" }, box(m, E + 0.8, 0.9, 1.3, 0.14, "ink"),
      { k: "awning", x: 9.9, y: 2.75, w: 7.6, h: 0.7, out: 2.4, tone: "steel" }, box(9.9, 2.52, 7.4, 0.25, 2.2, "trimWhite", -2.0), ...[6.4, 8.3, 11, 13.4].map((x) => post(x, -2.1, -0.5, 3.1)), unit(9.9, -1.0, -1.2, 7.6, 1.05, 2.4, "stone"),
      // the fenced yard behind
      ...[[2.6, 26.4, 0.1, 18], [13.8, 26.4, 0.1, 18]].map(([x, b, w, d]) => unit(x!, -2.6, b!, w!, 2.4, d!, "deckWood")), unit(8.2, -2.8, 35.4, 11.3, 2.6, 0.1, "deckWood")],
    signs: [plate(m, 3.55, ["MIND THE GAP YEAR"], 2.6, 0.4)], ...walls(k), note: "No tenant found: the plate is ours",
  };
}
// The Barbizon: five floors of white panels end on to Broadway, a band at each floor, an air conditioner under every window.
function barbizon(): Lot {
  const u: P2 = [3.6, 16.6], front = 71, W = 13, D = 46.4, H = 15.2, k = shell("S", u, front), F = steps(1.1, 2.95, 5), b = k.back(D), cols = parts(1.4, D - 1.4, 11);
  for (const [w, len, xs, wide] of [[k.left(), D, cols, 1.5], [k.right(W), D, cols, 1.5], [k.front(), W, [2.6, 10.4], 1.2], [b, W, [2.4, 5.1, 7.9, 10.6], 1.0]] as const) {
    for (const [i, y] of F.entries()) for (const x of xs) { if ((w === b || w === k.front()) && i === 0 && Math.abs(x - 6.5) < 2) continue; w.win(x, y, wide, 1.35, { ...dark, cols: 2, trim: 0.1, frame: "iron" }); if (len === D) w.op(x, y - 0.42, 0.75, 0.38, 0.2, "steel"); }
    for (const y of F.slice(1)) w.op(len / 2, y - 0.75, len, 0.2, 0.08, "concrete"); w.op(len / 2, H - 0.3, len + 0.3, 0.55, 0.2, "trimWhite"); w.op(len / 2, 0, len, 0.5, 0.06, "concrete");
  }
  k.left().door(D - 3.2, 1.6, 2.3, "Barbizon Apartments", -0.9); k.left().op(D - 3.2, 1.7, 3.4, 0.25, 1.8, "brown");
  return {
    id: "way/544658974", name: "Barbizon Apartments", side: "S", u, front, depth: D, height: H, wall: "white", outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), windows: [], doors: [{ x: 6.5, w: 1.4, h: 2.3, name: "Barbizon Apartments, garden door" }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W, 0.2, D, "brown"), ...flatRoof(0, W, 0, D, H, "trimWhite", "fblr", 0.45, "brown").slice(1), unit(3.3, H, 42.2, 3.6, 1.5, 4.2, "roofTin"),
      ...([[2.3, 8.0], [12.8, 4.8], [17.9, 8.4]] as const).map(([q, x]): Op => ({ k: "tank", x, y: H + 0.2, back: q, r: 0.32, h: 0.45, tone: "trimWhite" })), ...([[32.5, 4.8], [32.4, 8.4]] as const).map(([q, x]): Op => ({ k: "tank", x, y: H + 0.2, back: q, r: 0.45, h: 0.55, tone: "trimWhite" })), ...([[6.1, 6.0], [15.5, 5.5], [40.5, 8.0]] as const).map(([q, x]) => unit(x, H + 0.2, q, 0.75, 0.45, 0.75, "roofTin")), box(6.5, 2.6, 2.6, 0.2, 1.1, "brown")],
    signs: [], flank: { at: "left", windows: [], ops: k.side, signs: [{ x: D - 9, y: 11.6, w: 6.4, h: 2.2, lines: ["BARBIZON", "APARTMENTS"], bg: "#2f3338", ink: "#f4f1e8", out: 0.2, neon: 0.7 }] }, extra: { windows: k.windows, doors: k.doors },
    note: "The end by Broadway is cut at an angle on the map and straight here",
  };
}
// 2014 Broadway: a brown roof with skylights, gray slabs with dark slots to the east, brick and tan boards to the garage and the street.
function economists(): Lot {
  const u: P2 = [-43.7, -17], front = 75.7, W = 26.7, D = 53.2, B = 55.7, H = 11.8, k = shell("S", u, front), east = k.left(), west = k.right(W), b = k.back(D), end = k.back(B);
  for (const p of parts(1.5, D - 1.5, 7)) { east.win(p, 0.9, 1.5, 9.2, { ...dark, cols: 1, panes: "grid", bar: 0.33 }); for (const e of [-1, 1]) east.op(p + e * 1.0, 0, 0.35, H - 0.6, 0.35, "concrete"); }
  east.op(D / 2, 0, D, H, 0.05, "concrete"); east.op(D / 2, H - 0.7, D + 0.2, 0.7, 0.3, "concrete");
  west.op(27, 5.4, 26, 5.4, 0.18, "wood"); west.op(27, 0, 26, 4.6, 0.1, "ink"); grid(west, parts(15, 39, 5), [2.7], 3.4, 1.7, { ...dark, cols: 3 }); west.op(9, 6.6, 9, 0.3, 1.9, "trimCream"); west.op(30, 4.8, 5, 0.25, 1.5, "trimWhite"); grid(west, [44, 48, 52], [1.2, 6.2], 1.2, 1.8, dark);
  grid(b, [2.6, 6.2, 9.8], [1.1], 2.4, 1.3, { ...dark, cols: 3 }); b.win(6.6, 5.4, 7.6, 2.6, { ...dark, cols: 5 }); b.op(6.6, 8.3, 9.4, 3.0, 0.18, "wood");
  grid(end, [15.6, 18.4, 21.2, 24], [1.1], 1.8, 1.3, { ...dark, cols: 2 }); end.win(20.2, 5.0, 8.4, 2.6, { ...dark, cols: 6 }); end.op(20.2, 7.9, 10, 3.2, 0.2, "wood"); end.op(20.2, 4.2, 11, 0.5, 0.9, "brown");
  b.door(12.4, 1.8, 2.4, "American Economic Association", 0.35); b.op(12.2, 2.75, 2.8, 0.25, 1.6, "ink");
  return {
    id: "way/544658975", name: "American Economic Association", side: "S", u, front, depth: D, height: H, wall: "red", outline: ring("S", u, front, [[W, 0], [W, B], [13.7, B], [13.7, D], [0, D], [0, 0]]), blocks: [{ x: [13.7, W], back: [D, B], top: H, wall: "red" }],
    windows: [5, 21].map((x) => ({ x, y: 1.0, w: 1.4, h: 1.8, ...dark, cols: 1 })), doors: [{ x: 13.3, w: 1.6, h: 2.3, name: "American Economic Association, back door" }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W, 0.2, D, "brown"), unit(20.2, H, 54.4, 13, 0.2, 2.5, "brown"), box(W / 2, H - 0.3, W + 0.2, 0.5, 0.14, "brown"), ...[22, 27, 32, 37].flatMap((q) => [14.6, 18.6].map((x): Op => ({ k: "gable", x, y: H + 0.2, back: q, w: 2.2, h: 0.8, depth: 2.2, tone: "trimWhite" }))), unit(9, H + 0.2, 10, 5, 2.8, 5, "slate"), unit(9, H + 0.2, 15, 2.6, 5.4, 3, "steel"), unit(12, H + 0.2, 33, 1.8, 1.2, 1.8), unit(11, H + 0.2, 27, 1.8, 1.2, 1.8), box(13.3, 2.6, 3, 0.2, 1.1, "ink")],
    signs: [], ...walls(k), note: "The front door is on the Broadway end; its place there is a guess, the overpass wall hides it",
  };
}
// The low garage beside it: brick piers, dark slots, a sand colored roof you could mistake for a beach.
function centerGarage(): Lot {
  const u: P2 = [-66.1, -47], front = 70.7, W = 19.1, D = 64.8, H = 3.3, k = shell("S", u, front), slots = (w: ReturnType<typeof k.front>, a: number, b: number, n: number, y = 1.15): void => { for (const p of parts(a, b, n)) { w.op(p, y, (b - a) / n - 0.7, 1.2, 0.03, "ink"); w.op(p, y + 1.2, (b - a) / n - 0.7, 0.14, 0.12, "concrete"); } };
  slots(k.right(W), 1, D - 1, 9); slots(k.back(D), 5, W - 1, 2); slots(k.right(W), 36, D - 1, 4, -1.7); slots(k.back(D), 5, W - 1, 2, -1.9); for (const w of [k.left(), k.right(W)]) w.op(D / 2, H - 0.3, D + 0.2, 0.5, 0.18, "trimCream"); k.back(D).op(W / 2, H - 0.3, W + 0.2, 0.5, 0.18, "trimCream"); k.back(D).door(2.4, 1.2, 2.2, "Center Garage, Broadway end", -3.0);
  return {
    id: "way/723536872", name: "Center Garage", side: "S", u, front, depth: D, height: H, wall: "orange", outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), windows: [{ x: 4.1, y: 1.1, w: 0.9, h: 1.0, ...dark, cols: 1 }], doors: [{ x: 2.4, w: 1.4, h: 2.2, name: "Center Garage" }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W, 0.16, D, "trimCream"), box(W / 2, H - 0.3, W + 0.2, 0.5, 0.18, "trimCream"), ...[7.6, 14.2].flatMap((x) => [box(x, 0, 5.2, 2.6, 0.04, "ink"), box(x, 2.6, 5.4, 0.3, 0.16, "yellow")]), ...([[5, 14], [13, 30], [6, 52]] as const).map(([x, b]) => unit(x, H + 0.16, b, 2.6, 0.02, 1.7, "tan"))],
    signs: [plate(7.6, 2.62, ["CLEARANCE: OPTIMISTIC"], 3.2, 0.26, "#e8b93f", "#1c1c1e")], ...walls(k),
  };
}
// The solar roof over four parking places: posts and panels stand free, what counts as the building is the inverter hut under its corner.
function solarRoof(): Lot {
  const u: P2 = [-77.4, -75.2], front = 118.2, W = 2.2, D = 1.6, k = shell("S", u, front), X: P2 = [-0.4, 14.2], Z: P2 = [-0.9, 10.3], cx = (X[0] + X[1]) / 2, navy: Tone = "navy";
  k.left().win(0.8, 1.2, 0.8, 0.6, dark); k.right(W).win(0.8, 1.2, 0.8, 0.6, dark);
  return {
    id: "way/771275339", name: "Solar parking roof", side: "S", u, front, depth: D, height: 2.4, wall: "slate", windows: [], doors: [{ x: 1.1, w: 0.9, h: 2.0, name: "Solar parking roof" }],
    outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), ops: [noRoofKit, ...k.ops, unit(cx, 4.55, 4.7, 14.6, 0.18, 11.2, "steel"), ...parts(X[0], X[1], 9).flatMap((x) => parts(Z[0], Z[1], 6).map((b) => unit(x, 4.73, b, 1.5, 0.05, 1.74, navy))), ...[3.6, 10.2].flatMap((x) => [unit(x, -0.6, 5, 0.4, 5.1, 0.4, "steel"), unit(x, 4.3, 4.7, 0.25, 0.25, 10.6, "steel")])],
    signs: [{ x: 1.1, y: 2.06, w: 1.5, h: 0.28, lines: ["SUN GOES IN HERE"], bg: "#e8b93f", ink: "#1c1c1e", out: 0.1, neon: 0.2 }], ...walls(k), note: "Four car roof on two posts; the hut under it is ours, a building needs a door",
  };
}
export const TERRACE_SOUTH: Strip = {
  id: "TerraceSouth", name: "Terrace Place, south side", frame: lane(58.5, 310, 220), lots: [counseling(), redHouse(), barbizon(), economists(), centerGarage(), solarRoof()], replaces: [],
  cars: [{ from: [-87.6, 126], to: [-79, 126], every: 2.8, turn: 90 }],
};

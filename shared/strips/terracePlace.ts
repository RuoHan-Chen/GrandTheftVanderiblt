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
    ops: [...k.ops, box(W / 2, H - 0.35, W + 0.3, 0.45, 0.16, "trimWhite"), box(W / 2, 2.75, 5.2, 0.22, 2.0, "brown"), ...[-2.3, 2.3].map((d) => post(W / 2 + d, -1.8, -0.4, 3.2, 0.1, "brown")), ...[-4.6, 4.6].map((d) => unit(W / 2 + d, -0.3, -1.2, 2.6, 0.9, 1.6, "brown"))],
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
      // the dormer: a stepped white gable with a round top
      unit(m, E + 0.1, 1.6, 2.6, 2.6, 2.4, "trimWhite"), { k: "poly", pts: [[m - 1.7, E + 0.2], [m + 1.7, E + 0.2], [m + 1.7, E + 1.5], [m + 0.95, E + 1.9], [m + 0.95, E + 2.8], [m + 0.5, E + 3.5], [m - 0.5, E + 3.5], [m - 0.95, E + 2.8], [m - 0.95, E + 1.9], [m - 1.7, E + 1.5]], out: 0.1, thick: 0.4, tone: "trimWhite" }, box(m, E + 0.8, 0.9, 1.3, 0.14, "ink"),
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
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W, 0.2, D, "brown"), ...flatRoof(0, W, 0, D, H, "trimWhite", "fblr", 0.45, "brown").slice(1), unit(6.5, H, D - 5, 3.4, 1.5, 3.0, "brown"), ...[8, 17, 26, 34].map((q, i) => unit(4 + (i % 3) * 2.4, H + 0.2, q, 0.9, 0.7, 0.9)), box(6.5, 2.6, 2.6, 0.2, 1.1, "brown")],
    signs: [], flank: { at: "left", windows: [], ops: k.side, signs: [{ x: D - 9, y: 11.6, w: 6.4, h: 2.2, lines: ["BARBIZON", "APARTMENTS"], bg: "#2f3338", ink: "#f4f1e8", out: 0.2, neon: 0.7 }] }, extra: { windows: k.windows, doors: k.doors },
    note: "The end by Broadway is cut at an angle on the map and straight here",
  };
}
// 2014 Broadway: a brown roof with six square skylights, gray slabs with dark slots to the east, brick and tan boards to the garage and the street.
function economists(): Lot {
  const u: P2 = [-43.7, -17], front = 75.7, W = 26.7, D = 53.2, B = 55.7, H = 11.8, k = shell("S", u, front), east = k.left(), west = k.right(W), b = k.back(D), end = k.back(B);
  for (const p of parts(1.5, D - 1.5, 7)) { east.win(p, 0.9, 1.5, 9.2, { ...dark, cols: 1, panes: "grid", bar: 0.33 }); for (const e of [-1, 1]) east.op(p + e * 1.0, 0, 0.35, H - 0.6, 0.35, "concrete"); }
  east.op(D / 2, 0, D, H, 0.05, "concrete"); east.op(D / 2, H - 0.7, D + 0.2, 0.7, 0.3, "concrete");
  west.op(27, 5.4, 26, 5.4, 0.18, "wood"); west.op(27, 0, 26, 4.6, 0.1, "ink"); grid(west, parts(15, 39, 5), [2.7], 3.4, 1.7, { ...dark, cols: 3 }); west.op(9, 6.6, 9, 0.3, 1.9, "trimCream"); west.op(30, 4.8, 5, 0.25, 1.5, "trimWhite"); grid(west, [44, 48, 52], [1.2, 6.2], 1.2, 1.8, dark);
  // Broadway end, January 2025: brick plinth and central spine, ribbed off-white upper panels, folded brick transitions and a shadowed recessed corner.
  for (const x of [21.5, 16.5]) end.win(x, 0.8, 4.5, 1.8, { ...dark, cols: 2, panes: "pane" });
  b.win(10.0, 0.8, 4.5, 1.8, { ...dark, cols: 2, panes: "pane" }); b.win(4.5, 1.0, 1.2, 1.1, { ...dark, cols: 1, panes: "pane" });
  for (const x of parts(19.4, 24.6, 5)) end.win(x, 3.65, 0.75, 1.35, { ...dark, cols: 1, panes: "pane" });
  end.op(22.0, 5.2, 6.0, 6.6, 0.12, "trimCream"); b.op(6.5, 5.2, 9.0, 6.6, 0.12, "trimCream");
  for (const x of parts(19.3, 24.7, 12)) end.op(x, 5.28, 0.04, 6.44, 0.17, "concrete");
  for (const x of parts(2.3, 10.7, 18)) b.op(x, 5.28, 0.04, 6.44, 0.17, "concrete");
  b.op(1.6, 0.2, 3.2, 4.7, 0.05, "ink"); for (const x of [0.35, 2.85]) b.op(x, 0.1, 0.28, 4.8, 0.12, "trimCream");
  end.op(22.0, 5.05, 6.4, 0.18, 0.16, "brown"); b.op(6.5, 5.05, 9.4, 0.18, 0.16, "brown");
  return {
    id: "way/544658975", name: "American Economic Association", side: "S", u, front, depth: D, height: H, wall: "red", outline: ring("S", u, front, [[W, 0], [W, B], [13.7, B], [13.7, D], [0, D], [0, 0]]), blocks: [{ x: [13.7, W], back: [D, B], top: H, wall: "red" }],
    windows: [5, 21].map((x) => ({ x, y: 1.0, w: 1.4, h: 1.8, ...dark, cols: 1 })), doors: [{ x: 13.3, w: 1.6, h: 2.3, name: "American Economic Association entrance", unseen: true }],
    ops: [noRoofKit, ...k.ops, { k: "poly", pts: [[7.6, 0], [7.6, 5.2], [0.8, 0]], out: -53.38, thick: 0.18, tone: "red" }, { k: "poly", pts: [[3.9, 1.0], [3.9, 2.1], [5.1, 2.1], [5.1, 1.0]], out: -53.62, thick: 0.03, tone: "ink" }, { k: "wedge", pts: [[24.0, -55.7], [26.7, -53.35], [26.7, -52.75], [24.0, -55.1]], y: 0, h: H, tone: "red" }, { k: "wedge", pts: [[10.7, -53.0], [11.5, -53.8], [11.5, -53.3], [10.7, -52.5]], y: 0, h: H, tone: "red" }, { k: "wedge", pts: [[18.5, -55.6], [19.3, -55.0], [19.3, -54.5], [18.5, -55.1]], y: 0, h: H, tone: "red" }, unit(W / 2, H, D / 2, W, 0.2, D, "brown"), unit(20.2, H, 54.4, 13, 0.2, 2.5, "brown"), box(W / 2, H - 0.3, W + 0.2, 0.5, 0.14, "brown"), ...[15.3, 22.3, 29.3].flatMap((q) => [19.2, 23.5].map((x): Op => ({ k: "gable", x, y: H + 0.2, back: q, w: 2.2, h: 0.35, depth: 2.2, tone: "roofTin" }))), unit(8.3, H + 0.2, 7.5, 4.0, 5.9, 3.8, "steel"), ...[1.2, 2.3, 3.4, 4.5].flatMap((y) => [unit(8.3, H + y, 5.55, 4.1, 0.08, 0.06, "ink"), unit(8.3, H + y, 9.45, 4.1, 0.08, 0.06, "ink"), unit(6.25, H + y, 7.5, 0.06, 0.08, 3.9, "ink"), unit(10.35, H + y, 7.5, 0.06, 0.08, 3.9, "ink")]), unit(13, H + 0.2, 6.3, 6, 2.7, 6, "ink"), { k: "tank", x: 13, y: H + 2.9, back: 6.3, r: 1.05, h: 0.12, tone: "steel" }, { k: "tank", x: 13, y: H + 3.02, back: 6.3, r: 0.82, h: 0.04, tone: "ink" }, { k: "tank", x: 17.8, y: H + 0.2, back: 15.0, r: 0.42, h: 0.45, tone: "trimWhite" }, unit(17.2, H + 0.2, 21.0, 1.7, 1.1, 1.7, "roofTin"), unit(17.2, H + 0.2, 29.8, 1.7, 1.1, 1.7, "roofTin"), box(13.3, 2.6, 3, 0.2, 1.1, "ink")],
    signs: [{ x: 6.5, y: 7.15, w: 6.2, h: 2.3, lines: ["CENTER BUILDING", "2014"], font: "sans", bg: "#e5e0d2", ink: "#202326", out: -53.6, cant: 180, neon: 0 }], ...walls(k), note: "January 2025 Broadway view: folded brick blades, ribbon windows and ribbed metal panels; the exact entrance inside the shadowed east bay is hidden by the pole and planting",
  };
}
// The low garage beside it: brick piers, tall open parking bays, a cream fascia and a sand colored roof you could mistake for a beach.
function centerGarage(): Lot {
  const u: P2 = [-66.1, -47], front = 70.7, W = 19.1, D = 64.8, H = 3.3, k = shell("S", u, front), end = k.back(D), open: P2 = [4.6, 17.1], clear = 2.45;
  for (const w of [k.left(), k.right(W)]) w.op(D / 2, H - 0.3, D + 0.2, 0.5, 0.18, "trimCream");
  end.op(W / 2, clear, W + 0.2, H - clear, 0.16, "trimCream");
  for (const p of parts(0.8, W - 0.8, 18)) end.op(p, clear + 0.03, 0.045, H - clear - 0.06, 0.19, "concrete");
  for (const x of [7.6, 14.1]) { end.op(x, clear - 0.12, 6.0, 0.18, 0.22, "yellow"); for (const p of parts(x - 2.7, x + 2.7, 6)) end.op(p, clear - 0.1, 0.45, 0.14, 0.24, "ink"); }
  return {
    id: "way/723536872", name: "Center Garage", side: "S", u, front, depth: D, height: H, wall: "orange", solidWall: "stripBrick", outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), backNotch: { x: open, back: D, h: clear }, windows: [], doors: [{ x: W / 2, w: 2.2, h: 2.1, name: "Center Garage, open parking bay", unseen: true }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W, 0.16, D, "trimCream"), box(W / 2, H - 0.3, W + 0.2, 0.5, 0.18, "trimCream"), unit(10.85, 0, D - 0.35, 0.5, clear, 0.58, "orange"), unit(18.1, 0, D - 0.5, 2.0, H, 1.0, "orange"), ...[8, 16, 24, 32, 40, 48, 56].map((b) => unit(W - 0.3, 0, b, 0.6, clear, 0.7, "orange")), ...([[5, 14], [13, 30], [6, 52]] as const).map(([x, b]) => unit(x, H + 0.16, b, 2.6, 0.02, 1.7, "tan"))],
    signs: [], ...walls(k), note: "January 2025 Broadway view: two tall open parking bays near strip u -54.6 and -61.1 under a ribbed pale metal fascia; west-side pier spacing and street retaining-wall centerlines are unresolved",
  };
}
// The solar roof over the parking rows: posts and panels stand free, what counts as the building is the plain equipment cabinet under its corner.
function solarRoof(): Lot {
  const u: P2 = [-76.9, -75.7], front = 118.6, W = 1.2, D = 0.8, k = shell("S", u, front), X: P2 = [-0.6, 13.4], Z: P2 = [-1.1, 9.7], cx = (X[0] + X[1]) / 2, cz = (Z[0] + Z[1]) / 2, navy: Tone = "navy";
  return {
    id: "way/771275339", name: "Solar parking roof", side: "S", u, front, depth: D, height: 1.2, wall: "slate", solidWall: "slate", windows: [], doors: [{ x: 0.6, w: 0.5, h: 0.9, name: "Solar parking roof cabinet", unseen: true }],
    outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), ops: [noRoofKit, ...k.ops, unit(cx, 5.35, cz, 14.6, 0.18, 11.2, "steel"), ...parts(X[0], X[1], 15).flatMap((x) => parts(Z[0], Z[1], 6).map((b) => unit(x, 5.53, b, 0.95, 0.05, 1.7, navy))), ...Array.from({ length: 16 }, (_, i) => unit(-0.9 + i * 0.97, 5.59, cz, 0.035, 0.025, 11.1, "steel")), ...Array.from({ length: 7 }, (_, i) => unit(cx, 5.59, -1.3 + i * 1.87, 14.5, 0.025, 0.035, "steel")), ...[2.0, 10.8].flatMap((x) => [unit(x, -0.6, cz, 0.4, 5.9, 0.4, "steel"), unit(x, 5.1, cz, 0.25, 0.25, 11.0, "steel")])],
    signs: [], ...walls(k), note: "Ninety panels over the parking rows; the small cabinet under them is plain in the available evidence",
  };
}
export const TERRACE_SOUTH: Strip = {
  id: "TerraceSouth", name: "Terrace Place, south side", frame: lane(58.5, 310, 220), lots: [counseling(), redHouse(), barbizon(), economists(), centerGarage(), solarRoof()], replaces: [],
  cars: [{ from: [-87.6, 126], to: [-79, 126], every: 2.8, turn: 90 }],
};

// South of Terrace Place, between 21st and Broadway: the counseling center, the old red house, the Barbizon and the economists' block with its low
// garage, and the roof of solar panels in the parking lot. Outlines are the map's, looks Google Earth's October 2025 scan, heights the lidar's.
// u runs east north east along Terrace Place, w south toward Broadway.
import { box, cornice, type Lot, type Op, type Tone } from "../broadway/kit";
import { dark, grid, light, parts, ring, unit, walls } from "./belcourtEast";
import { hipped, lane, plate, post, type P2 } from "./campusRoofs";
import { flatRoof, noRoofKit, shell } from "./commonsEdge";
import { steps } from "./kitParts";
import type { Strip } from "./index";

/** Black metal rails in lot coordinates, with posts and two horizontal bars. */
const railLine = (x0: number, x1: number, back: number, y: number): Op[] => {
  const n = Math.max(2, Math.ceil((x1 - x0) / 1.15) + 1);
  return [unit((x0 + x1) / 2, y + 0.74, back, x1 - x0, 0.055, 0.055, "ink"), unit((x0 + x1) / 2, y + 0.4, back, x1 - x0, 0.045, 0.045, "ink"),
    ...Array.from({ length: n }, (_, i): Op => ({ k: "tank", x: x0 + ((x1 - x0) * i) / (n - 1), y, back, r: 0.035, h: 0.82, tone: "ink" }))];
};
/** A sloping thin metal rail following a stair or ramp. */
const slopedRail = (x: number, out0: number, out1: number, y0: number, y1: number): Op => ({ k: "ramp", pts: [[x, out0], [x + 0.06, out0], [x + 0.06, out1], [x, out1]], tops: [y0, y0, y1, y1], deep: 0.055, tone: "ink" });
/** Solid descending entry steps, firstOut and later centers in meters out from the front wall. */
const stairRun = (x: number, width: number, firstOut: number, count: number): Op[] => Array.from({ length: count }, (_, i): Op => unit(x, -0.5, -(firstOut + i * 0.5), width, 0.75 - i * 0.12, 0.52, "concrete"));

// One long floor of rough red brick, thin windows in pairs down both sides, a recessed glazed front and a raised brick terrace.
function counseling(): Lot {
  const u: P2 = [-65, -49.3], front = 21.8, W = 15.7, D = 40.3, H = 6.1, k = shell("S", u, front), bays = parts(1, D - 1, 9), pairs = bays.flatMap((p) => [p - 0.75, p + 0.75]), b = k.back(D), piers = [2.1, 5.2, 10.5, 13.6] as const;
  for (const w of [k.left(), k.right(W)]) { grid(w, pairs, [0.8], 0.7, 3.3, dark); for (const p of bays) { w.op(p, 0.2, 0.48, H - 0.7, 0.1, "concrete"); w.op(p - 1.95, 0.2, 0.58, H - 0.7, 0.08, "concrete"); w.op(p + 1.25, 0.35, 0.75, 0.4, 0.04, "roofTin"); } w.op(D / 2, H - 0.1, D + 0.2, 0.1, 0.06, "trimWhite"); }
  b.op(W / 2, H - 0.1, W + 0.2, 0.1, 0.06, "trimWhite"); grid(b, [2.2, 13], [0.9], 1.2, 2.6, dark); b.door(9.6, 1.5, 2.3, "Counseling Center, rear door", -1.7);
  return {
    id: "way/544658967", name: "Vanderbilt University Psychological & Counseling Center", side: "S", u, front, depth: D, height: H, wall: "red", cover: 0,
    windows: ([[1.8, 2.6], [4.8, 2.4], [10.9, 2.4], [14.0, 2.4]] as const).map(([x, w]) => ({ x, y: 0.35, w, h: 3.2, ...dark, cols: 3, panes: "grid" as const })), doors: [{ x: W / 2, w: 1.9, h: 2.4, name: "Counseling Center" }],
    ops: [noRoofKit, ...k.ops, ...flatRoof(0, W, 0, D, H, "trimWhite", "fblr", 0.13, "trimWhite"), box(W / 2, H - 0.1, W + 0.2, 0.1, 0.06, "trimWhite"),
      // recessed glazed front behind concrete piers, with the raised brick terrace wall, hedge, steps and rails
      box(W / 2, 3.85, W + 0.4, 0.24, 1.2, "concrete"), ...piers.map((x) => box(x, 0, 0.42, 3.85, 0.9, "concrete")),
      unit(4.75, -1.35, -4.9, 9.5, 1.35, 0.65, "red"), unit(13.95, -1.35, -4.9, 3.3, 1.35, 0.65, "red"),
      unit(4.65, -0.08, -4.12, 9.3, 0.68, 1.0, "green"), unit(13.95, -0.08, -4.12, 3.2, 0.68, 1.0, "green"),
      ...stairRun(10.75, 3.0, 1.25, 7), slopedRail(9.15, 1.3, 5.0, 0.78, -0.05), slopedRail(12.35, 1.3, 5.0, 0.78, -0.05),
      { k: "ramp", pts: [[14.0, 4.25], [15.3, 4.25], [15.3, 1.3], [14.0, 1.3]], tops: [-0.85, -0.85, -0.05, -0.05], deep: 0.16, tone: "concrete" }, slopedRail(13.93, 4.2, 1.35, -0.02, 0.76), slopedRail(15.33, 4.2, 1.35, -0.02, 0.76),
      ...([[5, 14.4, 2.3, 0.8, 2.3], [5, 26.7, 2.3, 0.8, 2.3], [9.2, 6.4, 1.8, 0.7, 2.0], [12.1, 18.7, 4.0, 2.0, 4.0]] as const).map(([x, b, w, h, d]) => unit(x, H + 0.1, b, w, h, d, "roofTin")), unit(5, H + 0.12, 20.55, 0.28, 0.22, 12.3, "steel"),
      ...([[11.1, 13.7], [8, 24.2], [6.2, 38.8]] as const).map(([x, b]): Op => ({ k: "tank", x, y: H + 0.1, back: b, r: 0.28, h: 0.75, tone: "steel" }))],
    signs: [{ x: 11.0, y: -0.62, w: 1.25, h: 0.55, lines: ["2015 TERRACE PLACE", "UCC"], bg: "#242820", ink: "#eee8d8", out: 5.18, neon: 0.2 }], ...walls(k),
  };
}
// Red brick over a pale stone base, white eaves, a gray hip and the ornate central gable over the portico.
function redHouse(): Lot {
  const u: P2 = [2.5, 16.6], front = 26.2, W = 14.1, D = 13.4, E = 8.2, k = shell("S", u, front), F = [1.5, 5.3], f = k.front(), c = W / 2, soft = { ...light, frame: "white" as const, trim: 0.14 };
  const upper = [2.35, 3.65, 6.4, 7.7, 10.45, 11.75] as const;
  grid(f, upper, [5.05], 0.7, 1.9, { ...soft, panes: "colonial", cols: 1 });
  for (const x of [2.8, 11.3]) f.win(x, 0.65, 2.0, 2.8, { ...soft, panes: "colonial", cols: 2, round: true, arch: 0.65, trim: 0.16 });
  grid(k.left(), [2.4, 5.4, 8.2, 11.2], F, 1.1, 2.0, soft); grid(k.right(W), [2.4, 6, 9.6], F, 1.1, 2.0, soft); grid(k.right(13.9), [14.4], F, 0.9, 1.8, soft); grid(k.back(17), [6.7], F, 1.1, 1.8, soft); grid(k.back(D), [2.4], F, 1.1, 1.8, soft);
  k.back(15.4).door(11.4, 1.0, 2.1, "Terrace Place house, yard door", -1.75);
  for (const w of [k.left(), k.right(W)]) { w.op(D / 2, 0, D, 0.9, 0.12, "stone"); w.op(D / 2, E - 0.4, D + 0.3, 0.4, 0.3, "trimWhite"); }
  const gableOutline = [[-2.15, 0], [2.15, 0], [2.15, 1.65], [1.82, 1.9], [1.82, 2.6], [1.48, 2.8], [1.48, 3.1], [1.05, 3.3], [0.88, 3.65], [0.45, 3.8], [0, 4.1], [-0.45, 3.8], [-0.88, 3.65], [-1.05, 3.3], [-1.48, 3.1], [-1.48, 2.8], [-1.82, 2.6], [-1.82, 1.9], [-2.15, 1.65]] as const;
  const gableFace = (sx: number, base: number, sy: number, out: number, thick: number, tone: Tone): Op => ({ k: "poly", pts: gableOutline.map(([dx, dy]): P2 => [c + dx * sx, E + base + dy * sy]), out, thick, tone });
  return {
    id: "way/544658968", name: "Terrace Place house", side: "S", u, front, depth: D, height: E, wall: "red",
    outline: ring("S", u, front, [[W, 0], [W, D], [13.9, D], [13.9, 15.4], [8.9, 15.4], [8.9, 17], [4.6, 17], [4.6, D], [0, D], [0, 0]]), blocks: [{ x: [8.9, 13.9], back: [D, 15.4], top: E - 0.6, wall: "red" }, { x: [4.6, 8.9], back: [D, 17], top: E - 0.6, wall: "red" }],
    windows: [], doors: [{ x: c, w: 1.6, h: 2.4, name: "Terrace Place house", unseen: true }],
    ops: [noRoofKit, ...k.ops, box(W / 2, 0, W, 0.9, 0.12, "stone"), cornice(E - 0.5, "trimWhite", 0.6, 0.55, 28), ...hipped(0, W, 0, D, E, 4.4, "steel", "trimWhite", 0.7), unit(9.3, E - 0.6, 15.2, 9.5, 0.25, 3.9, "trimWhite"),
      ...([[10.4, 5.2, E + 2.9], [10.4, 7.3, E + 2.9]] as const).map(([x, b, y]) => unit(x, y, b, 0.8, 0.12, 1.2, "ink")), ...([[2.7, 8.4, E + 2.0], [4.1, 11.2, E + 1.7], [6.3, 8.3, E + 3.2]] as const).map(([x, b, y]): Op => ({ k: "tank", x, y, back: b, r: 0.18, h: 0.45, tone: "trimWhite" })),
      // the central bay and its scrolled pale parapet
      unit(c, E + 0.15, 1.55, 3.3, 2.0, 2.4, "red"), gableFace(1, 0.25, 1, 0.16, 0.5, "trimWhite"), gableFace(0.76, 0.55, 0.76, 0.24, 0.24, "red"),
      ...[-1, 0, 1].flatMap((q): Op[] => [box(c + q, E + 0.72, 0.62, 1.45, 0.27, "trimWhite"), box(c + q, E + 0.88, 0.42, 1.1, 0.32, "ink")]),
      box(c, E + 3.12, 0.75, 0.45, 0.3, "ink"), { k: "arch", x: c, y: E + 3.18, w: 0.9, band: 0.12, out: 0.34, tone: "trimWhite" },
      ...[[-1.8, E + 2.85], [1.8, E + 2.85], [0, E + 4.15]].map(([dx, y]): Op => ({ k: "tank", x: c + dx!, y: y!, back: -0.22, r: 0.07, h: 0.32, tone: "trimWhite", top: 0.025, dome: 0.12 })),
      // classical portico: four round columns, a deep frieze and small dentils
      box(c, 3.18, 7.5, 0.62, 2.9, "trimWhite"), box(c, 3.0, 7.2, 0.18, 2.78, "trimCream"),
      ...Array.from({ length: 15 }, (_, i) => box(3.65 + i * 0.48, 3.08, 0.16, 0.18, 2.86, "trimCream", -2.7)),
      ...[c - 2.8, c - 1.25, c + 1.25, c + 2.8].map((x) => post(x, -2.25, 0, 3.15, 0.12, "trimWhite")),
      unit(c, 0.08, -0.42, 1.75, 2.45, 0.08, "ink"), unit(c - 0.43, 0.18, -0.5, 0.72, 2.15, 0.06, "trimWhite"), unit(c + 0.43, 0.18, -0.5, 0.72, 2.15, 0.06, "trimWhite"), unit(c - 0.43, 1.25, -0.54, 0.5, 0.75, 0.04, "glass"), unit(c + 0.43, 1.25, -0.54, 0.5, 0.75, 0.04, "glass"), unit(c, 2.35, -0.53, 1.75, 0.48, 0.05, "glass"),
      // raised terrace, broad central steps, retaining walls, planting, rails and the side ramp
      unit(c, -1.05, -1.35, 7.3, 1.05, 2.7, "stone"), ...stairRun(c, 3.7, 2.95, 5),
      slopedRail(c - 1.95, 2.95, 5.0, 0.78, -0.05), slopedRail(c + 1.95, 2.95, 5.0, 0.78, -0.05),
      unit(2.7, -1.28, -5.65, 4.9, 1.28, 0.65, "stone"), unit(11.45, -1.28, -5.65, 4.9, 1.28, 0.65, "stone"),
      { k: "ramp", pts: [[0.45, 1.7], [5.05, 1.7], [5.05, 5.25], [0.45, 5.25]], tops: [0.55, 0.55, 0.05, 0.05], deep: 0.14, tone: "plank" }, { k: "ramp", pts: [[9.1, 1.7], [12.1, 1.7], [12.1, 5.25], [9.1, 5.25]], tops: [0.55, 0.55, 0.05, 0.05], deep: 0.14, tone: "plank" }, unit(13.85, 0.0, -4.55, 0.3, 0.3, 1.35, "plank"),
      ...([[1.2, 0.34], [3.5, 0.42], [10.1, 0.38], [12.7, 0.34]] as const).map(([x, r]): Op => ({ k: "tank", x, y: 0.02, back: -4.6, r, h: 0.52, tone: "green" })),
      ...railLine(0.4, 5.1, -5.98, -0.1), ...railLine(9.0, 13.8, -5.98, -0.1),
      { k: "ramp", pts: [[12.35, 5.5], [13.65, 5.5], [13.65, 1.9], [12.35, 1.9]], tops: [-0.9, -0.9, -0.05, -0.05], deep: 0.18, tone: "concrete" }, slopedRail(12.28, 5.45, 1.95, -0.05, 0.78), slopedRail(13.68, 5.45, 1.95, -0.05, 0.78),
      // the fenced yard behind, still approximate because no close rear view was found
      ...[[2.6, 26.4, 0.1, 18], [13.8, 26.4, 0.1, 18]].map(([x, b, w, d]) => unit(x!, -2.6, b!, w!, 2.4, d!, "deckWood")), unit(8.2, -2.8, 35.4, 11.3, 2.6, 0.1, "deckWood")],
    signs: [], ...walls(k), note: "No tenant found",
  };
}
// The Barbizon: five floors of white panels end on to Broadway, a blue gray band at each floor and a small louvered grille under many windows.
function barbizon(): Lot {
  const u: P2 = [3.6, 16.6], front = 71, W = 13, D = 46.4, H = 15.2, k = shell("S", u, front), F = steps(1.1, 2.95, 5), b = k.back(D), cols = parts(1.4, D - 1.4, 11);
  for (const [w, len, xs, wide] of [[k.left(), D, cols, 2.7], [k.right(W), D, cols, 2.7], [k.front(), W, [2.6, 10.4], 1.4], [b, W, [2.4, 5.1, 7.9, 10.6], 1.4]] as const) {
    for (const [i, y] of F.entries()) for (const [xi, x] of xs.entries()) { if ((w === b || w === k.front()) && i === 0 && Math.abs(x - 6.5) < 2) continue; w.win(x, y, wide, len === D ? 1.45 : 1.25, { ...dark, cols: len === D ? 2 : 1, trim: 0.06, frame: "iron", deep: 0.04 }); if (len === D && (xi + i) % 4 !== 0) { w.op(x, y - 0.48, 0.65, 0.32, 0.018, "roofTin"); w.op(x, y - 0.36, 0.52, 0.025, 0.024, "steel"); w.op(x, y - 0.26, 0.52, 0.025, 0.024, "steel"); } }
    for (const y of [3.1, 6.1, 9.0, 12.0]) w.op(len / 2, y, len, 0.22, 0.035, "roofTin"); w.op(len / 2, H - 0.3, len + 0.3, 0.55, 0.2, "trimWhite"); w.op(len / 2, 0, len, 0.5, 0.06, "concrete");
  }
  k.left().door(D - 3.2, 1.6, 2.3, "Barbizon Apartments", -0.9); k.left().op(D - 3.2, 1.7, 3.4, 0.25, 1.8, "brown");
  return {
    id: "way/544658974", name: "Barbizon Apartments", side: "S", u, front, depth: D, height: H, wall: "white", outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), windows: [], doors: [{ x: 6.5, w: 1.4, h: 2.3, name: "Barbizon Apartments, garden door" }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W, 0.2, D, "dark"), ...flatRoof(0, W, 0, D, H, "trimWhite", "fblr", 0.45, "dark").slice(1), unit(3.3, H, 42.2, 3.6, 1.5, 4.2, "roofTin"),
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

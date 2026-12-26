// Science and Engineering Building (way/461630342) from Ready (building 299). Level 1 is in the game; level 2 is generated
// but waits for its stairs. Walls, doors and windows come from the drawings (tools/ready, files esbFloor<id>.ts). Each level
// is on its own sheet at its own scale (2.57 and 2.55 m per sheet unit), so each has its own frame, pinned on the centre
// of the round stair drum (DRUM in esbGarland.ts).
import type { GuardFinish, InteriorPlan, PlanFloor, PlanFrame, PlanOpening, PlanPoint, PlanBeam, PlanFixture, PlanPrism, PlanRect, PlanRoom, PlanWall, StairRun } from "../interiorPlan";
import { ESB_FLOOR } from "../esbWalls";
import { outlineWalls } from "../planOutline";
import { FLOOR as FLOOR1 } from "./esbFloor1";
import { FLOOR as FLOOR2 } from "./esbFloor2";
import { FLOOR as FLOOR3 } from "./esbFloor3";

type Generated = Pick<PlanFloor, "slabs" | "walls" | "rooms">;
const frame = (px: [number, number], uw: [number, number]): PlanFrame => ({ px, uw, pxPerM: 20, top: "+u" });
// Drum centre, sheet (25.87, 19.6) on level 1 and (28.24, 18.41) on level 2, in sheet units.
const LEVEL1 = frame([1329.7, 226.2], [-593.8, -168.4]);
const LEVEL2 = frame([1440.2, 285.0], [-593.8, -168.4]);
// Level 3 is a 42 x 30 sheet at 2.193 m per unit (atrium columns match level 2 to 1 cm at that scale); drum at (33.03, 22.45).
const LEVEL3 = frame([1448.7, 331.1], [-593.8, -168.4]);

// Generated walls over 8 m long with under half their length on a drawn wall line (A-WALL-*, and A-GRAPHICS on level 2, where the walls
// are drawn): outlines of hatches and room areas, not walls. Found by comparing with the drawing; redo after regenerating.
const UNSUPPORTED1 = [174, 175, 176, 177, 178, 179, 206, 207, 223, 224, 230, 233, 234, 239, 240, 244, 245, 247, 251, 253, 254, 256, 275, 288, 291, 296, 297, 299, 300, 303, 309, 312, 315, 321, 331, 332, 339, 344, 348, 350, 353, 365, 406, 408, 410, 417, 418, 436];
const UNSUPPORTED2 = [29, 32, 33, 36, 37, 38, 40, 41, 42, 43, 44, 185, 187, 189, 213, 222, 229, 230, 232, 240, 242, 268];

/** Ends of generated walls snap onto crossing walls and get shorter, so keep openings 0.5 m inside each end; drop slivers.
 * `extra` adds openings by wall index and clears any generated opening under them. */
function tidy(floor: Generated, drop: readonly string[], extra: Record<number, PlanOpening[]> = {}, unsupported: readonly number[] = []): Generated {
  const walls = floor.walls.flatMap((w, i): PlanWall[] => {
    if (unsupported.includes(i)) return [];
    const lo = Math.min(w.from, w.to) + 10, hi = Math.max(w.from, w.to) - 10, add = extra[i] ?? [];
    const kept = (w.openings ?? []).filter((o) => !add.some((e) => o.a < e.b && o.b > e.a));
    const openings = [...kept, ...add]
      .map((o) => ({ ...o, a: Math.max(o.a, lo), b: Math.min(o.b, hi) }))
      .filter((o) => o.b - o.a >= 12);
    return [{ ...w, openings }];
  });
  return { ...floor, walls, rooms: (floor.rooms ?? []).filter((r) => !drop.includes(r.name)) };
}

// Rooms whose label point lands in a wall or fixture: left out of the walk-to checks until placed by hand.
// 111K and 115A are lab rooms the generated doors do not reach yet.
const generated1 = tidy(FLOOR1, ["VPEN", "118", "100C3A", "100L1", "100C1CA", "100B", "100J1", "111K", "115A"], {
  360: [{ kind: "exit", name: "Wond'ry doors", a: 1490, b: 1530, glazed: true, out: "top" }], // fitted door "wondry"
  280: [{ kind: "exit", name: "Patio door", a: 174, b: 202, glazed: true, out: "top" }], // fitted door "patio"
}, UNSUPPORTED1);

// The outside of level 1: the inside of the drawn walls on a 1 m grid, gaps up to 3 m closed. Doubles as the floor slab.
// The first rect is the double height lobby (100FC) between the east wings: its glass wall is not drawn, so it runs to the
// footprint's east edge (x 1600). ponytail: that face is a plain wall, not glass, until the curtain wall is drawn.
const ENVELOPE1: PlanRect[] = [[1240, 1600, 340, 580], [560.0, 1040.0, 0.0, 20.0], [560.0, 1200.0, 20.0, 100.0], [520.0, 1420.0, 100.0, 120.0], [520.0, 1440.0, 120.0, 160.0], [520.0, 1460.0, 160.0, 180.0], [540.0, 1460.0, 180.0, 220.0], [540.0, 1620.0, 220.0, 240.0], [540.0, 1620.0, 240.0, 280.0], [1580.0, 1763.0, 252.0, 860.0], [540.0, 1620.0, 280.0, 300.0], [560.0, 1620.0, 300.0, 340.0], [560.0, 1480.0, 340.0, 360.0], [1440.0, 1480.0, 360.0, 380.0], [560.0, 1260.0, 360.0, 460.0], [520.0, 1260.0, 460.0, 500.0], [60.0, 1260.0, 500.0, 580.0], [60.0, 1580.0, 580.0, 640.0], [20.0, 1580.0, 640.0, 720.0], [20.0, 1620.0, 720.0, 840.0], [60.0, 1620.0, 840.0, 860.0], [60.0, 1620.0, 860.0, 880.0], [60.0, 1620.0, 880.0, 900.0], [60.0, 1480.0, 900.0, 980.0], [40.0, 1480.0, 980.0, 1040.0], [20.0, 1460.0, 1040.0, 1060.0], [20.0, 1440.0, 1060.0, 1120.0], [240.0, 1440.0, 1120.0, 1140.0], [240.0, 1040.0, 1140.0, 1220.0], [240.0, 320.0, 1220.0, 1240.0], [560.0, 1040.0, 1220.0, 1260.0]];

/** Outline runs that no generated wall within 1.5 m covers: the curved and angled faces the converter left open. */
function fillGaps(outline: PlanWall[], walls: readonly PlanWall[], near = 30): PlanWall[] {
  return outline.flatMap((o) => {
    const covered = walls.filter((w) => w.dir === o.dir && Math.abs(w.at - o.at) <= near)
      .map((w) => [Math.min(w.from, w.to), Math.max(w.from, w.to)] as const).sort((p, q) => p[0] - q[0]);
    const pieces: PlanWall[] = [];
    let from = Math.min(o.from, o.to);
    const end = Math.max(o.from, o.to);
    for (const [lo, hi] of [...covered, [end, end] as const]) {
      if (lo - from >= 10) pieces.push({ ...o, from, to: Math.min(lo, end), openings: [] });
      from = Math.max(from, hi);
      if (from >= end) break;
    }
    return pieces;
  });
}

// Main lobby 100 between ESB and Olin Hall (Vanderbilt's floor 1 map, "for continuation see 54.1"): it runs from the north
// vestibule 100A to the south one 100B and east to Olin's wall (x 1763), and opens west into the cafe lobby. The thin drawn lines
// at y 252 and 858.6 are the tall glass entrance walls between the two buildings (Hustler and Vanderbilt photos).
// The two entrance vestibules: 100A (Garland, north) between y 227.6 and 295.2, 100B (Highland, south) between 815.6 and 882.8,
// each a glazed outer and inner door line. Short stubs drawn beside 100A's inner doors stand in the walkway and go.
const near = (w: PlanWall, at: number, lo: number, hi: number): boolean =>
  w.dir === "x" && Math.abs(w.at - at) < 1 && Math.min(w.from, w.to) >= lo && Math.max(w.from, w.to) <= hi;
const lobbyGlass = (w: PlanWall): PlanWall => {
  if (w.dir === "x" && Math.min(w.from, w.to) >= 1590 && (Math.abs(w.at - 252) < 4 || Math.abs(w.at - 858.6) < 4)) return { ...w, style: "glass" };
  if (near(w, 882.8, 1495, 1600)) return { ...w, style: "glass", openings: [{ kind: "exit", name: "Highland doors", a: 1520, b: 1576, glazed: true, out: "bottom", rise: 0.6 }] };
  if (near(w, 227.6, 1480, 1580) || near(w, 295.2, 1480, 1600) || near(w, 815.6, 1450, 1575)) return { ...w, style: "glass" };
  // The Wond'ry makerspace's glass storefront onto the atrium (Tradeline cafe photo, taken from the west end looking east).
  if (near(w, 250.4, 690, 1070)) return { ...w, style: "glass" };
  return w;
};
// Olin's ground floor looks into the lobby behind its piers: lounge windows and a door (Grassl photo, lobby looking south).
const olinWindows = (w: PlanWall): PlanWall => {
  if (w.dir !== "y" || Math.abs(w.at - 1763) > 6) return w;
  const lo = Math.min(w.from, w.to), hi = Math.max(w.from, w.to), openings = [...(w.openings ?? [])];
  for (let a = lo + 30; a + 40 < hi - 20; a += 70) openings.push(a % 3 ? { kind: "window", a, b: a + 40 } : { kind: "shut", a: a + 10, b: a + 28 });
  return { ...w, openings };
};
const STUBS = (w: PlanWall): boolean => !(w.dir === "x" && Math.abs(w.at - 298) < 1);
const level1: Generated = clear({ ...generated1, slabs: ENVELOPE1, walls: [...generated1.walls, ...fillGaps(outlineWalls(ENVELOPE1, 8), generated1.walls)].filter(STUBS).map(lobbyGlass).map(olinWindows) },
  [[1590, 1755, 300, 805], [1470, 1590, 585, 810]]);
// Atrium, from Vanderbilt's floor maps (ESB-IP_Second_Floor "OPEN TO CAFE BELOW", ESB-IP_Third_Floor "OPEN BELOW"), registered on the
// atrium columns to 2 cm. VOID2 is the hole in level 2, VOID3 the narrower one in level 3; each is given in the pixels of every level.
const VOID2_AT2: PlanPoint[] = [[824.5, 333.7], [929.6, 323.6], [1020.9, 319.0], [1112.3, 320.8], [1185.4, 329.0], [1231.1, 342.6], [1276.8, 392.9], [1306.0, 447.7], [1317.9, 488.8], [1258.5, 486.1], [1158.0, 468.7], [1021.0, 464.2], [879.4, 477.1], [829.1, 438.7], [824.5, 333.7]];
const VOID3_AT3: PlanPoint[] = [[776.3, 393.0], [941.6, 370.0], [1051.8, 366.2], [1152.8, 369.9], [1244.7, 383.6], [1263.1, 452.5], [1162.1, 438.7], [1070.2, 429.6], [932.5, 443.5], [780.9, 461.9], [776.3, 393.0]];
const OPEN_ABOVE1: PlanRect[] = [[810.0, 1030.0, 260.0, 270.0], [710.0, 1090.0, 270.0, 280.0], [710.0, 1120.0, 280.0, 290.0], [710.0, 1130.0, 290.0, 300.0], [720.0, 1140.0, 300.0, 310.0], [720.0, 1150.0, 310.0, 320.0], [720.0, 1160.0, 320.0, 330.0], [720.0, 1170.0, 330.0, 350.0], [720.0, 1180.0, 350.0, 370.0], [720.0, 1190.0, 370.0, 380.0], [730.0, 1190.0, 380.0, 390.0], [740.0, 1200.0, 390.0, 400.0], [750.0, 1200.0, 400.0, 410.0], [760.0, 800.0, 410.0, 420.0], [1080.0, 1200.0, 410.0, 420.0], [1140.0, 1210.0, 420.0, 430.0]];
const OPEN_ABOVE2: PlanRect[] = [[930.0, 1150.0, 320.0, 330.0], [850.0, 1220.0, 330.0, 340.0], [780.0, 1240.0, 340.0, 350.0], [770.0, 1240.0, 350.0, 370.0], [770.0, 1250.0, 370.0, 380.0], [770.0, 1050.0, 380.0, 390.0], [1080.0, 1250.0, 380.0, 390.0], [770.0, 950.0, 390.0, 400.0], [1170.0, 1250.0, 390.0, 400.0], [770.0, 860.0, 400.0, 410.0], [1240.0, 1250.0, 400.0, 410.0], [770.0, 780.0, 410.0, 420.0]];
const CANOPY3: PlanRect[] = [[910.0, 1190.0, 370.0, 380.0], [830.0, 1250.0, 380.0, 390.0], [780.0, 1250.0, 390.0, 420.0], [780.0, 1260.0, 420.0, 430.0], [1120.0, 1260.0, 430.0, 440.0], [780.0, 1020.0, 430.0, 440.0], [1210.0, 1260.0, 440.0, 450.0], [780.0, 920.0, 440.0, 450.0], [780.0, 840.0, 450.0, 460.0]];
// Floor outlines as for ENVELOPE1, with the atrium hole left out.
const ENVELOPE2: PlanRect[] = [[660.0, 1390.0, 0.0, 110.0], [620.0, 1390.0, 110.0, 120.0], [590.0, 1390.0, 120.0, 140.0], [570.0, 1390.0, 140.0, 150.0], [570.0, 1440.0, 150.0, 160.0], [720.0, 1440.0, 160.0, 180.0], [720.0, 1540.0, 180.0, 190.0], [720.0, 1410.0, 190.0, 200.0], [720.0, 1390.0, 200.0, 210.0], [1440.0, 1540.0, 190.0, 230.0], [720.0, 1370.0, 210.0, 230.0], [720.0, 1360.0, 230.0, 240.0], [1450.0, 1540.0, 230.0, 240.0], [1470.0, 1540.0, 240.0, 250.0], [1480.0, 1570.0, 250.0, 260.0], [720.0, 1350.0, 240.0, 270.0], [720.0, 1340.0, 270.0, 290.0], [690.0, 1340.0, 290.0, 300.0], [1490.0, 1570.0, 260.0, 310.0], [580.0, 1350.0, 300.0, 310.0], [1480.0, 1570.0, 310.0, 320.0], [620.0, 1350.0, 310.0, 320.0], [620.0, 920.0, 320.0, 330.0], [1150.0, 1350.0, 320.0, 330.0], [1390.0, 1410.0, 320.0, 330.0], [1470.0, 1570.0, 320.0, 330.0], [1380.0, 1430.0, 330.0, 340.0], [1210.0, 1360.0, 330.0, 340.0], [1450.0, 1570.0, 330.0, 340.0], [620.0, 820.0, 330.0, 350.0], [1230.0, 1570.0, 340.0, 350.0], [1240.0, 1570.0, 350.0, 360.0], [1250.0, 1590.0, 360.0, 370.0], [1260.0, 1590.0, 370.0, 380.0], [630.0, 830.0, 350.0, 390.0], [1270.0, 1590.0, 380.0, 390.0], [640.0, 830.0, 390.0, 400.0], [1280.0, 1590.0, 390.0, 410.0], [1290.0, 1590.0, 410.0, 420.0], [1290.0, 1640.0, 420.0, 430.0], [660.0, 830.0, 400.0, 440.0], [1300.0, 1510.0, 430.0, 450.0], [660.0, 840.0, 440.0, 450.0], [660.0, 850.0, 450.0, 460.0], [660.0, 860.0, 460.0, 470.0], [1010.0, 1050.0, 460.0, 470.0], [1310.0, 1510.0, 450.0, 480.0], [900.0, 1190.0, 470.0, 480.0], [660.0, 880.0, 470.0, 480.0], [1320.0, 1510.0, 480.0, 490.0], [660.0, 1250.0, 480.0, 490.0], [660.0, 1510.0, 490.0, 570.0], [580.0, 1520.0, 570.0, 580.0], [580.0, 1530.0, 580.0, 590.0], [260.0, 1540.0, 590.0, 600.0], [250.0, 1550.0, 600.0, 610.0], [240.0, 1560.0, 610.0, 630.0], [100.0, 110.0, 610.0, 630.0], [100.0, 1560.0, 630.0, 650.0], [100.0, 1590.0, 650.0, 670.0], [100.0, 1570.0, 670.0, 740.0], [80.0, 1570.0, 740.0, 760.0], [60.0, 1570.0, 760.0, 880.0], [80.0, 1570.0, 880.0, 910.0], [90.0, 1570.0, 910.0, 1090.0], [80.0, 1570.0, 1090.0, 1130.0], [70.0, 1570.0, 1130.0, 1140.0], [70.0, 1530.0, 1140.0, 1190.0], [230.0, 1530.0, 1190.0, 1210.0], [70.0, 80.0, 1190.0, 1210.0], [230.0, 1390.0, 1210.0, 1220.0], [660.0, 1390.0, 1220.0, 1240.0]];
const ENVELOPE3: PlanRect[] = [[740.0, 1230.0, 0.0, 70.0], [740.0, 1280.0, 70.0, 80.0], [700.0, 1330.0, 80.0, 90.0], [660.0, 1360.0, 90.0, 100.0], [640.0, 1390.0, 100.0, 110.0], [640.0, 1410.0, 110.0, 150.0], [620.0, 1410.0, 150.0, 160.0], [580.0, 1410.0, 160.0, 170.0], [550.0, 1410.0, 170.0, 190.0], [560.0, 1490.0, 190.0, 200.0], [560.0, 1520.0, 200.0, 210.0], [570.0, 1540.0, 210.0, 220.0], [570.0, 1560.0, 220.0, 230.0], [570.0, 1570.0, 230.0, 270.0], [570.0, 1520.0, 270.0, 280.0], [1530.0, 1580.0, 270.0, 290.0], [570.0, 1430.0, 280.0, 290.0], [1470.0, 1510.0, 280.0, 290.0], [570.0, 1410.0, 290.0, 300.0], [1540.0, 1790.0, 290.0, 350.0], [570.0, 1400.0, 300.0, 360.0], [1540.0, 1850.0, 350.0, 370.0], [570.0, 1410.0, 360.0, 370.0], [570.0, 910.0, 370.0, 380.0], [1190.0, 1420.0, 370.0, 380.0], [1530.0, 1850.0, 370.0, 390.0], [570.0, 830.0, 380.0, 390.0], [1520.0, 1850.0, 390.0, 400.0], [1510.0, 1850.0, 400.0, 410.0], [1250.0, 1460.0, 380.0, 420.0], [1500.0, 1850.0, 410.0, 420.0], [0.0, 70.0, 420.0, 430.0], [1020.0, 1120.0, 430.0, 440.0], [0.0, 90.0, 430.0, 440.0], [1260.0, 1860.0, 420.0, 450.0], [920.0, 1210.0, 440.0, 450.0], [0.0, 100.0, 440.0, 450.0], [570.0, 780.0, 390.0, 460.0], [0.0, 120.0, 450.0, 460.0], [840.0, 1860.0, 450.0, 460.0], [0.0, 140.0, 460.0, 470.0], [0.0, 160.0, 470.0, 480.0], [0.0, 180.0, 480.0, 490.0], [0.0, 210.0, 490.0, 500.0], [570.0, 1860.0, 460.0, 510.0], [0.0, 240.0, 500.0, 510.0], [0.0, 290.0, 510.0, 520.0], [0.0, 350.0, 520.0, 530.0], [520.0, 1860.0, 510.0, 540.0], [0.0, 310.0, 530.0, 560.0], [600.0, 1860.0, 540.0, 570.0], [0.0, 180.0, 560.0, 710.0], [610.0, 1860.0, 570.0, 710.0], [520.0, 1860.0, 710.0, 720.0], [0.0, 310.0, 710.0, 720.0], [0.0, 1860.0, 720.0, 1100.0], [60.0, 1790.0, 1100.0, 1120.0], [60.0, 1590.0, 1120.0, 1190.0], [60.0, 1560.0, 1190.0, 1260.0], [1520.0, 1560.0, 1260.0, 1270.0], [50.0, 1370.0, 1260.0, 1270.0], [50.0, 1230.0, 1270.0, 1280.0], [1550.0, 1560.0, 1270.0, 1280.0], [740.0, 1230.0, 1280.0, 1330.0]];
// The same outlines without the hole, for the outside walls only.
const OUTLINE2: PlanRect[] = [[660.0, 1390.0, 0.0, 110.0], [620.0, 1390.0, 110.0, 120.0], [590.0, 1390.0, 120.0, 140.0], [570.0, 1390.0, 140.0, 150.0], [570.0, 1440.0, 150.0, 160.0], [720.0, 1440.0, 160.0, 180.0], [720.0, 1540.0, 180.0, 250.0], [720.0, 1570.0, 250.0, 290.0], [690.0, 1570.0, 290.0, 300.0], [580.0, 1570.0, 300.0, 310.0], [620.0, 1570.0, 310.0, 350.0], [630.0, 1570.0, 350.0, 360.0], [630.0, 1590.0, 360.0, 390.0], [640.0, 1590.0, 390.0, 400.0], [660.0, 1590.0, 400.0, 420.0], [660.0, 1640.0, 420.0, 430.0], [660.0, 1510.0, 430.0, 570.0], [580.0, 1520.0, 570.0, 580.0], [580.0, 1530.0, 580.0, 590.0], [260.0, 1540.0, 590.0, 600.0], [250.0, 1550.0, 600.0, 610.0], [240.0, 1560.0, 610.0, 630.0], [100.0, 110.0, 610.0, 630.0], [100.0, 1560.0, 630.0, 650.0], [100.0, 1590.0, 650.0, 670.0], [100.0, 1570.0, 670.0, 740.0], [80.0, 1570.0, 740.0, 760.0], [60.0, 1570.0, 760.0, 880.0], [80.0, 1570.0, 880.0, 910.0], [90.0, 1570.0, 910.0, 1090.0], [80.0, 1570.0, 1090.0, 1130.0], [70.0, 1570.0, 1130.0, 1140.0], [70.0, 1530.0, 1140.0, 1190.0], [230.0, 1530.0, 1190.0, 1210.0], [70.0, 80.0, 1190.0, 1210.0], [230.0, 1390.0, 1210.0, 1220.0], [660.0, 1390.0, 1220.0, 1240.0]];
const OUTLINE3: PlanRect[] = [[740.0, 1230.0, 0.0, 70.0], [740.0, 1280.0, 70.0, 80.0], [700.0, 1330.0, 80.0, 90.0], [660.0, 1360.0, 90.0, 100.0], [640.0, 1390.0, 100.0, 110.0], [640.0, 1410.0, 110.0, 150.0], [620.0, 1410.0, 150.0, 160.0], [580.0, 1410.0, 160.0, 170.0], [550.0, 1410.0, 170.0, 190.0], [560.0, 1490.0, 190.0, 200.0], [560.0, 1520.0, 200.0, 210.0], [570.0, 1540.0, 210.0, 220.0], [570.0, 1560.0, 220.0, 230.0], [570.0, 1570.0, 230.0, 270.0], [570.0, 1580.0, 270.0, 290.0], [570.0, 1790.0, 290.0, 350.0], [570.0, 1850.0, 350.0, 420.0], [0.0, 70.0, 420.0, 430.0], [0.0, 90.0, 430.0, 440.0], [0.0, 100.0, 440.0, 450.0], [0.0, 120.0, 450.0, 460.0], [0.0, 140.0, 460.0, 470.0], [0.0, 160.0, 470.0, 480.0], [0.0, 180.0, 480.0, 490.0], [0.0, 210.0, 490.0, 500.0], [570.0, 1860.0, 420.0, 510.0], [0.0, 240.0, 500.0, 510.0], [0.0, 290.0, 510.0, 520.0], [0.0, 350.0, 520.0, 530.0], [520.0, 1860.0, 510.0, 540.0], [0.0, 310.0, 530.0, 560.0], [600.0, 1860.0, 540.0, 570.0], [0.0, 180.0, 560.0, 710.0], [610.0, 1860.0, 570.0, 710.0], [520.0, 1860.0, 710.0, 720.0], [0.0, 310.0, 710.0, 720.0], [0.0, 1860.0, 720.0, 1100.0], [60.0, 1790.0, 1100.0, 1120.0], [60.0, 1590.0, 1120.0, 1190.0], [60.0, 1560.0, 1190.0, 1260.0], [1520.0, 1560.0, 1260.0, 1270.0], [50.0, 1370.0, 1260.0, 1270.0], [50.0, 1230.0, 1270.0, 1280.0], [1550.0, 1560.0, 1270.0, 1280.0], [740.0, 1230.0, 1280.0, 1330.0]];

/** Even-odd test of plan point [x, y] against a closed outline. */
function inside([x, y]: PlanPoint, poly: readonly PlanPoint[]): boolean {
  let k = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) k = !k;
  }
  return k;
}
/** A generated floor with its atrium: drawn lines along and inside the hole are the railing, not walls, so drop them. */
function upper(floor: Generated, slabs: PlanRect[], outline: PlanRect[], hole: readonly PlanPoint[]): Generated {
  const mid = (w: PlanWall): PlanPoint => (w.dir === "x" ? [(w.from + w.to) / 2, w.at] : [w.at, (w.from + w.to) / 2]);
  const near = (p: PlanPoint): boolean => [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].some(([dx, dy]) => inside([p[0] + dx!, p[1] + dy!], hole));
  const walls = floor.walls.filter((w) => !near(mid(w)));
  return { ...floor, slabs, walls: [...walls, ...fillGaps(outlineWalls(outline, 8), walls)] };
}

// The south-east stair core (100S2 / 200S2 / 300S2) as drawn on level 2, moved onto each level by the drum: levels are
// all at 20 px per meter, so a point moves by the difference of the drum pixels. Level 1's sheet stops short of the core.
const SE_STAIR2: PlanRect = [1380, 1515, 1135, 1200];
const shift = ([x0, x1, y0, y1]: PlanRect, from: PlanFrame, to: PlanFrame): PlanRect =>
  [x0 - from.px[0] + to.px[0], x1 - from.px[0] + to.px[0], y0 - from.px[1] + to.px[1], y1 - from.px[1] + to.px[1]];
const SE_STAIR1 = shift(SE_STAIR2, LEVEL2, LEVEL1), SE_STAIR3 = shift(SE_STAIR2, LEVEL2, LEVEL3);
/** Drops walls that run through the inside of a stair well. */
function clear(floor: Generated, wells: readonly PlanRect[]): Generated {
  const through = (w: PlanWall, [x0, x1, y0, y1]: PlanRect): boolean => {
    const [lo, hi] = [Math.min(w.from, w.to), Math.max(w.from, w.to)];
    return w.dir === "x" ? w.at > y0 + 2 && w.at < y1 - 2 && hi > x0 + 2 && lo < x1 - 2 : w.at > x0 + 2 && w.at < x1 - 2 && hi > y0 + 2 && lo < y1 - 2;
  };
  return { ...floor, walls: floor.walls.filter((w) => !wells.some((r) => through(w, r))) };
}

// The Clark Grand Stair: a helix round a 2.6 m open core inside the drum (4.8 m to the wall), read off the Ready sheets:
// treads from 92 to 220 degrees (counterclockwise from east) for 1 to 2, and from 280 to 38 for 2 to 3. The format has
// straight flights only, so each turn is three fanned flights (inner edge 2.9 m, to keep them under 40 degrees) with short landings between.
const CLARK12: StairRun<PlanPoint>[] = [{"start": [[1327.7, 168.2], [1326.3, 130.3]], "end": [[1290.4, 183.6], [1264.6, 155.6]], "steps": 9, "landing": {"outline": [[1290.4, 183.6], [1264.6, 155.6], [1261.0, 159.1], [1288.2, 185.7]], "via": [[1276.1, 171.0]]}}, {"start": [[1288.2, 185.7], [1261.0, 159.1]], "end": [[1271.8, 222.5], [1233.9, 220.1]], "steps": 8, "landing": {"outline": [[1271.8, 222.5], [1233.9, 220.1], [1233.7, 225.1], [1271.7, 225.5]], "via": [[1252.8, 223.3]]}}, {"start": [[1271.7, 225.5], [1233.7, 225.1]], "end": [[1285.3, 263.5], [1256.2, 287.9]], "steps": 9}];
const CLARK23: StairRun<PlanPoint>[] = [{"start": [[1450.3, 342.1], [1456.9, 379.5]], "end": [[1482.8, 324.3], [1510.8, 350.1]], "steps": 9, "landing": {"outline": [[1482.8, 324.3], [1510.8, 350.1], [1514.1, 346.3], [1484.8, 322.0]], "via": [[1498.2, 335.7]]}}, {"start": [[1484.8, 322.0], [1514.1, 346.3]], "end": [[1498.2, 287.4], [1536.1, 288.9]], "steps": 8, "landing": {"outline": [[1498.2, 287.4], [1536.1, 288.9], [1536.2, 283.9], [1498.2, 284.3]], "via": [[1517.2, 286.1]]}}, {"start": [[1498.2, 284.3], [1536.2, 283.9]], "end": [[1485.9, 249.3], [1515.8, 225.9]], "steps": 9}];
const DRUM_OPEN1: PlanRect[] = [[1299.5, 1329.5, 131.2, 141.2], [1279.5, 1329.5, 141.2, 151.2], [1259.5, 1329.5, 151.2, 171.2], [1249.5, 1319.5, 171.2, 181.2], [1239.5, 1299.5, 181.2, 191.2], [1239.5, 1289.5, 191.2, 201.2], [1239.5, 1279.5, 201.2, 211.2], [1229.5, 1279.5, 211.2, 241.2], [1239.5, 1279.5, 241.2, 251.2], [1239.5, 1289.5, 251.2, 261.2], [1239.5, 1279.5, 261.2, 271.2], [1249.5, 1269.5, 271.2, 281.2], [1319.5, 1339.5, 171.2, 181.2], [1299.5, 1359.5, 181.2, 191.2], [1289.5, 1369.5, 191.2, 201.2], [1279.5, 1379.5, 201.2, 251.2], [1289.5, 1369.5, 251.2, 261.2], [1299.5, 1359.5, 261.2, 271.2], [1319.5, 1339.5, 271.2, 281.2]];
const DRUM_OPEN2: PlanRect[] = [[1511.5, 1521.5, 223.9, 233.9], [1501.5, 1521.5, 233.9, 243.9], [1481.5, 1531.5, 243.9, 263.9], [1491.5, 1531.5, 263.9, 303.9], [1481.5, 1531.5, 303.9, 323.9], [1471.5, 1521.5, 323.9, 333.9], [1451.5, 1521.5, 333.9, 343.9], [1451.5, 1511.5, 343.9, 353.9], [1451.5, 1501.5, 353.9, 363.9], [1451.5, 1491.5, 363.9, 373.9], [1421.5, 1461.5, 233.9, 243.9], [1401.5, 1481.5, 243.9, 253.9], [1391.5, 1481.5, 253.9, 263.9], [1391.5, 1491.5, 263.9, 303.9], [1391.5, 1481.5, 303.9, 313.9], [1401.5, 1481.5, 313.9, 323.9], [1411.5, 1471.5, 323.9, 333.9]];
const DRUM_CANOPY3: PlanRect[] = [[1520.0, 1530.0, 270.0, 280.0], [1510.0, 1530.0, 280.0, 290.0], [1490.0, 1540.0, 290.0, 310.0], [1500.0, 1540.0, 310.0, 350.0], [1490.0, 1540.0, 350.0, 370.0], [1480.0, 1530.0, 370.0, 380.0], [1460.0, 1530.0, 380.0, 390.0], [1460.0, 1520.0, 390.0, 400.0], [1460.0, 1510.0, 400.0, 410.0], [1460.0, 1500.0, 410.0, 420.0], [1430.0, 1470.0, 280.0, 290.0], [1410.0, 1490.0, 290.0, 300.0], [1400.0, 1490.0, 300.0, 310.0], [1400.0, 1500.0, 310.0, 350.0], [1400.0, 1490.0, 350.0, 360.0], [1410.0, 1490.0, 360.0, 370.0], [1420.0, 1480.0, 370.0, 380.0]];
// Rails round the core and along the side of each stair opening.
const DRUM_RAIL2: PlanPoint[][] = [[[1400.4, 318.4], [1404.4, 322.7], [1408.8, 326.5], [1413.7, 329.7], [1418.9, 332.4], [1424.3, 334.5], [1430.0, 336.0], [1435.8, 336.8], [1441.6, 337.0], [1447.4, 336.5], [1453.2, 335.4], [1458.7, 333.6], [1464.1, 331.2], [1469.1, 328.2], [1473.8, 324.7], [1478.0, 320.7], [1481.8, 316.2], [1485.0, 311.3], [1487.7, 306.2], [1489.8, 300.7], [1491.2, 295.0], [1492.0, 289.2], [1492.2, 283.4], [1491.7, 277.6], [1490.5, 271.8], [1488.7, 266.3], [1486.3, 260.9], [1483.3, 255.9], [1479.8, 251.3], [1475.7, 247.0], [1471.3, 243.3], [1466.4, 240.1], [1461.2, 237.4], [1455.7, 235.4], [1450.0, 233.9], [1444.2, 233.2], [1438.4, 233.0]], [[1438.4, 233.0], [1436.8, 189.1]]];
const DRUM_RAIL3: PlanPoint[][] = [[[1489.7, 299.1], [1485.6, 294.5], [1481.1, 290.4], [1476.1, 286.9], [1470.8, 284.0], [1465.1, 281.8], [1459.2, 280.2], [1453.2, 279.3], [1447.1, 279.1], [1441.0, 279.7], [1435.0, 280.9], [1429.3, 282.9], [1423.8, 285.5], [1418.6, 288.7], [1413.8, 292.5], [1409.6, 296.9], [1405.8, 301.7], [1402.7, 306.9], [1400.2, 312.5], [1398.3, 318.3], [1397.2, 324.3], [1396.7, 330.3], [1397.0, 336.4], [1398.0, 342.5], [1399.6, 348.3], [1402.0, 353.9], [1405.0, 359.3], [1408.6, 364.2], [1412.7, 368.6], [1417.4, 372.6], [1422.4, 376.0], [1427.9, 378.7], [1433.6, 380.9], [1439.5, 382.3], [1445.6, 383.0], [1451.7, 383.0], [1457.7, 382.3]], [[1457.7, 382.3], [1465.4, 425.6]]];

// Blue drum wall round the stair, in 8 degree facets; gaps are where the drum opens (fire curtains, doors).
const DRUM_WALL1: PlanPoint[][] = [[[1378.2, 142.2], [1365.9, 136.2], [1367.4, 132.5], [1380.2, 138.7]], [[1365.9, 136.2], [1352.9, 132.0], [1353.8, 128.1], [1367.4, 132.5]], [[1352.9, 132.0], [1339.4, 129.7], [1339.8, 125.7], [1353.8, 128.1]], [[1339.4, 129.7], [1325.7, 129.3], [1325.5, 125.3], [1339.8, 125.7]], [[1325.7, 129.3], [1312.1, 130.8], [1311.3, 126.9], [1325.5, 125.3]], [[1312.1, 130.8], [1298.8, 134.3], [1297.5, 130.5], [1311.3, 126.9]], [[1298.8, 134.3], [1286.2, 139.5], [1284.4, 135.9], [1297.5, 130.5]], [[1286.2, 139.5], [1274.4, 146.5], [1272.1, 143.2], [1284.4, 135.9]], [[1274.4, 146.5], [1263.7, 155.1], [1261.0, 152.2], [1272.1, 143.2]], [[1263.7, 155.1], [1254.4, 165.1], [1251.3, 162.6], [1261.0, 152.2]], [[1254.4, 165.1], [1246.5, 176.3], [1243.1, 174.3], [1251.3, 162.6]], [[1246.5, 176.3], [1240.3, 188.5], [1236.6, 187.0], [1243.1, 174.3]], [[1240.3, 188.5], [1235.9, 201.5], [1232.0, 200.5], [1236.6, 187.0]], [[1235.9, 201.5], [1233.4, 214.9], [1229.4, 214.5], [1232.0, 200.5]], [[1233.4, 214.9], [1232.7, 228.6], [1228.7, 228.7], [1229.4, 214.5]], [[1232.7, 228.6], [1234.0, 242.2], [1230.1, 242.9], [1228.7, 228.7]], [[1234.0, 242.2], [1237.3, 255.6], [1233.4, 256.8], [1230.1, 242.9]], [[1237.3, 255.6], [1242.3, 268.3], [1238.7, 270.0], [1233.4, 256.8]], [[1242.3, 268.3], [1249.1, 280.2], [1245.8, 282.4], [1238.7, 270.0]], [[1249.1, 280.2], [1257.5, 291.0], [1254.5, 293.7], [1245.8, 282.4]], [[1257.5, 291.0], [1267.3, 300.5], [1264.8, 303.6], [1254.5, 293.7]]];
const DRUM_WALL2: PlanPoint[][] = [[[1436.8, 188.1], [1423.4, 189.5], [1422.7, 185.5], [1436.7, 184.1]], [[1423.4, 189.5], [1410.2, 192.7], [1409.0, 188.9], [1422.7, 185.5]], [[1410.2, 192.7], [1397.7, 197.8], [1395.9, 194.2], [1409.0, 188.9]], [[1397.7, 197.8], [1386.0, 204.6], [1383.7, 201.3], [1395.9, 194.2]], [[1386.0, 204.6], [1375.3, 212.9], [1372.6, 209.9], [1383.7, 201.3]], [[1375.3, 212.9], [1365.9, 222.6], [1362.8, 220.1], [1372.6, 209.9]], [[1365.9, 222.6], [1357.9, 233.6], [1354.5, 231.5], [1362.8, 220.1]], [[1357.9, 233.6], [1351.6, 245.5], [1347.9, 243.9], [1354.5, 231.5]], [[1351.6, 245.5], [1347.0, 258.3], [1343.1, 257.2], [1347.9, 243.9]], [[1347.0, 258.3], [1344.1, 271.5], [1340.2, 270.9], [1343.1, 257.2]], [[1344.1, 271.5], [1343.2, 285.0], [1339.2, 285.0], [1340.2, 270.9]], [[1343.2, 285.0], [1344.1, 298.5], [1340.2, 299.1], [1339.2, 285.0]], [[1344.1, 298.5], [1347.0, 311.7], [1343.1, 312.8], [1340.2, 299.1]], [[1347.0, 311.7], [1351.6, 324.5], [1347.9, 326.1], [1343.1, 312.8]], [[1351.6, 324.5], [1357.9, 336.4], [1354.5, 338.5], [1347.9, 326.1]], [[1357.9, 336.4], [1365.9, 347.4], [1362.8, 349.9], [1354.5, 338.5]]];
const DRUM_WALL3: PlanPoint[][] = [[[1420.3, 238.3], [1406.2, 243.9], [1404.4, 240.3], [1419.2, 234.5]], [[1406.2, 243.9], [1393.1, 251.6], [1390.8, 248.4], [1404.4, 240.3]], [[1393.1, 251.6], [1381.3, 261.3], [1378.5, 258.4], [1390.8, 248.4]], [[1381.3, 261.3], [1371.2, 272.7], [1368.0, 270.3], [1378.5, 258.4]], [[1352.1, 322.6], [1351.8, 335.2], [1347.8, 335.3], [1348.1, 322.3]], [[1351.8, 335.2], [1353.1, 347.6], [1349.2, 348.3], [1347.8, 335.3]], [[1353.1, 347.6], [1356.0, 359.8], [1352.2, 361.0], [1349.2, 348.3]], [[1356.0, 359.8], [1360.5, 371.5], [1356.9, 373.1], [1352.2, 361.0]], [[1360.5, 371.5], [1366.4, 382.5], [1363.0, 384.6], [1356.9, 373.1]]];
// Deep blue, from the photos of the drum (lifted for the warm interior light).
const blue: [number, number, number, number] = [0.2, 0.36, 0.62, 1];
const drumWall = (quads: PlanPoint[][], h: number): PlanPrism[] => quads.map((points) => ({ points, y: 0, h, color: blue, solid: true }));

/** Drops the generated walls inside the drum (tread lines read as walls); the drum is centred on each frame's pixel. */
function drum(floor: Generated, at: PlanFrame): Generated {
  const mid = (w: PlanWall): PlanPoint => (w.dir === "x" ? [(w.from + w.to) / 2, w.at] : [w.at, (w.from + w.to) / 2]);
  return { ...floor, walls: floor.walls.filter((w) => Math.hypot(mid(w)[0] - at.px[0], mid(w)[1] - at.px[1]) > 94) };
}
const core = ({ px: [x, y] }: PlanFrame): PlanRect => [x - 30, x + 30, y - 30, y + 30];

// The west stair (100S5 / 200S5), floors 1-2 only: a switchback skewed 13 degrees with the cafe wing, read off the level 2
// sheet. The walk-line arrows on Vanderbilt's floor 1 map climb the south flight westward from the cafe lobby, turn on the
// landing at the west wall, and climb the north flight east to corridor 200. Coming down you land facing east, with the
// elevator bay ahead and to the right, as Pat describes. Pixels of level 1.
const WEST_WELL: PlanRect = [538, 656, 238, 322];
const WEST_RUNS: StairRun<PlanPoint>[] = [
  { start: [[655.0, 271.7], [660.3, 294.7]], end: [[584.9, 287.9], [590.2, 310.9]], steps: 12,
    landing: { outline: [[539.5, 266.1], [546.4, 264.5], [551.7, 287.6], [584.9, 287.9], [590.2, 310.9], [552.1, 320.6]], via: [[568, 300], [548, 290]] } },
  { start: [[546.4, 264.5], [551.7, 287.6]], end: [[648.5, 241.0], [653.8, 264.0]], steps: 16 },
];
const WEST_WELL2 = shift(WEST_WELL, LEVEL1, LEVEL2);
// Drawn rail lines round the stair head on level 2, which would wall off the top step.
const WEST_TOP2: PlanRect = [770, 845, 290, 360];

// White beams cross the atrium at every slab, about 4 m apart (Clark Construction photo from level 3). Ends 0.4 m into the slab.
const beamsAcross = (spans: [number, number, number][]): PlanBeam[] =>
  spans.map(([x, y0, y1]) => ({ from: [x, y0, -0.35], to: [x, y1, -0.35], size: [0.45, 0.6], color: [0.93, 0.93, 0.92, 1] }));
const BEAMS2 = beamsAcross([[913, 317.2, 482], [990, 312.6, 475], [1065, 311.9, 473.6], [1145, 316.5, 476.3], [1227, 333.4, 488.6]]);
const BEAMS3 = beamsAcross([[921.5, 364.8, 452.8], [998.5, 360, 444.8], [1073.5, 359, 437.9], [1153.5, 362, 445.8], [1235.5, 374.2, 456.7]]);

// Clark Grand Stair: white pickets and a round white top rail (2017 dedication photo).
const white: GuardFinish = { cap: [0.94, 0.94, 0.93, 1], post: [0.94, 0.94, 0.93, 1], band: [0.94, 0.94, 0.93, 1], grip: 0.05 };
// Lobby 100FC is double height where level 2 has no floor (level 2 pixels). Level 2 gets a glass east face and a ceiling over it;
// the high west wall carries a band of warm horizontal wood boards under the clerestory (Student Centers and MoharDesign photos).
const LOBBY_VOID2: PlanRect[] = [[1590.5, 1710.5, 398.8, 418.8], [1640.5, 1710.5, 418.8, 428.8], [1510.5, 1710.5, 428.8, 568.8], [1520.5, 1710.5, 568.8, 578.8], [1530.5, 1710.5, 578.8, 588.8], [1540.5, 1710.5, 588.8, 598.8], [1550.5, 1710.5, 598.8, 608.8], [1560.5, 1710.5, 608.8, 638.8], [1700, 1873.5, 310.8, 918.8]];
const LOBBY_VOID1: PlanRect[] = LOBBY_VOID2.map(([a, b, c, d]) => [a - 110.5, b - 110.5, c - 58.8, d - 58.8]);
const oak: [number, number, number, number] = [0.66, 0.47, 0.3, 1];
const LOBBY_SLATS: PlanFixture[] = Array.from({ length: 9 }, (_, i): PlanFixture =>
  ({ rect: [1864, 1866, 316, 913], y: 0.3 + i * 0.22, h: 0.17, color: oak, surface: "detail" }));
// The west atrium as in the Tradeline cafe photo (from the west entrance looking east). Level 1 pixels.
const ring = (x: number, y: number, r: number, n = 12): PlanPoint[] => Array.from({ length: n }, (_, k): PlanPoint => [x + r * Math.cos((k * 2 * Math.PI) / n), y + r * Math.sin((k * 2 * Math.PI) / n)]);
// A round board-formed concrete column rising through the atrium.
const ATRIUM_COLUMN: PlanPrism = { points: ring(884, 382, 7, 16), y: 0, h: 2 * ESB_FLOOR, color: [0.72, 0.71, 0.68, 1], solid: true };
// Cafe 115, open to the atrium: a blue back wall behind an oak counter.
const cafeBlue = [0.2, 0.3, 0.55, 1] as const;
const CAFE: PlanFixture[] = [
  { rect: [975, 1042, 488.6, 490], y: 0, h: 3, color: cafeBlue, surface: "detail" },
  { rect: [1062, 1120, 488.6, 490], y: 0, h: 3, color: cafeBlue, surface: "detail" },
  { rect: [985, 1062, 455, 467], y: 0, h: 1.05, color: [0.72, 0.52, 0.32, 1], surface: "solid" },
  { rect: [1062, 1074, 455, 482], y: 0, h: 1.05, color: [0.72, 0.52, 0.32, 1], surface: "solid" },
  { rect: [984, 1075, 454, 468], y: 1.05, h: 0.04, color: [0.93, 0.93, 0.92, 1], surface: "detail" },
];
// Round white tables with four chairs each along the Wond'ry glass.
const TABLE_SPOTS: PlanPoint[] = [[775, 290], [835, 300], [895, 285], [955, 298], [790, 345]];
const TABLES: PlanPrism[] = TABLE_SPOTS.flatMap(([x, y]): PlanPrism[] => [
  { points: ring(x, y, 9), y: 0.72, h: 0.04, color: [0.95, 0.95, 0.94, 1], solid: true },
  { points: ring(x, y, 1.2, 6), y: 0, h: 0.72, color: [0.3, 0.3, 0.3, 1] },
]);
const chairColors = [[0.2, 0.35, 0.7, 1], [0.85, 0.7, 0.4, 1], [0.45, 0.7, 0.4, 1]] as const;
const CHAIRS: PlanFixture[] = TABLE_SPOTS.flatMap(([x, y], t) => [[0, -15], [15, 0], [0, 15], [-15, 0]].flatMap(([dx, dy], k): PlanFixture[] => {
  const cx = x + dx!, cy = y + dy!, color = chairColors[(t + k) % 3]!;
  const back: PlanRect = dx ? (dx > 0 ? [cx + 4, cx + 5, cy - 4.5, cy + 4.5] : [cx - 5, cx - 4, cy - 4.5, cy + 4.5]) : dy! > 0 ? [cx - 4.5, cx + 4.5, cy + 4, cy + 5] : [cx - 4.5, cx + 4.5, cy - 5, cy - 4];
  return [{ rect: [cx - 4.5, cx + 4.5, cy - 4.5, cy + 4.5], y: 0, h: 0.46, color, surface: "solid" }, { rect: back, y: 0.46, h: 0.45, color, surface: "detail" }];
}));
// White tube pendants hung in the main lobby at staggered heights (Grassl lobby photo), each with its lamp. Level 1 pixels.
const PENDANTS: [number, number, number][] = [[1650, 330, 4.2], [1660, 345, 3.6], [1645, 360, 3.1], [1690, 470, 4], [1650, 590, 3.6], [1690, 700, 4], [1655, 800, 3.4], [1665, 815, 4]];
const PENDANT_FIXTURES: PlanFixture[] = PENDANTS.flatMap(([x, y, z]): PlanFixture[] => [
  { rect: [x - 2, x + 2, y - 2, y + 2], y: z, h: 1.6, color: [1, 0.98, 0.92, 1], surface: "glow" },
  { rect: [x - 0.4, x + 0.4, y - 0.4, y + 0.4], y: z + 1.6, h: 7.2 - z - 1.6, color: [0.3, 0.3, 0.3, 1], surface: "detail" },
]);
// Olin Hall's leaning board-formed concrete piers stand along the lobby's east wall, leaning out over the floor as they rise.
const concrete: [number, number, number, number] = [0.72, 0.71, 0.68, 1];
const OLIN_PIERS: PlanBeam[] = [330, 450, 570, 690, 810].map((y): PlanBeam => ({ from: [1752, y, 0], to: [1728, y, 2 * ESB_FLOOR - 0.6], size: [0.7, 1.1], color: concrete }));
const lobbyWalls = (walls: readonly PlanWall[]): PlanWall[] =>
  fillGaps(outlineWalls(LOBBY_VOID2, 8), walls).map((w): PlanWall => w.dir === "x" && Math.min(w.from, w.to) >= 1700 && (w.at < 330 || w.at > 900) ? { ...w, style: "glass" }
    : w.dir === "y" && w.at > 1860 ? { ...w, height: ROOF_EAVE } : w);
// The main lobby's roof (level 2 pixels and meters above level 2): sloped glazing leans up from the top of Olin's wall to a ridge,
// and the wood-slat ceiling falls from the ridge toward ESB (Anton Grassl and MoharDesign lobby photos). The flat ceiling stays
// only over the cafe lobby.
const ROOF_EAVE = 2.4, ROOF_RIDGE = ESB_FLOOR - 0.2;
const [RX0, RX1, RY0, RY1] = [1712, 1873.5, 310.8, 918.8], RIDGE_X = 1826, RYM = (RY0 + RY1) / 2, RLEN = (RY1 - RY0) / 20;
const LOBBY_CANOPY2: PlanRect[] = LOBBY_VOID2.slice(0, -1);
// The wood vault sweeps down toward ESB, steepening near the wall: four facets from the ridge (x level 2 px, z m).
// The Highland vestibule sits four steps (0.6 m, the rise on its exit) above the lobby, reached by the steps in front of its inner doors or by a
// 1:12 ramp along the west side behind a steel rail (Grassl lobby photo looking south, MoharDesign entry photo). Level 1 pixels.
const ENTRY_RISE = 0.6, ENTRY_FLOOR = [0.62, 0.62, 0.6, 1] as const;
const SOUTH_ENTRY: PlanFixture[] = [
  { rect: [1474, 1600, 800, 882], y: 0, h: ENTRY_RISE, color: ENTRY_FLOOR, surface: "platform" },
  ...[0, 1, 2, 3].map((i): PlanFixture => ({ rect: [1505, 1597, 776 + i * 6, 800], y: 0, h: 0.15 * (i + 1), color: [0.66, 0.66, 0.64, 1], surface: "platform" })),
  { rect: [1474, 1500, 656, 800], y: 0, h: ENTRY_RISE, uphill: "bottom", color: ENTRY_FLOOR },
  // The rail between the ramp and the steps, stepping up with the ramp, and its handrail.
  ...[0, 1, 2, 3].map((i): PlanFixture => ({ rect: [1500, 1501.5, 656 + i * 36, 692 + i * 36], y: 0, h: 0.95 + (ENTRY_RISE * (i + 1)) / 4, color: [0.8, 0.85, 0.88, 0.5], surface: "solid" })),
];
const VAULT: [number, number][] = [[RIDGE_X, ROOF_RIDGE], [1768, 3.2], [1736, 2], [1720, 0.9], [RX0, 0]];
// Each glass end sits in a pointed arch: white plaster steps in from both sides toward the ridge, 0.7 m per band.
const ARCH_ENDS: PlanPrism[] = [RY0 + 1, RY1 - 5].flatMap((y) => Array.from({ length: 6 }, (_, k): PlanPrism[] => {
  const z = 0.7 + k * 0.7, f = 1 - ((z + 0.35 - 0.7) / 3.6) ** 2, left = RIDGE_X - (RIDGE_X - RX0) * f, right = RIDGE_X + (RX1 - 4 - RIDGE_X) * f;
  const piece = (a: number, b: number): PlanPrism => ({ points: [[a, y], [b, y], [b, y + 4], [a, y + 4]], y: z, h: 0.7, color: [0.94, 0.94, 0.93, 1], solid: true });
  return [piece(RX0 - 2, left), piece(right, RX1 - 4)];
}).flat());
const LOBBY_ROOF: PlanBeam[] = [
  { from: [RX1 - 2, RYM, ROOF_EAVE], to: [RIDGE_X, RYM, ROOF_RIDGE], size: [RLEN, 0.05], color: [0.75, 0.85, 0.9, 0.35], glass: true },
  ...VAULT.slice(1).flatMap(([x, z], i): PlanBeam[] => {
    const [x0, z0] = VAULT[i]!;
    return [
      { from: [x0, RYM, z0 + 0.06], to: [x, RYM, z + 0.06], size: [RLEN, 0.08], color: oak },
      // Slats along the slope, a shade darker, every 0.5 m.
      ...Array.from({ length: Math.floor(RLEN / 0.5) }, (_, k): PlanBeam => ({ from: [x0, RY0 + 5 + k * 10, z0], to: [x, RY0 + 5 + k * 10, z], size: [0.06, 0.08], color: [0.52, 0.36, 0.22, 1] })),
    ];
  }),
  ...Array.from({ length: 21 }, (_, i): PlanBeam => {
    const y = RY0 + 4 + (i * (RY1 - RY0 - 8)) / 20;
    return { from: [RX1 - 2, y, ROOF_EAVE], to: [RIDGE_X, y, ROOF_RIDGE], size: [0.1, 0.2], color: [0.95, 0.95, 0.94, 1] };
  }),
];
// Level 3 does not reach over the lobby: Vanderbilt's floor 3 map draws the sloped glass roof and an air handler there.
const LOBBY_ROOF3: PlanRect = [1620, 1900, 280, 965];

// Grey steel vertical-bar railing on a white upstand at the slab edge (Clark Construction atrium photo), as along corridor 200 and round the Clark stair in the photos.
const steel: GuardFinish = { cap: [0.66, 0.68, 0.7, 1], post: [0.6, 0.62, 0.64, 1], band: [0.6, 0.62, 0.64, 1], grip: 0.05, apron: [0.93, 0.93, 0.92, 1] };
// Room numbers on levels 2 and 3 are read from the text of Vanderbilt's floor maps (ESB-IP_Second_Floor, ESB-IP_Third_Floor),
// moved onto the sheets by the same column fit as the atrium. (Matching room areas on these sheets put them in the wrong rooms.)
// Floor 1 room numbers from the text of Vanderbilt's floor 1 map (ESB-IP, 2016), fitted on the drum and two stairs.
const ROOMS1: PlanRoom[] = [{"name": "102B", "at": [676.7, 70.5]}, {"name": "102", "at": [947.9, 198.3]}, {"name": "112", "at": [1140.7, 97.2]}, {"name": "114", "at": [1187.8, 90.1]}, {"name": "104", "at": [571, 167.4]}, {"name": "100D", "at": [606, 429.2]}, {"name": "100C1CA", "at": [571.7, 483.4]}, {"name": "100A", "at": [1551.9, 274.7]}, {"name": "100C1", "at": [1253.8, 385.5]}, {"name": "100C1C", "at": [731.5, 476.4]}, {"name": "115A", "at": [854.8, 477.3]}, {"name": "115", "at": [1009.7, 477.2]}, {"name": "115B", "at": [1182.1, 497.4]}, {"name": "111", "at": [422.4, 547.5]}, {"name": "100C1B", "at": [1147.9, 627.5]}, {"name": "100E1", "at": [1284.8, 665.1]}, {"name": "100E2", "at": [1351.0, 656.4]}, {"name": "100", "at": [1623, 586.1]}, {"name": "100C1A", "at": [1428.0, 630.7]}, {"name": "100L2", "at": [1447.7, 669.7]}, {"name": "100L1", "at": [1402.5, 675.9]}, {"name": "111E", "at": [307.2, 694]}, {"name": "107", "at": [952.6, 746.4]}, {"name": "103", "at": [1146.7, 753.3]}, {"name": "100E", "at": [1396.8, 783.6]}, {"name": "100C2A", "at": [1146.1, 837]}, {"name": "111K", "at": [317.5, 872]}, {"name": "100B", "at": [1548, 850]}, {"name": "100FC", "at": [1405.4, 911.5]}, {"name": "111L", "at": [398, 980.2]}, {"name": "111M", "at": [61.8, 1005.3]}, {"name": "100LD", "at": [935.9, 1000.5]}, {"name": "100J1", "at": [1146.2, 1003.7]}, {"name": "100C3", "at": [1289.5, 1024.2]}, {"name": "100CER", "at": [1399.6, 1027.6]}, {"name": "100C4", "at": [616.3, 1028.1]}, {"name": "116", "at": [365.3, 1120.1]}, {"name": "118", "at": [655, 1095]}];
// Doors where the floor 1 map has a doorway that the drawn walls close (found with the game's reachability check). 111A and
// 100C2B are left out: their label points fall where the drawn walls leave no room.
const DOORS1: [PlanWall["dir"], number, number, number][] = [["x", 496.6, 583.8, 605.8], ["x", 492, 583.8, 605.8], ["y", 1433.8, 748.5, 770.5], ["y", 1251.6, 623.9, 645.9], ["x", 648, 1327.1, 1349.1], ["y", 1372, 642.1, 664.1], ["x", 871.2, 1199, 1221], ["x", 888, 1199, 1221], ["x", 622, 1380.9, 1402.9], ["x", 622, 1424.9, 1446.9], ["x", 893.2, 1384.6, 1406.6], ["x", 801.6, 1382.9, 1404.9], ["x", 824.8, 1282.6, 1304.6], ["y", 1352, 748.8, 770.8], ["y", 1338.4, 748.8, 770.8]];

const ROOMS2: PlanRoom[] = [{"name": "204", "at": [757.2, 88.6]}, {"name": "208", "at": [998.8, 66.2]}, {"name": "206", "at": [849.6, 73.4]}, {"name": "200", "at": [1041.7, 227.4]}, {"name": "212", "at": [1182.5, 81.8]}, {"name": "214", "at": [1318.8, 115.7]}, {"name": "201", "at": [1096.6, 540.5]}, {"name": "201A", "at": [1251.1, 594.5]}, {"name": "200L1", "at": [1405.6, 825.9]}, {"name": "200E", "at": [1512.7, 831.9]}, {"name": "203", "at": [1056.7, 841.7]}, {"name": "234", "at": [561.3, 894.1]}, {"name": "235", "at": [210.3, 1103.3]}, {"name": "224", "at": [1006.2, 1001.2]}, {"name": "222", "at": [939.4, 1156.2]}, {"name": "200L2", "at": [1405.7, 1062.7]}, {"name": "220", "at": [1022.2, 1156.1]}, {"name": "218", "at": [1101.6, 1156.1]}, {"name": "216", "at": [1184.7, 1156.0]}];
const ROOMS3: PlanRoom[] = [{"name": "306", "at": [995.1, 106.9]}, {"name": "304", "at": [771.2, 131.2]}, {"name": "320", "at": [1328.8, 151.2]}, {"name": "302", "at": [662.8, 254.4]}, {"name": "300", "at": [993.8, 306.2]}, {"name": "376", "at": [1096.2, 524.3]}, {"name": "372", "at": [649.0, 548.0]}, {"name": "360", "at": [156.2, 566.2]}, {"name": "322", "at": [1466.8, 563.6]}, {"name": "360A", "at": [59.7, 678.7]}, {"name": "356", "at": [120.5, 746.0]}, {"name": "300L3", "at": [1531.5, 755.0]}, {"name": "354", "at": [118.8, 824.4]}, {"name": "347", "at": [626.8, 826.8]}, {"name": "352", "at": [118.8, 904.2]}, {"name": "300L1", "at": [1414.8, 872.6]}, {"name": "300E", "at": [1521.4, 878.6]}, {"name": "329", "at": [1264.3, 936.6]}, {"name": "328", "at": [1264.3, 1038.9]}, {"name": "350", "at": [159.6, 1096.3]}, {"name": "300L2", "at": [1414.9, 1119.0]}, {"name": "342", "at": [568.6, 1140.2]}, {"name": "338", "at": [765.1, 1140.1]}, {"name": "334", "at": [922.4, 1140.0]}, {"name": "346", "at": [371.8, 1148.5]}, {"name": "330", "at": [1118.8, 1148.1]}];
// Doors the sheets leave out (the drawn walls seal these rooms off), placed where each room meets the corridor: [dir, at, a, b].
const DOORS2: [string, number, number, number][] = [["x", 579.2, 765, 787], ["y", 888.4, 817.1, 839.1], ["y", 888.4, 1141.1, 1163.1], ["y", 979.6, 1141.9, 1163.9], ["x", 135.6, 1292.7, 1314.7], ["x", 148.8, 1292.7, 1314.7], ["x", 106.8, 840.9, 862.9], ["y", 1218.4, 898.9, 920.9], ["y", 1464, 799.6, 821.6], ["y", 1449.2, 799.6, 821.6], ["y", 1459.6, 1060.6, 1082.6], ["x", 132.8, 764.1, 786.1], ["x", 116.8, 764.1, 786.1], ["x", 570.8, 1230.2, 1252.2], ["y", 712.8, 68.7, 90.7]];
const DOORS3: [string, number, number, number][] = [["y", 1578.2, 863.4, 885.4], ["x", 572.2, 1215.3, 1237.3], ["y", 1473.2, 838.4, 860.4], ["y", 1458.4, 838.4, 860.4], ["y", 1527.4, 546.2, 568.2], ["x", 806.6, 1520.7, 1542.7], ["y", 1567.4, 752.4, 774.4], ["y", 1578.2, 752.4, 774.4], ["y", 1458.4, 1107, 1129], ["x", 149.8, 1169.3, 1191.3], ["x", 1011.4, 1257.8, 1279.8], ["x", 957.8, 1258.8, 1280.8], ["x", 722.2, 1119.9, 1141.9], ["y", 239.8, 827.7, 849.7], ["y", 1238.6, 789.3, 811.3], ["y", 1289.4, 839.2, 861.2], ["y", 291, 785.7, 807.7], ["x", 948.8, 111.8, 133.8], ["x", 1051, 124, 146], ["x", 1020.4, 124, 146], ["x", 920.8, 1253.7, 1275.7], ["x", 1153, 101.2, 123.2], ["x", 1136.6, 101.2, 123.2], ["x", 1011.4, 1070.3, 1092.3], ["x", 959.8, 1070.5, 1092.5], ["x", 1028.2, 402.3, 424.3], ["x", 1011.4, 402.3, 424.3], ["x", 1011.4, 913.3, 935.3], ["x", 1090.2, 593.5, 615.5], ["x", 1032.2, 598.2, 620.2], ["x", 1011.4, 603.3, 625.3], ["y", 684, 1183.4, 1205.4], ["y", 1209.2, 121.8, 143.8], ["y", 1225.2, 121.8, 143.8], ["x", 158.2, 1225.7, 1247.7], ["x", 173, 1225.7, 1247.7], ["x", 92.2, 1184.2, 1206.2], ["x", 1052.4, 1253.7, 1275.7], ["y", 1289.4, 1193.4, 1215.4]];
/** Adds doors to the walls they sit on. */
function doors(floor: Generated, list: [string, number, number, number][]): Generated {
  return { ...floor, walls: floor.walls.map((w) => {
    const here = list.filter(([dir, at, a, b]) => dir === w.dir && at === w.at && Math.min(w.from, w.to) < a && b < Math.max(w.from, w.to));
    return here.length ? { ...w, openings: [...(w.openings ?? []), ...here.map(([, , a, b]): PlanOpening => ({ kind: "door", a, b }))] } : w;
  }) };
}
// Floor 2 west landing: Vanderbilt's floor 2 map runs "OPEN TO CAFE BELOW" right up to the west stair, so the hole reaches the
// stair well and one steel rail wraps the stair, the landing and the north edge (Pat's walk test). Level 2 pixels.
const LANDING_VOID2: PlanRect = [766.5, 831, 329.8, 440];
const minusRect = (rects: readonly PlanRect[], [x0, x1, y0, y1]: PlanRect): PlanRect[] => rects.flatMap((r): PlanRect[] => {
  if (r[1] <= x0 || r[0] >= x1 || r[3] <= y0 || r[2] >= y1) return [r];
  const out: PlanRect[] = [];
  if (r[2] < y0) out.push([r[0], r[1], r[2], y0]);
  if (r[3] > y1) out.push([r[0], r[1], y1, r[3]]);
  const top = Math.max(r[2], y0), bottom = Math.min(r[3], y1);
  if (r[0] < x0) out.push([r[0], x0, top, bottom]);
  if (r[1] > x1) out.push([x1, r[1], top, bottom]);
  return out;
});
// The south edge of the floor 2 hole is the Wond'ry mechanical makerspace (201) behind floor-to-ceiling glass, not a balcony.
const ATRIUM_RAIL2: PlanPoint[][] = [
  [[766.5, 329.8], ...VOID2_AT2.slice(0, 9)],
  [VOID2_AT2[12]!, VOID2_AT2[13]!, [766.5, 440], [766.5, 380.8], [648.5, 380.8], [648.5, 296.8], [766.5, 296.8]],
];
const MAKERSPACE_GLASS2: PlanPrism[] = VOID2_AT2.slice(8, 12).map((a, i): PlanPrism => {
  const b = VOID2_AT2[9 + i]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / len, ny = (a[0] - b[0]) / len;
  return { points: [a, b, [b[0] + nx * 2, b[1] + ny * 2], [a[0] + nx * 2, a[1] + ny * 2]], y: 0, h: ESB_FLOOR - 0.3, color: [0.75, 0.85, 0.9, 0.35], glass: true };
});

const level2 = doors(drum(clear(upper({ ...tidy(FLOOR2, [], {}, UNSUPPORTED2), rooms: ROOMS2 }, ENVELOPE2, OUTLINE2, VOID2_AT2), [SE_STAIR2, WEST_WELL2, WEST_TOP2, LANDING_VOID2]), LEVEL2), DOORS2);
const level3cut = doors(drum(clear(upper({ ...tidy(FLOOR3, []), rooms: ROOMS3 }, ENVELOPE3, OUTLINE3, VOID3_AT3), [SE_STAIR3, LOBBY_ROOF3]), LEVEL3), DOORS3);
const slabs3 = minusRect(level3cut.slabs, LOBBY_ROOF3);
const level3: Generated = { ...level3cut, slabs: slabs3, walls: [...level3cut.walls, ...fillGaps(outlineWalls([...slabs3], 8), level3cut.walls).filter((w) => w.dir === "y" && Math.abs(w.at - LOBBY_ROOF3[0]) < 1)] };

export const ESB_INTERIOR: InteriorPlan = {
  slug: "esb",
  inProgress: true,
  buildingId: "way/461630342",
  elevation: 1900,
  grid: 8,
  storey: ESB_FLOOR,
  frame: LEVEL1,
  // From the 2017 lobby and lab photos: polished grey concrete floor, white walls and ceilings, oak doors, steel bar rails.
  finish: { floor: [0.62, 0.62, 0.6, 1], wall: [0.92, 0.92, 0.9, 1], ceiling: [0.95, 0.95, 0.94, 1], door: [0.72, 0.52, 0.32, 1], rail: [0.75, 0.76, 0.77, 1], stair: [0.93, 0.93, 0.92, 1] },
  floors: [
    { id: "1", y: 0, ...doors(drum(clear({ ...level1, slabs: [...level1.slabs!, SE_STAIR1] }, [SE_STAIR1, WEST_WELL]), LEVEL1), DOORS1), openAbove: [...OPEN_ABOVE1, ...DRUM_OPEN1, ...LOBBY_VOID1, [LANDING_VOID2[0] - 110.5, LANDING_VOID2[1] - 110.5, LANDING_VOID2[2] - 58.8, LANDING_VOID2[3] - 58.8]], prisms: [...drumWall(DRUM_WALL1, ESB_FLOOR), ATRIUM_COLUMN, ...TABLES], beams: OLIN_PIERS, rooms: ROOMS1, fixtures: [...PENDANT_FIXTURES, ...SOUTH_ENTRY, ...CAFE, ...CHAIRS], lights: [...ROOMS1.map((r) => r.at), ...PENDANTS] },
    { id: "2", y: ESB_FLOOR, frame: LEVEL2, ...level2, slabs: minusRect(level2.slabs, LANDING_VOID2), walls: [...level2.walls, ...lobbyWalls(level2.walls)], canopy: LOBBY_CANOPY2, fixtures: LOBBY_SLATS, openAbove: [...OPEN_ABOVE2, ...DRUM_OPEN2], prisms: [...drumWall(DRUM_WALL2, ESB_FLOOR), ...MAKERSPACE_GLASS2, ...ARCH_ENDS], beams: [...BEAMS2, ...LOBBY_ROOF], guards: [...ATRIUM_RAIL2.map((points) => ({ ...steel, points, y: 0 })), ...DRUM_RAIL2.map((points) => ({ ...white, points, y: 0 }))] },
    { id: "3", y: 2 * ESB_FLOOR, frame: LEVEL3, ...level3, canopy: [...CANOPY3, ...DRUM_CANOPY3], prisms: drumWall(DRUM_WALL3, ESB_FLOOR), beams: BEAMS3, guards: [{ ...steel, points: VOID3_AT3, y: 0 }, ...DRUM_RAIL3.map((points) => ({ ...white, points, y: 0 }))] },
  ],
  // The south-east stair core (100S2 / 200S2 / 300S2), a switchback that starts up the north lane facing east.
  stairs: [
    { from: "1", to: "2", rect: core(LEVEL1), shape: "turning", openSteel: white, runs: CLARK12 },
    { from: "2", to: "3", rect: core(LEVEL2), shape: "turning", openSteel: white, runs: CLARK23 },
    { from: "1", to: "2", rect: WEST_WELL, shape: "turning", openSteel: steel, runs: WEST_RUNS },
    { from: "1", to: "2", rect: SE_STAIR1, up: "right", shape: "switchback", firstLane: "left" },
    { from: "2", to: "3", rect: SE_STAIR2, up: "right", shape: "switchback", firstLane: "left" },
  ],
};

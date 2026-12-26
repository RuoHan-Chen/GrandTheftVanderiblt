// Lower Broadway as somebody out for the night and as an architect: every place has a door you can walk up to, nothing covers a door or a
// window, signs hang clear of heads, the sidewalks are open from end to end and the shuttle runs both ways.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { RoadsJson } from "../../shared/roads";
import { roadTest } from "../../src/props/roadSurface";
import { stopBars } from "../../src/props/signalLayout";
import { BROADWAY_FITS } from "../../shared/broadway/compile";
import { EXTENT, CROSS, curbsAt, downtown, street, toStreet } from "../../shared/broadway/frame";
import { type Op } from "../../shared/broadway/kit";
import { BOLLARDS, BRIDGE, bridgeDeck, broadwayLamps, broadwayTrees, clearOfDoor, LANTERNS, PIECES, place, RIVER_WALL, STOPS } from "../../shared/broadway/street";
import { covered, cut, tidyFace } from "../../shared/broadway/tidy";
import { CONFIG } from "../../src/core/config";
import { stopNear } from "../../src/systems/shuttle";
import { isShuttleMark, mapShuttle, shuttleMarks } from "../../src/ui/shuttleMarks";
import { allSigns, packSigns } from "../../src/world/broadwaySigns";
import { bridgeMesh } from "../../src/world/broadwayStreet";
import { WalkGrid, crossings, type Area } from "../../tools/validate/walkAudit";
import { buildings, chunks, furniture, groundAt, lostWindows, lotAt, LOTS, paths, posts, site, specs } from "../support/broadwayScene";
import { pointInPolygon } from "../../src/props/streetProps";
import { broadwaySurface, campusLookup, layerOf } from "../../src/world/surfaces";

type P = [number, number];
const R = CONFIG.student.radius, WIDE = 0.55;
const onGround = ([x, z]: readonly [number, number]): boolean => chunks.some((c) => c.cx === Math.floor(x / 128) && c.cz === Math.floor(z / 128));
const boxAround = (pts: readonly P[], pad: number): Area => ({ x0: Math.min(...pts.map((p) => p[0])) - pad, x1: Math.max(...pts.map((p) => p[0])) + pad, z0: Math.min(...pts.map((p) => p[1])) - pad, z1: Math.max(...pts.map((p) => p[1])) + pad });

describe("Lower Broadway on the map", () => {
  it("builds every storefront from the current description", () => {
    expect(LOTS.length).toBeGreaterThan(55);
    expect(new Set(LOTS.map((l) => l.id)).size).toBe(LOTS.length);
    for (const l of LOTS) {
      expect(buildings.filter((b) => b.id === l.id), l.name).toHaveLength(1);
      expect(specs.get(l.id)?.massing, `${l.name}: run npm run build:broadway and build:specs`).toEqual(JSON.parse(JSON.stringify(BROADWAY_FITS[l.id]!.massing)));
    }
  });
  it("keeps neighbours apart", () => {
    for (const a of LOTS) for (const b of LOTS) if (a !== b && a.side === b.side && Math.abs((a.front ?? 0) - (b.front ?? 0)) < 5) expect(a.u[1] <= b.u[0] + 0.02 || b.u[1] <= a.u[0] + 0.02, `${a.name} and ${b.name}`).toBe(true);
  });
  it("falls toward the river the way the real street does", () => {
    const y = (u: number): number => groundAt(...street(u, 0));
    expect(y(-450) - y(280)).toBeGreaterThan(20);
    for (let u = -450; u < 280; u += 10) expect(Math.abs(y(u) - y(u + 10)) / 10, `slope at ${u}`).toBeLessThan(0.09);
  });
});

describe.each(LOTS.map((l) => ({ name: `${l.name} (${l.id})`, l })))("$name", ({ l }) => {
  const doors = site(l.id).doors;
  it("has a door that opens onto the ground in front of it", () => {
    expect(doors.length).toBe(l.doors.length + (l.flank?.doors?.length ?? 0) + (l.extra?.doors?.length ?? 0));
    const deck = l.ops.find((o): o is Extract<Op, { k: "deck" }> => o.k === "deck");
    for (const d of doors) {
      const up = (l.extra?.doors ?? []).find((q) => q.name === d.name && (q.y ?? 0) > 4); // a door onto a roof deck
      if (up) { expect(Math.abs(up.y! - deck!.y), `${d.name} above the deck`).toBeLessThan(0.3); continue; }
      const out: P = [d.x + d.nx * 0.9, d.z + d.nz * 0.9], step = d.y - groundAt(...out);
      expect(step, `${d.name} above the sidewalk`).toBeLessThan(0.45);
      expect(step, `${d.name} under the sidewalk`).toBeGreaterThan(-0.25);
      const n = l.notch, cut = n && [lotAt(l, n.x[0], 0), lotAt(l, n.x[1], 0), lotAt(l, n.x[1], n.back), lotAt(l, n.x[0], n.back)];
      if (cut && pointInPolygon(...out, cut)) continue; // under the floors above, in the piece cut out of the ground floor
      expect(buildings.filter((b) => pointInPolygon(...out, b.footprint)).map((b) => b.name ?? b.id), `${d.name} is walled in`).toEqual([]);
    }
  });
  it("leaves its doors and windows uncovered", () => {
    const faces = [{ doors: l.doors, windows: l.windows, ops: l.ops, signs: l.signs }, ...(l.flank ? [{ doors: l.flank.doors ?? [], windows: l.flank.windows, ops: l.flank.ops ?? [], signs: l.flank.signs ?? [] }] : [])];
    for (const f of faces) {
      const boards = f.ops.filter((o): o is Extract<Op, { k: "box" }> => o.k === "box" && o.out > 0.08).map((o) => ({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: o.y, y1: o.y + o.h, out: o.out }));
      for (const d of f.doors) for (const b of boards) expect(covered({ x0: d.x - d.w / 2, x1: d.x + d.w / 2, y0: d.y ?? 0, y1: (d.y ?? 0) + d.h }, b), `door at ${d.x}`).toBeLessThan(0.1);
      for (const w of f.windows) for (const b of boards) expect(covered({ x0: w.x - w.w / 2, x1: w.x + w.w / 2, y0: w.y, y1: w.y + w.h }, b), `window at ${w.x}, ${w.y}`).toBeLessThan(0.25);
      for (const s of f.signs) if (s.blade === undefined) for (const b of boards) if (b.out >= (s.out ?? 0.14) + CONFIG.broadway.signs.proud) expect(covered({ x0: s.x - s.w / 2, x1: s.x + s.w / 2, y0: s.y, y1: s.y + s.h }, b), `sign ${s.lines[0]}`).toBeLessThan(0.1);
    }
    expect(lostWindows(l.id)).toEqual([]);
  });
  it("hangs nothing at head height over the sidewalk", () => {
    for (const s of l.signs) if (s.blade !== undefined) expect(s.y, s.lines.join(" ")).toBeGreaterThan(2.1);
    for (const o of l.ops) if (o.k === "awning" && o.out > 0) expect(o.y).toBeGreaterThan(1.99);
  });
  it("can be walked up to", () => {
    const front = l.doors.map((d) => lotAt(l, d.x, -0.75)), start = lotAt(l, l.doors[0]!.x, -1.9), box = boxAround([...front, start], 3);
    const near = LOTS.filter((q) => q.side === l.side && q.u[1] > l.u[0] - 4 && q.u[0] < l.u[1] + 4), grid = new WalkGrid(box, [...near.flatMap((q) => site(q.id).meshes), ...furniture], groundAt, posts(box)), reached = grid.reach(start, R);
    expect(reached.size, "stands on the sidewalk").toBeGreaterThan(0);
    expect(l.doors.filter((_, i) => grid.at(reached, front[i]!, 0.3) === null).map((d) => `door at ${d.x}`)).toEqual([]);
  });
});

describe("the sidewalks", () => {
  const blocks = CROSS.slice(1, -1).map((c, i) => [c.u + c.half + 2.5, CROSS[i + 2]!.u - CROSS[i + 2]!.half - 2.5] as const);
  it.each(blocks.flatMap(([a, b]) => ([["N", -1], ["S", 1]] as const).map(([side, s]) => ({ name: `${side} side from ${Math.round(a)} to ${Math.round(b)}`, a, b, side, s }))))("are open two abreast on the $name", ({ a, b, side, s }) => {
    const wall = (u: number): number => Math.min(16, ...LOTS.filter((l) => l.side === side && l.u[0] <= u + 1 && l.u[1] >= u - 1).map((l) => Math.abs(l.front ?? 16.1))), c = (u: number): number => Math.abs(curbsAt(u)[side === "N" ? 0 : 1]);
    const w = (u: number): number => s * (c(u) + (wall(u) - c(u)) * 0.6), from = street(a, w(a)), to = street(b, w(b)), box = boxAround([from, to], 3.5);
    const near = LOTS.filter((q) => q.side === side && q.u[1] > a - 4 && q.u[0] < b + 4), grid = new WalkGrid(box, [...near.flatMap((q) => site(q.id).meshes), ...furniture], groundAt, posts(box));
    expect(grid.at(grid.reach(from, WIDE), to, 0.6)).not.toBeNull();
  });
});

describe("street furniture", () => {
  const all = [...LANTERNS, ...BOLLARDS, ...PIECES];
  it("stands on mapped ground, off the roadway and out of the buildings", () => {
    for (const p of all) {
      const { x, z } = place(p), [n, s] = curbsAt(p.u);
      expect(onGround([x, z]), `${p.u}, ${p.w}`).toBe(true);
      if (p.u < 290) expect(p.w < n || p.w > s, `${"kind" in p ? p.kind : "post"} at ${p.u} is in the street`).toBe(true);
      expect(buildings.some((b) => pointInPolygon(x, z, b.footprint)), `${"kind" in p ? p.kind : "post"} at ${p.u}, ${p.w}`).toBe(false);
    }
    for (const t of broadwayTrees()) expect(buildings.some((b) => pointInPolygon(t.x, t.z, b.footprint))).toBe(false);
    expect(broadwayLamps()).toHaveLength(LANTERNS.length);
  });
  it("keeps carts, boxes and lanterns away from the doors", () => {
    for (const l of LANTERNS) expect(clearOfDoor(l.u, l.side, 0.8), `lantern at ${l.u}`).toBe(true);
    for (const p of PIECES) if (Math.abs(p.w) < 16 && p.u < 280 && p.u > -270) expect(clearOfDoor(p.u, p.w < 0 ? "N" : "S", 0.5), `${p.kind} at ${p.u}`).toBe(true);
  });
  it("runs the river railing as one line on mapped ground", () => {
    for (const [u, w] of RIVER_WALL) expect(onGround(street(u, w)), `${u}, ${w}`).toBe(true);
    expect(crossings([RIVER_WALL.map(([u, w]) => street(u, w))])).toEqual([]);
  });
});

describe("the shuttle", () => {
  it("offers the other district on the map and lands at its shuttle exit in both directions", () => {
    for (const from of STOPS) {
      const to = mapShuttle(from.at.x);
      expect(to.id).toBe(from.to);
      expect(mapShuttle(to.arrive.x)).toBe(from);
    }
  });
  it("has each stop on its own district's map, by name and where it stands", () => {
    for (const s of STOPS) {
      expect(shuttleMarks(s.id === "broadway")).toEqual([{ id: `shuttle:${s.id}`, name: s.name, x: s.at.x, z: s.at.z }]);
      expect(isShuttleMark(s.name)).toBe(true);
    }
    expect(isShuttleMark("Kirkland Hall")).toBe(false);
  });
  it("joins campus and Broadway both ways, and sets you down in the open", () => {
    expect(STOPS.map((s) => s.to)).toEqual(["broadway", "campus"]);
    for (const s of STOPS) {
      expect(STOPS.find((q) => q.id === s.to)!.id).not.toBe(s.id);
      expect(downtown(s.at.x)).toBe(s.id === "broadway");
      expect(stopNear(s.at.x + 1, s.at.z)).toBe(s);
      const { x, z, yaw } = s.bus!, door = [x + Math.cos(yaw) * 2 + Math.sin(yaw) * 2.2, z - Math.sin(yaw) * 2 + Math.cos(yaw) * 2.2] as const;
      expect(stopNear(...door), "beside the waiting bus, at its door").toBe(s);
      expect(stopNear(s.arrive.x, s.arrive.z), "you step off clear of the prompt").toBeUndefined();
      expect(Math.hypot(s.arrive.x - s.at.x, s.arrive.z - s.at.z)).toBeLessThan(12);
    }
    expect(Math.hypot(STOPS[0]!.at.x, STOPS[0]!.at.z), "on campus, by Kirkland Hall").toBeLessThan(100);
    const { x, z } = STOPS[1]!.arrive;
    expect(onGround([x, z])).toBe(true);
    expect(buildings.some((b) => pointInPolygon(x, z, b.footprint))).toBe(false);
  });
});

describe("signs", () => {
  const signs = allSigns((id) => buildings.find((b) => b.id === id)?.footprint), designs = [...new Set(signs.map((s) => s.sign))], slots = packSigns(designs);
  it("fit on at most three sheets without overlapping", () => {
    expect(Math.max(...slots.map((s) => s.sheet))).toBeLessThan(3);
    for (const [i, a] of slots.entries()) {
      expect(a.x + a.w).toBeLessThanOrEqual(CONFIG.broadway.signs.atlas); expect(a.y + a.h).toBeLessThanOrEqual(CONFIG.broadway.signs.atlas);
      for (const b of slots.slice(i + 1)) expect(a.sheet !== b.sheet || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
    }
  });
  it("name every open place on its own front", () => {
    for (const l of LOTS) if (!l.closed && Math.abs(l.front ?? 16) < 24) expect(l.signs.length + (l.flank?.signs?.length ?? 0), l.name).toBeGreaterThan(0);
  });
});

describe("tidyFace", () => {
  const board = { k: "box", x: 5, y: 0, w: 10, h: 4, out: 0.3, tone: "cream" } as const, door = { x: 5, w: 2, h: 2.6 };
  it("cuts a door out of the board in front of it", () => {
    const { ops } = tidyFace([], [door], [board], []);
    expect(ops.length).toBeGreaterThan(1);
    const area = ops.reduce((s, o) => s + (o.k === "box" ? o.w * o.h : 0), 0);
    expect(area).toBeLessThan(40 - 5);
    expect(area).toBeGreaterThan(40 - 8);
  });
  it("leaves a board alone when the opening is elsewhere", () => expect(cut({ ...board }, { x0: 20, x1: 22, y0: 0, y1: 2 })).toHaveLength(1));
  it("narrows a window beside a door instead of losing it", () => {
    const { windows } = tidyFace([{ x: 3.4, y: 0.5, w: 2, h: 2 }], [door], [], []);
    expect(windows).toHaveLength(1);
    expect(windows[0]!.x + windows[0]!.w / 2).toBeLessThan(4);
  });
});

describe("materials in the detailed graphics style", () => {
  it("knows what the trim is made of", () => {
    expect(["red", "white", "deckWood", "steel", "ink", "awningRed", "turf"].map(broadwaySurface)).toEqual(["brick", "brick", "wood", "metal", "plaster", "plaster", "grass"]);
    const at = campusLookup(), [r, g, b] = CONFIG.broadway.tones.plank!;
    expect(at(r, g, b)).toBe(layerOf("wood"));
  });
});

describe("the pedestrian bridge", () => {
  const w = (BRIDGE.w[0] + BRIDGE.w[1]) / 2;
  it("rises gently enough to walk and clears the streets under it", () => {
    for (let u = 132; u < 344; u += 2) expect(Math.abs(bridgeDeck(u + 1)! - bridgeDeck(u)!)).toBeLessThan(0.14);
    for (const u of [204.5, 288]) expect(bridgeDeck(u)! - groundAt(...street(u, w))).toBeGreaterThan(5);
    expect(bridgeDeck(100)).toBeNull();
    expect(Math.abs(bridgeDeck(131)! - groundAt(...street(130, w)))).toBeLessThan(0.35);
    for (const u of BRIDGE.piers) for (const c of CROSS) expect(Math.abs(u - c.u), `pier at ${u} in ${c.name}`).toBeGreaterThan(c.half + 1);
  });
  it("can be walked from the ground out to the barrier and no farther", () => {
    const deck = bridgeMesh(groundAt), from = street(126, w), stops = [150, 185, 230, 280, 339].map((u) => street(u, w)), box = boxAround([from, ...stops, street(346, w)], 2), reached = new WalkGrid(box, [deck], groundAt).reach(from, WIDE, 0.3), grid = new WalkGrid(box, [], groundAt);
    for (const [i, p] of stops.entries()) expect(grid.at(reached, p), `deck stop ${i}`).toBeCloseTo(bridgeDeck([150, 185, 230, 280, 339][i]!)!, 0);
    expect(grid.at(reached, street(344.5, w)) ?? -99, "past the barrier there is only the bank below").toBeLessThan(bridgeDeck(344)! - 5);
    expect(buildings.filter((b) => b.footprint.some(([x, z]) => { const [u, v] = toStreet(x, z); return u > 128 && u < 346 && v > BRIDGE.w[0] - 1 && v < BRIDGE.w[1] + 1; })).map((b) => b.id)).toEqual([]);
  });
});

describe("the corners", () => {
  const roads = JSON.parse(readFileSync("public/world/roads.json", "utf8")) as RoadsJson, here = roads.junctions.filter((j) => downtown(j.x));
  it("paint every stop line on Broadway between the middle line and the curb", () => {
    let seen = 0;
    for (const j of here) for (const a of j.arms) if (a.name === "Broadway" && toStreet(j.x, j.z)[0] > EXTENT.u[0]) { // the curb scan starts there, the corner before it is in road-buildings.test.ts
      const bar = stopBars([{ ...j, arms: [a] } as never])[0];
      if (!bar) continue;
      const ends = [-1, 1].map((k) => toStreet(bar.x + bar.dz * bar.half * k, bar.z - bar.dx * bar.half * k)[1]), [n, s] = curbsAt(toStreet(bar.x, bar.z)[0]);
      seen++;
      expect(Math.min(...ends), `${j.name}`).toBeGreaterThan(n - 0.3); expect(Math.max(...ends), `${j.name}`).toBeLessThan(s + 0.3);
      expect(Math.max(...ends) - Math.min(...ends), "one direction only").toBeLessThan((s - n) / 2 + 0.8);
    }
    expect(seen).toBeGreaterThan(10);
  });
  it("keep the avenues' stop lines on the avenues", () => {
    const on = roadTest(paths.filter((p) => p.kind === "road" && !p.area) as never);
    for (const j of here) if (/^Broadway \//.test(j.name)) for (const bar of stopBars([j as never])) expect(on(bar.x, bar.z), `${j.name} at ${toStreet(bar.x, bar.z).map(Math.round).join()}`).toBe(true);
  });
});

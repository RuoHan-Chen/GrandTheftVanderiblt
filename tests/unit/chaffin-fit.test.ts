import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAFFIN_FITS, openRuns } from "../../shared/chaffinFit";
import { CHAFFIN_FLIGHTS, CHAFFIN_GRID } from "../../shared/chaffinSite";
import type { Stair } from "../../shared/buildingSpecs";
import { gridPoint, toGrid } from "../../shared/grid";
import { buildingBase } from "../../src/world/buildingBase";
import { gameTerrain } from "../../tools/gameTerrain";

const D = "way/544413653";
const terrain = gameTerrain(), ground = (x: number, z: number): number => terrain.heightAt(x, z);
const footprints = new Map((JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string; footprint: [number, number][] }[]).map((b) => [b.id, b.footprint]));
const base = (id: string): number => buildingBase(footprints.get(id)!, ground).baseY;

describe("Chaffin Place", () => {
  it("cuts covered stretches out of a wall line", () => {
    expect(openRuns([0, 10], [])).toEqual([[0, 10]]);
    expect(openRuns([0, 10], [[-1, 3], [5, 6]])).toEqual([[3, 5], [6, 10]]);
    expect(openRuns([0, 10], [[-1, 11]])).toEqual([]);
  });

  // The interior exits line up with these thresholds: [u, w, height in the game].
  const doors: Record<string, [number, number, number]> = {
    "way/544413654": [-811.44, -212.83, 0.12], "way/544413652": [-811.46, -185.16, -0.56], "way/544413651": [-820.61, -151.31, -1.88],
    [D]: [-834.31, -191.53, 1.41], "way/544413650": [-845.16, -176.06, 1.41], "way/544413649": [-846.78, -148.9, 0.31],
  };
  it.each(Object.entries(doors))("keeps the entrance of %s in place and clear of screens and piers", (id, [u, w, y]) => {
    const massing = CHAFFIN_FITS[id]!, door = massing.doors![0]!, at = door.y;
    expect(door.u).toBeCloseTo(u, 1);
    expect(door.w).toBeCloseTo(w, 1);
    expect(Math.abs(base(id) + at - y)).toBeLessThan(0.02); // also says the model's base height is still right
    const axis = door.axis!, along = axis === "u" ? "w" : "u";
    // A 1.3 m wide, 1.7 m tall corridor from 2 m outside the door up to its leaf.
    const run = [door[along] - 0.65, door[along] + 0.65] as const, depth = [door[axis] - 2, door[axis] - 0.2] as const;
    const hits = [...massing.volumes.map((v) => ({ ...v, bottom: v.y0 ?? -5, top: v.eave })), ...massing.slabs!.filter((s) => s.y0 !== undefined && !s.turn).map((s) => ({ ...s, bottom: s.y0!, top: s.y0! + s.h }))]
      .filter((b) => b.top > at + 0.1 && b.bottom < at + 1.8 && b[axis][1] > depth[0] && b[axis][0] < depth[1] && b[along][1] > run[0] && b[along][0] < run[1]);
    expect(hits).toEqual([]);
  });

  it.each(Object.keys(doors))("keeps the walls of %s on its surveyed outline", (id) => {
    const ring = footprints.get(id)!.map(([x, z]) => toGrid(CHAFFIN_GRID, x, z));
    for (const [axis, at] of [["u", 0], ["w", 1]] as const) {
      const walls = CHAFFIN_FITS[id]!.volumes.flatMap((v) => v[axis]), corners = ring.map((p) => p[at]);
      expect(Math.min(...walls)).toBeCloseTo(Math.min(...corners), 1);
      expect(Math.max(...walls)).toBeCloseTo(Math.max(...corners), 1);
    }
  });

  // Steps nobody can climb: a foot buried or hanging in the air, or a head that stops short of the ground above.
  it.each(Object.entries(CHAFFIN_FLIGHTS as Record<string, Stair>))("stands the %s flight on the ground at its foot, over it on the way up, and level at its head", (_, s) => {
    const grid = CHAFFIN_GRID + (s.axis === "w" ? 90 : 0) + (s.turn ?? 0), [u, w] = toGrid(grid, ...gridPoint(CHAFFIN_GRID, s.u, s.w));
    const at = (d: number): number => ground(...gridPoint(grid, u + d, w)), run = s.tread! * (s.risers! - 1), step = s.rise! / s.risers!;
    expect(step).toBeLessThan(0.18);
    expect(Math.abs(at(s.landing! + run + 0.5) - s.y0!)).toBeLessThan(0.25);
    for (let i = 1; i < s.risers!; i++) expect(at(s.landing! + (i - 0.5) * s.tread!)).toBeLessThan(s.y0! + s.rise! - i * step + 0.02);
  });
});
